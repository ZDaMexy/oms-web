import { useEffect, useState } from 'react';
import { Chart, Ruleset } from './types';

export function pageData<T>() {
  const element = (window.newBody ?? document.body).querySelector('#json-oms-page');
  if (element == null) throw new Error('缺少 OMS 页面数据。');
  return JSON.parse(element.textContent ?? '') as { page: string; data: T };
}
export function useQuery() {
  const [query, setQuery] = useState(new URLSearchParams((window.newUrl ?? location).search));
  useEffect(() => {
    const changed = () => setQuery(new URLSearchParams(location.search));
    // Turbo restores its entries with a new React tree. The outgoing tree must not fetch that URL too.
    const popped = (event: PopStateEvent) => { if (event.state?.turbo == null) changed(); };
    window.addEventListener('popstate', popped);
    window.addEventListener('oms:query', changed);
    return () => { window.removeEventListener('popstate', popped); window.removeEventListener('oms:query', changed); };
  }, []);
  const update = (changes: Record<string, string | null>, reset = true) => {
    const next = new URLSearchParams(location.search);
    const previous = next.toString();
    for (const [name, value] of Object.entries(changes)) {
      if (value == null) next.delete(name); else next.set(name, value);
    }
    if (reset && !('page' in changes)) next.set('page', '1');
    if (next.toString() === previous) return;
    history.pushState(history.state, '', `${location.pathname}?${next}${location.hash}`);
    window.dispatchEvent(new Event('oms:query'));
  };
  return [query, update] as const;
}
export function ruleset(query: URLSearchParams): Ruleset { return query.get('ruleset') === 'mania' ? 'mania' : 'bms'; }
export function chartUrl(md5: string, mode: Ruleset, extras: Record<string, string> = {}) {
  return '/beatmaps?' + new URLSearchParams({ ruleset: mode, md5, ...extras });
}
// The chart's score page and the difficulty table's page are independent.
export function difficultyTableUrl(query: URLSearchParams, md5?: string) {
  const params = new URLSearchParams();
  for (const key of ['table', 'level', 'initial', 'q', 'limit']) {
    const value = query.get(key);
    if (value != null) params.set(key, value);
  }
  const page = query.get(md5 == null ? 'table_page' : 'page');
  if (page != null && page !== '1') params.set(md5 == null ? 'page' : 'table_page', page);
  if (md5 != null) params.set('md5', md5);
  return '/ir?' + params;
}
export function catalogChartUrl(chart: Chart, mode: Ruleset, sid: number | null, downloadSource: string | null = null) {
  if (mode === 'mania') {
    if (sid == null || chart.bid == null) return null;
    return '/beatmaps?' + new URLSearchParams({ ruleset: mode, sid: String(sid), bid: String(chart.bid) });
  }
  if (chart.md5 == null) return null;
  const extras: Record<string, string> = {};
  if (chart.sha256 != null) extras.sha256 = chart.sha256;
  if (downloadSource != null) extras.download_source = downloadSource;
  return chartUrl(chart.md5, mode, extras);
}
// Some archives identify charts by title and MD5 without a separate difficulty name.
export function catalogChartLabels(charts: Chart[]) {
  const mixedTitles = charts.some(chart => chart.title !== charts[0].title);
  const mixedArtists = charts.some(chart => chart.artist !== charts[0].artist);
  const name = (chart: Chart) => chart.difficulty?.trim() || chart.title?.trim() || '难度名未知';
  const key = (chart: Chart) => JSON.stringify([name(chart), chart.keymode, chart.star_rating?.toFixed(2)]);
  const counts = new Map<string, number>();
  for (const chart of charts) {
    const id = key(chart);
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }

  return (chart: Chart) => {
    let difficulty = name(chart);
    const title = mixedTitles && chart.title?.trim();
    const showTitle = title && title !== difficulty;
    if ((counts.get(key(chart)) ?? 0) > 1) {
      if (chart.bid != null) difficulty += ` · #${chart.bid}`;
      else if (chart.md5 != null) difficulty += ` · MD5 ${chart.md5.slice(0, 8)}…`;
    }

    return {
      name: showTitle ? title : difficulty,
      note: [mixedArtists && chart.artist, showTitle && difficulty].filter(Boolean).join(' · '),
    };
  };
}

export function keymodeLabel(keymode: string | null) {
  return keymode == null ? '键型未知' : keymode.replace('mania_', '').replace('_', ' ').toUpperCase();
}
export function keys(mode: Ruleset) {
  return mode === 'bms' ? ['bms_5k', 'bms_7k', 'bms_9k', 'pms_9k', 'bms_14k'] : Array.from({ length: 18 }, (_, i) => `mania_${i + 1}k`);
}
export const sourceNames: Record<string, string> = { oms: 'OMS', beatoraja: 'beatoraja', lr2oraja: 'LR2oraja', lr2oraja_ed: 'Endless Dream', openlr2: 'OpenLR2', 'lr2ir.v3.lr2': 'LR2', 'lr2ir.v3.sbmp': '客户端待确认', 'lr2ir.v3.unknown': '客户端未标记', ginger: 'Ginger Rush', '616': '616', sayobot: 'Sayobot' };
export const lr2irClientNames: Record<string, string> = { 'lr2ir.v3.lr2': 'LR2', 'lr2ir.v3.sbmp': 'SBMP', 'lr2ir.v3.unknown': '未标记' };
