// Monday-morning bulletin: what happened over the weekend (Friday 16:00 – Monday 08:00, Oslo time).
// Built in the browser from data.json and the search index; nothing is sent anywhere.
import { arr, country, productName } from './util.js';

const TZ = 'Europe/Oslo';

function osloParts(date) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
    timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', weekday: 'short', hourCycle: 'h23',
  }).formatToParts(date).map((x) => [x.type, x.value]));
  return { y: +p.year, m: +p.month, d: +p.day, h: +p.hour, min: +p.minute, s: +p.second, weekday: p.weekday };
}

/** UTC timestamp for a wall-clock time in Oslo. */
function osloTime(y, m, d, h) {
  const guess = Date.UTC(y, m - 1, d, h);
  const p = osloParts(new Date(guess));
  const offset = Date.UTC(p.y, p.m - 1, p.d, p.h, p.min, p.s) - guess;
  return guess - offset;
}

/** True on Mondays (Oslo) from 06:00 to midnight: when the bulletin icon is shown. */
export function bulletinTime(now = Date.now()) {
  const p = osloParts(new Date(now));
  return p.weekday === 'Mon' && p.h >= 6;
}

/** The most recent weekend window that has ended (or is in progress), as UTC timestamps. */
export function weekendWindow(now = Date.now()) {
  const p = osloParts(new Date(now));
  const dow = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(p.weekday); // 0 = Monday
  const back = dow === 0 && p.h < 8 ? 7 : dow; // before Monday 08:00 we still mean last weekend
  const monday = new Date(Date.UTC(p.y, p.m - 1, p.d - back));
  const end = osloTime(monday.getUTCFullYear(), monday.getUTCMonth() + 1, monday.getUTCDate(), 8);
  const fri = new Date(Date.UTC(p.y, p.m - 1, p.d - back - 3));
  const start = osloTime(fri.getUTCFullYear(), fri.getUTCMonth() + 1, fri.getUTCDate(), 16);
  return { start, end };
}

const within = (iso, w) => { const t = Date.parse(iso); return t >= w.start && t < w.end; };
// KEV only has a date (no time): count Saturday, Sunday and Monday additions.
const kevDay = (day, w) => { const t = Date.parse(`${day}T12:00:00Z`); return t >= w.start - 12 * 3600e3 && t < w.end; };

export function buildBulletin(data, search, now = Date.now()) {
  const w = weekendWindow(now);
  const kev = arr(search?.kev).length ? arr(search.kev) : arr(data?.kev?.recent);
  const nvd = arr(search?.nvd).length ? arr(search.nvd) : arr(data?.nvd?.critical);
  const rw = arr(search?.ransomware).length ? arr(search.ransomware) : arr(data?.ransomware?.recent);

  const kevNew = kev.filter((r) => !r.removed && kevDay(r.dateAdded, w));
  const crit = nvd.filter((c) => !c.removed && c.severity === 'CRITICAL' && within(c.published, w))
    .sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
  const high = nvd.filter((c) => !c.removed && c.severity === 'HIGH' && within(c.published, w));
  const victims = rw.filter((v) => !v.removed && within(v.discovered, w))
    .sort((a, b) => b.discovered.localeCompare(a.discovered));
  const nordic = victims.filter((v) => ['NO', 'SE', 'DK', 'FI', 'IS'].includes(v.country));
  const advisories = arr(data?.advisories?.items).filter((a) => within(a.published, w));

  const groups = new Map();
  for (const v of victims) groups.set(v.group, (groups.get(v.group) || 0) + 1);
  const topGroups = [...groups.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const gone = [...kev, ...nvd, ...rw].filter((x) => x.removed && within(x.removedAt, w));

  const n = (x, one, many) => `${x} ${x === 1 ? one : many}`;
  const lead = [
    n(kevNew.length, 'ny sårbarhet ble', 'nye sårbarheter ble') + ' lagt til i CISA KEV',
    n(crit.length, 'kritisk CVE', 'kritiske CVE-er') + ` og ${high.length} høye ble publisert i NVD`,
    n(victims.length, 'virksomhet ble', 'virksomheter ble') + ' oppgitt som ransomware-offer' + (nordic.length ? `, ${nordic.length} av dem i Norden` : ''),
  ];

  return {
    window: w,
    lead,
    kevNew,
    crit,
    highCount: high.length,
    victims,
    nordic,
    topGroups,
    advisories,
    gone,
    notes: [
      topGroups.length ? `Mest aktive grupper: ${topGroups.map(([g, c]) => `${g} (${c})`).join(', ')}.` : '',
      nordic.length ? `Nordiske ofre: ${nordic.map((v) => `${v.victim} (${country(v.country)})`).join(', ')}.` : '',
      kevNew.some((r) => r.ransomware) ? `${kevNew.filter((r) => r.ransomware).length} av de nye KEV-oppføringene er kjent brukt i ransomware.` : '',
    ].filter(Boolean),
    label: (r) => productName(r.vendor, r.product),
  };
}
