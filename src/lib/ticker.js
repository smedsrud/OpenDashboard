// Content for the news band: two segments shown in turn. Every line is a short sentence with
// context, and opens the matching detail popup.
import { arr, ago, country, productName, shortDate, uniqBy } from './util.js';
import { kevDetail, nvdDetail, victimDetail, advisoryDetail } from './details.js';

const NORDIC = ['NO', 'SE', 'DK', 'FI', 'IS'];
const H24 = 24 * 3600e3;

const victimLine = (v, now) => ({
  key: `rw|${v.group}|${v.victim}`,
  kind: 'Ransomware',
  tone: 'red',
  text: `${v.group} oppgir ${v.victim}${v.country ? ` (${country(v.country)})` : ''} som offer`,
  when: ago(v.discovered, now),
  t: Date.parse(v.discovered),
  detail: () => victimDetail(v),
});

/** Short form of a KEV name: "Mitel MiCollab OS Command Injection Vulnerability" → "OS Command Injection". */
function kevWhat(r) {
  let s = String(r.name || '');
  for (const p of [r.vendor, r.product]) if (p && s.toLowerCase().startsWith(p.toLowerCase())) s = s.slice(p.length).trim();
  return s.replace(/\s*Vulnerability$/i, '').trim() || 'sårbarhet';
}

export function lastDay(data, now = Date.now()) {
  const since = now - H24;
  const items = [];
  const today = new Date(now).toISOString().slice(0, 10);
  const yesterday = new Date(now - H24).toISOString().slice(0, 10);
  for (const r of arr(data?.kev?.recent)) {
    if (r.removed || (r.dateAdded !== today && r.dateAdded !== yesterday)) continue;
    items.push({
      key: `kev|${r.cve}`, kind: 'Kjent utnyttet', tone: 'amber',
      text: `${productName(r.vendor, r.product)}: ${kevWhat(r)} (${r.cve}) utnyttes aktivt${r.ransomware ? ', brukt i ransomware' : ''}`,
      when: r.dateAdded === today ? 'i dag' : 'i går', t: Date.parse(`${r.dateAdded}T12:00:00Z`), detail: () => kevDetail(r),
    });
  }
  for (const c of arr(data?.nvd?.critical)) {
    if (c.removed || Date.parse(c.published) < since) continue;
    const what = String(c.summary || c.description || '').split(/(?<=\.)\s/)[0].slice(0, 110);
    items.push({
      key: `nvd|${c.cve}`, kind: 'Kritisk CVE', tone: 'red',
      text: `${c.cve}, CVSS ${typeof c.score === 'number' ? c.score.toFixed(1).replace('.', ',') : '–'}: ${what}`,
      when: ago(c.published, now), t: Date.parse(c.published), detail: () => nvdDetail(c),
    });
  }
  for (const v of arr(data?.ransomware?.recent)) {
    if (!v.removed && Date.parse(v.discovered) >= since) items.push(victimLine(v, now));
  }
  for (const a of arr(data?.advisories?.items)) {
    if (Date.parse(a.published) < since) continue;
    items.push({ key: `adv|${a.source}|${a.title}`, kind: a.source, tone: '', text: a.title, when: ago(a.published, now), t: Date.parse(a.published), detail: () => advisoryDetail(a) });
  }
  return uniqBy(items.sort((a, b) => b.t - a.t), (i) => i.key).slice(0, 24);
}

export function nordic(data, now = Date.now()) {
  const items = arr(data?.ransomware?.nordic30d).filter((v) => !v.removed && NORDIC.includes(v.country))
    .map((v) => ({ ...victimLine(v, now), when: shortDate(v.discovered) }));
  for (const a of arr(data?.advisories?.items)) {
    if (a.source !== 'NSM') continue;
    items.push({ key: `adv|${a.source}|${a.title}`, kind: 'NSM', tone: '', text: a.title, when: shortDate(a.published), t: Date.parse(a.published), detail: () => advisoryDetail(a) });
  }
  return uniqBy(items.sort((a, b) => b.t - a.t), (i) => i.key).slice(0, 20);
}
