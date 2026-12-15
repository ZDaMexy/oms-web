// Copyright (c) ppy Pty Ltd <contact@ppy.sh>. Licensed under the GNU Affero General Public License v3.0.
// See the LICENCE file in the repository root for full licence text.

import { SearchFilter } from 'beatmaps/search-filter';
import BigButton from 'components/big-button';
import ClickToCopy from 'components/click-to-copy';
import { DifficultyChoices } from 'oms/components';
import { catalogChartLabels, catalogChartUrl, chartUrl, keymodeLabel, sourceNames } from 'oms/page';
import { bmsDownloadTarget, downloadBms, message } from 'oms/api';
import { BmsDetail, Chart, IrChart, ManiaDetail } from 'oms/types';
import * as React from 'react';
import Stats, { chartStats } from './stats';

interface Props {
  detail: BmsDetail | ManiaDetail;
  md5: string | null;
  sha256: string | null;
  selectedSource: string | null;
  onSource: (source: string | null) => void;
  onRefresh?: () => void;
  selectedBid: string | null;
  onBid: (bid: string) => void;
}

function copyChartLink(path: string | null) {
  return path == null ? null : <ClickToCopy key={path} label='复制难度链接' value={new URL(path, location.origin).href} />;
}

function downloadSources(detail: BmsDetail) {
  return detail.source_status.map(({ source, status, message: reason }) => {
    const candidate = detail.candidates.find(item => item.source === source);
    let message = '已找到谱包';
    if (status === 'failed') message = '暂时无法访问';
    else if (status === 'not-found') message = '未收录这张谱面';
    else if (candidate?.reason === 'sha256-conflict') message = '的谱面与链接中的 SHA-256 不符';
    else if (candidate?.reason === 'banned') message = '已停止提供这个谱包';
    else if (!candidate?.eligible) message = '未提供可用的下载链接';
    return { id: source, name: sourceNames[source], disabled: !candidate?.eligible, candidate, message, status, reason };
  });
}

