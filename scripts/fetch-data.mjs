// Collects open threat data, validates it and writes public/data.json.
// No API keys, no third-party packages. Runs in GitHub Actions every 5 minutes.
import { writeFile, mkdir } from 'node:fs/promises';
import { text, url, extUrls, cve, date, day, num, countryCode, cwes, cvssVector, deepClean } from './sanitize.mjs';

const OUT = new URL('../public/data.json', import.meta.url);
const SEARCH_OUT = new URL('../public/search.json', import.meta.url);
const PREVIOUS_URL = process.env.PREVIOUS_DATA_URL || '';
const UA = 'opendashboard/1.0 (+https://github.com/smedsrud/OpenDashboard)';
const MAX_BYTES = 25 * 1024 * 1024;
const NOW = Date.now();
const DAY = 86400e3;
const NORDIC = ['NO', 'SE', 'DK', 'FI', 'IS'];

async function get(resource, { type = 'json', timeout = 45000, retries = 1 } = {}) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(resource, {
        headers: { 'User-Agent': UA, Accept: type === 'json' ? 'application/json' : 'application/rss+xml, application/xml, text/xml' },
        redirect: 'follow',
        signal: AbortSignal.timeout(timeout),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      if (new URL(res.url).protocol !== 'https:') throw new Error('non-https redirect');
      const body = await res.text();
      if (body.length > MAX_BYTES) throw new Error('response too large');
      return type === 'json' ? JSON.parse(body) : body;
    } catch (err) {
      lastError = err;
      if (attempt < retries) await new Promise((r) => setTimeout(r, 4000));
    }
  }
  throw lastError;
}

const topN = (map, n) =>
  [...map.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, n).map(([name, count]) => ({ name, count }));

const tally = (items, key) => {
  const m = new Map();
  for (const it of items) { const k = key(it); if (k) m.set(k, (m.get(k) || 0) + 1); }
  return m;
};

// ---------- Things that disappear from a source ----------
// The previous search index (from the live site) is the memory. An entry that was there last
// run and is gone now is kept for 30 days, flagged removed. A large sudden drop is treated as an
// upstream glitch and ignored, so a bad response cannot flood the dashboard with false removals.
let PREV_SEARCH = null;
const KEEP_REMOVED_MS = 30 * DAY;
function carryRemoved(prevList, keyOf, isGone) {
  const prev = Array.isArray(prevList) ? prevList : [];
  const nowIso = new Date(NOW).toISOString();
  const gone = prev.filter((p) => p && keyOf(p) && isGone(keyOf(p), p));
  const newlyGone = gone.filter((p) => !p.removed);
  if (newlyGone.length > Math.max(15, prev.filter((p) => !p.removed).length * 0.1)) {
    console.warn(`ignoring ${newlyGone.length} apparent removals (likely an upstream glitch)`);
    return prev.filter((p) => p.removed && NOW - Date.parse(p.removedAt) < KEEP_REMOVED_MS);
  }
  return gone
    .map((p) => ({ ...p, removed: true, removedAt: p.removed && date(p.removedAt) ? p.removedAt : nowIso }))
    .filter((p) => NOW - Date.parse(p.removedAt) < KEEP_REMOVED_MS);
}

const lastDays = (n) => Array.from({ length: n }, (_, i) => new Date(NOW - (n - 1 - i) * DAY).toISOString().slice(0, 10));

