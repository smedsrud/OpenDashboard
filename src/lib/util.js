// Client-side defence in depth: the pipeline already validates, but the browser re-checks.
const LINK_HOSTS = new Set([
  'nvd.nist.gov', 'www.cisa.gov', 'cisa.gov', 'nsm.no', 'cert.europa.eu',
  'www.ransomware.live', 'ransomware.live', 'www.first.org', 'www.cve.org',
]);

export function safeUrl(value) {
  if (typeof value !== 'string' || value.length > 500) return null;
  try {
    const u = new URL(value);
    return u.protocol === 'https:' && LINK_HOSTS.has(u.hostname) && !u.username && !u.port ? u.href : null;
  } catch {
    return null;
  }
}

/** Vendor/reference links from CISA and NVD: any real domain, https only. Re-checked here. */
export function extUrl(value) {
  if (typeof value !== 'string' || value.length > 500) return null;
  try {
    const u = new URL(value);
    if (u.protocol !== 'https:' || u.username || u.password || u.port) return null;
    return /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(u.hostname) ? u.href : null;
  } catch {
    return null;
  }
}

const CVE_RE = /^CVE-\d{4}-\d{4,7}$/;
export const nvdLink = (id) => (CVE_RE.test(id) ? `https://nvd.nist.gov/vuln/detail/${id}` : null);

export async function loadData() {
  const res = await fetch(`./data.json?t=${Date.now()}`, { cache: 'no-store', credentials: 'omit', redirect: 'error' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const d = await res.json();
  if (!d || d.schema !== 1 || typeof d.generatedAt !== 'string') throw new Error('Ukjent dataformat');
  return d;
}

/** "Acronis" + "Acronis Backup" → "Acronis Backup"; "Drupal" + "Core" → "Drupal Core". */
export function productName(vendor = '', product = '') {
  return product.toLowerCase().startsWith(vendor.toLowerCase()) ? product : `${vendor} ${product}`.trim();
}

let searchCache = null;
/** Loads the search index once per data version (it is large, so only on demand). */
export async function loadSearch(version) {
  if (searchCache?.version === version) return searchCache.data;
  const res = await fetch(`./search.json?v=${encodeURIComponent(version)}`, { cache: 'no-store', credentials: 'omit', redirect: 'error' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const d = await res.json();
  if (!d || d.schema !== 1) throw new Error('Ukjent dataformat');
  searchCache = { version, data: d };
  return d;
}

export const arr = (x) => (Array.isArray(x) ? x : []);

/** Drops items whose key is missing or already seen, so keyed {#each} blocks never throw. */
export function uniqBy(list, key) {
  const seen = new Set();
  return arr(list).filter((it) => {
    const k = it && key(it);
    if (typeof k !== 'string' || !k || seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}
export const n = (x) => (typeof x === 'number' && Number.isFinite(x) ? x : 0);

const nf = new Intl.NumberFormat('nb-NO');
export const fmt = (x) => nf.format(Math.round(n(x)));

const dShort = new Intl.DateTimeFormat('nb-NO', { day: 'numeric', month: 'short' });
const dTime = new Intl.DateTimeFormat('nb-NO', { hour: '2-digit', minute: '2-digit' });
const dFull = new Intl.DateTimeFormat('nb-NO', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

const parse = (iso) => { const t = Date.parse(iso); return Number.isFinite(t) ? new Date(t) : null; };
const dYear = new Intl.DateTimeFormat('nb-NO', { day: 'numeric', month: 'short', year: 'numeric' });
export const yearDate = (iso) => { const d = parse(iso); return d ? dYear.format(d) : '–'; };
export const goneText = (iso) => `fjernet fra kilden ${shortDate(iso)}`;
export const shortDate = (iso) => { const d = parse(iso); return d ? dShort.format(d).replace('.', '') : '–'; };
export const time = (iso) => { const d = parse(iso); return d ? dTime.format(d) : '–'; };
export const fullDate = (iso) => { const d = parse(iso); return d ? dFull.format(d) : '–'; };

export function ago(iso, now = Date.now()) {
  const d = parse(iso);
  if (!d) return '–';
  const m = Math.max(0, Math.round((now - d.getTime()) / 60000));
  if (m < 1) return 'nå';
  if (m < 60) return `${m} min siden`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} t siden`;
  const days = Math.round(h / 24);
  return `${days} d siden`;
}

export function daysUntil(isoDay, now = Date.now()) {
  const d = parse(isoDay);
  return d ? Math.ceil((d.getTime() - now) / 864e5) : null;
}

export const pct = (x, digits = 1) => (typeof x === 'number' ? `${(x * 100).toFixed(digits).replace('.', ',')} %` : '–');

const regions = typeof Intl.DisplayNames === 'function' ? new Intl.DisplayNames(['nb'], { type: 'region' }) : null;
export const country = (code) => {
  if (typeof code !== 'string' || !/^[A-Z]{2}$/.test(code)) return 'Ukjent';
  try { return regions?.of(code) || code; } catch { return code; }
};

/** Filters a list on every word of the query (from 3 characters). fields(item) returns searchable text. */
export function filterList(list, query, fields) {
  const term = (query || '').trim().toLowerCase();
  if (term.length < 3) return arr(list);
  const words = term.split(/\s+/).filter(Boolean);
  return arr(list).filter((it) => {
    const hay = fields(it).filter(Boolean).join(' ').toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}
