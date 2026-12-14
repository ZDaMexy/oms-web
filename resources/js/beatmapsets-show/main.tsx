// Copyright (c) ppy Pty Ltd <contact@ppy.sh>. Licensed under the GNU Affero General Public License v3.0.
// See the LICENCE file in the repository root for full licence text.

import HeaderV4 from 'components/header-v4';
import { useApi } from 'oms/api';
import { Status } from 'oms/components';
import { pageData, ruleset, useQuery } from 'oms/page';
import { BmsDetail, DifficultyTable, DifficultyTableChart, IrChart, ManiaDetail, ManiaIdentity } from 'oms/types';
import * as React from 'react';
import Header, { IrHeader } from './header';
import Info, { IrInfo } from './info';
import ScoreboardMain from './scoreboard/main';

export default function Main(_props: {container:HTMLElement}) {
  const initial=pageData<{context:{ruleset?:'bms'|'mania';md5?:string;sha256?:string;sid?:number;ir_only?:boolean};catalog?:BmsDetail|ManiaDetail;chart?:IrChart;table_chart?:DifficultyTableChart & {md5:string};difficulty_table?:DifficultyTable}>().data;
  const [query,update]=useQuery();
  const irOnly=initial.context.ir_only===true;
  const mode = initial.context.ruleset ?? ruleset(query);
  const requestedBid = !irOnly && mode === 'mania' ? query.get('bid') : null;
  const explicitMd5 = requestedBid == null ? initial.context.md5 ?? query.get('md5') : null;
  const tableChart=initial.table_chart;
  const sid=initial.context.sid??query.get('sid');
  const sha256=initial.context.sha256??query.get('sha256');
  const endpoint=mode==='bms'&&explicitMd5?'/api/ir/v1/catalog/bms/'+explicitMd5+(sha256==null?'':'?'+new URLSearchParams({sha256})):mode==='mania'&&sid?'/api/ir/v1/catalog/mania/sets/'+sid:null;
  const metadata=useApi<BmsDetail|ManiaDetail>(!irOnly&&initial.catalog==null?endpoint:null, undefined, 'public');
  const detail=initial.catalog??metadata.data;
  const maniaSet = detail?.ruleset === 'mania' ? detail.set : null;
  const selected = requestedBid == null
    ? (explicitMd5 == null ? maniaSet?.charts[0] : null)
    : maniaSet?.charts.find(item => item.bid != null && String(item.bid) === requestedBid);
  const selectedBid = selected?.bid == null ? null : String(selected.bid);
  const identity=useApi<ManiaIdentity>(!irOnly&&selectedBid!=null&&explicitMd5==null?'/api/ir/v1/catalog/mania/charts/'+selectedBid:null, undefined, 'public');
  const identityError = requestedBid != null && maniaSet != null && selected == null
    ? '这个谱包没有所选难度，请重新选择。'
    : identity.data != null && (identity.data.sid !== maniaSet?.sid || identity.data.bid !== selected?.bid)
      ? '原谱与所选谱包或难度不符，无法显示对应的成绩榜。'
      : identity.error;
  const md5 = explicitMd5 ?? (identityError == null ? identity.data?.chart.md5 ?? null : null);
  const needsChart = tableChart == null && (irOnly || mode === 'mania');
  const irMetadata = useApi<IrChart>(needsChart && md5 != null ? '/api/ir/v2/charts/' + md5 : null, initial.chart, 'public');
  const ir = irMetadata.data;
  // /ir can identify a chart by MD5 alone. A catalogue or client link specifies the expected ruleset.
  const boardMode = irOnly && tableChart == null ? (query.has('ruleset') ? ruleset(query) : ir?.ruleset ?? mode) : mode;
  const mismatch = ir != null && (ir.chart?.md5 !== md5 || ir.ruleset !== boardMode);
  const showIr = irOnly || (mode === 'mania' && sid == null && explicitMd5 != null);
  const tableQuery=new URLSearchParams();
  if(initial.difficulty_table!=null) {
    tableQuery.set('table',initial.difficulty_table.id);
    const level=query.get('level');
    if(level!=null) tableQuery.set('level',level);
  }
  return <div className='osu-layout osu-layout--full'>
    <HeaderV4 theme='beatmapset' links={[{title:irOnly?'谱面榜':'谱面',url:irOnly?'/ir'+(initial.difficulty_table==null?'':'?'+tableQuery):'/beatmapsets'},{title:'详情',url:location.pathname+location.search,active:true}]}/>
    <div className='osu-page osu-page--generic-compact'>
      {showIr?tableChart!=null?<>
        <IrHeader detail={{ruleset:'bms',chart:{md5:tableChart.md5,sha256:null,title:tableChart.title,artist:tableChart.artist,difficulty:tableChart.level==null||tableChart.level===''?null:(initial.difficulty_table?.symbol??'')+tableChart.level}}}/>
        <p className='difficulty-tables__provenance'>难度表 · {initial.difficulty_table!.name}</p>
      </>:ir != null && !mismatch && <><IrHeader detail={ir}/><IrInfo detail={ir}/></>:
        <>{endpoint==null?<p>请从谱面列表选择一张谱面。</p>:<Status error={metadata.error} retry={metadata.retry} ready={detail!=null}/>}
          {detail!=null&&<><Header detail={detail} md5={md5} sha256={sha256} selectedSource={query.get('download_source')} onSource={source=>update({download_source:source}, false)} onRefresh={metadata.refresh}
            selectedBid={selectedBid} onBid={bid=>update({bid,md5:null,group:null,condition:null})}/><Info detail={detail}/></>}</>}
      <div className='user-profile-pages user-profile-pages--no-tabs'>
        {md5!=null?<div className='page-extra'>
          {needsChart && (ir == null || mismatch)
            ? <Status error={mismatch ? '谱面或玩法与链接不符，请核对所选难度。' : irMetadata.error} ready={false} retry={irMetadata.retry}/>
            : <ScoreboardMain key={md5} md5={md5} mode={boardMode} groups={ir?.groups}/>}
        </div>
          :selectedBid!=null||identityError!=null?<div className='page-extra page-extra--compact'><Status error={identityError} retry={identity.retry} ready={false}/></div>:null}
      </div>
    </div>
  </div>;
}
