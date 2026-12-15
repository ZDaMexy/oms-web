// Software regression only: mocked browser and HTTP responses, no live accounts.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

function compile(fileName) {
  const source = fs.readFileSync(path.join(__dirname, '../resources/js', fileName), 'utf8');
  return ts.transpileModule(source, { fileName, compilerOptions: {
    module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.React,
  } }).outputText;
}
const compiled = compile('oms/api.ts');
const alice = { id: 7, username: 'Alice' };
const bob = { id: 8, username: 'Bob' };
const unauthorized = { error: { code: 'not_authenticated', message: '请先登录。' } };
const json = (status, body) => new Response(status === 204 ? null : JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const turn = () => new Promise(resolve => setImmediate(resolve));
function deferred() {
  let resolve;
  const promise = new Promise(complete => { resolve = complete; });
  return { promise, resolve };
}

function browser({ locks = true } = {}) {
  const steps = [];
  const calls = [];
  const failures = [];
  const assigned = [];
  const channels = [];
  const document = new EventTarget();
  const location = { origin: 'https://oms.test', assign: value => assigned.push(value) };
  const window = Object.assign(new EventTarget(), { location });
  let runningHook;
  let lockTail = Promise.resolve();
  class BroadcastChannel extends EventTarget {
    constructor(name) { super(); this.name = name; channels.push(this); }
    postMessage(value) { this.lastMessage = value; }
    receive() { this.dispatchEvent(new Event('message')); }
  }
  const react = {
    useState(initial) {
      const hook = runningHook;
      const index = hook.cursor++;
      const state = hook.slots[index] ??= { value: initial };
      return [state.value, value => { state.value = typeof value === 'function' ? value(state.value) : value; }];
    },
    useRef(initial) { return runningHook.slots[runningHook.cursor++] ??= { current: initial }; },
    useEffect(operation, dependencies) {
      const hook = runningHook;
      const index = hook.cursor++;
      const prior = hook.slots[index];
      if (prior != null && dependencies.every((value, i) => Object.is(value, prior.dependencies[i]))) return;
      hook.effects.push(() => {
        prior?.cleanup?.();
        hook.slots[index] = { dependencies, cleanup: operation() };
      });
    },
  };
  const module = { exports: {} };
  vm.runInNewContext(compiled, {
    module, exports: module.exports,
    require: name => { assert.equal(name, 'react'); return react; },
    window, document, location, BroadcastChannel,
    navigator: locks ? { locks: { request: (_name, operation) => {
      const pending = lockTail.then(operation);
      lockTail = pending.catch(() => undefined);
      return pending;
    } } } : {},
    Turbo: { cache: { clear() {} } },
    Event, Error, TypeError, URL, URLSearchParams, Headers, AbortController,
    fetch: async (url, init = {}) => {
      const call = { url: String(url), method: init.method ?? 'GET', headers: new Headers(init.headers), signal: init.signal, init };
      calls.push(call);
      const step = steps.shift();
      try {
        assert.ok(step, `Unexpected ${call.method} ${call.url}`);
        assert.equal(call.url, step.url);
        assert.equal(call.method, step.method);
      } catch (error) { failures.push(error); throw error; }
      return typeof step.response === 'function' ? step.response(call) : step.response;
    },
  }, { filename: 'oms/api.ts' });
  return {
    api: module.exports, calls, assigned, window, document, channels,
    expect(url, status, body, method = 'GET') { steps.push({ url, method, response: json(status, body) }); },
    pending(url, response, method = 'GET') { steps.push({ url, method, response }); },
    anonymous() { this.expect('/api/ir/v1/user/me', 401, { error: { code: 'no_session', message: '请先登录' } }); },
    finish() { assert.equal(steps.length, 0, 'Expected requests were not consumed'); assert.deepEqual(failures, []); },
    hook(operation) {
      const hook = {
        slots: [], cursor: 0, effects: [], output: undefined,
        render() {
          this.cursor = 0;
          this.effects = [];
          runningHook = this;
          try { this.output = operation(); } finally { runningHook = undefined; }
          for (const effect of this.effects) effect();
          return this.output;
        },
        dispose() { for (const slot of this.slots) slot?.cleanup?.(); },
      };
      return hook;
    },
  };
}

async function anonymousNavigationAndFocus(locks) {
  const b = browser({ locks });
  b.anonymous();
  await Promise.all([b.api.session.ensure(), b.api.session.ensure()]);
  for (let i = 0; i < 5; i++) await b.api.session.ensure();
  assert.equal(b.calls.length, 1, 'A confirmed guest has no session to rotate');
  assert.equal(b.api.session.user, null);
  b.anonymous();
  b.window.dispatchEvent(new Event('focus'));
  await b.api.session.ensure();
  assert.equal(b.calls.length, 2, 'Focus must force a fresh identity check');
  b.anonymous();
  b.channels[0].receive();
  await turn();
  await b.api.session.ensure();
  assert.equal(b.calls.length, 3, 'Cross-tab changes must invalidate an anonymous confirmation');
  b.finish();
}

async function loginLogoutAndFailure() {
  const b = browser();
  b.expect('/api/ir/v1/auth/login', 200, { user: alice }, 'POST');
  await b.api.session.login('login', 'Alice', 'software-test-password');
  await b.api.session.ensure();
  assert.equal(b.api.session.user.id, alice.id);
  assert.equal(b.calls.length, 1, 'Successful login already confirms identity');
  b.expect('/api/ir/v1/auth/logout', 204, null, 'POST');
  await b.api.session.logout();
  await b.api.session.ensure();
  assert.equal(b.calls.length, 2, 'Successful logout already confirms anonymity');
  assert.equal(b.api.session.user, null);
  b.pending('/api/ir/v1/user/me', () => { throw new Error('network unavailable'); });
  await b.api.session.refresh();
  assert.match(b.api.session.error, /network unavailable/);
  b.expect('/api/ir/v1/user/me', 200, { user: bob });
  await b.api.session.ensure();
  assert.equal(b.api.session.user.id, bob.id);
  assert.equal(b.api.session.error, null, 'Failed reads must not suppress later retries');
  b.finish();
}

async function crossTabDiscardsOldIdentity(oldResponse) {
  const b = browser();
  const old = deferred();
  b.pending('/api/ir/v1/user/me', () => old.promise);
  b.expect('/api/ir/v1/user/me', 200, { user: bob });
  const observed = [];
  b.document.addEventListener('oms:session', () => observed.push(b.api.session.user?.id ?? null));
  const reading = b.api.session.ensure();
  await turn();
  b.channels[0].receive();
  assert.equal(b.api.session.user, null);
  assert.equal(b.calls.length, 1, 'Replacement waits for the old read');
  old.resolve(oldResponse);
  await reading;
  await turn();
  await b.api.session.ensure();
  assert.equal(b.api.session.user.id, bob.id);
  assert.ok(!observed.includes(alice.id), 'A stale identity must never be restored');
  assert.equal(b.calls.length, 2, 'A stale 401 must not rotate another session');
  b.finish();
}

async function failedRenewal() {
  const b = browser();
  b.expect('/api/ir/v1/user/me', 200, { user: alice });
  await b.api.session.ensure();
  b.expect('/api/ir/v1/user/me', 401, unauthorized);
  b.expect('/api/ir/v1/auth/refresh', 401, unauthorized, 'POST');
  await b.api.session.refresh();
  await b.api.session.ensure();
  assert.equal(b.api.session.user, null);
  assert.equal(b.api.session.error, null);
  b.expect('/api/ir/v1/user/me', 401, unauthorized);
  b.expect('/api/ir/v1/auth/refresh', 503, { error: { code: 'busy', message: 'Retry later' } }, 'POST');
  await b.api.session.refresh();
  assert.equal(b.api.session.error, 'Retry later');
  b.anonymous();
  await b.api.session.ensure();
  assert.equal(b.api.session.error, null);
  b.finish();
}

async function expiredCookieAndActorProtection() {
  const b = browser();
  b.expect('/private', 401, unauthorized);
  b.expect('/api/ir/v1/user/me', 401, unauthorized);
  b.expect('/api/ir/v1/auth/refresh', 200, {}, 'POST');
  b.expect('/api/ir/v1/user/me', 200, { user: alice });
  b.expect('/private', 200, { value: 'current-owner' });
  assert.equal((await b.api.request('/private')).value, 'current-owner');
  b.expect('/write', 401, unauthorized, 'POST');
  b.expect('/api/ir/v1/user/me', 200, { user: bob });
  await assert.rejects(b.api.ownedWrite('/write', { body: 'draft' }, alice.id), /原账号已退出/);
  assert.equal(b.calls.filter(call => call.url === '/write').length, 1, 'Changed owners must not replay a write');
  assert.equal(b.calls.find(call => call.url === '/write').headers.get('X-OMS-Actor'), String(alice.id));
  b.finish();
}

async function sameActorCanRetry() {
  const b = browser();
  b.expect('/api/ir/v1/user/me', 200, { user: alice });
  await b.api.session.ensure();
  b.expect('/write', 401, unauthorized, 'POST');
  b.expect('/api/ir/v1/user/me', 401, unauthorized);
  b.expect('/api/ir/v1/auth/refresh', 200, {}, 'POST');
  b.expect('/api/ir/v1/user/me', 200, { user: alice });
  b.expect('/write', 200, { saved: true }, 'POST');
  assert.equal((await b.api.ownedWrite('/write', { body: 'draft' }, alice.id)).saved, true);
  assert.ok(b.calls.filter(call => call.url === '/write').every(call => call.headers.get('X-OMS-Actor') === String(alice.id)));
  b.finish();
}

async function publicReadsSurviveIdentityChanges() {
  const b = browser();
  const response = deferred();
  b.pending('/public', () => response.promise);
  const hook = b.hook(() => b.api.useApi('/public', undefined, 'public'));
  hook.render();
  const signal = b.calls[0].signal;
  b.api.session.change(alice);
  hook.render();
  assert.equal(b.calls.length, 1);
  assert.equal(signal.aborted, false, 'Public reads must not be cancelled by identity changes');
  response.resolve(json(200, { value: 'public-data' }));
  await turn();
  hook.render();
  assert.equal(hook.output.data.value, 'public-data');
  b.api.session.change(null);
  hook.render();
  assert.equal(hook.output.data.value, 'public-data');
  assert.equal(b.calls.length, 1);
  hook.dispose();
  b.finish();
}

function communityRetry() {
  const replies = { limit: 20, page: 2 };
  const form = { document: new EventTarget(), window: new EventTarget(), exports: {}, require: () => ({ pageData: () => ({ data: { replies } }) }), crypto, URLSearchParams };
  vm.runInNewContext(compile('oms/forms.ts'), form);
  const post = { title: ' 反馈 ', category: 'help', body: '第一行\n第二行' };
  const sent = form.submissionFor(post);
  post.body += '!';
  assert.notEqual(form.submissionFor(post, sent).submission_id, sent.submission_id);
  post.body = '第一行\n第二行 ';
  assert.equal(form.submissionFor(post, sent), sent);
  for (const change of [{ title: '新标题' }, { category: 'discussion' }])
    assert.notEqual(form.submissionFor({ ...post, ...change }, sent).submission_id, sent.submission_id);
  const reply = form.submissionFor({ body: post.body });
  assert.deepEqual(JSON.parse(JSON.stringify(reply)), { body: sent.body, submission_id: reply.submission_id });
  assert.equal(form.submissionFor({ body: sent.body }, reply), reply);
  assert.notEqual(form.submissionFor(post).submission_id, sent.submission_id);
  const receipt = { reply: { id: 93, post_id: 7 } };
  const created = position => form.communityLocation({ ...receipt, position }, 'reply', '7');
  assert.equal(form.communityLocation({ post: { id: 7 } }, 'post'), '/community/7');
  assert.equal(form.communityLocation({ post: { id: 7 } }, 'post-edit', '3'), undefined);
  assert.equal(created(20), '/community/7#reply-93');
  assert.equal(created(21), '/community/7?page=2#reply-93');
  for (const position of [null, undefined, 0, -1, 1.5, '2']) assert.equal(created(position), undefined);
  assert.equal(form.communityLocation(receipt, 'reply-edit', '92'), undefined);
  assert.equal(form.communityLocation(receipt, 'reply-edit', '93'), '/community/7?page=2#reply-93');
  replies.limit = 3;
  assert.equal(created(22), '/community/7?page=8&limit=3#reply-93');
  assert.equal(form.communityLocation(receipt, 'reply-edit', '93'), '/community/7?page=2&limit=3#reply-93');
}

function catalogDifficultyLinks() {
  const react = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  const page = {};
  const panel = {};
  const modules = { react: { ...react, useLayoutEffect: react.useEffect }, 'oms/page': page, './page': page, 'oms/components': {},
    'utils/css': { urlPresence: () => undefined }, 'utils/html': {} };
  const context = { URLSearchParams, require: name => modules[name] };
  vm.runInNewContext(compile('oms/page.ts'), { ...context, exports: page });
  vm.runInNewContext(compile('oms/components.tsx'), { ...context, exports: modules['oms/components'] });
  vm.runInNewContext(compile('beatmapset-panel/index.tsx'), { ...context, exports: panel });
  const table = new URLSearchParams('table=normal2&level=&initial=S&q=a&limit=7&page=5');
  const board = new URL(page.difficultyTableUrl(table, 'a'.repeat(32)), 'https://example.test').searchParams;
  assert.equal(board.get('table_page'), '5');
  assert.equal(board.has('page'), false);
  board.set('page', '2');
  board.set('sources', 'oms');
  assert.equal(page.difficultyTableUrl(board), '/ir?' + table);
  const render = (beatmapset, restored) => renderToStaticMarkup(react.createElement(panel.default, { beatmapset, restored }));
  const mania = render({ kind: 'mania-set', sid: 81, source: 'sayobot', detail_url: '/set', charts: [{ bid: 25 }, { bid: 27 }] });
  for (const bid of [25, 27]) {
    assert.ok(mania.includes(`href="/beatmaps?ruleset=mania&amp;sid=81&amp;bid=${bid}"`), 'Each difficulty must select its own bid');
  }
  const filtered = render({ kind: 'mania-set', sid: 2570112, source: 'sayobot', detail_url: '/beatmaps/?ruleset=mania&sid=2570112',
    charts: [5719425, 5719426].map(bid => ({ bid, keymode: 'mania_7k' })) });
  assert.equal(filtered.match(/href="\/beatmaps\?ruleset=mania&amp;sid=2570112&amp;bid=5719425"/g)?.length, 5,
    'Cover, title, artist and info must open the first matching difficulty, not the first chart in the unfiltered set');
  assert.ok(filtered.includes('href="/beatmaps?ruleset=mania&amp;sid=2570112&amp;bid=5719426"'));
  const md5 = 'a'.repeat(32);
  const sha256 = 'b'.repeat(64);
  const bms = render({ kind: 'bms-package', source: 'ginger', detail_url: '/set', charts: [{ md5, sha256 }] });
  const unnamed = [
    { md5, sha256, keymode: 'bms_7k', title: 'Song [HYPER]', difficulty: '' },
    { md5: 'c'.repeat(32), keymode: 'bms_7k', title: 'Song [NORMAL]', difficulty: null },
    { md5: 'd'.repeat(32), keymode: 'bms_7k', title: 'Song [NORMAL]', difficulty: '  ' },
    { md5: 'e'.repeat(32), keymode: 'bms_5k', title: 'Song [NORMAL]', difficulty: '' },
    { md5: 'f'.repeat(32), keymode: 'bms_7k', title: 'Song', difficulty: 'ANOTHER' },
  ];
  const named = render({ kind: 'bms-package', source: 'ginger', detail_url: '/set', charts: unnamed });
  assert.ok(named.includes('>Song [HYPER]<'), 'Empty difficulty should use the actual title');
  assert.ok(named.includes('>Song [NORMAL]<'), 'Different key modes need no extra identifier');
  for (const prefix of ['cccccccc', 'dddddddd']) assert.ok(named.includes('Song [NORMAL] · MD5 ' + prefix));
  assert.ok(named.includes('>ANOTHER<'), 'Use the explicit difficulty if available');
  assert.equal(named.match(/Song \[NORMAL\]/g).length, 3, 'A hash distinguishes names without repeating the same title');
  const pack = { kind: 'bms-package', source: 'ginger', charts: [...unnamed,
    { md5: '312a0bee' + '0'.repeat(24), title: 'Song [Grand Finale]', difficulty: 'final.bme', artist: 'xi / obj morio', keymode: 'bms_7k' }] };
  for (const text of ['Grand Finale', 'MORIO 7K', 'final.bme', '312A0BEE']) {
    const found = render(pack, { text, scroll: 0 });
    assert.match(found, /Song \[Grand Finale\].*xi \/ obj morio · final.bme/);
    assert.doesNotMatch(found, /Song \[NORMAL\]/);
  }
  assert.match(render(pack, { text: '3', scroll: 0 }), /谱包内没有匹配的难度/);
  const repeated = render({ kind: 'mania-set', sid: 81, source: 'sayobot', detail_url: '/set',
    charts: [25, 27].map(bid => ({ bid, title: 'Song', keymode: 'mania_4k', difficulty: 'Hard' })) });
  for (const bid of [25, 27]) assert.ok(repeated.includes('Hard · #' + bid));
  assert.ok(bms.includes(`href="/beatmaps?ruleset=bms&amp;md5=${md5}&amp;sha256=${sha256}"`));
  assert.equal(page.catalogChartUrl({ md5 }, 'bms', null), '/beatmaps?ruleset=bms&md5=' + md5);
  assert.equal(page.catalogChartUrl({ md5, sha256 }, 'bms', null, 'ginger'),
    `/beatmaps?ruleset=bms&md5=${md5}&sha256=${sha256}&download_source=ginger`);
  assert.equal(page.catalogChartUrl({ md5 }, 'bms', null, '616'), `/beatmaps?ruleset=bms&md5=${md5}&download_source=616`);
  assert.equal(page.catalogChartUrl({ bid: 25 }, 'mania', 81, 'ginger'), '/beatmaps?ruleset=mania&sid=81&bid=25');
  assert.equal(page.catalogChartUrl({}, 'bms', null), null);
  assert.equal(page.catalogChartUrl({ bid: 25 }, 'mania', null), null);

  const stats = {};
  vm.runInNewContext(compile('beatmapsets-show/stats.tsx'), { ...context, exports: stats });
  const empty = { bpm: 0, notes: 0 };
  assert.equal(stats.chartStats(empty, 'bms').length, 0, 'A pair of BMS placeholders must not create an empty stats panel');
  const renderStats = (chart, ruleset) => renderToStaticMarkup(react.createElement(stats.default, { rows: stats.chartStats(chart, ruleset) }));
  const pms = renderStats({ ...empty, keymode: 'pms_9k' }, 'bms');
  assert.match(pms, /PMS 9K/);
  assert.doesNotMatch(pms, /BPM|物量/);
  const tempoOnly = renderStats({ keymode: 'bms_7k', bpm: 182, notes: 0 }, 'bms');
  assert.match(tempoOnly, /BPM.*182/);
  assert.doesNotMatch(tempoOnly, /物量/);
  const notesOnly = renderStats({ bpm: 0, notes: 1062 }, 'bms');
  assert.match(notesOnly, /物量.*1062/);
  assert.doesNotMatch(notesOnly, /BPM/);
  const measured = renderStats({ bpm: 141, notes: 1062 }, 'bms');
  assert.match(measured, /BPM.*141.*物量.*1062/);
  assert.match(renderStats({ notes: 0, star_rating: 0 }, 'mania'), /物量.*0.*星数.*0/);

  const header = {};
  modules['beatmaps/search-filter'] = {};
  modules['utils/css'].classWithModifiers = name => name;
  modules['components/big-button'] = { default: ({ disabled, href, text }) =>
    react.createElement('button', { disabled }, disabled ? 'no download' : href, text.bottom) };
  modules['components/click-to-copy'] = { default: ({ value }) => value };
  modules['oms/api'] = browser().api;
  modules['./stats'] = stats;
  vm.runInNewContext(compile('beatmaps/search-filter.tsx'), { ...context, exports: modules['beatmaps/search-filter'] });
  vm.runInNewContext(compile('beatmapsets-show/header.tsx'), { ...context, URL, location: { origin: 'https://example.test' }, exports: header });
  const chart = { md5, sha256, title: 'Song', keymode: 'bms_7k' };
  const ginger = { source: 'ginger', charts: [chart], chart, eligible: true, package: { download_url: 'https://gingerrush.com/song.zip' } };
  const detail = { ruleset: 'bms', chart, recommended_source: 'ginger', candidates: [ginger],
    source_status: [{ source: 'ginger', status: 'ok' }, { source: '616', status: 'failed' }] };
  const show = selectedSource => renderToStaticMarkup(react.createElement(header.default, { detail, selectedSource, md5, sha256, onRefresh: () => {} }));
  const failed = show('616');
  assert.match(failed, /aria-pressed="true"[^>]*>616<\/button>/);
  assert.match(failed, /no download/);
  assert.match(failed, /616 暂时无法访问/);
  assert.match(failed, /重试/);
  assert.doesNotMatch(failed, /song\.zip/);
  assert.match(show('__proto__'), /指定的下载来源不可用/);
  assert.doesNotMatch(show('__proto__'), /song\.zip|\/download|__proto__/);
  assert.match(show('ginger'), /gingerrush\.com\/song\.zip/);
  assert.ok(show('ginger').includes(`https://example.test/beatmaps?ruleset=bms&amp;md5=${md5}&amp;sha256=${sha256}&amp;download_source=ginger`));
  assert.doesNotMatch(show(null), /download_source/);
  assert.match(show(null), /catalog\/bms\/.+\/download/);
  assert.match(show(null), /<details>.*来源状态.*重试.*<\/details>/);
  assert.equal(failed.match(/重试/g).length, 1);
  detail.source_status[1].status = 'not-found';
  assert.match(show('616'), /616 未收录/);
  assert.doesNotMatch(show('616'), /重试/);
  ginger.eligible = false;
  ginger.reason = 'sha256-conflict';
  detail.recommended_source = null;
  assert.match(show(null), /SHA-256 不符/);
  assert.match(show(null), /no download/);
  assert.doesNotMatch(show(null), /重试/);
}

function chartBoardIdentity() {
  const react = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  const md5 = 'a'.repeat(32);
  const group = { id: 'b'.repeat(64), label: '4K' };
  const chart = { ruleset: 'mania', chart: { md5, title: 'Four Keys' }, groups: [group] };
  const board = { ...chart, group, page: 1, limit: 20, total: 1, items: [{ rank: 1 }] };
  const ignore = () => null;
  const page = {};
  vm.runInNewContext(compile('oms/page.ts'), { URLSearchParams, require: () => react, exports: page });
  const details = compile('beatmapsets-show/main.tsx');
  const scores = compile('beatmapsets-show/scoreboard/main.tsx');

  function show({ info = chart, data = board, query = '', server = false } = {}) {
    const requests = [];
    const modules = {
      react,
      'components/header-v4': { default: ignore },
      'oms/api': { useApi(path, initial) {
        if (path == null || initial != null) return { data: initial };
        requests.push(path);
        if (path === '/api/ir/v2/charts/' + md5) return { data: info };
        if (path.startsWith('/api/ir/v1/multisource/scores/chart/' + md5 + '?')) return { data };
        if (path.startsWith('/api/ir/v1/scores/chart/' + md5 + '?')) return { data };
        throw new Error('Unexpected request ' + path);
      } },
      'oms/components': {
        Paginator: ignore, Sources: ignore,
        Status: ({ error, ready }) => error ?? (ready ? null : 'loading'),
      },
      'oms/page': {
        ruleset: page.ruleset,
        useQuery: () => [new URLSearchParams(query), ignore],
        pageData: () => ({ data: { context: { ruleset: server ? 'bms' : 'mania', md5, ir_only: server }, chart: server ? info : undefined } }),
      },
      './header': { default: ignore, IrHeader: ({ detail }) => detail.chart.title },
      './info': { default: ignore, IrInfo: ignore },
      './table': { default: () => 'score rows', ScoreHighlights: () => 'score highlights' },
      './scoreboard/main': {},
    };
    const context = { URLSearchParams, location: { pathname: '/beatmaps', search: '' }, require: name => modules[name] };
    vm.runInNewContext(scores, { ...context, exports: modules['./scoreboard/main'] });
    const main = {};
    vm.runInNewContext(details, { ...context, exports: main });
    const html = renderToStaticMarkup(react.createElement(main.default));
    return { requests, html };
  }

  const conflict = show({ info: { ...chart, ruleset: 'bms' }, data: { ...board, ruleset: 'bms' } });
  assert.doesNotMatch(conflict.html, /score rows|score highlights|总分排名/);
  assert.match(conflict.html, /不符/);
  assert.equal(conflict.requests.length, 1);
  const normal = show();
  assert.match(normal.html, /Four Keys.*总分排名.*score rows/);
  assert.equal(normal.requests.length, 2);
  const seeded = show({ server: true });
  assert.match(seeded.html, /Four Keys.*score rows/);
  assert.deepEqual(seeded.requests, normal.requests.slice(1), 'Use the public chart that is already in the page');
  for (const invalid of [{ ruleset: 'bms' }, { chart: { md5: 'd'.repeat(32) } }, { group: { id: 'e'.repeat(64) } }]) {
    const response = show({ data: { ...board, ...invalid } });
    assert.doesNotMatch(response.html, /score rows|score highlights|总分排名/);
    assert.match(response.html, /不符/);
  }
  for (const missing of [{ info: { ...chart, groups: [] } }, { query: 'group=' + 'f'.repeat(64) }]) {
    const result = show(missing);
    assert.equal(result.requests.length, 1);
    assert.doesNotMatch(result.html, /score rows|loading/);
    assert.match(result.html, /计分条件/);
  }

  const hidden = show({ query: 'sources=' });
  assert.match(hidden.html, /选择 OMS/);
  assert.doesNotMatch(hidden.html, /score rows|loading/);
  assert.equal(hidden.requests.length, 1);

  const bms = { ...chart, ruleset: 'bms' };
  const reference = { ...bms, mode: 'reference', conditions: [group], page: 1, limit: 20, total: 1, items: [{ rank: 1 }] };
  const comparable = { ...reference, mode: 'comparable' };
  const fromIr = (query, data = reference) => show({ server: true, info: bms, query, data });
  const wrongMode = fromIr('ruleset=mania');
  assert.match(wrongMode.html, /不符/);
  assert.equal(wrongMode.requests.length, 0);
  const noSource = fromIr('sources=', { ...reference, total: 0, items: [], conditions: [] });
  assert.match(noSource.requests[0], /sources=$/);
  assert.match(noSource.html, /选择客户端后查看成绩/);
  const picker = fromIr('mode=comparable');
  assert.equal(picker.requests.length, 1);
  assert.match(picker.requests[0], /mode=reference&limit=1/);
  assert.doesNotMatch(picker.html, /score rows|score highlights|loading/);
  assert.match(picker.html, /选择一种条件/);
  const choice = 'mode=comparable&condition=' + group.id;
  assert.match(fromIr(choice, comparable).html, /EX SCORE 排名.*score rows/);
  const removed = fromIr('mode=comparable&condition=gone', { ...comparable, total: 0, items: [] });
  assert.match(removed.html, /比较条件不可用/);
  assert.doesNotMatch(removed.html, /EX SCORE 排名|score highlights|loading/);
  const wrongBoard = fromIr(choice);
  assert.match(wrongBoard.html, /不符/);
  assert.doesNotMatch(wrongBoard.html, /score rows|score highlights/);
}

async function retryFailedSearch() {
  const b = browser();
  const original = '/catalog/search?source=616&page=2&cursor=40&q=day';
  let endpoint = original;
  const hook = b.hook(() => b.api.useApi(endpoint, undefined, 'public'));
  b.expect(original, 502, { error: { code: 'catalog_source_failed', message: '616 offline' } });
  hook.render();
  await turn();
  assert.equal(hook.render().error, '616 offline');
  assert.equal(b.calls.length, 1, 'Rendering the error must not retry');
  const late = deferred();
  b.pending(original, () => late.promise);
  hook.output.retry();
  assert.equal(hook.render().error, undefined);
  assert.equal(hook.output.retry, undefined);
  assert.equal(b.calls.length, 2, 'One manual retry must use the original query');
  endpoint = '/catalog/search?source=ginger&page=1&q=day';
  b.expect(endpoint, 200, { total: 2 });
  hook.render();
  assert.equal(b.calls[1].signal.aborted, true);
  await turn();
  late.resolve(json(200, { total: 30 }));
  await turn();
  assert.equal(hook.render().data.total, 2, 'A late retry must not replace the selected source');
  assert.equal(hook.output.retry, undefined);
  b.expect(endpoint, 200, { total: 3 });
  hook.output.refresh();
  assert.equal(hook.render().refresh, undefined);
  await turn();
  assert.equal(hook.render().data.total, 3);
  assert.equal(b.calls.length, 4, 'Only the explicit refresh may reread the selected source');
  hook.dispose();
  b.finish();
}

async function accountReadsDiscardLateResponses() {
  const b = browser();
  const old = deferred();
  b.pending('/account-bound', () => old.promise);
  b.expect('/account-bound', 200, { value: 'new-owner' });
  const hook = b.hook(() => b.api.useApi('/account-bound'));
  hook.render();
  const oldSignal = b.calls[0].signal;
  b.api.session.change(bob);
  hook.render();
  assert.equal(oldSignal.aborted, true);
  await turn();
  old.resolve(json(200, { value: 'old-owner' }));
  await turn();
  hook.render();
  assert.equal(hook.output.data.value, 'new-owner');
  assert.equal(b.calls.length, 2);
  hook.dispose();
  b.finish();
}

async function publicSsrAndScopeChanges() {
  const b = browser();
  let endpoint = '/table?page=1';
  const hook = b.hook(() => b.api.useApi(endpoint, { value: 'ssr' }, 'public'));
  hook.render();
  b.api.session.change(alice);
  hook.render();
  assert.equal(b.calls.length, 0, 'Public SSR data must survive initial identity confirmation');
  b.expect('/table?page=2', 200, { value: 'second-page' });
  endpoint = '/table?page=2';
  hook.render();
  await turn();
  hook.render();
  assert.equal(hook.output.data.value, 'second-page');
  hook.dispose();
  b.finish();
}

async function singleDownloadResolution() {
  const file = 'shared/folder/%5Bsummer%5D%20%E5%A4%8F%23%25.7z';
  const original = 'https://pixeldrain.net/api/filesystem/' + file;
  const viewer = 'https://pixeldrain.net/d/' + file;
  const ginger = browser();
  ginger.expect('/download?resolve=1', 200, { url: original });
  await ginger.api.downloadBms('/download', new AbortController().signal);
  assert.deepEqual(ginger.assigned, [viewer], 'A filesystem download needs the provider’s public file page');
  assert.equal(ginger.api.bmsDownloadTarget(original).href, viewer);
  assert.equal(ginger.api.bmsDownloadTarget(viewer).href, viewer);
  assert.equal(ginger.api.bmsDownloadTarget('https://gingerrush.com/api/filesystem/' + file).href, 'https://gingerrush.com/api/filesystem/' + file);
  assert.equal(ginger.api.bmsDownloadTarget('https://pixeldrain.net/api/filesystem-archive/' + file).pathname, '/api/filesystem-archive/' + file);
  assert.equal(ginger.calls.length, 1);
  ginger.finish();
  for (const host of ['gingerrush.com', 'pixeldrain.net', 'bms.alvorna.com']) {
    const b = browser();
    const url = `https://${host}/package.zip?download=1`;
    b.expect('/api/ir/v1/catalog/bms/chart/download?sha256=hash&resolve=1', 200, { url });
    await b.api.downloadBms('/api/ir/v1/catalog/bms/chart/download?sha256=hash', new AbortController().signal);
    assert.deepEqual(b.assigned, [url]);
    assert.equal(b.calls.length, 1, 'Download resolution must not probe identity or call the redirect twice');
    assert.equal(b.calls[0].headers.get('Accept'), 'application/json');
    b.finish();
  }
  for (const url of [null, 123, '', '/relative.zip', 'http://gingerrush.com/package.zip', 'https://unapproved.test/file', 'https://user:password@gingerrush.com/file', 'https://gingerrush.com:444/file', 'https://gingerrush.com/file#fragment', 'https://gingerrush.com/white space']) {
    const b = browser();
    b.expect('/download?resolve=1', 200, { url });
    await assert.rejects(b.api.downloadBms('/download', new AbortController().signal), /服务没有返回可用的谱包地址/);
    assert.equal(b.api.bmsDownloadTarget(url), null);
    assert.deepEqual(b.assigned, []);
    b.finish();
  }
  const missing = browser();
  missing.expect('/download?resolve=1', 200, null);
  await assert.rejects(missing.api.downloadBms('/download', new AbortController().signal), /服务没有返回可用的谱包地址/);
  missing.finish();
  const failed = browser();
  failed.expect('/download?resolve=1', 503, { error: { code: 'source_unavailable', message: '原站无法连接。' } });
  await assert.rejects(failed.api.downloadBms('/download', new AbortController().signal), /原站无法连接/);
  assert.deepEqual(failed.assigned, []);
  failed.finish();
  const cancelled = browser();
  cancelled.expect('/download?resolve=1', 200, { url: 'https://gingerrush.com/package.zip' });
  const controller = new AbortController();
  const download = cancelled.api.downloadBms('/download', controller.signal);
  controller.abort();
  await assert.rejects(download, error => error.name === 'AbortError');
  assert.deepEqual(cancelled.assigned, [], 'Late resolution must not start a cancelled download');
  cancelled.finish();
}

(async () => {
  communityRetry();
  catalogDifficultyLinks();
  chartBoardIdentity();
  await anonymousNavigationAndFocus(true);
  await anonymousNavigationAndFocus(false);
  await loginLogoutAndFailure();
  await crossTabDiscardsOldIdentity(json(200, { user: alice }));
  await crossTabDiscardsOldIdentity(json(401, unauthorized));
  await failedRenewal();
  await expiredCookieAndActorProtection();
  await sameActorCanRetry();
  await publicReadsSurviveIdentityChanges();
  await retryFailedSearch();
  await accountReadsDiscardLateResponses();
  await publicSsrAndScopeChanges();
  await singleDownloadResolution();
  console.log('Browser regressions passed (community retry, catalog links, board identity and conditions, mocked session, request lifecycle, download resolution).');
})().catch(error => { console.error(error); process.exitCode = 1; });
