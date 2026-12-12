// Copyright (c) ppy Pty Ltd <contact@ppy.sh>. Licensed under the GNU Affero General Public License v3.0.
// See the LICENCE file in the repository root for full licence text.

import { useApi } from 'oms/api';
import { Paginator, Sources, Status } from 'oms/components';
import { useQuery } from 'oms/page';
import { Board, IrChart, Page, Ruleset } from 'oms/types';
import * as React from 'react';
import Table, { ManiaRow, ScoreHighlights } from './table';

interface ManiaBoard extends Page<ManiaRow> {
  chart: { md5: string };
  group: { id: string };
  ruleset: 'mania';
}

interface Props { md5: string; mode: Ruleset; groups?: IrChart['groups'] }

export default function Main({ md5, mode, groups = [] }: Props) {
  const [query, update] = useQuery();
  const reference = query.get('mode') !== 'comparable';
  const condition = query.get('condition');
  const group = query.get('group');
  const source = query.get('sources');
  const maniaEnabled = source == null || source === 'oms';
  const page = query.get('page') ?? '1';
  const chosenGroup = (group == null ? groups[0] : groups.find(g => g.id === group))?.id;
  const chooseCondition = mode === 'bms' && !reference && !condition;
  const boardMode = reference || chooseCondition ? 'reference' : 'comparable';
  let path: string | null = null;
  if (mode === 'bms') {
    // The reference response lists all available conditions, even when only one row is requested.
    const params = new URLSearchParams(chooseCondition ? { mode: boardMode, limit: '1' } : { page, limit: '20', mode: boardMode });
    if (source != null) params.set('sources', source);
    if (!reference && condition) params.set('condition', condition);
    path = '/api/ir/v1/multisource/scores/chart/' + md5 + '?' + params;
  } else if (maniaEnabled && chosenGroup) {
    path = '/api/ir/v1/scores/chart/' + md5 + '?' + new URLSearchParams({ group: chosenGroup, page, limit: '20' });
  }

  const request = useApi<Board | ManiaBoard>(path);
  const response = request.data;
  const mismatch = response != null && (response.chart?.md5 !== md5 || response.ruleset !== mode
    || (response.ruleset === 'mania' ? response.group?.id !== chosenGroup : response.mode !== boardMode));
  const data = mismatch ? undefined : response;
  const conditions = data?.ruleset === 'bms' ? data.conditions : [];
  const missingCondition = data?.ruleset === 'bms' && !reference && !!condition && !conditions.some(c => c.id === condition);
  let notice: string | undefined;
  if (mode === 'mania') {
    if (!maniaEnabled) notice = '选择 OMS 查看 mania 成绩。';
    else if (groups.length === 0) notice = '这张谱面还没有公开的计分条件。';
    else if (chosenGroup == null) notice = '链接中的计分条件不可用，请重新选择。';
  } else if (missingCondition) {
    notice = '链接中的比较条件不可用，请重新选择。';
  } else if (chooseCondition && data != null) {
    notice = conditions.length === 0 ? '所选客户端暂无同条件成绩。' : '选择一种条件，查看规则和物量相同的 OMS 成绩。';
  }

  return <div className='beatmapset-scoreboard'>
    <div className='page-tabs'>{mode === 'bms' ? <>
      <button type='button' aria-pressed={reference} className={'page-tabs__tab' + (reference ? ' page-tabs__tab--active' : '')} onClick={() => update({ mode: 'reference', condition: null })}>参考榜</button>
      <button type='button' aria-pressed={!reference} className={'page-tabs__tab' + (!reference ? ' page-tabs__tab--active' : '')} onClick={() => update({ mode: 'comparable', condition: null })}>同条件榜</button>
    </> : <span className='page-tabs__tab page-tabs__tab--active'>OMS 成绩榜</span>}</div>
    <Sources mode={mode} value={source} onChange={value => update(mode === 'bms' ? { sources: value, condition: null, mode: 'reference' } : { sources: value })}/>
    {mode === 'bms' && !reference && <label className='score-condition-filter'>比较条件
      <select value={missingCondition ? '' : condition ?? ''} onChange={event => update({ condition: event.target.value || null })}>
        <option value=''>请选择条件</option>
        {conditions.map(value => <option key={value.id} value={value.id}>{value.label}</option>)}
      </select>
    </label>}
    {mode === 'mania' && groups.length > 0 && <label className='score-condition-filter'>计分条件
      <select value={chosenGroup ?? ''} onChange={event => update({ group: event.target.value })}>
        {chosenGroup == null && <option value='' disabled>请选择计分条件</option>}
        {groups.map(value => <option key={value.id} value={value.id}>{value.label}</option>)}
      </select>
    </label>}
    <div className='beatmapset-scoreboard__main'>
      {notice != null ? <p className='beatmapset-scoreboard__notice'>{notice}</p> : <>
        <Status error={mismatch ? '成绩与所选谱面、玩法或计分条件不符。' : request.error} retry={request.retry} ready={data != null}/>
        {data != null && <Results data={data} noSources={source === ''} onPage={value => update({ page: String(value) }, false)}/>}
      </>}
    </div>
  </div>;
}

function Results({ data, noSources, onPage }: { data: Board | ManiaBoard; noSources: boolean; onPage: (value: number) => void }) {
  const me = data.ruleset === 'bms' ? data.me : null;
  const empty = data.total > 0 ? '这一页没有成绩。' : noSources ? '选择客户端后查看成绩。' : '暂无符合筛选的成绩。';
  return <>
    <div className='beatmapset-scoreboard__scope'>
      <h2>{data.ruleset === 'bms' ? 'EX SCORE 排名' : '总分排名'}</h2>
      <span>{data.total.toLocaleString('zh-CN')} 位玩家</span>
    </div>
    <p className='beatmapset-scoreboard__description'><a href='/help#scores'>榜单说明</a></p>
    <ScoreHighlights board={data.ruleset === 'bms' ? data : undefined} mania={data.ruleset === 'mania' ? data.items : undefined}/>
    {data.items.length === 0
      ? <p className='beatmapset-scoreboard__notice'>{empty}</p>
      : data.ruleset === 'bms' ? <Table board={data}/> : <Table mania={data.items}/>}
    {data.ruleset === 'bms' && me != null && !data.items.some(row => row.identity.namespace === me.identity.namespace && row.identity.id === me.identity.id) && <>
      <h3 className='title title--page-extra'>我的成绩详情</h3>
      <Table board={{ ...data, items: [me] }}/>
    </>}
    <Paginator page={data.page} limit={data.limit} total={data.total} onPage={onPage}/>
  </>;
}
