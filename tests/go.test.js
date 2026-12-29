const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const http = require('node:http');
const https = require('node:https');
const net = require('node:net');

// Block all network access; the Supabase helper is replaced before loading /go.
let networkCalls = 0;
function blocked() {
  networkCalls++;
  throw new Error('Network access is disabled in tests');
}
globalThis.fetch = blocked;
http.request = blocked;
http.get = blocked;
https.request = blocked;
https.get = blocked;
net.connect = blocked;
net.createConnection = blocked;

const inserts = [];
let storeResult = { ok: true, status: 201 };
const sbPath = require.resolve('../api/_supabase');
require.cache[sbPath] = {
  id: sbPath,
  filename: sbPath,
  loaded: true,
  exports: {
    deviceClass: (ua) => /mobile/i.test(ua || '') ? 'mobile' : 'desktop',
    sbInsert: async (table, row) => {
      inserts.push({ table, row });
      return storeResult;
    },
  },
};
const go = require(path.join(__dirname, '..', 'api', 'go.js'));

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const EXPECTED = {
  fmda: 'https://t.datsk9.com/163898/8197?aff_sub5=SF_006OG000004lmDN',
  waystomeet: 'https://t.datsk9.com/163898/10091/0?po=6456&aff_sub5=SF_006OG000004lmDN',
  cozy: 'https://t.datsk9.com/163898/9700/0?po=6456&aff_sub5=SF_006OG000004lmDN',
  gfgpt: 'https://t.vlmai-5.com/163898/7477?aff_sub5=SF_006OG000004lmDN',
  cam: 'https://t.frtayb.com/163898/3664/0?target=videouploads&po=6533&aff_sub5=SF_006OG000004lmDN',
};

async function call(query, headers = {}) {
  const before = inserts.length;
  let status, location;
  const responseHeaders = {};
  const logs = [];
  const originalLog = console.log;
  console.log = (...args) => logs.push(args.join(' '));
  try {
    const req = { headers: { 'user-agent': 'test-agent', 'x-forwarded-for': '192.0.2.1', ...headers } };
    if (query !== undefined) req.query = query;
    await go(req, {
      setHeader(k, v) { responseHeaders[k.toLowerCase()] = v; },
      redirect(code, url) { status = code; location = url; },
    });
    await new Promise(setImmediate);
  } finally {
    console.log = originalLog;
  }
  assert.equal(status, 302);
  assert.equal(responseHeaders['cache-control'], 'no-store');
  assert.equal(inserts.length, before + 1);
  const inserted = inserts[inserts.length - 1];
  assert.equal(inserted.table, 'clicks');
  assert.equal(inserted.row.dest_url, location);
  return { url: new URL(location), location, row: inserted.row, logs };
}

function assertOffer(result, offer) {
  const expected = new URL(EXPECTED[offer]);
  assert.equal(result.url.origin + result.url.pathname, expected.origin + expected.pathname);
  for (const [k, v] of expected.searchParams) assert.equal(result.url.searchParams.get(k), v);
  assert.equal(result.row.src.split('|')[0], offer);
}

test.beforeEach(() => { storeResult = { ok: true, status: 201 }; });

for (const offer of Object.keys(EXPECTED)) {
  test('offer ' + offer + ' redirects and logs the click', async () => {
    const page = offer === 'gfgpt' ? 'ai-companions' : offer === 'cam' ? 'cam' : 'index';
    const r = await call({ o: offer, p: page, v: 'video123' });
    assertOffer(r, offer);
    assert.equal(r.row.src, offer + '|' + page + '|video123');
  });
}

for (const [name, query] of [
  ['missing', { p: 'index' }],
  ['empty', { o: '', p: 'index' }],
  ['unknown', { o: 'unknown', p: 'index' }],
  ['prototype key', { o: 'constructor', p: 'index' }],
  ['proto key', { o: '__proto__', p: 'index' }],
  ['no query', undefined],
]) {
  test(name + ' offer defaults to fmda', async () => {
    const r = await call(query);
    assertOffer(r, 'fmda');
    if (query === undefined) assert.equal(r.url.searchParams.get('aff_sub'), 'direct');
  });
}

test('sub-IDs include page, video and a unique click UUID', async () => {
  const a = await call({ o: 'fmda', p: 'compare-serious', v: 'abc_123' }, { 'x-vercel-ip-country': 'US' });
  const b = await call({ o: 'fmda', p: 'compare-serious', v: 'abc_123' });
  assert.equal(a.url.searchParams.get('aff_sub'), 'compare-serious');
  assert.equal(a.url.searchParams.get('aff_sub2'), 'abc_123');
  const id = a.url.searchParams.get('aff_sub3');
  assert.match(id, UUID);
  assert.equal(a.row.click_id, id);
  assert.notEqual(id, b.url.searchParams.get('aff_sub3'));
  assert.equal(a.row.country, 'US');

  const d = await call({ o: 'waystomeet' });
  assert.equal(d.url.searchParams.get('aff_sub'), 'direct');
  assert.equal(d.url.searchParams.get('aff_sub2'), 'web');
  assert.equal(d.row.src, 'waystomeet|direct|web');
});

