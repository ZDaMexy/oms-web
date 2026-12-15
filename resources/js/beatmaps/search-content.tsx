// Copyright (c) ppy Pty Ltd <contact@ppy.sh>. Licensed under the GNU Affero General Public License v3.0.
// See the LICENCE file in the repository root for full licence text.

import BeatmapsetPanel from 'beatmapset-panel';
import { useApi } from 'oms/api';
import { Paginator, Status } from 'oms/components';
import { chartUrl, keys, sourceNames } from 'oms/page';
import { CatalogSearch, Ruleset } from 'oms/types';
import core from 'osu-core-singleton';
import * as React from 'react';
import { SearchFilter } from './search-filter';

// Reuse just the public page we left. On Back the source may still be resolving the chart.
let previousPage: { search: string; data: CatalogSearch } | undefined;

function rememberSong(event: React.MouseEvent<HTMLDivElement>, data: CatalogSearch) {
  if (!(event.target instanceof Element) || !event.target.closest('a:not([target])')) return;
  const row = event.currentTarget;
  const open = row.querySelector('.difficulty-choices[open]');
  const choices = open && { text: open.querySelector('input')!.value, scroll: open.querySelector('.difficulty-choices__list')!.scrollTop };
  const song = { id: row.id, search: location.search, top: row.getBoundingClientRect().top, choices };
  previousPage = { search: song.search, data };
  history.replaceState({ ...history.state, song }, '');
}