export default function Header({detail,md5,sha256,selectedSource,onSource,onRefresh,selectedBid,onBid}:Props) {
  const [downloading,setDownloading]=React.useState(false);
  const [downloadError,setDownloadError]=React.useState<string|null>(null);
  const downloadController=React.useRef<AbortController>();
  React.useEffect(()=>{
    setDownloading(false); setDownloadError(null);
    const cancelDownload=()=>{
      downloadController.current?.abort();
      setDownloading(false); setDownloadError(null);
    };
    document.addEventListener('turbo:before-visit',cancelDownload);
    return ()=>{
      document.removeEventListener('turbo:before-visit',cancelDownload);
      downloadController.current?.abort();
    };
  },[md5,selectedSource]);
  const sources = detail.ruleset === 'bms' ? downloadSources(detail) : [];
  const selected = detail.ruleset === 'bms' ? sources.find(item => item.id === (selectedSource ?? detail.recommended_source)) : null;
  const candidate = selected?.candidate?.reason === 'sha256-conflict' ? null : selected?.candidate;
  const requested = selectedSource == null ? sources : selected == null ? [] : [selected];
  const canRetry = (candidate?.eligible ? sources : requested).some(item => item.status === 'failed');
  const retry = canRetry && onRefresh != null &&
    <button type='button' className='beatmapset-scoreboard__retry' onClick={onRefresh}>重试</button>;
  const downloadLabel = detail.ruleset === 'mania' ? 'Sayobot' : selectedSource == null ? '自动选择来源' : selected?.name ?? '未知来源';
  const chart=detail.ruleset==='bms'?detail.chart:detail.set.charts.find(item=>String(item.bid)===selectedBid);
  const link = chart == null ? null : detail.ruleset === 'mania'
    ? catalogChartUrl(chart, 'mania', detail.set.sid)
    : catalogChartUrl({ ...chart, sha256: sha256 ?? chart.sha256 }, 'bms', null, selectedSource == null ? null : selected?.id);
  const cover=detail.ruleset==='bms'?candidate?.cover_url:detail.set.cover_url;
  const charts = detail.ruleset === 'bms' ? candidate?.charts : detail.set.charts;
  const chartLabel = catalogChartLabels(charts ?? []);
  const difficultyLabel = (item: Chart, full = false) => {
    const { name, note } = chartLabel(item);
    return <>{name} · {keymodeLabel(item.keymode)}{item.star_rating == null ? '' : ' · ' + item.star_rating.toFixed(2) + '★（镜像）'}
      {full && note && <small className='difficulty-choices__note'>{note}</small>}
    </>;
  };
  const stats = chartStats(chart, detail.ruleset);
  const automatic='/api/ir/v1/catalog/bms/'+md5+'/download'+(sha256==null?'':'?'+new URLSearchParams({sha256}));
  const candidateTarget = candidate?.eligible ? bmsDownloadTarget(candidate.package.download_url) : null;
  const download = detail.ruleset === 'mania' ? detail.download.full_url : selectedSource == null && candidate?.eligible ? automatic : candidateTarget?.href;
  const picker = (choices: Chart[]) => <div className='beatmap-picker'>
    {choices.map((item, index) => {
      const href = catalogChartUrl(item, detail.ruleset, detail.ruleset === 'mania' ? detail.set.sid : null, selectedSource);
      const label = difficultyLabel(item, true);
      if (href == null) return <span className='beatmap-picker__beatmap' key={index}>{label}</span>;
      const active = detail.ruleset === 'mania' ? String(item.bid) === selectedBid : item.md5 === md5;
      return <a className='beatmap-picker__beatmap' key={href} href={href} aria-current={active ? 'true' : undefined}
        onClick={event => {
          if (detail.ruleset !== 'mania' || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
          event.preventDefault();
          const choices = event.currentTarget.closest('details');
          if (choices != null) {
            choices.open = false;
            choices.querySelector('summary')?.focus();
          }
          if (!active) onBid(String(item.bid));
        }}>{label}</a>;
    })}
  </div>;
  return <div className={'beatmapset-header'+(cover==null?' beatmapset-header--no-cover':'')+(stats.length === 0 ? ' beatmapset-header--no-stats' : '')}>
    <div className='beatmapset-header__cover'>{cover!=null&&<div className='beatmapset-cover beatmapset-cover--full' style={{backgroundImage:`url("${cover}")`}}/>}</div>
    <div className='beatmapset-header__box beatmapset-header__box--main'>
      <div className='beatmapset-header__beatmap-picker-box'>
        {charts != null && <DifficultyChoices key={selectedSource} charts={charts}
          summary={<>{chart == null ? '请选择难度' : difficultyLabel(chart)} · <span>共 {charts.length} 个难度</span></>}>
          {picker}
        </DifficultyChoices>}
      </div>
      <span className='beatmapset-header__details-text beatmapset-header__details-text--title'>{(detail.ruleset==='bms'?chart?.title:detail.set.title)??md5??'标题未知'}</span>
      <span className='beatmapset-header__details-text beatmapset-header__details-text--artist'>{(detail.ruleset==='bms'?chart?.artist:detail.set.artist)??'艺术家未知'}</span>
      {detail.ruleset==='mania'&&detail.set.creator!=null&&<div className='beatmapset-mapping'>{detail.set.creator}</div>}
      {detail.ruleset === 'bms' && <SearchFilter title='下载来源' options={[{id:'auto',name:'自动'}, ...sources]}
        selected={[selectedSource ?? 'auto']} onChange={([value]) => onSource(value === 'auto' ? null : value)}/>}
      <div className='beatmapset-header__buttons'>
        <BigButton href={download??undefined} disabled={download==null} icon='fas fa-download' modifiers='beatmapset-download'
          isBusy={downloading} text={{top:'下载谱包',bottom:downloadLabel}}
          props={{'data-turbo':'false',onClick:detail.ruleset==='bms'&&selectedSource==null?event=>{
            event.preventDefault();
            if (downloading) return;
            const controller=new AbortController();
            downloadController.current=controller;
            setDownloading(true); setDownloadError(null);
            void downloadBms(automatic,controller.signal).catch(error=>{if (!controller.signal.aborted) setDownloadError(message(error));})
              .finally(()=>{if (!controller.signal.aborted) setDownloading(false);});
          }:undefined}}/>
        {detail.ruleset==='mania'&&<BigButton href={detail.download.novideo_url} modifiers='beatmapset-download' text='下载（无视频）' icon='fas fa-download' props={{'data-turbo':'false'}}/>}
        {copyChartLink(link)}
      </div>
      {downloadError!=null&&<p role='alert' className='beatmapset-header__availability-info'>{downloadError}</p>}
      {detail.ruleset === 'bms' && !candidate?.eligible && <p role='status' className='beatmapset-header__availability-info'>
        {requested.map(item => item.name + ' ' + item.message + '。').join('') || '链接指定的下载来源不可用。'}
        {detail.recommended_source != null && '可改选 ' + sourceNames[detail.recommended_source] + '。'}
        {retry}
      </p>}
      {detail.ruleset === 'bms' && candidate?.eligible && <p className='beatmapset-header__availability-info'>
        {candidateTarget?.hostname === 'pixeldrain.net' && candidateTarget.pathname.startsWith('/d/') &&
          <><span>在 Pixeldrain 点击「Download」下载。</span><br /></>}
        {candidate.identity === 'md5-only' ? '按谱面 MD5 找到，来源未提供 SHA256' : '来源提供了 SHA256'} · {candidate.availability === 'unchecked' ? '下载链接尚未检查' : candidate.availability}
      </p>}
      {detail.ruleset === 'bms' && <details><summary>来源状态</summary>
        {sources.map(item => <p key={item.id}>{item.reason ?? item.name + ' ' + item.message}</p>)}
        {candidate?.eligible && retry}
      </details>}
    </div>
    {stats.length > 0 && <div className='beatmapset-header__box beatmapset-header__box--stats'><Stats rows={stats}/></div>}
  </div>;
}

export function IrHeader({detail}:{detail:Pick<IrChart, 'chart' | 'ruleset'>}) {
  const chart = detail.chart;
  const search = chartUrl(chart.md5,detail.ruleset,chart.sha256==null?{}:{sha256:chart.sha256});
  return <div className='beatmapset-header beatmapset-header--no-cover beatmapset-header--no-stats'>
    <div className='beatmapset-header__box beatmapset-header__box--main'>
      {chart.difficulty?.trim() && <div className='beatmapset-header__beatmap-picker-box'><span className='beatmapset-header__diff-name'>{chart.difficulty}</span></div>}
      <span className='beatmapset-header__details-text beatmapset-header__details-text--title'>{chart.title??'标题未知'}</span>
      <span className='beatmapset-header__details-text beatmapset-header__details-text--artist'>{chart.artist??'艺术家未知'}</span>
      <div className='beatmapset-header__buttons'>
        {detail.ruleset==='bms'&&<BigButton href={search} modifiers='beatmapset-download' text={{top:'查找谱包',bottom:'Ginger Rush / 616'}} icon='fas fa-search'/>}
        {copyChartLink(search)}
      </div>
    </div>
  </div>;
}
