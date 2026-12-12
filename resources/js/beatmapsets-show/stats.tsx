// Copyright (c) ppy Pty Ltd <contact@ppy.sh>. Licensed under the GNU Affero General Public License v3.0.
// See the LICENCE file in the repository root for full licence text.

import { keymodeLabel } from 'oms/page';
import { Chart, Ruleset } from 'oms/types';
import * as React from 'react';

type Stat = [string, string | number];

export function chartStats(chart: Chart | null | undefined, ruleset: Ruleset) {
  const rows: Stat[] = [];
  if (chart == null) return rows;
  if (chart.keymode != null) rows.push(['键型', keymodeLabel(chart.keymode)]);
  // Ginger Rush can supply a real tempo alongside a zero placeholder for notes.
  if (chart.bpm != null && (ruleset !== 'bms' || chart.bpm !== 0)) rows.push(['BPM', chart.bpm]);
  if (chart.notes != null && (ruleset !== 'bms' || chart.notes !== 0)) rows.push(['物量', chart.notes]);
  if (chart.length_seconds != null) rows.push(['长度（秒）', chart.length_seconds]);
  if (chart.star_rating != null) rows.push(['星数', chart.star_rating]);
  return rows;
}

export default function Stats({ rows }: { rows: Stat[] }) {
  return <div className='beatmapset-stats'><div className='beatmapset-stats__row beatmapset-stats__row--advanced'><table className='beatmap-stats-table'><tbody>
    {rows.map(([label,value])=><tr className='beatmap-stats-table__row' key={label}><td className='beatmap-stats-table__label'>{label}</td><td className='beatmap-stats-table__value'>{value}</td></tr>)}
  </tbody></table></div></div>;
}
