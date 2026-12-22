import { undash } from './sources.mjs';

const SWAPS = [
  [/\bdelv(?:e|es|ed|ing) into\b/gi, 'look at'],
  [/\bintricate\b/gi, 'detailed'],
  [/\btapestry\b/gi, 'mix'],
  [/\bpivotal\b/gi, 'important'],
  [/\bcrucial\b/gi, 'important'],
  [/\bunderscores\b(?= (?:the|that|how|why))/gi, 'shows'],
  [/\blandscape\b/gi, 'field'],
  [/\bfostering\b/gi, 'building'],
  [/\bfosters?\b/gi, 'build'],
  [/\btestament to\b/gi, 'sign of'],
  [/\benhances\b/gi, 'improves'],
  [/\benhanced\b/gi, 'improved'],
  [/\benhancing\b/gi, 'improving'],
  [/\benhance(ments?)?\b/gi, (m, s) => (s ? `improve${s}` : 'improve')],
  [/\bjourney\b/gi, 'path'],
  [/\bpassionate about\b/gi, 'interested in'],
  [/\bpassion\b/gi, 'interest'],
  [/\b(?:furthermore|additionally|moreover),?\s+(\w)/gi, (m, a) => a.toUpperCase()],
];

const HYPE = /\b(?:blazing(?:ly)?[ -]fast|lightning[ -]fast|cutting[ -]edge|state[ -]of[ -]the[ -]art|next[ -]gen(?:eration)?|world[ -]class|production[ -]ready|seamless(?:ly)?|effortless(?:ly)?|powerful|robust|revolutionary|innovative|modern|beautiful|simple yet|AI[ -]powered)\b,?\s*/gi;

const sameCase = (from, to) => (/^[A-Z]/.test(from) ? to[0].toUpperCase() + to.slice(1) : to);

export const plainWords = (s) => SWAPS.reduce((t, [re, to]) => t.replace(re, (...a) => sameCase(a[0], typeof to === 'function' ? to(...a) : to)), String(s ?? ''));

export const plainHtml = (html) =>
  String(html ?? '')
    .split(/(<pre[\s\S]*?<\/pre>|<code[\s\S]*?<\/code>|<[^>]+>)/)
    .map((part, i) => (i % 2 ? part : plainWords(part)))
    .join('');

const words = (s) => s.trim().split(/\s+/).length;

