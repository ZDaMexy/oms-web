// Copyright (c) ppy Pty Ltd <contact@ppy.sh>. Licensed under the GNU Affero General Public License v3.0.
// See the LICENCE file in the repository root for full licence text.

import { keymodeLabel } from 'oms/page';
import { Chart } from 'oms/types';
import * as React from 'react';
export default function Stats({chart}:{chart:Chart|null}) {
  const values:[string,string|number|null|undefined][]=[['键型',chart?.keymode == null ? null : keymodeLabel(chart.keymode)],['BPM',chart?.bpm],['物量',chart?.notes],['长度（秒）',chart?.length_seconds],['星数',chart?.star_rating]];
  return <div className='beatmapset-stats'><div className='beatmapset-stats__row beatmapset-stats__row--advanced'><table className='beatmap-stats-table'><tbody>
    {values.filter(([,value])=>value!=null).map(([label,value])=><tr className='beatmap-stats-table__row' key={label}><td className='beatmap-stats-table__label'>{label}</td><td className='beatmap-stats-table__value'>{value}</td></tr>)}
  </tbody></table></div></div>;
}
