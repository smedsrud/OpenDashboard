// Builds the content for the detail popup from validated data. All values render as text;
// source addresses are shown, never opened, so the kiosk cannot be navigated away.
import { safeUrl, extUrl, nvdLink, shortDate, fullDate, pct, country, productName } from './util.js';

const label = (href) => {
  const x = new URL(href);
  const text = (x.host.replace(/^www\./, '') + x.pathname).replace(/\/$/, '');
  return text.length > 70 ? `${text.slice(0, 69)}…` : text;
};
// Source pages (fixed allowlist) and reference links (any https domain) as { label, href }.
const source = (u) => { const href = safeUrl(u); return href ? { label: label(href), href } : null; };
const refs = (list) => (Array.isArray(list) ? list : []).map(extUrl).filter(Boolean).map((href) => ({ label: label(href), href }));
const removedFact = (x) => (x?.removed ? [['Fjernet fra kilden', fullDate(x.removedAt)]] : []);
const facts = (pairs) => pairs.filter(([, v]) => v !== null && v !== undefined && v !== '' && v !== '–');
const epssText = (e, p) => (typeof e === 'number' ? `${pct(e)}${typeof p === 'number' ? ` (høyere enn ${Math.round(p * 100)} % av alle CVE-er)` : ''}` : null);
const score = (s) => (typeof s === 'number' ? s.toFixed(1).replace('.', ',') : null);

export function kevDetail(r) {
  return {
    title: productName(r.vendor, r.product),
    subtitle: r.name,
    gone: !!r.removed,
    facts: facts([
      ...removedFact(r),
      ['CVE', r.cve],
      ['Lagt til i KEV', shortDate(r.dateAdded)],
      ['Frist (amerikanske etater)', shortDate(r.dueDate)],
      ['Brukt i ransomware', r.ransomware ? 'Ja, kjent' : 'Ikke kjent'],
      ['EPSS', epssText(r.epss, r.percentile)],
      ['Svakhet', (r.cwes || []).join(', ')],
    ]),
    body: [
      ['Beskrivelse', r.description],
      ['Påkrevd tiltak', r.action],
    ].filter(([, t]) => t),
    sources: [source(nvdLink(r.cve)), source('https://www.cisa.gov/known-exploited-vulnerabilities-catalog')].filter(Boolean),
    refs: refs(r.refs),
    flag: r.ransomware ? 'Ransomware' : '',
  };
}

export function nvdDetail(c) {
  return {
    title: c.cve,
    subtitle: `CVSS ${score(c.score) ?? '–'} · ${c.severity === 'CRITICAL' ? 'kritisk' : (c.severity || '').toLowerCase()}`,
    gone: !!c.removed,
    facts: facts([
      ...removedFact(c),
      ['Publisert', fullDate(c.published)],
      ['Sist endret', fullDate(c.modified)],
      ['Status i NVD', c.status],
      ['CVSS-versjon', c.version ? `${c.version[0]}.${c.version[1]}` : null],
      ['Vektor', c.vector],
      ['Vurdert av', c.scoredBy],
      ['EPSS', epssText(c.epss, c.percentile)],
      ['Svakhet', (c.cwes || []).join(', ')],
    ]),
    body: [['Beskrivelse', c.description || c.summary]].filter(([, t]) => t),
    sources: [source(nvdLink(c.cve))].filter(Boolean),
    refs: refs(c.refs),
    flag: '',
  };
}

export function victimDetail(v) {
  return {
    title: v.victim,
    subtitle: `Oppgitt av gruppen ${v.group}`,
    gone: !!v.removed,
    facts: facts([
      ...removedFact(v),
      ['Gruppe', v.group],
      ['Land', v.country ? country(v.country) : null],
      ['Sektor', v.sector],
      ['Publisert på lekkasjeside', fullDate(v.discovered)],
      ['Oppgitt angrepsdato', v.attackdate ? shortDate(v.attackdate) : null],
      ['Datamengde (oppgitt)', v.dataSize],
    ]),
    body: [
      ['Beskrivelse', v.description],
      ['Merk', 'Publisert av en kriminell gruppe og ikke bekreftet. Virksomheten kan være feilaktig oppgitt.'],
    ].filter(([, t]) => t),
    sources: [source(v.url) || source('https://www.ransomware.live/')].filter(Boolean),
    refs: [],
    flag: '',
  };
}

/** A list of victims behind a number (a group, country or sector). Each row opens its detail. */
export function victimListDetail(title, subtitle, victims) {
  return {
    title,
    subtitle,
    facts: [],
    body: [],
    sources: [],
    refs: [],
    flag: '',
    list: victims.map((v) => ({
      key: `${v.group}|${v.victim}`,
      title: v.victim,
      sub: [v.group, v.country ? country(v.country) : null, v.sector].filter(Boolean).join(' · '),
      aside: shortDate(v.discovered),
      gone: v.removed ? v.removedAt : null,
      open: () => victimDetail(v),
    })),
  };
}

export function advisoryDetail(a) {
  return {
    title: a.title,
    subtitle: '',
    facts: facts([['Publisert', fullDate(a.published)], ['Utgiver', a.source]]),
    body: [['Sammendrag', a.description]].filter(([, t]) => t),
    sources: [source(a.url)].filter(Boolean),
    refs: [],
    flag: '',
  };
}
