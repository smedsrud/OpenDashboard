// Builds the content for the detail popup from validated data. All values render as text;
// source addresses are shown, never opened, so the kiosk cannot be navigated away.
import { safeUrl, nvdLink, shortDate, fullDate, pct, country, productName } from './util.js';

const displayUrl = (u) => {
  const safe = safeUrl(u);
  if (!safe) return null;
  const x = new URL(safe);
  return (x.host + x.pathname).replace(/\/$/, '');
};
const facts = (pairs) => pairs.filter(([, v]) => v !== null && v !== undefined && v !== '' && v !== '–');
const epssText = (e, p) => (typeof e === 'number' ? `${pct(e)}${typeof p === 'number' ? ` (høyere enn ${Math.round(p * 100)} % av alle CVE-er)` : ''}` : null);
const score = (s) => (typeof s === 'number' ? s.toFixed(1).replace('.', ',') : null);

export function kevDetail(r) {
  return {
    kicker: 'Kjent utnyttet · CISA KEV',
    title: productName(r.vendor, r.product),
    subtitle: r.name,
    facts: facts([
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
    sources: [displayUrl(nvdLink(r.cve)), 'cisa.gov/known-exploited-vulnerabilities-catalog'].filter(Boolean),
    flag: r.ransomware ? 'Ransomware' : '',
  };
}

export function nvdDetail(c) {
  return {
    kicker: 'Ny sårbarhet · NVD',
    title: c.cve,
    subtitle: `CVSS ${score(c.score) ?? '–'} · ${c.severity === 'CRITICAL' ? 'kritisk' : (c.severity || '').toLowerCase()}`,
    facts: facts([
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
    sources: [displayUrl(nvdLink(c.cve))].filter(Boolean),
    flag: '',
  };
}

export function victimDetail(v) {
  return {
    kicker: 'Ransomware-påstand · ikke verifisert',
    title: v.victim,
    subtitle: `Oppgitt av gruppen ${v.group}`,
    facts: facts([
      ['Gruppe', v.group],
      ['Land', v.country ? country(v.country) : null],
      ['Sektor', v.sector],
      ['Oppdaget på lekkasjeside', fullDate(v.discovered)],
      ['Oppgitt angrepsdato', v.attackdate ? shortDate(v.attackdate) : null],
      ['Datamengde (påstått)', v.dataSize],
    ]),
    body: [
      ['Beskrivelse', v.description],
      ['Merk', 'Påstanden er publisert av en kriminell gruppe og er ikke bekreftet. Virksomheten kan være feilaktig oppgitt.'],
    ].filter(([, t]) => t),
    sources: [displayUrl(v.url) || 'ransomware.live'].filter(Boolean),
    flag: '',
  };
}

export function advisoryDetail(a) {
  return {
    kicker: `Varsel · ${a.source}`,
    title: a.title,
    subtitle: '',
    facts: facts([['Publisert', fullDate(a.published)], ['Utgiver', a.source]]),
    body: [['Sammendrag', a.description]].filter(([, t]) => t),
    sources: [displayUrl(a.url)].filter(Boolean),
    flag: '',
  };
}