// ---------- CISA KEV ----------
async function fetchKev() {
  const raw = await get('https://raw.githubusercontent.com/cisagov/kev-data/main/known_exploited_vulnerabilities.json');
  if (!Array.isArray(raw?.vulnerabilities) || raw.vulnerabilities.length < 500) throw new Error('unexpected KEV shape');
  const items = raw.vulnerabilities.map((v) => ({
    cve: cve(v.cveID),
    vendor: text(v.vendorProject, 60),
    product: text(v.product, 80),
    name: text(v.vulnerabilityName, 160),
    dateAdded: day(v.dateAdded),
    dueDate: day(v.dueDate, { allowFuture: true }),
    ransomware: String(v.knownRansomwareCampaignUse).toLowerCase() === 'known',
    description: text(v.shortDescription, 4000),
    action: text(v.requiredAction, 4000),
    cwes: cwes(v.cwes),
    refs: extUrls(String(v.notes || '').split(/[;\s]+/).filter((x) => !x.includes('nvd.nist.gov/vuln/detail'))),
  })).filter((v) => v.cve && v.dateAdded);

  const since = (days) => items.filter((v) => Date.parse(v.dateAdded) >= NOW - days * DAY);
  const byAdded = (a, b) => b.dateAdded.localeCompare(a.dateAdded) || b.cve.localeCompare(a.cve);
  const live = new Set(items.map((v) => v.cve));
  const gone = carryRemoved(PREV_SEARCH?.kev, (v) => v.cve, (k) => !live.has(k));
  const recent = [...[...items].sort(byAdded).slice(0, 40), ...gone].sort(byAdded);

  // 26 weekly buckets (Monday-based), oldest first
  const weeks = [];
  const monday = new Date(NOW); monday.setUTCHours(0, 0, 0, 0);
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
  for (let i = 25; i >= 0; i--) {
    const start = monday.getTime() - i * 7 * DAY;
    weeks.push({ week: new Date(start).toISOString().slice(0, 10), count: items.filter((v) => { const t = Date.parse(v.dateAdded); return t >= start && t < start + 7 * DAY; }).length });
  }

  return {
    sourceUpdated: date(raw.dateReleased),
    catalogVersion: text(raw.catalogVersion, 20),
    total: items.length,
    ransomwareTotal: items.filter((v) => v.ransomware).length,
    added7d: since(7).length,
    added30d: since(30).length,
    recent,
    weekly: weeks,
    topVendors90d: topN(tally(since(90), (v) => v.vendor), 8),
    removedCount: gone.length,
    _all: [...items, ...gone].sort(byAdded),
  };
}

// ---------- NVD (last 7 days, published) ----------
function nvdScore(metrics = {}) {
  for (const key of ['cvssMetricV40', 'cvssMetricV31', 'cvssMetricV30']) {
    const list = Array.isArray(metrics[key]) ? metrics[key] : [];
    const pick = list.find((m) => m?.type === 'Primary') || list[0];
    if (pick?.cvssData) {
      const score = num(pick.cvssData.baseScore, 0, 10);
      const sev = text(pick.cvssData.baseSeverity, 10).toUpperCase();
      if (score !== null && ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'NONE'].includes(sev)) {
        return { score, severity: sev, version: key.slice(-2), vector: cvssVector(pick.cvssData.vectorString), scoredBy: text(pick.source, 60) };
      }
    }
  }
  return null;
}

