import { SearchFilter } from 'beatmaps/search-filter';
import { Spinner } from 'components/spinner';
import * as React from 'react';
import { useApi } from './api';
import { keymodeLabel, keys, sourceNames } from './page';
import { Chart, Lamp, Ruleset, Source } from './types';

export function Status({ error, ready, retry }: { error?: string; ready: boolean; retry?: () => void }) {
  if (error != null) return <p role='alert' className='beatmapset-scoreboard__notice'>
    {error}
    {retry != null && <button type='button' className='beatmapset-scoreboard__retry' onClick={retry}>重试</button>}
  </p>;
  if (!ready) return <p className='beatmapset-scoreboard__notice' role='status'><Spinner /> 正在加载…</p>;
  return null;
}

interface DifficultyChoicesProps {
  charts: Chart[];
  summary?: React.ReactNode;
  restored?: { text: string; scroll: number };
  children: (charts: Chart[]) => React.ReactNode;
}

// Search only the original difficulties already loaded for this set.
export function DifficultyChoices({ charts, summary, restored, children }: DifficultyChoicesProps) {
  const [open, setOpen] = React.useState(restored != null);
  const [text, setText] = React.useState(restored?.text ?? '');
  const input = React.useRef<HTMLInputElement>(null);
  const list = React.useRef<HTMLDivElement>(null);
  React.useLayoutEffect(() => {
    if (!open || !list.current) return;
    const active = list.current.querySelector<HTMLElement>('[aria-current=true]');
    if (active) list.current.scrollTop = active.offsetTop - (list.current.clientHeight - active.offsetHeight) / 2;
    else list.current.scrollTop = restored?.text === text ? restored.scroll : 0;
  }, [open, text]);

  if (charts.length <= 3) return <>{children(charts)}</>;
  const preview = summary == null && !open;
  const query = text.trim().toLowerCase();
  const terms = query.split(/\s+/);
  const matches = query === '' ? charts : charts.filter(chart => {
    const fields = [chart.title, chart.difficulty, chart.artist, keymodeLabel(chart.keymode)].join(' ').toLowerCase();
    return terms.every(term => fields.includes(term)
      || (term.length >= 8 && chart.md5?.startsWith(term))
      || (chart.bid != null && term.replace(/^#/, '') === String(chart.bid)));
  });

  return <>
    {preview && children(charts.slice(0, 2))}
    <details className='difficulty-choices' open={open} onToggle={event => {
      setOpen(event.currentTarget.open);
      if (!event.currentTarget.open) setText('');
    }}>
      <summary>{summary ?? (open ? '收起难度' : `其余 ${charts.length - 2} 个难度`)}</summary>
      <div className='difficulty-choices__search'>
        <input ref={input} type='search' aria-label='在谱包内找难度' placeholder='搜难度、作者或键型' value={text} onChange={event => setText(event.target.value)} />
        {text && <button type='button' aria-label='清空包内搜索' onClick={() => { setText(''); input.current!.focus(); }}>×</button>}
        <span role='status'>{matches.length} / {charts.length}</span>
      </div>
      <div className='difficulty-choices__list u-fancy-scrollbar' ref={list}>
        {matches.length === 0 ? <div className='difficulty-choices__empty'>谱包内没有匹配的难度</div> : children(preview ? matches.slice(2) : matches)}
      </div>
    </details>
  </>;
}

export function Paginator({ page, limit, total, onPage }: { page: number; limit: number; total: number; onPage: (page: number) => void }) {
  const last = Math.max(1, Math.ceil(total / limit));
  if (page === 1 && last === 1) return null;
  if (page > last) return <nav className='pagination-v2' aria-label='分页'>
    <button type='button' className='pagination-v2__link pagination-v2__link--quick' onClick={() => onPage(last)}>返回第 {last} 页</button>
  </nav>;
  return <nav className='pagination-v2' aria-label='分页'>
    <button type='button' className='pagination-v2__link' disabled={page <= 1} onClick={() => onPage(1)}>第一页</button>
    <button type='button' className='pagination-v2__link' disabled={page <= 1} onClick={() => onPage(page - 1)}>上一页</button>
    <span className='pagination-v2__link pagination-v2__link--active'>{page} / {last}</span>
    <button type='button' className='pagination-v2__link' disabled={page >= last} onClick={() => onPage(page + 1)}>下一页</button>
    <button type='button' className='pagination-v2__link' disabled={page >= last} onClick={() => onPage(last)}>最后一页</button>
    {last > 3 && <form className='pagination-v2__jump' onSubmit={event => {
      event.preventDefault();
      onPage(Number(new FormData(event.currentTarget).get('page')));
    }}>
      <input type='number' inputMode='numeric' aria-label='页码' placeholder='页码' name='page' min={1} max={last} required />
      <button type='submit' className='pagination-v2__link pagination-v2__link--quick'>跳转</button>
    </form>}
  </nav>;
}
export function ModeFilters({ mode, keymode, onChange }: { mode: Ruleset; keymode: string; onChange: (changes: Record<string, string | null>) => void }) {
  return <>
    <SearchFilter title='玩法' options={[{id:'bms',name:'BMS'},{id:'mania',name:'mania'}]} selected={[mode]} onChange={values => onChange({ruleset:values[0],keymode:values[0] === 'bms' ? 'bms_7k' : 'mania_4k',sources:null,source:null,condition:null,sort:null,md5:null})} />
    <SearchFilter title='键型' options={keys(mode).map(id=>({id,name:id.replace('bms_','BMS ').replace('pms_','PMS ').replace('mania_','')}))} selected={[keymode]} onChange={values=>onChange({keymode:values[0],condition:null})}/>
  </>;
}
export function Sources({ value, onChange, live = false, mode = 'bms' }: { value: string | null; onChange: (value: string) => void; live?: boolean; mode?: Ruleset }) {
  const registry = useApi<{items: Source[]}>('/api/ir/v2/sources', undefined, 'public');
  if (registry.data == null) return <Status error={registry.error} retry={registry.retry} ready={false} />;
  const sources = registry.data.items.filter(source => (mode !== 'mania' || source.code === 'oms') && (!live || source.record_kind !== 'archive_best'));
  const selected = value == null ? sources.filter(source => source.available).map(source => source.code) : value.split(',').filter(Boolean);
  const uncertain = sources.filter(source => ['lr2ir.v3.sbmp', 'lr2ir.v3.unknown'].includes(source.code));
  const clients = sources.filter(source => !uncertain.includes(source));
  const option = (source: Source) => <button type='button' key={source.code}
    className={'score-source-filter__option' + (selected.includes(source.code) ? ' score-source-filter__option--active' : '')}
    disabled={!source.available} aria-pressed={selected.includes(source.code)}
    title={source.code === 'lr2ir.v3.lr2' ? 'LR2 · 当前收录成绩来自旧库；经典 LR2 实时接入尚未提供' : source.label}
    onClick={() => onChange((selected.includes(source.code) ? selected.filter(code => code !== source.code) : [...selected, source.code]).join(','))}>
    <span className='score-source-filter__check' aria-hidden='true'><i className='fas fa-check' /></span>
    {sourceNames[source.code] ?? source.label}{!source.available && <small>未开放</small>}
  </button>;
  return <div className='score-source-filter' role='group' aria-label='客户端筛选'>
    <div className='score-source-filter__heading'><span>客户端</span><div className='score-source-filter__actions'>
      <button type='button' onClick={() => onChange(sources.filter(source => source.available).map(source => source.code).join(','))}>全选</button>
      <button type='button' onClick={() => onChange('')}>清空</button>
    </div></div>
    <div className='score-source-filter__options'>{clients.map(option)}</div>
    <details className='score-source-filter__versions'><summary>版本与未确认标记</summary>
      <ul>{clients.map(source => <li key={source.code}>{source.code === 'lr2ir.v3.lr2' ? 'LR2：收录旧库成绩，经典 LR2 实时插件尚未提供。' : source.label}</li>)}</ul>
      {uncertain.length > 0 && <><p>榜单默认包含客户端未确认的旧成绩。原标记见成绩详情。</p><div className='score-source-filter__options'>{uncertain.map(option)}</div></>}
      <a href='/help#players'>播放器连接指南</a>
    </details>
  </div>;
}
export function LampBadge({lamp}:{lamp?:Lamp|null}) {
  const label=lamp?.label??'未知灯';
  const tone=/full.?combo|perfect/i.test(label)?'combo':/failed|no play/i.test(label)?'failed':/hard|hazard/i.test(label)?'hard':/easy/i.test(label)?'easy':/clear/i.test(label)?'clear':'unknown';
  return <span className={'score-lamp score-lamp--'+tone} title={lamp==null?'来源未提供通关灯':`${lamp.family} · ${lamp.value}${lamp.rule_label==null?'':' · '+lamp.rule_label}`}>{label}</span>;
}
export function Details({ value, label = '查看成绩详情' }: { value: unknown; label?: string }) {
  return <details className='beatmapset-scoreboard__details'><summary>{label}</summary><pre className='u-fancy-scrollbar'>{JSON.stringify(value,null,2)}</pre></details>;
}