const ITEM = "[\\w/.+#-]+(?: [\\w/.+#-]+){0,2}";
const OXFORD = new RegExp("(^|\\s)(" + ITEM + "), (" + ITEM + "), and ([\\w/.+#-]+)", 'g');
const SHORT = /(^|\b(?:with|for|of|in|on|using|between|into|to|reads|uses|supports|combines) )([\w/.+#-]+), ([\w/.+#-]+) and ([\w/.+#-]+)/gi;

function untriple(s) {
  const lead = s.match(/^([^:]{12,}):\s+(.+)$/);
  if (lead && words(lead[1]) >= 3 && (lead[2].match(/,/g) || []).length >= 2) return lead[1];
  const swap = (m, pre, x, y, z, at, all) => (/,\s*$/.test(all.slice(0, at)) ? m : `${pre}${x} and ${y}, plus ${z}`);
  return s.replace(OXFORD, swap).replace(SHORT, swap);
}

const DANGLING = /[\s,;:(]+(?:(?:and|or|by|to|of|for|with|which|that|the|a|an|in|on|from|between|its|their|as|at|per|into)[\s,;:(]*)*$/i;

function fit(s, max) {
  if (s.length > max) {
    s = s.slice(0, max + 1).replace(/\s+\S*$/, '');
    const at = Math.max(...[', ', '; ', ' that ', ' with ', ' for ', ' and ', ' by '].map((k) => s.lastIndexOf(k)));
    if (at > max * 0.4) s = s.slice(0, at);
    for (let m; (m = s.match(/^(.*\S),\s+([^,]+)$/)) && words(m[2]) <= 3 && m[1].length > max * 0.35; ) s = m[1];
  }
  const open = s.lastIndexOf('(');
  if (open > s.lastIndexOf(')')) s = s.slice(0, open);
  return `${s} `.replace(DANGLING, '');
}

const key = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');

export function cleanLine(raw, name = '', max = 170) {
  let s = String(raw ?? '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}\u{20E3}]/gu, '')
    .replace(/[*`_~]{1,3}(\S(?:.*?\S)?)[*`_~]{1,3}/g, '$1')
    .replace(/\s+-{1,2}\s+/g, ', ')
    .replace(/\s\+\s/g, ' and ');
  s = undash(s);
  const first = s.match(/^(.{2,40}?)(?:\s*[:,|]\s*|\s+is\s+)(.+)$/);
  if (first && key(first[1]) === key(name)) s = first[2];
  else if (key(s.split(' ')[0]) === key(name) && /^\S+ [a-z]/.test(s)) s = s.replace(/^\S+ /, '');
  s = s.split(/(?<=[a-z0-9)\]][.!?])\s+(?=["'(]?[A-Z0-9])/)[0];
  s = s
    .replace(/^.*\bnot (?:just |only |merely |simply )?(?:another |a |an )?[^,;.]+[,;.]\s*(?:it'?s|it is|but(?: also)?)\s+/i, '')
    .replace(/\b(?:everything|anything|all|ranging) from (.+?) to ([\w-]+(?: [\w-]+)?)/gi, '$1 and $2')
    .replace(HYPE, '');
  s = plainWords(untriple(s))
    .replace(/!+/g, '.')
    .replace(/\s+([,.;:])(?=\s|$)/g, '$1')
    .replace(/\(\s*\)/g, '')
    .replace(/\s+/g, ' ')
    .replace(/^[\s,;:.|-]+|[\s,;:.|-]+$/g, '');
  s = s.replace(/^(an? [\w./ -]{2,30}), ([a-z]{3,}s) (?!(?:for|and|or|with|in|on|to|from) )/i, '$1 that $2 ');
  const asks = s.endsWith('?');
  s = fit(s, max);
  if (asks && !s.endsWith('?')) return '';
  if (words(s) < 3 || s.length < 14) return '';
  return `${s[0].toUpperCase()}${s.slice(1)}${/[?]$/.test(s) ? '' : '.'}`;
}

export function cleanName(name) {
  const s = String(name).replace(/_+/g, '-').replace(/-{2,}/g, '-').replace(/^-|-$/g, '');
  return s.length > 40 ? `${s.slice(0, 38).replace(/-[^-]*$/, '')}` : s;
}

function readmeLine(html, name) {
  const body = String(html ?? '').replace(/<(pre|table|ul|ol|blockquote|details)\b[\s\S]*?<\/\1>/gi, '');
  for (const m of body.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/gi)) {
    const line = cleanLine(m[1].replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'"), name);
    if (line) return line;
  }
  return '';
}

const JUNK = /^(?:test|tests|testing|tmp|temp|foo|bar|baz|asdf|qwerty|untitled|hello-?world|playground|sandbox|scratch|dummy|sample|example|my-?repo|new-?repo|repo|demo)(?:[-_]?\w{0,4})?$|(?:^|[-_])(?:test|tmp|temp|dummy|scratch|untitled)(?:[-_]\d*)?$|-test-|\.github\.io$|^\.github$/i;

export const isJunk = (r) => JUNK.test(r.name) || /\b(?:test repo(?:sitory)?|just testing|ignore this|template for)\b/i.test(r.description || '');

export function judge(r, detail) {
  if (r.fork || r.archived || r.private) return { keep: false, why: 'fork, archived or private' };
  if (isJunk(r)) return { keep: false, why: 'junk name or description' };
  if (!detail?.head) return { keep: false, why: 'no commits' };
  const line = cleanLine(r.description, r.name) || readmeLine(detail.readme, r.name);
  if (!line) return { keep: false, why: 'nothing says what it is' };
  if (!detail.readme && !r.language) return { keep: false, why: 'no code and no README' };
  return { keep: true, title: cleanName(r.name), line };
}
