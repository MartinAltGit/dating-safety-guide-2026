// Click-tracking redirect with per-offer routing, per-page / per-video sub-IDs,
// and Supabase persistence.
//
// URL: /go?o=<offer>&p=<page-slug>&v=<video-id-or-empty>
//   o  fmda | waystomeet | cozy | gfgpt | cam   (unknown or missing -> fmda)
//   p  page slug, sent upstream as aff_sub (default "direct")
//   v  video id, sent upstream as aff_sub2 (default "web")
//   Legacy links (/go?src=..., /go?c=1&src=...) still work: src is used as the
//   page slug when p is absent, and a legacy "ref" is folded in as before.
//
// Rules:
//   - cam is only served when the request comes from cam.html (Referer path),
//     or when p explicitly identifies an adult page (cam or fullvideo).
//     Any other o=cam request falls back to fmda.
//   - gfgpt is only served for p=ai-companions; otherwise fmda.
//   - fmda (including fallbacks) outside the FMDA geos is sent to waystomeet,
//     using Vercel's x-vercel-ip-country header. No header -> fmda.
//   - aff_sub5 is kept as configured on each offer URL.
//   - aff_sub3 carries our per-click UUID so CrakRevenue postbacks can still be
//     joined to the Supabase clicks row (aff_sub used to carry that UUID).
//   - One append-only row per click in Supabase "clicks" (fire-and-forget).
//     The table has no offer/page/video columns, so they are encoded in the
//     existing "src" column as "<offer>|<page>|<video>"; dest_url has the final URL.
const { randomUUID } = require('crypto');
const { deviceClass, sbInsert } = require('./_supabase');

const OFFERS = {
  fmda: 'https://t.datsk9.com/163898/8197?aff_sub5=SF_006OG000004lmDN',
  waystomeet: 'https://t.datsk9.com/163898/10091/0?po=6456&aff_sub5=SF_006OG000004lmDN',
  cozy: 'https://t.datsk9.com/163898/9700/0?po=6456&aff_sub5=SF_006OG000004lmDN',
  gfgpt: 'https://t.vlmai-5.com/163898/7477?aff_sub5=SF_006OG000004lmDN',
  cam: 'https://t.frtayb.com/163898/3664/0?target=videouploads&po=6533&aff_sub5=SF_006OG000004lmDN',
};
const CAM_POSTS = 'https://t.frtayb.com/163898/3664/0?target=posts&po=6533&aff_sub5=SF_006OG000004lmDN';
const FMDA_GEOS = new Set(['US', 'GB', 'UK', 'CA', 'AU', 'NZ', 'IE', 'ZA']);
const SITE = process.env.SITE_NAME || 'unknown';

function clean(v, max) {
  if (Array.isArray(v)) v = v[0];
  return String(v == null ? '' : v).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, max || 60);
}

function refererPath(req) {
  const ref = String((req.headers && (req.headers['referer'] || req.headers['referrer'])) || '');
  if (!ref) return '';
  try { return new URL(ref).pathname; } catch (e) { return ''; }
}

// Pure routing decision. Returns { offer, requested, page, video, url }.
function resolveOffer(query, headers) {
  query = query || {};
  headers = headers || {};
  const requested = clean(query.o, 20).toLowerCase();
  let offer = Object.prototype.hasOwnProperty.call(OFFERS, requested) ? requested : 'fmda';

  const ref = clean(query.ref, 40);
  let page = clean(query.p, 60);
  if (!page) {
    const src = clean(query.src, 40);
    page = src ? (ref ? src + '_from-' + ref : src) : 'direct';
  }
  const video = clean(query.v, 60) || 'web';

  if (offer === 'cam' && page !== 'cam' && page !== 'fullvideo' && !/(^|\/)cam(\.html)?$/.test(refererPath({ headers }))) offer = 'fmda';
  if (offer === 'gfgpt' && page !== 'ai-companions') offer = 'fmda';

  const country = String(headers['x-vercel-ip-country'] || '').trim().toUpperCase().slice(0, 8);
  if (offer === 'fmda' && country && !FMDA_GEOS.has(country)) offer = 'waystomeet';

  let base = OFFERS[offer];
  if (offer === 'cam' && /^(reddit|forum|quora|social|post)/i.test(page)) base = CAM_POSTS;
  return { offer, requested: requested || '', page, video, base, country };
}

function buildTarget(base, page, video, clickId) {
  const sep = base.includes('?') ? '&' : '?';
  return base + sep + 'aff_sub=' + encodeURIComponent(page) +
    '&aff_sub2=' + encodeURIComponent(video) +
    '&aff_sub3=' + encodeURIComponent(clickId);
}

async function handler(req, res) {
  const q = req.query || {};
  const r = resolveOffer(q, req.headers || {});
  const ua = String(req.headers['user-agent'] || '').slice(0, 300);
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim().slice(0, 45);
  const referrer = String(req.headers['referer'] || req.headers['referrer'] || '').slice(0, 500);
  const clickId = randomUUID();
  const ts = new Date().toISOString();
  const target = buildTarget(r.base, r.page, r.video, clickId);
  const srcFull = (r.offer + '|' + r.page + '|' + r.video).slice(0, 200);

  const row = {
    click_id: clickId, src: srcFull, ts, ip, country: r.country,
    device: deviceClass(ua), ua, referrer, dest_url: target, site: SITE,
  };
  sbInsert('clicks', row).then((s) => {
    if (!s.ok) console.log(JSON.stringify({ event: 'CLICK_STORE_FAIL', clickId, status: s.status, error: s.error || '' }));
  });

  console.log(JSON.stringify({ event: 'CLICK', clickId, offer: r.offer, requested: r.requested, page: r.page, video: r.video, geo: r.country, ip, ua: ua.slice(0, 120), ts }));
  res.setHeader('Cache-Control', 'no-store');
  res.redirect(302, target);
}

module.exports = handler;
module.exports.resolveOffer = resolveOffer;
module.exports.buildTarget = buildTarget;
module.exports.OFFERS = OFFERS;
module.exports.CAM_POSTS = CAM_POSTS;
