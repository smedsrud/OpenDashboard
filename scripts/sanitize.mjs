// Shared validation helpers. Every value that leaves the pipeline passes through here.
// Upstream data (especially ransomware leak-site claims and RSS) is treated as hostile.

export const ALLOWED_LINK_HOSTS = [
  'nvd.nist.gov',
  'www.cisa.gov',
  'cisa.gov',
  'nsm.no',
  'cert.europa.eu',
  'www.ransomware.live',
  'ransomware.live',
  'www.first.org',
  'www.cve.org',
];

const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F​-‏‪-‮⁦-⁩﻿]/g;

/** Plain text only: no markup, no control/bidi characters, bounded length. */
export function text(value, max = 200) {
  if (value === null || value === undefined) return '';
  let s = String(value);
  // Paragraph and line breaks in markup become blank lines so long texts keep their structure.
  s = s.replace(/<\s*(br|\/p|\/li|\/h[1-6]|\/div|\/tr)\b[^>]*>/gi, '\n\n');
  s = s.replace(/<[^>]*>/g, ' ');
  s = s.replace(CONTROL_CHARS, '');
  s = s.replace(/[ \t\r\f\v\u00a0]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{2,}/g, '\n\n').replace(/(?<!\n)\n(?!\n)/g, ' ').trim();
  if (s.length > max) s = s.slice(0, max - 1).trimEnd() + '…';
  return s;
}

export function isSafeUrl(value) {
  if (typeof value !== 'string' || value.length > 500) return false;
  try {
    const u = new URL(value);
    return u.protocol === 'https:' && !u.username && !u.password && !u.port &&
      ALLOWED_LINK_HOSTS.includes(u.hostname);
  } catch {
    return false;
  }
}

/**
 * External reference links (vendor advisories) as given by CISA KEV and NVD.
 * Any host is allowed, but only plain https URLs: no credentials, no ports, no IP addresses.
 */
export function extUrl(value) {
  const s = typeof value === 'string' ? value.trim() : '';
  if (!s || s.length > 500) return null;
  try {
    const u = new URL(s);
    if (u.protocol !== 'https:' || u.username || u.password || u.port) return null;
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(u.hostname)) return null; // real domain names only
    return u.href;
  } catch {
    return null;
  }
}

export function extUrls(list, max = 6) {
  return [...new Set((Array.isArray(list) ? list : []).map(extUrl).filter(Boolean))].slice(0, max);
}

export function url(value) {
  const s = typeof value === 'string' ? value.trim() : '';
  return isSafeUrl(s) ? new URL(s).href : null;
}

const CVE_RE = /^CVE-\d{4}-\d{4,7}$/;
export function cve(value) {
  const s = typeof value === 'string' ? value.trim().toUpperCase() : '';
  return CVE_RE.test(s) ? s : null;
}

/** Accepts ISO, "YYYY-MM-DD", "YYYY-MM-DD HH:MM:SS(.ffffff)", RFC 822. Returns ISO or null. */
export function date(value, { allowFuture = false } = {}) {
  if (!value) return null;
  let s = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.test(s)) s = s.replace(' ', 'T');
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(s)) s += 'Z';
  const t = Date.parse(s);
  if (!Number.isFinite(t)) return null;
  const year = new Date(t).getUTCFullYear();
  if (year < 1999 || (!allowFuture && t > Date.now() + 2 * 86400e3) || year > 2100) return null;
  return new Date(t).toISOString();
}

export function day(value, opts) {
  const d = date(value, opts);
  return d ? d.slice(0, 10) : null;
}

export function num(value, min, max) {
  const n = typeof value === 'number' ? value : Number.parseFloat(value);
  if (!Number.isFinite(n) || n < min || n > max) return null;
  return n;
}

export function cwes(list) {
  return (Array.isArray(list) ? list : [])
    .map((c) => (typeof c === 'string' ? c.trim().toUpperCase() : ''))
    .filter((c, i, a) => /^CWE-\d{1,5}$/.test(c) && a.indexOf(c) === i)
    .slice(0, 6);
}

export function cvssVector(value) {
  const s = typeof value === 'string' ? value.trim() : '';
  return /^CVSS:[34]\.[01]\/[A-Z0-9:\/.]{10,200}$/.test(s) ? s : null;
}

export function countryCode(value) {
  const s = typeof value === 'string' ? value.trim().toUpperCase() : '';
  return /^[A-Z]{2}$/.test(s) ? s : null;
}

/**
 * Final pass over the complete output (also over previous data reused as fallback):
 * bounded depth/size, strings cleaned, any key named "url" re-checked against the allowlist.
 */
export function deepClean(node, depth = 0, maxArray = 500) {
  if (depth > 8) return null;
  if (node === null || typeof node === 'boolean') return node;
  if (typeof node === 'number') return Number.isFinite(node) ? node : null;
  if (typeof node === 'string') return text(node, 6000);
  if (Array.isArray(node)) return node.slice(0, maxArray).map((v) => deepClean(v, depth + 1, maxArray));
  if (typeof node === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(node).slice(0, 100)) {
      if (!/^[A-Za-z0-9_]{1,40}$/.test(k)) continue;
      out[k] = k === 'url' ? url(v) : k === 'refs' ? extUrls(v) : deepClean(v, depth + 1, maxArray);
    }
    return out;
  }
  return null;
}