async function fetchNvd() {
  const fmt = (t) => new Date(t).toISOString().replace('Z', '');
  const q = new URLSearchParams({ pubStartDate: fmt(NOW - 7 * DAY), pubEndDate: fmt(NOW), resultsPerPage: '2000', noRejected: '' });
  // NVD returns at most 2000 per page; page through (max 8 pages). Without an API key the
  // limit is 5 requests per 30 s, so pause between pages.
  const base = `https://services.nvd.nist.gov/rest/json/cves/2.0?${q.toString().replace('noRejected=', 'noRejected')}`;
  const vulns = [];
  let totalResults = 0;
  for (let page = 0; page < 8; page++) {
    if (page) await new Promise((r) => setTimeout(r, 6500));
    const raw = await get(`${base}&startIndex=${page * 2000}`, { timeout: 90000, retries: 2 });
    if (!Array.isArray(raw?.vulnerabilities)) throw new Error('unexpected NVD shape');
    totalResults = Number.isInteger(raw.totalResults) ? raw.totalResults : 0;
    vulns.push(...raw.vulnerabilities);
    if (!raw.vulnerabilities.length || vulns.length >= totalResults) break;
  }

  const items = vulns.map(({ cve: c = {} }) => {
    const desc = (Array.isArray(c.descriptions) ? c.descriptions : []).find((d) => d?.lang === 'en');
    const weak = (Array.isArray(c.weaknesses) ? c.weaknesses : []).flatMap((w) => (Array.isArray(w?.description) ? w.description.map((d) => d?.value) : []));
    return {
      cve: cve(c.id), published: date(c.published), summary: text(desc?.value, 280),
      ...(nvdScore(c.metrics) || { score: null, severity: 'UNSCORED' }),
      _detail: { description: text(desc?.value, 5000), cwes: cwes(weak), status: text(c.vulnStatus, 40), modified: date(c.lastModified), refs: extUrls((Array.isArray(c.references) ? c.references : []).map((r) => r?.url)) },
    };
  }).filter((v) => v.cve && v.published);

  const bySeverity = { CRITICAL: 0, HIGH: 0, MEDIUM: 0, LOW: 0, UNSCORED: 0 };
  for (const v of items) bySeverity[v.severity === 'NONE' ? 'LOW' : v.severity] = (bySeverity[v.severity === 'NONE' ? 'LOW' : v.severity] || 0) + 1;

  const daily = lastDays(7).map((d) => {
    const dayItems = items.filter((v) => v.published.startsWith(d));
    const bySev = (sev) => dayItems.filter((v) => (v.severity === 'NONE' ? 'LOW' : v.severity) === sev).length;
    return { date: d, count: dayItems.length, critical: bySev('CRITICAL'), high: bySev('HIGH'), medium: bySev('MEDIUM'), low: bySev('LOW'), unscored: bySev('UNSCORED') };
  });

  // A CVE that was in the window last run and is now missing (while still inside the window)
  // has been rejected or withdrawn in NVD.
  const live = new Set(items.map((v) => v.cve));
  const windowStart = NOW - 7 * DAY + 2 * 3600e3;
  const gone = carryRemoved(PREV_SEARCH?.nvd, (v) => v.cve, (k, p) => !live.has(k) && (p.removed || Date.parse(p.published) >= windowStart));

  const critical = [...items.filter((v) => v.severity === 'CRITICAL')
    .sort((a, b) => b.score - a.score || b.published.localeCompare(a.published)).slice(0, 30)
    .map(({ _detail, ...v }) => ({ ...v, ..._detail })), ...gone.filter((v) => v.severity === 'CRITICAL')];

  // Search index: every critical and high CVE from the window, newest first.
  const _index = items.filter((v) => v.severity === 'CRITICAL' || v.severity === 'HIGH')
    .sort((a, b) => b.published.localeCompare(a.published))
    .map(({ _detail, summary, ...v }) => ({ ...v, ..._detail, description: text(_detail.description, 1500) }))
    .concat(gone);

  return { windowDays: 7, removedCount: gone.length, total: items.length, reported: totalResults, bySeverity, daily, critical, _index };
}

// ---------- NVD, last 12 complete months (counts per month and CVSS v3 severity) ----------
// Fetched once a month: from the 1st, every month not yet fetched this calendar month is
// refreshed, two months per run to keep each run short. Cached in data.json in between.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function nvdCount(start, end, severity) {
  const fmt = (t) => new Date(t).toISOString().replace('Z', '');
  const q = `pubStartDate=${fmt(start)}&pubEndDate=${fmt(end)}&resultsPerPage=1&noRejected${severity ? `&cvssV3Severity=${severity}` : ''}`;
  const raw = await get(`https://services.nvd.nist.gov/rest/json/cves/2.0?${q}`, { timeout: 150000, retries: 0 });
  const n = raw?.totalResults;
  if (!Number.isInteger(n) || n < 0 || n > 500000) throw new Error('unexpected NVD count');
  return n;
}