test('sub-IDs are sanitized and explicit p takes precedence over legacy src', async () => {
  const r = await call({ o: ['fmda', 'cam'], p: ['bad page&x=1', 'other'], src: 'legacy', v: 'a'.repeat(100) });
  assertOffer(r, 'fmda');
  assert.equal(r.url.searchParams.get('aff_sub'), 'badpagex1');
  assert.equal(r.url.searchParams.get('aff_sub2'), 'a'.repeat(60));
});

for (const country of ['US', 'GB', 'UK', 'CA', 'AU', 'NZ', 'IE', 'ZA', 'us']) {
  test('fmda supports country ' + country, async () => {
    assertOffer(await call({ o: 'fmda', p: 'index' }, { 'x-vercel-ip-country': country }), 'fmda');
  });
}

test('unsupported countries fall back from fmda to waystomeet', async () => {
  for (const query of [
    { o: 'fmda', p: 'index' },
    { p: 'index' },
    { o: 'unknown', p: 'index' },
    { o: 'cam', p: 'index' },
    { o: 'gfgpt', p: 'index' },
  ]) {
    assertOffer(await call(query, { 'x-vercel-ip-country': 'BG' }), 'waystomeet');
  }
});

test('other offers are unaffected by unsupported fmda countries', async () => {
  for (const [o, p] of [['waystomeet', 'index'], ['cozy', 'index'], ['gfgpt', 'ai-companions'], ['cam', 'cam']]) {
    assertOffer(await call({ o, p }, { 'x-vercel-ip-country': 'DE' }), o);
  }
});

test('cam is allowed from cam.html referer', async () => {
  assertOffer(await call({ o: 'cam', p: 'landing' }, { referer: 'https://www.datesafelyguide.com/cam.html' }), 'cam');
  const social = await call({ o: 'cam', p: 'reddit' }, { referer: 'https://www.datesafelyguide.com/cam.html?src=reddit' });
  assert.equal(social.row.src, 'cam|reddit|web');
  assert.equal(social.url.searchParams.get('target'), 'posts');
  assert.equal(social.url.searchParams.get('aff_sub5'), 'SF_006OG000004lmDN');
  assertOffer(await call({ o: 'cam' }, { referer: 'https://www.datesafelyguide.com/cam.html' }), 'cam');
});

test('cam is allowed for explicit dedicated adult pages without a referer', async () => {
  for (const p of ['cam', 'fullvideo']) assertOffer(await call({ o: 'cam', p }), 'cam');
});

test('cam is blocked elsewhere', async () => {
  for (const [query, headers] of [
    [{ o: 'cam', p: 'index' }, {}],
    [{ o: 'cam', p: 'index' }, { referer: 'https://www.datesafelyguide.com/compare.html' }],
    [{ o: 'cam', p: 'index' }, { referer: 'https://www.datesafelyguide.com/notcam.html' }],
    [{ o: 'cam', p: 'index' }, { referer: 'not a url' }],
    [{ o: 'cam', p: 'compare-serious' }, { referer: 'https://www.datesafelyguide.com/' }],
  ]) {
    assertOffer(await call(query, headers), 'fmda');
  }
});

test('gfgpt is only allowed on ai-companions', async () => {
  assertOffer(await call({ o: 'gfgpt', p: 'ai-companions' }), 'gfgpt');
  for (const query of [{ o: 'gfgpt' }, { o: 'gfgpt', p: 'index' }, { o: 'gfgpt', p: 'compare-serious' }]) {
    assertOffer(await call(query), 'fmda');
  }
});

test('legacy src and ref links still work', async () => {
  const a = await call({ src: 'homepage' });
  assertOffer(a, 'fmda');
  assert.equal(a.url.searchParams.get('aff_sub'), 'homepage');
  assert.equal(a.row.src, 'fmda|homepage|web');

  const b = await call({ c: '1', src: 'compare-casual' });
  assertOffer(b, 'fmda');
  assert.equal(b.url.searchParams.get('aff_sub'), 'compare-casual');

  const c = await call({ src: 'nav', ref: 'newsletter' });
  assertOffer(c, 'fmda');
  assert.equal(c.url.searchParams.get('aff_sub'), 'nav_from-newsletter');
});

test('aff_sub5 is preserved for every offer and cannot be overridden', async () => {
  for (const o of Object.keys(EXPECTED)) {
    const p = o === 'gfgpt' ? 'ai-companions' : o === 'cam' ? 'cam' : 'index';
    const r = await call({ o, p, aff_sub5: 'attacker' });
    assert.deepEqual(r.url.searchParams.getAll('aff_sub5'), ['SF_006OG000004lmDN']);
  }
});

test('redirect still happens if click storage fails', async () => {
  storeResult = { ok: false, status: 500, error: 'mock failure' };
  const r = await call({ o: 'fmda', p: 'index' });
  assertOffer(r, 'fmda');
  assert.ok(r.logs.some(l => l.includes('CLICK_STORE_FAIL')));
});

test.after(() => {
  assert.equal(networkCalls, 0);
});