interface Props { query: URLSearchParams; mode: Ruleset; update: (changes: Record<string,string|null>)=>void }
export function SearchContent({query,mode,update}:Props) {
  const source=query.get('source') ?? (mode==='bms'?'ginger':'sayobot');
  const page=query.get('page') ?? '1';
  const params=new URLSearchParams({ruleset:mode,source,q:query.get('q')??'',page,cursor:query.get('cursor')??'0'});
  const keymode=query.get('keys');
  if(keymode) params.set('keys',mode==='mania'?keymode.replace('mania_','').replace('k',''):keymode);
  const unknownKeys = mode === 'bms' && source === '616';
  const unsupportedFilter = unknownKeys && !!keymode;
  const song = history.state?.song;
  const initial = song?.search === location.search && previousPage?.search === location.search ? previousPage.data : undefined;
  const result=useApi<CatalogSearch>(unsupportedFilter ? null : '/api/ir/v1/catalog/search?'+params, initial, 'public');
  React.useLayoutEffect(() => {
    if (result.data == null || song?.search !== location.search) return;
    return core.reactTurbolinks.runAfterPageLoad(() => {
      const row = document.getElementById(song.id);
      if (row == null) return;
      const list = row.querySelector('.difficulty-choices__list');
      if (list && song.choices) list.scrollTop = song.choices.scroll;
      window.scrollBy(0, row.getBoundingClientRect().top - song.top);
    });
  }, [result.data]);
  const [text,setText]=React.useState(query.get('q')??'');
  React.useEffect(() => { setText(query.get('q') ?? ''); }, [query.get('q')]);
  const search = (event: React.FormEvent) => {
    event.preventDefault();
    const value = text.trim();
    if (mode === 'bms' && /^[0-9a-f]{32}$/i.test(value)) { Turbo.visit(chartUrl(value.toLowerCase(), mode)); return; }
    if (mode === 'mania' && !keymode && /^[0-9]+$/.test(value)) {
      const sid = BigInt(value);
      if (sid > BigInt(0) && sid <= BigInt(2147483647)) { Turbo.visit('/beatmaps?' + new URLSearchParams({ ruleset: mode, sid: sid.toString() })); return; }
    }
    if (value === params.get('q') && page === '1' && params.get('cursor') === '0') {
      (result.retry ?? result.refresh)?.();
      return;
    }
    update({q:value,cursor:'0',page:'1'});
  };
  return <>
    <div className='osu-page osu-page--beatmapsets-search-header'><div className='beatmapsets-search beatmapsets-search--expanded'>
      <form className='beatmapsets-search__input-container' onSubmit={search}>
        <input className='beatmapsets-search__input' type='search' aria-label='搜索谱面' value={text} maxLength={200} onChange={event=>setText(event.target.value)} placeholder={mode === 'bms' ? '曲名、作者或谱面 MD5' : '曲名、作者或谱面集编号'}/>
        <button className='beatmapsets-search__icon beatmapsets-search__icon--button' type='submit'><span className='fas fa-search'/><span className='sr-only'>搜索</span></button>
      </form>
      <div className='beatmapsets-search__filter-grid'>
        <SearchFilter grid title='玩法' options={[{id:'bms',name:'BMS'},{id:'mania',name:'mania'}]} selected={[mode]} onChange={values=>update({ruleset:values[0],source:values[0]==='bms'?'ginger':'sayobot',keys:null,page:'1',cursor:'0'})}/>
        {mode === 'bms' && <SearchFilter grid title='谱面来源' options={[{id:'ginger',name:'Ginger Rush'},{id:'616',name:'616'}]} selected={[source]}
          onChange={([next])=>update({source:next,keys:next==='616'?null:keymode,page:'1',cursor:'0'})}/>}
        {unknownKeys ? <div className='beatmapsets-search__keymode'>
          <span>键型</span>
          <span role='status'>616 的目录没有键型信息，请在导入后确认。
            {unsupportedFilter && <button className='beatmapset-scoreboard__retry' type='button'
              onClick={()=>update({keys:null,page:'1',cursor:'0'})}>清除键型筛选</button>}
          </span>
        </div> : mode === 'bms'
          ? <SearchFilter grid title='键型' options={[{id:'',name:'全部'},...keys(mode).map(id=>({id,name:id.replace('bms_','BMS ').replace('pms_','PMS ')}))]} selected={[keymode??'']} onChange={values=>update({keys:values[0]||null,page:'1',cursor:'0'})}/>
          : <label className='beatmapsets-search__keymode'><span>键型</span>
            <select value={keymode ?? ''} onChange={event => update({keys:event.target.value || null,page:'1',cursor:'0'})}>
              <option value=''>全部键型</option>
              {keys(mode).map(id => <option key={id} value={id}>{id.slice(6).toUpperCase()}</option>)}
            </select>
          </label>}
      </div>
    </div></div>
    <div className='js-sticky-header'/>
    <div className='osu-page'><div className='beatmapsets'><div className='beatmapsets__content'>
      {!unsupportedFilter && <Status error={result.error} retry={result.retry} ready={result.data!=null}/>}
      {result.data!=null && <>
        <div className='beatmapsets__toolbar'>
          <span>{sourceNames[source] ?? source} · {result.data.total == null
            ? `第 ${result.data.page} 页`
            : `来源共 ${result.data.total.toLocaleString('zh-CN')} ${result.data.total_basis === 'source-chart-rows' ? '张谱面' : '个谱包'}`}</span>
          <span>本页匹配 {result.data.items.length} 个谱包</span>
        </div>
        {result.data.source_status.filter(status=>status.status!=='ok').map(status=><p key={status.source} role='status'>{sourceNames[status.source]??status.source}：{status.message??status.status}</p>)}
        {result.data.items.length === 0 ? <div className='beatmapsets__empty'>
          {result.data.has_more ? '本页没有匹配的谱面，可以继续查看下一页。'
            : keymode && result.data.total !== 0 ? '本页没有符合所选键型的谱面，可以切换键型再试。'
            : '没有找到谱面，可以换个关键词或来源再试。'}
        </div> : <div className='beatmapsets__items'>{result.data.items.map(set=><div className='beatmapsets__item' id={'set-' + set.id} key={set.id} onClickCapture={event=>rememberSong(event,result.data!)}>
          <BeatmapsetPanel beatmapset={set} restored={song?.search === location.search && song.id === 'set-' + set.id ? song.choices?.text : undefined}/>
        </div>)}</div>}
        <div className='beatmapsets__paginator'>
          {result.data.total!=null?<Paginator page={result.data.page} total={result.data.total} limit={result.data.limit} onPage={value=>update({page:String(value)})}/>:
            <div className='pagination-v2'><button type='button' className='pagination-v2__link' onClick={()=>update({page:'1',cursor:'0'})}>第一页</button>
              <button type='button' className='pagination-v2__link' disabled={!result.data.has_more||result.data.next_cursor==null}
                onClick={()=>update({page:String(result.data!.page+1),cursor:String(result.data!.next_cursor)})}>下一页</button></div>}
        </div>
      </>}
    </div></div></div>
  </>;
}