async function updateNvdYear(prev) {
  const now = new Date(NOW);
  const keys = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (12 - i), 1));
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
  });
  const monthStart = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1);
  const cache = new Map((Array.isArray(prev?.months) ? prev.months : [])
    .filter((m) => m && /^\d{4}-\d{2}$/.test(m.month) && keys.includes(m.month)).map((m) => [m.month, m]));
  const fresh = (k) => cache.get(k)?.fetchedAt && Date.parse(cache.get(k).fetchedAt) >= monthStart;
  const due = [...keys].reverse().filter((k) => !fresh(k)).slice(0, 4); // newest first

  // Time budget so a slow NVD can never make the whole run long. A month is only stored
  // when all its counts are in; what does not fit is fetched next run.
  const deadline = Date.now() + 5 * 60e3;
  for (const k of due) {
    if (Date.now() > deadline) break;
    const [y, m] = k.split('-').map(Number);
    const start = Date.UTC(y, m - 1, 1);
    const end = Date.UTC(y, m, 1) - 1;
    const counts = {};
    try {
      for (const [name, sev] of [['total', null], ['critical', 'CRITICAL'], ['high', 'HIGH'], ['medium', 'MEDIUM'], ['low', 'LOW']]) {
        if (Date.now() > deadline) throw new Error('time budget used');
        await sleep(6500); // NVD without a key: 5 requests per 30 seconds
        counts[name] = await nvdCount(start, end, sev);
      }
    } catch (err) {
      console.warn(`[nvdYear] ${k}: ${err?.message}`);
      break;
    }
    counts.unscored = Math.max(0, counts.total - counts.critical - counts.high - counts.medium - counts.low);
    cache.set(k, { month: k, ...counts, fetchedAt: new Date().toISOString() });
  }

  const months = keys.filter((k) => cache.has(k)).map((k) => cache.get(k));
  return { basis: 'CVSS v3', complete: months.length === 12, months };
}

// ---------- FIRST EPSS (enrichment) ----------
async function fetchEpss(cves) {
  const ids = [...new Set(cves.filter(Boolean))].slice(0, 100);
  if (!ids.length) return { scores: {}, sourceUpdated: null };
  const raw = await get(`https://api.first.org/data/v1/epss?cve=${ids.join(',')}`);
  if (!Array.isArray(raw?.data)) throw new Error('unexpected EPSS shape');
  const scores = {};
  let updated = null;
  for (const r of raw.data) {
    const id = cve(r.cve);
    const e = num(r.epss, 0, 1);
    const p = num(r.percentile, 0, 1);
    if (id && e !== null) scores[id] = { epss: e, percentile: p };
    updated = updated || date(r.date);
  }
  return { scores, sourceUpdated: updated };
}

// ---------- ransomware.live (leak-site claims) ----------
function normVictim(v) {
  if (!v || typeof v !== 'object') return null;
  const discovered = date(v.discovered) || date(v.published) || date(v.attackdate);
  const name = text(v.victim ?? v.post_title, 90);
  const group = text(v.group ?? v.group_name, 40).toLowerCase();
  if (!discovered || !name || !group) return null;
  return {
    victim: name,
    group,
    country: countryCode(v.country),
    sector: text(v.activity, 50) || null,
    discovered,
    attackdate: date(v.attackdate),
    description: text(v.description, 5000),
    dataSize: text(v.data_size, 40) || null,
    url: url(v.url),
  };
}

