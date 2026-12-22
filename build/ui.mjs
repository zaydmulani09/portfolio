import { createHash } from 'node:crypto';

export const ORIGIN = 'https://zayd.dpdns.org';

export const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

export const num = (n) => (typeof n === 'number' ? n.toLocaleString('en-US') : String(n ?? ''));
export const plural = (n, one, many = `${one}s`) => `${num(n)} ${n === 1 ? one : many}`;

const fmt = (iso, opts) => new Date(iso).toLocaleDateString('en-US', { timeZone: 'UTC', ...opts });
export const dateText = (iso) => fmt(iso, { month: 'short', day: 'numeric', year: 'numeric' });
export const monthText = (iso) => fmt(iso, { month: 'short', year: 'numeric' });
export const when = (iso, text = dateText) => (iso ? `<time datetime="${esc(new Date(iso).toISOString().slice(0, 10))}">${esc(text(iso))}</time>` : '');

export const link = (href, text, attrs = '') => `<a href="${esc(href)}"${attrs ? ` ${attrs}` : ''}>${esc(text)}</a>`;

export const THEME_SCRIPT = "try{var t=localStorage.getItem('theme');if(t)document.documentElement.dataset.theme=t}catch(e){}";

const scriptHash = (s) => `'sha256-${createHash('sha256').update(s).digest('base64')}'`;

export function picture(ctx, file, { sizes = '100vw', eager = false, cls = '', alt } = {}) {
  const big = ctx.images.get(file);
  if (!big) return '';
  const smallName = file.replace(/-(1600|1200)\.webp$/, (m, w) => (w === '1600' ? '-800.webp' : '-600.webp')).replace('-crop-960.', '-crop-480.').replace(/^(p4c\/p4c-\d)\.webp$/, '$1-800.webp');
  const small = smallName !== file ? ctx.images.get(smallName) : null;
  const srcset = small ? ` srcset="/img/${esc(smallName)} ${small.width}w, /img/${esc(file)} ${big.width}w" sizes="${esc(sizes)}"` : '';
  return `<img${cls ? ` class="${cls}"` : ''} src="/img/${esc(file)}"${srcset} width="${big.width}" height="${big.height}" alt="${esc(alt ?? big.alt)}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async">`;
}

export function head(ctx, { title, description, path, og, type = 'website', extra = '', jsonld = [] }) {
  const c = ctx.c;
  const full = title ? `${title} | ${c.identity.name}` : `${c.identity.name}: papers, Rust tools and GPU simulations`;
  const url = `${ORIGIN}${path}`;
  const image = `${ORIGIN}${og || '/og/home.png'}`;
  const frames = [...new Set(ctx.simUrls.map((u) => new URL(u).origin))].join(' ');
  const csp = [
    "default-src 'self'",
    `script-src 'self' ${scriptHash(THEME_SCRIPT)}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    `connect-src 'self' ${frames}`,
    `frame-src ${frames || "'none'"}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'none'",
  ].join('; ');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${esc(csp)}">
<title>${esc(full)}</title>
<meta name="description" content="${esc(description)}">
<meta name="author" content="${esc(c.identity.name)}">
<meta name="color-scheme" content="light dark">
<meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#1d1222" media="(prefers-color-scheme: dark)">
<link rel="canonical" href="${esc(url)}">
<meta property="og:type" content="${type}">
<meta property="og:site_name" content="${esc(c.identity.name)}">
<meta property="og:title" content="${esc(title || c.identity.name)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:image" content="${esc(image)}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title || c.identity.name)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${esc(image)}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="alternate" type="application/atom+xml" title="Writing" href="/feed.xml">
<link rel="alternate" type="application/atom+xml" title="Releases" href="/releases.xml">
<link rel="preload" as="font" type="font/woff2" href="/fonts/schola.woff2" crossorigin>
<link rel="preload" as="font" type="font/woff2" href="/fonts/archivo.woff2" crossorigin>
<link rel="stylesheet" href="${esc(ctx.assets.css)}">
<script>${THEME_SCRIPT}</script>
${extra}${jsonld.map((j) => `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, '\\u003c')}</script>`).join('\n')}
</head>`;
}

const hash = (s) => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

export const oval = (letter, on = false, seed = letter) => `<span class="o m${hash(seed) % 8}${on ? ' on' : ''}" aria-hidden="true"><i>${esc(letter)}</i></span>`;

const NAV = [
  ['A', '/#sheet', 'The 600 questions'],
  ['B', '/projects/', 'Projects', '#projects'],
  ['C', '/research/', 'Papers', '#papers'],
  ['D', '/#simulations', 'Simulations'],
  ['E', '/#books', 'Pages for Change'],
  ['F', '/writing/', 'Writing', '#writing'],
];

export function top(ctx, { path = '' } = {}) {
  const home = path === '/';
  return `
<a class="skip" href="#main">Skip to content</a>
<header class="strip">
  <a class="me" href="/"${home ? ' aria-current="page"' : ''}>${esc(ctx.c.identity.name)}</a>
  <nav aria-label="Main">${NAV.map(([l, href, text, at]) => {
    const here = !home && !href.includes('#') && path.startsWith(href);
    return `<a href="${home ? at || href.slice(1) : href}"${here ? ' class="cur"' : ''}${path === href ? ' aria-current="page"' : ''}>${oval(l, false, text)}${text}</a>`;
  }).join('')}${home ? '' : `<a href="/#find">${oval('S', false, 'find')}Search</a>`}</nav>
</header>`;
}

export function foot(ctx) {
  const c = ctx.c;
  const m = ctx.meta;
  const stale = m.errors.length ? ` ${[...new Set(m.errors.map((e) => esc(e.source.split(':')[0])))].join(' and ')} did not answer this time, so some numbers are from an earlier run.` : '';
  return `
<footer class="tick" id="contact">
  <p class="stop">Stop. This is the end of the ${ctx.path === '/' ? 'site' : 'page'}. You may go back and check your work, or write to <a href="mailto:${esc(c.identity.email)}">${esc(c.identity.email)}</a>.</p>
  <p class="ln h-card"><a class="u-url p-name" rel="me" href="${ORIGIN}/">${esc(c.identity.name)}</a>${c.identity.links.map((l) => `<a class="u-url" rel="me" href="${esc(l.href)}">${esc(l.label)}</a>`).join('')}</p>
  <p class="ln">${link('/feed.xml', 'Writing feed')}${link('/releases.xml', 'Release feed')}${link('/archive/', 'Older versions of this site')}${link('https://github.com/zaydmulani09/portfolio', 'How it is built')}<button type="button" data-theme-toggle>${oval('D', false, 'dark')}<span>Dark paper</span></button></p>
  <p class="fine">A script reads GitHub and the other sources every six hours and rebuilds this page. The last run was ${when(m.generatedAt)}.${stale} There are no cookies. Nothing loads from another site until you start a simulation.</p>
</footer>
<script src="${esc(ctx.assets.js)}" defer></script>`;
}

export function layout(ctx, opts, body) {
  return `${head(ctx, opts)}
<body>${top(ctx, opts)}
<main id="main">
${body}
${foot({ ...ctx, path: opts.path })}
</main>${opts.scripts || ''}
</body>
</html>
`;
}
