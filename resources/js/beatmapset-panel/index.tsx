// Copyright (c) ppy Pty Ltd <contact@ppy.sh>. Licensed under the GNU Affero General Public License v3.0.
// See the LICENCE file in the repository root for full licence text.

import { DifficultyChoices } from 'oms/components';
import { CatalogSet, Chart } from 'oms/types';
import { catalogChartLabels, catalogChartUrl, keymodeLabel, sourceNames } from 'oms/page';
import * as React from 'react';
import { formatBytes } from 'utils/html';
import { urlPresence } from 'utils/css';

export default function BeatmapsetPanel({ beatmapset, restored }: { beatmapset: CatalogSet; restored?: { text: string; scroll: number } }) {
  const mode = beatmapset.kind === 'mania-set' ? 'mania' : 'bms';
  const detailUrl = catalogChartUrl(beatmapset.charts[0], mode, beatmapset.sid) ?? beatmapset.detail_url;
  const cover = <div className='beatmapset-cover beatmapset-cover--full' style={{ backgroundImage: urlPresence(beatmapset.cover_url) }} />;
  const chartLabel = catalogChartLabels(beatmapset.charts);
  const difficulties = (charts: Chart[]) => charts.map((chart, index) => {
    const href = catalogChartUrl(chart, mode, beatmapset.sid);
    const { name, note } = chartLabel(chart);
    const label = <>
      <span className='beatmapset-panel__keymode'>{keymodeLabel(chart.keymode)}</span>
      <span>{name}{chart.star_rating == null ? '' : ` · ${chart.star_rating.toFixed(2)}★（镜像）`}
        {note && <small className='difficulty-choices__note'>{note}</small>}
      </span>
    </>;
    return href == null
      ? <span className='beatmapset-panel__extra-item' key={index}>{label}</span>
      : <a className='beatmapset-panel__extra-item' key={href} href={href}>{label}</a>;
  });
  return <div className='beatmapset-panel beatmapset-panel--size-normal'>
    <a className='beatmapset-panel__cover-container' href={detailUrl} aria-label={beatmapset.title}>
      <div className='beatmapset-panel__cover-col beatmapset-panel__cover-col--play'>{cover}</div>
      <div className='beatmapset-panel__cover-col beatmapset-panel__cover-col--info'>{cover}</div>
    </a>
    <div className='beatmapset-panel__content'>
      <div className='beatmapset-panel__play-container' />
      <div className='beatmapset-panel__info'>
        <div className='beatmapset-panel__info-row beatmapset-panel__info-row--title'><a className='beatmapset-panel__main-link u-ellipsis-overflow' href={detailUrl}>{beatmapset.title}</a></div>
        <div className='beatmapset-panel__info-row beatmapset-panel__info-row--artist'><a className='beatmapset-panel__main-link u-ellipsis-overflow' href={detailUrl}>{beatmapset.artist ?? '艺术家未知'}</a></div>
        {beatmapset.creator != null && <div className='beatmapset-panel__info-row beatmapset-panel__info-row--mapper'><div className='u-ellipsis-overflow'>{beatmapset.creator}</div></div>}
        <div className='beatmapset-panel__info-row beatmapset-panel__info-row--stats'>
          <div className='beatmapset-panel__stats-item'>{sourceNames[beatmapset.source] ?? beatmapset.source}</div>
          {beatmapset.package?.size_bytes != null && <div className='beatmapset-panel__stats-item'>{formatBytes(beatmapset.package.size_bytes)}</div>}
        </div>
      </div>
      <div className='beatmapset-panel__menu-container'><div className='beatmapset-panel__menu'>
        <a className='beatmapset-panel__menu-item' href={detailUrl} title='查看谱面'><span className='fas fa-info-circle' /></a>
        {beatmapset.source_url != null && <a className='beatmapset-panel__menu-item' href={beatmapset.source_url} rel='noopener noreferrer' target='_blank' title='来源页面'><span className='fas fa-external-link-alt' /></a>}
      </div></div>
    </div>
    <div className='beatmapset-panel__difficulties'>
      <DifficultyChoices charts={beatmapset.charts} restored={restored}>{difficulties}</DifficultyChoices>
    </div>
  </div>;
}