async function fetchRansomware() {
  const now = new Date(NOW);
  const prev = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));
  const months = [prev, now].map((d) => `${d.getUTCFullYear()}/${String(d.getUTCMonth() + 1).padStart(2, '0')}`);

  const [recentRaw, ...monthRaw] = await Promise.all([
    get('https://api.ransomware.live/v2/recentvictims'),
    ...months.map((m) => get(`https://api.ransomware.live/v2/victims/${m}`)),
  ]);
  const list = (x) => (Array.isArray(x) ? x : Array.isArray(x?.victims) ? x.victims : []);
  if (!list(recentRaw).length) throw new Error('unexpected ransomware.live shape');

  const seen = new Set();
  const all = [...list(recentRaw), ...monthRaw.flatMap(list)].map(normVictim).filter((v) => {
    if (!v) return false;
    const key = `${v.group}|${v.victim.toLowerCase()}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  const within = (days) => all.filter((v) => Date.parse(v.discovered) >= NOW - days * DAY);
  const last30 = within(30);
  const byDay = tally(last30, (v) => v.discovered.slice(0, 10));
  // Victims taken off a leak site: only judged inside the range we actually fetched.
  const liveKeys = new Set(all.map((v) => `${v.group}|${v.victim.toLowerCase()}`));
  const fetchedFrom = Date.UTC(prev.getUTCFullYear(), prev.getUTCMonth(), 2);
  const gone = carryRemoved(PREV_SEARCH?.ransomware, (v) => `${v.group}|${String(v.victim).toLowerCase()}`,
    (k, p) => !liveKeys.has(k) && (p.removed || Date.parse(p.discovered) >= fetchedFrom));
  const sorted = [...all].sort((a, b) => b.discovered.localeCompare(a.discovered));
  const withGone = [...all, ...gone].sort((a, b) => b.discovered.localeCompare(a.discovered));

  return {
    last24h: within(1).length,
    last7d: within(7).length,
    last30d: last30.length,
    daily: lastDays(30).map((d) => ({ date: d, count: byDay.get(d) || 0 })),
    topGroups30d: topN(tally(last30, (v) => v.group), 8),
    topCountries30d: topN(tally(last30, (v) => v.country), 8),
    topSectors30d: topN(tally(last30, (v) => v.sector && v.sector !== 'Not Found' ? v.sector : null), 6),
    nordic30d: withGone.filter((v) => NORDIC.includes(v.country) && Date.parse(v.discovered) >= NOW - 30 * DAY).slice(0, 30),
    recent: [...sorted.slice(0, 25), ...gone].sort((a, b) => b.discovered.localeCompare(a.discovered)),
    removedCount: gone.length,
    _all: withGone.filter((v) => Date.parse(v.discovered) >= NOW - 60 * DAY).map((v) => ({ ...v, description: text(v.description, 1500) })),
  };
}

// ---------- Advisories (RSS / Atom) ----------
const FEEDS = [
  { source: 'NSM', url: 'https://nsm.no/rss/nyheter-fra-nsm/', host: 'nsm.no' },
  { source: 'CERT-EU', url: 'https://cert.europa.eu/publications/security-advisories-rss', host: 'cert.europa.eu' },
  { source: 'CISA', url: 'https://www.cisa.gov/cybersecurity-advisories/all.xml', host: 'www.cisa.gov' },
];

function decodeEntities(s) {
  return s
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#x([0-9a-f]{1,6});/gi, (_, h) => safeChar(parseInt(h, 16)))
    .replace(/&#(\d{1,7});/g, (_, d) => safeChar(parseInt(d, 10)))
    .replace(/&(quot|apos|lt|gt|nbsp|amp);/g, (_, e) => ({ quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ', amp: '&' })[e]);
}
function safeChar(cp) {
  return cp > 31 && cp < 0x110000 && !(cp >= 0xd800 && cp <= 0xdfff) ? String.fromCodePoint(cp) : '';
}
function tag(block, name) {
  const m = block.match(new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`, 'i'));
  return m ? decodeEntities(m[1]) : '';
}

async function fetchFeed(feed) {
  const xml = await get(feed.url, { type: 'xml', timeout: 30000 });
  if (/<!DOCTYPE|<!ENTITY/i.test(xml)) throw new Error('DTD not accepted');
  const blocks = xml.match(/<(item|entry)[\s>][\s\S]*?<\/\1>/gi) || [];
  return blocks.slice(0, 15).map((b) => {
    let link = tag(b, 'link').trim();
    if (!link) link = (b.match(/<link[^>]*href="([^"]+)"/i) || [])[1] || '';
    const href = url(decodeEntities(link));
    return {
      source: feed.source,
      title: text(decodeEntities(tag(b, 'title')), 180),
      url: href && new URL(href).hostname === feed.host ? href : null,
      published: date(tag(b, 'pubDate') || tag(b, 'published') || tag(b, 'updated') || tag(b, 'dc:date')),
      description: text(decodeEntities(tag(b, 'description') || tag(b, 'summary') || tag(b, 'content')), 5000),
    };
  }).filter((a) => a.title && a.published);
}

// ---------- Orchestration with per-source fallback ----------
async function loadPrevious() {
  if (!PREVIOUS_URL) return null;
  try {
    const prev = await get(PREVIOUS_URL, { timeout: 15000, retries: 0 });
    return prev?.schema === 1 ? prev : null;
  } catch {
    return null;
  }
}

async function main() {
  const previous = await loadPrevious();
  if (PREVIOUS_URL) {
    try {
      const s = await get(PREVIOUS_URL.replace(/data\.json$/, 'search.json'), { timeout: 30000, retries: 0 });
      PREV_SEARCH = s?.schema === 1 ? s : null;
    } catch { PREV_SEARCH = null; }
  }
  const status = {};
  const data = { schema: 1, generatedAt: new Date(NOW).toISOString() };

  async function run(key, fn, label) {
    try {
      data[key] = await fn();
      status[key] = { label, state: 'ok', fetchedAt: new Date().toISOString() };
    } catch (err) {
      const prevOk = previous?.[key] && previous?.status?.[key]?.fetchedAt &&
        NOW - Date.parse(previous.status[key].fetchedAt) < 3 * DAY;
      data[key] = prevOk ? previous[key] : null;
      status[key] = { label, state: prevOk ? 'stale' : 'error', fetchedAt: prevOk ? previous.status[key].fetchedAt : null, error: text(err?.message, 120) };
      console.warn(`[${key}] ${err?.message}`);
    }
  }

  await Promise.all([
    run('kev', fetchKev, 'CISA KEV'),
    run('nvd', fetchNvd, 'NVD'),
    run('ransomware', fetchRansomware, 'Ransomware.live'),
    run('advisories', async () => {
      const results = await Promise.allSettled(FEEDS.map(fetchFeed));
      const ok = results.filter((r) => r.status === 'fulfilled');
      if (!ok.length) throw new Error('all feeds failed');
      results.forEach((r, i) => r.status === 'rejected' && console.warn(`[feed ${FEEDS[i].source}] ${r.reason?.message}`));
      return {
        feeds: FEEDS.map((f, i) => ({ source: f.source, ok: results[i].status === 'fulfilled' })),
        items: ok.flatMap((r) => r.value).sort((a, b) => b.published.localeCompare(a.published)).slice(0, 24),
      };
    }, 'NSM · CERT-EU · CISA'),
  ]);

  // EPSS enrichment for KEV recent + NVD critical
  // Yearly NVD view: after the 7-day fetch so the NVD rate limit is respected.
  try {
    data.nvdYear = await updateNvdYear(previous?.nvdYear);
  } catch (err) {
    console.warn(`[nvdYear] ${err?.message}`);
    data.nvdYear = previous?.nvdYear || null;
  }

  await run('epss', async () => fetchEpss([...(data.kev?.recent || []).map((v) => v.cve), ...(data.nvd?.critical || []).map((v) => v.cve)]), 'FIRST EPSS');
  const scores = data.epss?.scores || {};
  for (const v of [...(data.kev?.recent || []), ...(data.nvd?.critical || [])]) {
    v.epss = scores[v.cve]?.epss ?? v.epss ?? null;
    v.percentile = scores[v.cve]?.percentile ?? v.percentile ?? null;
  }
  data.epss = { sourceUpdated: data.epss?.sourceUpdated ?? null };
  data.status = status;

  // Large lists for search go to a separate file that the page only loads when someone searches.
  const search = {
    schema: 1,
    generatedAt: data.generatedAt,
    kev: data.kev?._all || [],
    nvd: data.nvd?._index || [],
    ransomware: data.ransomware?._all || [],
  };
  if (data.kev) delete data.kev._all;
  if (data.nvd) delete data.nvd._index;
  if (data.ransomware) delete data.ransomware._all;

  const clean = deepClean(data);
  if (!clean.kev && !clean.nvd && !clean.ransomware) {
    console.error('No source succeeded and no fallback available; refusing to publish empty data.');
    process.exit(1);
  }
  await mkdir(new URL('../public/', import.meta.url), { recursive: true });
  await writeFile(OUT, JSON.stringify(clean));
  await writeFile(SEARCH_OUT, JSON.stringify(deepClean(search, 0, 5000)));
  console.log(Object.entries(status).map(([k, s]) => `${k}:${s.state}`).join('  '));
}

main().catch((err) => { console.error(err); process.exit(1); });
