import { ORIGIN, esc, num, plural, when, dateText, link, picture, layout, oval } from './ui.mjs';

const person = (c) => ({
  '@context': 'https://schema.org',
  '@type': 'Person',
  name: c.identity.name,
  url: `${ORIGIN}/`,
  email: `mailto:${c.identity.email}`,
  identifier: `https://orcid.org/${c.identity.orcid}`,
  address: { '@type': 'PostalAddress', addressRegion: 'NJ', addressCountry: 'US' },
  jobTitle: 'Founder, Pages for Change',
  sameAs: c.identity.links.map((l) => l.href),
});

const doiUrl = (doi) => `https://doi.org/${doi}`;
const ssrnUrl = (id) => `https://papers.ssrn.com/sol3/papers.cfm?abstract_id=${id}`;
const repoFacts = (r) => [r.language, r.stars > 1 ? plural(r.stars, 'star') : ''].filter(Boolean).join(', ');
const script = (src) => `<script src="${esc(src)}" defer></script>`;
const key = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, '');
const pageOf = (name) => `/projects/${name}/`;

function sentence(name, one) {
  const w = one.split(' ');
  for (let i = 1; i < Math.min(4, w.length); i++) if (key(w.slice(0, i).join('')) === key(name)) return w.slice(i).join(' ');
  return '';
}

function standalone(name, one) {
  const rest = sentence(name, one);
  return rest && !/^(is|are|was)\b/.test(rest) ? rest[0].toUpperCase() + rest.slice(1) : one;
}

const head = (title, text = '', id = '', tag = 'h2') => `<div class="head"${id ? ` id="${id}"` : ''}><${tag}>${title}</${tag}>${text ? `<p>${text}</p>` : ''}</div>`;

function outs(ctx, { r, p, crate, npm }) {
  const post = (ctx.data.posts || []).find((x) => x.repos?.includes(r.name));
  return [
    ['R', 'run it', ctx.demo(r.name)],
    ['C', 'code', r.url],
    ['I', 'install', crate?.url || npm?.url || (p.links?.npm ? `https://www.npmjs.com/package/${p.links.npm}` : p.links?.crate ? `https://crates.io/crates/${p.links.crate}` : '')],
    ['P', 'post', post ? `/writing/${post.slug}/` : ''],
  ];
}

const COLS = '<div class="cols" aria-hidden="true"><span></span><span>run it</span><span>code</span><span>install</span><span>post</span><span></span></div>';

function row(ctx, e, n) {
  const { r, p, title } = e;
  const group = /^(Rust|Python)$/.test(r.language) ? r.language : /Script/.test(r.language) ? 'TypeScript' : 'Other';
  const cells = outs(ctx, e).map(([l, text, href]) => (href ? `<a class="k" href="${esc(href)}" aria-label="${esc(`${title}, ${text}`)}">${oval(l, true, r.name + l)}<u>${text}</u></a>` : oval(l, false, r.name + l)));
  return `<li data-lang="${group}" data-s="${esc(`${r.name} ${p.one} ${r.language} ${r.topics?.join(' ') || ''}`.toLowerCase())}"><b class="n">${n}</b>${cells.join('')}<p><a href="${esc(pageOf(r.name))}">${esc(title)}</a>${sentence(title, p.one) ? '' : '.'} ${esc(sentence(title, p.one) || p.one)} <small>${esc(repoFacts(r))}</small></p></li>`;
}

const OUT = { supported: ['H', 'Held.'], mixed: ['M', 'Mixed.'], refuted: ['F', 'Failed.'] };

function predictions(list, start = 1) {
  return `<div class="cols tf" aria-hidden="true"><span></span><span>held</span><span>mixed</span><span>failed</span><span></span></div>
<ol class="rows tf">${list
    .map((p, i) => {
      const at = OUT[p.outcome]?.[0];
      return `<li><b class="n">${start + i}</b>${['H', 'M', 'F'].map((l) => oval(l, l === at, p.claim + l)).join('')}<details><summary>${esc(p.claim)}<span class="vh"> ${OUT[p.outcome]?.[1] || 'Not tested.'}</span></summary><p>${esc(p.evidence)} ${link(`https://github.com/zaydmulani09/${p.repo}`, p.study)}</p></details></li>`;
    })
    .join('\n')}</ol>`;
}

const allPredictions = (ctx) => ctx.verdicts.flatMap((v) => (v.predictions || []).map((p) => ({ ...p, repo: v.repo, study: v.label })));

function tally(all) {
  const held = all.filter((p) => p.outcome === 'supported').length;
  const failed = all.filter((p) => p.outcome === 'refuted').length;
  const rest = all.length - held - failed;
  return `${num(held)} held and ${num(failed)} failed.${rest ? (rest === 1 ? ' One was mixed or not tested.' : ` The other ${num(rest)} were mixed or not tested.`) : ''}`;
}

function answerSheet(ctx) {
  return `<div class="sw"><fieldset class="pick" data-switch><legend class="vh">Which try to show</legend><label><input type="radio" name="try" value="a" checked>${oval('1', false, 'try1')}First try (AVX2)</label><label><input type="radio" name="try" value="b">${oval('2', false, 'try2')}Second try (AVX)</label></fieldset><button type="button" id="ring" aria-pressed="false">${oval('3', false, 'ring')}Circle the answers that changed</button><output id="score"></output></div>
<button type="button" class="lead" id="lead">Show me one that changed</button>
<div class="desk"><canvas id="cv" tabindex="0" role="application" aria-label="Answer sheet with 600 answers. Arrow keys move between questions."></canvas><aside id="book" aria-live="polite"></aside></div>
<p class="fine">The model is Qwen3-0.6B in Q4_K_M, run with llama.cpp on a laptop. Questions are from MMLU. ${link('https://github.com/zaydmulani09/same-file-different-answers', 'Raw answers')}</p>
<noscript><p>41 of 600 answers changed. The score went from 187 to 190.</p></noscript>`;
}

function simFigure(ctx, sim, i, { eager = false } = {}) {
  const url = ctx.demo(sim.repo);
  if (!url || !ctx.repo(sim.repo)) return '';
  const go = sim.embed ? `<button type="button" data-run="${esc(url)}" data-title="${esc(sim.repo)}">${oval('ABCD'[i] || 'R', false, sim.repo)}<b>${esc(sim.repo)}</b></button>` : `<a class="go" href="${esc(url)}">${oval('ABCD'[i] || 'R', false, sim.repo)}<b>${esc(sim.repo)}</b></a>`;
  return `<figure>${picture(ctx, `sims/${sim.repo}-crop-960.webp`, { sizes: '(min-width: 760px) 45vw, 92vw', eager })}<figcaption>${go} ${esc(sim.say)}${sim.embed ? '' : ' Opens in its own tab.'}</figcaption></figure>`;
}

export function home(ctx) {
  const { c, data } = ctx;
  const pages = ctx.projectPages;
  const total = pages.length;
  const at = new Map(pages.map((e, i) => [e.r.name, total - i]));
  const first = c.featured.map((n) => pages.find((e) => e.r.name === n)).filter(Boolean);
  const fresh = pages.filter((e) => !c.featured.includes(e.r.name)).slice(0, 5);
  const all = allPredictions(ctx);
  const shown = c.showPredictions.map((s) => all.find((p) => p.claim.startsWith(s))).filter(Boolean);
  const star = ctx.repo('mnemo');
  const posts = (data.posts || []).slice(0, 8);
  const p4c = data.p4c;
  const start = [
    ['Paper', '/research/same-file-different-answers/', 'Same File, Different Answers'],
    ['Tool', '/projects/mnemo/', `mnemo${star ? `, ${num(star.stars)} stars` : ''}`],
    ['Simulation', '/projects/slimeroute/', 'slimeroute'],
    ['Star', '/star/', 'Tune it yourself'],
    ['Nonprofit', '#books', 'Pages for Change'],
  ];
  const body = `
<header class="form tick" id="find">
  <div class="namebox"><label for="nm">Name, or search this site</label><div class="boxes"><input id="nm" maxlength="13" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="search" placeholder="ZAYD MULANI"><canvas id="ng" aria-hidden="true"></canvas></div></div>
  <div class="intro"><h1 class="vh">${esc(c.identity.name)}</h1>
    <p class="big">${esc(c.intro.lead)}</p>
    <div id="hits" hidden aria-live="polite"></div>
    <div id="rest"><p>${esc(c.intro.more)}</p>
    <dl class="start">${start.map(([k, href, t]) => `<div><dt>${k}</dt><dd><a href="${href}">${esc(t)}</a></dd></div>`).join('')}</dl></div></div>
  <div class="side"><div class="grade"><b>Grade</b>${[7, 8, 9, 10, 11, 12].map((g) => oval(g, g === 12, `g${g}`)).join('')}</div>
    <div class="look"><b>Looking for</b>${c.looking.map((t, i) => `<p>${oval(i + 1, true, t)}${esc(t)}</p>`).join('')}<b>Before this</b><p>${esc(c.before)}</p><b>Won</b>${c.about.wins.map((w) => `<p>${esc(w.what)}, ${esc(w.when)}</p>`).join('')}<b>Write to</b><p><a href="mailto:${esc(c.identity.email)}">${esc(c.identity.email)}</a></p></div></div>
</header>
<section id="sheet" class="tick">
  ${head('It took the same test twice', 'A small AI model answered these 600 questions two times. It was the same file both times, with no randomness. On the second try the computer did the arithmetic with an older set of CPU instructions. Darker pencil means the model was surer. Switch sheets, then open a question and try it yourself.')}
  ${answerSheet(ctx)}
  <p>${link('/research/same-file-different-answers/#split', 'Watch one answer go wrong')} or ${link('/research/same-file-different-answers/', 'read the paper')}.</p>
</section>
<section id="projects" class="tick">
  ${head('Projects', 'Start with these. A filled bubble is a link.')}
  ${COLS}
  <ol class="rows">${first.map((e) => row(ctx, e, at.get(e.r.name))).join('\n')}</ol>
  <div class="head sub"><h3>Newest</h3></div>
  <ol class="rows">${fresh.map((e) => row(ctx, e, at.get(e.r.name))).join('\n')}</ol>
  <p class="more"><a class="act" href="/projects/">All ${num(total)} projects</a></p>
</section>
<section id="papers" class="tick"><span id="research"></span>
  ${head('Papers', esc(c.research.lead))}
  ${paperList(ctx)}
  ${head('My predictions, graded', `Before I run an experiment I write down what I expect. That makes ${plural(all.length, 'prediction')} so far. ${tally(all)}`)}
  ${predictions(shown)}
  <p class="more"><a class="act" href="/research/#predictions">All ${num(all.length)} predictions</a></p>
</section>
<section id="simulations" class="tick">
  ${head('Simulations', 'These run on your GPU. Fill in a bubble to start one on this page.')}
  <div class="figs">${c.sims.map((s, i) => simFigure(ctx, s, i)).join('')}</div>
</section>
<section id="books" class="tick">
  ${head('Pages for Change')}
  <div class="two"><div><p>${esc(c.p4c.text)}</p><p>More than ${esc(p4c.books)} books so far.${p4c.drive ? ` ${esc(p4c.drive)} of them came in on one day, at the ${esc(c.p4c.event)}.` : ''} ${esc(c.p4c.sponsor)}</p><p>${link(c.p4c.site, 'pagesforchange.org')}</p></div>${picture(ctx, 'p4c/p4c-1.webp', { sizes: '(min-width: 760px) 42vw, 92vw' })}</div>
</section>
${posts.length ? `<section id="writing" class="tick">
  ${head('Writing')}
  ${postList(posts)}
  <p class="more"><a class="act" href="/writing/">All ${num(data.posts.length)} posts</a></p>
</section>` : ''}`;
  return layout(
    ctx,
    {
      title: '',
      description: c.identity.line,
      path: '/',
      scripts: script(ctx.assets.sheet),
      jsonld: [person(c), { '@context': 'https://schema.org', '@type': 'WebSite', name: c.identity.name, url: `${ORIGIN}/` }],
    },
    body,
  );
}

const postList = (posts) => `<ol class="posts">${posts.map((p) => `<li>${when(p.publishedAt)}<a href="/writing/${esc(p.slug)}/">${esc(p.title)}</a></li>`).join('\n')}</ol>`;

function paperLinks(p) {
  return `<p class="ln"><small>${dateText(p.date)}</small>${p.pdf ? link(p.pdf, 'PDF') : ''}${link(doiUrl(p.doi), 'Zenodo')}${p.ssrn ? link(ssrnUrl(p.ssrn), 'SSRN') : ''}${p.repo ? link(`https://github.com/zaydmulani09/${p.repo}`, 'Code and data') : ''}</p>`;
}

function paperList(ctx, tag = 'h3') {
  const o = ctx.c.ongoing;
  return `<div class="pass">${ctx.papers.map((p) => `<article><${tag}><a href="/research/${esc(p.slug)}/">${esc(p.short)}</a></${tag}><p>${esc(p.gist)}</p>${paperLinks(p)}</article>`).join('\n')}
<article><${tag}><a href="/research/${esc(o.slug)}/">${esc(o.title)}</a></${tag}><p>${esc(o.gist)}</p><p class="ln"><small>${esc(o.status)}</small></p></article></div>`;
}

const MATH_A = `<math display="block"><msubsup><mi>A</mi><mrow><mi>i</mi><mi>j</mi></mrow><mi>max</mi></msubsup><mo>=</mo><msub><mi>w</mi><mrow><mi>i</mi><mi>j</mi></mrow></msub><mo>&#8290;</mo><msub><mi>k</mi><mrow><mi>i</mi><mi>j</mi></mrow></msub></math>`;
const MATH_RHO = `<math><mi>&#961;</mi><mo>(</mo><msup><mi>A</mi><mi>max</mi></msup><mo>)</mo><mo>&lt;</mo><mn>1</mn></math>`;
const MATH_BOUND = `<math display="block"><mi>&#923;</mi><mo>(</mo><mi>t</mi><mo>)</mo><mo>&#8804;</mo><msup><mrow><mo>(</mo><mi>I</mi><mo>&#8722;</mo><msup><mrow><mo>(</mo><msup><mi>A</mi><mi>max</mi></msup><mo>)</mo></mrow><mi>T</mi></msup><mo>)</mo></mrow><mrow><mo>&#8722;</mo><mn>1</mn></mrow></msup><mo>&#8290;</mo><msub><mi>&#955;</mi><mi>ext</mi></msub><mo>(</mo><mi>t</mi><mo>)</mo></math>`;

function theorem(c) {
  const t = c.ongoing.theorem;
  return `<div class="theorem">
    <p>${esc(t.setup)}</p>
    ${MATH_A}
    <p>${esc(t.claim).replace('its spectral radius is below 1', `its spectral radius is below 1, ${MATH_RHO}`)}</p>
    ${MATH_BOUND}
    <p class="fine">${esc(t.note)}</p>
  </div>`;
}

function explorer() {
  return `<div class="explorer" data-explorer>
    <div class="ex-controls">
      <fieldset>
        <legend>Service graph</legend>
        <label><input type="radio" name="ex-topo" value="chain"> Chain</label>
        <label><input type="radio" name="ex-topo" value="cycle" checked> Cycle</label>
        <label><input type="radio" name="ex-topo" value="star"> Hub and leaves</label>
      </fieldset>
      <label>Retry budget on every edge, k <output data-ex="kOut">3</output><input type="range" data-ex="k" min="1" max="8" step="1" value="3"></label>
      <label>Share of traffic on each cycle edge, w <output data-ex="wOut">0.20</output><input type="range" data-ex="w" min="0.05" max="0.5" step="0.05" value="0.2"></label>
      <label class="check"><input type="checkbox" data-ex="breaker"> Open a circuit breaker on one edge</label>
    </div>
    <div class="ex-view">
      <svg data-ex="svg" viewBox="0 0 600 340" role="img" aria-label="Service dependency graph for the selected settings"></svg>
      <p class="ex-read" aria-live="polite"><span data-ex="rho">Spectral radius 0.6</span><strong data-ex="verdict">Bounded. With one unit of outside load on every service, none can carry more than 2.5.</strong></p>
    </div>
    <p class="fine">A toy version of the model in the draft: the static worst-case matrix only, with one unit of external load on every service. The default setting is one of the draft's hand-derived test fixtures, a three-service cycle with w = 0.2 and k = 3, where the spectral radius is exactly 0.6 and the ceiling is exactly 2.5 on each service.</p>
  </div>`;
}

export function researchIndex(ctx) {
  const c = ctx.c;
  const studies = ctx.verdicts.filter((v) => v.predictions?.length);
  const all = allPredictions(ctx);
  let n = 1;
  const body = `
<section class="tick">
  ${head('Papers', esc(c.research.lead), '', 'h1')}
  ${paperList(ctx, 'h2')}
</section>
<section class="tick" id="predictions">
  ${head('My predictions, graded', `Each one was written down before the result existed, and the files in the repositories have their own commit dates. ${tally(all)} Open a line to see what the data said.`)}
  ${studies
    .map((v) => {
      const list = v.predictions.map((p) => ({ ...p, repo: v.repo, study: v.label }));
      const out = `<div class="head sub"><h3>${esc(v.label.replace(/^Milestone/, 'Predicting when a classifier is wrong, study').replace('Ternary on UNO Q', 'Small language models on an Arduino UNO Q'))}</h3></div>${predictions(list, n)}`;
      n += list.length;
      return out;
    })
    .join('\n')}
</section>`;
  return layout(
    ctx,
    {
      title: 'Papers',
      description: `${plural(ctx.papers.length, 'solo preprint')} and one draft by Zayd Mulani, with every prediction and how it turned out.`,
      path: '/research/',
      og: '/og/research.png',
      jsonld: [person(c)],
    },
    body,
  );
}

function bibtex(c, p) {
  const [y, m] = p.date.split('-');
  const month = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'][+m - 1];
  return `@misc{${p.key},
  author    = {Mulani, Zayd},
  title     = {${p.title}},
  year      = {${y}},
  month     = ${month},
  publisher = {Zenodo},
  doi       = {${p.doi}},
  url       = {${doiUrl(p.doi)}}
}`;
}

const split = () => `<section class="tick" id="split">
  ${head('Watch one answer go wrong', 'The model writes an answer one word at a time and always takes the likeliest word. When two words are nearly tied, a setting that is only meant to change speed can tip it to the other one, and the rest of the answer follows. Pick a question, then change a setting.')}
  <div id="splitter"><noscript><p>This part needs JavaScript.</p></noscript></div>
</section>`;

export function paperPage(ctx, p) {
  const c = ctx.c;
  const cite = `Mulani, Z. (${p.date.slice(0, 4)}). ${p.title}. Zenodo. ${doiUrl(p.doi)}`;
  const mine = p.repo ? allPredictions(ctx).filter((x) => x.repo === p.repo) : [];
  const live = p.slug === 'same-file-different-answers';
  const extra = `<meta name="citation_title" content="${esc(p.title)}">
<meta name="citation_author" content="Mulani, Zayd">
<meta name="citation_publication_date" content="${esc(p.date.replace(/-/g, '/'))}">
<meta name="citation_doi" content="${esc(p.doi)}">
<meta name="citation_publisher" content="Zenodo">
${p.pdf ? `<meta name="citation_pdf_url" content="${esc(p.pdf)}">\n` : ''}`;
  const body = `
<article>
<section class="tick">
  <div class="lede"><h1>${esc(p.short)}</h1><p class="sub">${esc(p.sub)}</p><p class="big">${esc(p.gist)}</p>${paperLinks(p)}</div>
</section>
${live ? split() : ''}
<section class="tick">
  <div class="read"><div class="prose"><h2>Abstract</h2>
    ${p.abstract.map((a) => `<p>${esc(a)}</p>`).join('\n    ')}
    <h2>Cite</h2><p>${esc(cite)}</p>
    <div class="code"><pre><code id="bib">${esc(bibtex(c, p))}</code></pre><button type="button" class="act" data-copy-from="bib">Copy BibTeX</button></div></div>
    <aside class="facts"><a href="${esc(p.pdf || doiUrl(p.doi))}">${picture(ctx, `papers/${p.slug}-1200.webp`, { sizes: '300px', alt: `First page of the paper ${p.short}` })}</a>
    <dl><div><dt>Kind</dt><dd>${esc(p.kind)}</dd></div><div><dt>DOI</dt><dd><a href="${doiUrl(p.doi)}">${esc(p.doi).replace('/', '/<wbr>')}</a></dd></div>${p.license ? `<div><dt>License</dt><dd>${esc(p.license.toUpperCase())}</dd></div>` : ''}${p.keywords.length ? `<div><dt>Keywords</dt><dd>${p.keywords.map(esc).join(', ')}</dd></div>` : ''}</dl></aside></div>
</section>
${live ? `<section class="tick" id="sheet">${head('All 600 answers', 'Both tries at the multiple choice part. Switch between them, then open a question and try it yourself.')}${answerSheet(ctx)}</section>` : ''}
${mine.length ? `<section class="tick">${head('What I predicted', `Written down before the runs. ${tally(mine)}`)}${predictions(mine)}</section>` : ''}
</article>`;
  return layout(
    ctx,
    {
      title: p.short,
      description: p.gist,
      path: `/research/${p.slug}/`,
      og: `/og/research-${p.slug}.png`,
      type: 'article',
      extra,
      scripts: live ? script(ctx.assets.sheet) + script(ctx.assets.split) : '',
      jsonld: [
        {
          '@context': 'https://schema.org',
          '@type': 'ScholarlyArticle',
          headline: p.title,
          name: p.title,
          author: { '@type': 'Person', name: c.identity.name, url: `${ORIGIN}/`, identifier: `https://orcid.org/${c.identity.orcid}` },
          datePublished: p.date,
          abstract: p.abstract.join(' '),
          keywords: p.keywords.join(', '),
          identifier: doiUrl(p.doi),
          sameAs: [doiUrl(p.doi), ...(p.ssrn ? [`https://doi.org/10.2139/ssrn.${p.ssrn}`] : [])],
          url: `${ORIGIN}/research/${p.slug}/`,
          publisher: { '@type': 'Organization', name: 'Zenodo' },
        },
      ],
    },
    body,
  );
}

export function ongoingPage(ctx) {
  const c = ctx.c;
  const o = c.ongoing;
  const body = `
<article>
<section class="tick"><div class="lede"><h1>${esc(o.title)}</h1><p class="sub">${esc(o.sub)}</p><p class="big">${esc(o.gist)}</p><p class="ln"><small>${esc(o.status)}</small></p></div></section>
<section class="tick">${head('Try to make it blow up', 'Turn the settings until the check can no longer give a guarantee.')}${explorer()}</section>
<section class="tick"><div class="prose">
  <h2>What it is</h2>
  ${o.body.map((p) => `<p>${esc(p)}</p>`).join('\n  ')}
  <h2>The theorem</h2>
  ${theorem(c)}
  <h2>The code</h2>
  <p>The draft comes with ${plural(o.harness.length, 'Python file')}, and every number in it is produced by one of them. The code is not public yet. It goes up with the paper.</p>
  <p>If you work on reliability or queueing and would read a draft, ${link(`mailto:${c.identity.email}?subject=Retry-storm%20draft`, 'write to me')}.</p>
</div></section>
</article>`;
  return layout(ctx, { title: o.title, description: o.gist, path: `/research/${o.slug}/`, og: `/og/research-${o.slug}.png`, type: 'article', scripts: script(ctx.assets.explorer) }, body);
}

export function starPage(ctx) {
  const s = ctx.c.star;
  const body = `
<section class="tick" id="demo">
  ${head(esc(s.title), esc(s.how), '', 'h1')}
  <div id="star"><noscript><p>This part needs JavaScript.</p></noscript></div>
</section>
<section class="tick"><div class="read"><div class="prose">
  ${s.body.map(([h, ...text]) => `<h2>${esc(h)}</h2>${text.map((t) => `<p>${esc(t)}</p>`).join('')}`).join('\n  ')}
</div><aside class="facts"><dl>${s.facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v).replace('1+', '1<wbr>+')}</dd></div>`).join('')}</dl></aside></div>
<p class="fine">${esc(s.credit)} ${s.links.map(([t, u]) => link(u, t)).join(', ')}.</p></section>`;
  return layout(ctx, { title: s.title, description: s.line, path: '/star/', og: '/og/star.png', scripts: script(ctx.assets.star) }, body);
}

export function projectsIndex(ctx) {
  const pages = ctx.projectPages;
  const langs = ['All', 'Rust', 'TypeScript', 'Python', 'Other'];
  const body = `
<section class="tick">
  ${head('Projects', `${num(pages.length)} of them, newest first. A filled bubble is a link.`, '', 'h1')}
  <form class="filter" data-filter><label for="q">Search projects</label><input id="q" type="search" autocomplete="off" spellcheck="false"><fieldset class="pick"><legend class="vh">Language</legend>${langs.map((l, i) => `<label><input type="radio" name="lang" value="${l}"${i ? '' : ' checked'}>${oval(l[0], false, l)}${l}</label>`).join('')}</fieldset><output></output></form>
  ${COLS}
  <ol class="rows">${pages.map((e, i) => row(ctx, e, pages.length - i)).join('\n')}</ol>
</section>`;
  return layout(ctx, { title: 'Projects', description: `${plural(pages.length, 'project')} by Zayd Mulani, mostly Rust tools and browser simulations, with links to run them or read the code.`, path: '/projects/', og: '/og/projects.png' }, body);
}

const DEMOS = {
  rotfix: ['flip', 'Break a file, then fix it', 'This is a real gzip file, and each bubble is one bit of it. A filled bubble is a 1. Pick one to flip it and watch what happens to the text. Repair tries every bubble until the checksum matches again. It is a small version of what rotfix does.'],
  unsynced: ['plug', 'Pull the plug', 'An app is saving an essay over an old draft, and the power goes out. Choose which precautions the app takes and see what could be on the disk afterwards.'],
};

const demoSection = ([id, title, text], tag = 'h2') => `<section class="tick" id="demo">${head(title, text, '', tag)}<div id="${id}"><noscript><p>This part needs JavaScript.</p></noscript></div></section>`;

export function projectPage(ctx, entry, prev, next) {
  const { c } = ctx;
  const { r, p, d, crate, npm, title, auto } = entry;
  const sim = c.sims.find((s) => s.repo === r.name);
  const shot = c.shots.includes(r.name) ? picture(ctx, `shots/${r.name}-1600.webp`, { sizes: '(min-width: 900px) 70vw, 92vw', eager: true }) : '';
  const related = (ctx.data.posts || []).filter((post) => post.repos?.includes(r.name));
  const paper = ctx.papers.find((x) => x.repo === r.name);
  const demo = DEMOS[r.name];
  const acts = [...outs(ctx, entry), ['D', 'docs', p.links?.docs], ['A', 'paper', paper ? `/research/${paper.slug}/` : '']].filter(([, , href]) => href);
  const side = [
    ['Language', esc(r.language)],
    ['Stars', r.stars > 1 ? num(r.stars) : ''],
    ['License', esc(r.license || '')],
    ['Latest release', d?.release ? link(d.release.url, d.release.tag) : ''],
    ['On crates.io', crate ? `${link(crate.url, `v${crate.version}`)}, ${plural(crate.downloads, 'download')}` : ''],
    ['On npm', npm ? link(npm.url, `v${npm.version}`) : ''],
    ['Started', r.createdAt ? when(r.createdAt) : ''],
    ['Last push', r.pushedAt ? when(r.pushedAt) : ''],
  ].filter(([, v]) => v);
  const facts = `<aside class="facts"><dl>${side.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></aside>`;
  const readme = (d?.readme || '').replace(/<a href="#([^"]*)"[^>]*>([\s\S]*?)<\/a>/g, (all, id, text) => (d.readme.includes(`id="${id}"`) ? all : text)).replace(/<h(\d)[\s\S]*?<\/h\1>/g, (h) => h.replace(/\s*[\p{Extended_Pictographic}\u{FE0F}\u{200D}]+\s*/gu, ' ').replace(/> /g, '>'));
  const text = auto
    ? `<div class="prose fetched">${readme ? `<h2>From the README</h2>${readme}` : '<p>There is no README yet. The code is on GitHub.</p>'}</div>`
    : `<div class="prose">
    ${p.body.map((t) => `<p>${esc(t)}</p>`).join('\n    ')}
    ${p.install ? `<h2>Install</h2><div class="code"><pre><code>${esc(p.install)}</code></pre></div>` : ''}
    ${p.facts?.length ? `<h2>Measured</h2><table><tbody>${p.facts.map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</tbody></table>` : ''}
    ${p.limits ? `<h2>Where it stops</h2><p>${esc(p.limits)}</p>` : ''}
    ${related.length ? `<h2>Written up</h2>${related.map((post) => `<p>${link(`/writing/${post.slug}/`, post.title)}</p>`).join('')}` : ''}
  </div>`;
  const body = `
<article>
<section class="tick"><div class="lede"><h1>${esc(title)}</h1><p class="big">${esc(standalone(title, p.one))}</p><p class="acts">${acts.map(([l, t, href]) => `<a href="${esc(href)}">${oval(l, true, r.name + l)}${t}</a>`).join('')}</p></div>
${sim ? `<div class="figs one">${simFigure(ctx, sim, 0, { eager: true })}</div>` : shot ? `<div class="shot">${shot}</div>` : ''}</section>
${demo ? demoSection(demo) : ''}
<section class="tick"><div class="read">${text}${facts}</div>
${!auto && readme ? `<details class="readme"><summary>${oval('R', false, 'readme')}Read the README</summary><div class="prose fetched">${readme}</div></details>` : ''}
<nav class="pager" aria-label="More projects">${prev ? `<a href="${esc(pageOf(prev.r.name))}"><small>Newer</small>${esc(prev.title)}</a>` : '<span></span>'}${next ? `<a href="${esc(pageOf(next.r.name))}"><small>Older</small>${esc(next.title)}</a>` : ''}</nav></section>
</article>`;
  return layout(
    ctx,
    {
      title,
      description: p.one,
      path: pageOf(r.name),
      og: `/og/projects-${r.name}.png`,
      scripts: demo ? script(ctx.assets[demo[0]]) : '',
      jsonld: [
        {
          '@context': 'https://schema.org',
          '@type': 'SoftwareSourceCode',
          name: title,
          description: p.one,
          codeRepository: r.url,
          programmingLanguage: r.language || undefined,
          license: r.license || undefined,
          author: { '@type': 'Person', name: c.identity.name, url: `${ORIGIN}/` },
          url: `${ORIGIN}${pageOf(r.name)}`,
        },
      ],
    },
    body,
  );
}

export function writingIndex(ctx) {
  const { data } = ctx;
  const posts = data.posts || [];
  const body = `
<section class="tick">
  ${head('Writing', `${plural(posts.length, 'post')}. Each one is about something I built and what broke. They go up on dev.to first and are kept here in full.`, '', 'h1')}
  ${postList(posts)}
  <p class="more">${link('/feed.xml', 'Subscribe to the feed')}</p>
</section>
${data.hn?.length ? `<section class="tick">${head('On Hacker News')}<ol class="posts">${data.hn.map((h) => `<li>${when(h.createdAt)}<span><a href="${esc(h.url)}">${esc(h.title)}</a> <small>${plural(h.points, 'point')}, ${plural(h.comments, 'comment')}</small></span></li>`).join('')}</ol></section>` : ''}`;
  return layout(ctx, { title: 'Writing', description: `${plural(posts.length, 'post')} by Zayd Mulani about building Rust tools and local language-model software.`, path: '/writing/', og: '/og/writing.png' }, body);
}

export function postPage(ctx, post, prev, next) {
  const c = ctx.c;
  const projects = (post.repos || []).map((n) => ctx.projectPages.find((e) => e.r.name === n)).filter(Boolean);
  const body = `
<article class="post">
<section class="tick"><div class="lede"><h1>${esc(post.title)}</h1><p class="ln"><small>${when(post.publishedAt)}</small><small>${post.minutes} min read</small>${link(post.url, 'On dev.to')}${projects.map((e) => link(pageOf(e.r.name), `About ${e.title}`)).join('')}</p></div></section>
<section class="tick"><div class="prose fetched">${post.html || `<p>${esc(post.description)}</p><p>${link(post.url, 'Read it on dev.to')}.</p>`}</div>
<nav class="pager" aria-label="More writing">${prev ? `<a href="/writing/${esc(prev.slug)}/"><small>Newer</small>${esc(prev.title)}</a>` : '<span></span>'}${next ? `<a href="/writing/${esc(next.slug)}/"><small>Older</small>${esc(next.title)}</a>` : ''}</nav></section>
</article>`;
  return layout(
    ctx,
    {
      title: post.title,
      description: post.description || post.title,
      path: `/writing/${post.slug}/`,
      og: `/og/writing-${post.slug}.png`,
      type: 'article',
      jsonld: [
        {
          '@context': 'https://schema.org',
          '@type': 'BlogPosting',
          headline: post.title,
          datePublished: post.publishedAt,
          author: { '@type': 'Person', name: c.identity.name, url: `${ORIGIN}/` },
          url: `${ORIGIN}/writing/${post.slug}/`,
          sameAs: post.url,
        },
      ],
    },
    body,
  );
}

export function archivePage(ctx) {
  const c = ctx.c;
  const body = `
<section class="tick">
  ${head('Older versions', `I keep the old versions of this site online, unchanged. This one is version ${c.version.current}.`, '', 'h1')}
  <ol class="rows plain">${c.version.past.map((v) => `<li><b class="n">${v.n}</b><p><a href="${esc(v.path)}">Version ${v.n}</a> ${esc(v.note)} <small>Replaced ${when(v.retired)}</small></p></li>`).join('\n')}</ol>
</section>`;
  return layout(ctx, { title: 'Older versions', description: 'Earlier versions of zayd.dpdns.org, still online and unchanged.', path: '/archive/', og: '/og/archive.png' }, body);
}

export function notFound(ctx) {
  const body = `
<section class="tick"><div class="lede"><h1>This page is not here</h1><p class="big">Nothing on this site has that address. The links at the top still work, and so does the ${link('/#find', 'search')}.</p></div></section>
${demoSection(['plug', 'How a file goes missing', DEMOS.unsynced[2]])}`;
  return layout(ctx, { title: 'Not found', description: 'This page does not exist.', path: '/404.html', scripts: script(ctx.assets.plug) }, body).replace('<meta name="author"', '<meta name="robots" content="noindex">\n<meta name="author"');
}

const xml = (s) => esc(s).replace(/'/g, '&apos;');

export function writingFeed(ctx) {
  const c = ctx.c;
  const posts = ctx.data.posts || [];
  return `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>${xml(c.identity.name)}: writing</title>
  <link href="${ORIGIN}/feed.xml" rel="self"/>
  <link href="${ORIGIN}/writing/"/>
  <id>${ORIGIN}/writing/</id>
  <updated>${new Date(posts[0]?.publishedAt || ctx.meta.generatedAt).toISOString()}</updated>
  <author><name>${xml(c.identity.name)}</name></author>
${posts
  .map(
    (p) => `  <entry>
    <title>${xml(p.title)}</title>
    <link href="${ORIGIN}/writing/${p.slug}/"/>
    <id>${ORIGIN}/writing/${p.slug}/</id>
    <published>${new Date(p.publishedAt).toISOString()}</published>
    <updated>${new Date(p.publishedAt).toISOString()}</updated>
    <summary>${xml(p.description)}</summary>
  </entry>`,
  )
  .join('\n')}
</feed>
`;
}

export function releaseFeed(ctx) {
  const c = ctx.c;
  const releases = ctx.projectPages
    .filter((x) => x.d?.release)
    .map((x) => ({ repo: x.r.name, ...x.d.release }))
    .sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));
  return `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>${xml(c.identity.name)}: releases</title>
  <link href="${ORIGIN}/releases.xml" rel="self"/>
  <link href="${ORIGIN}/projects/"/>
  <id>${ORIGIN}/releases.xml</id>
  <updated>${new Date(releases[0]?.publishedAt || ctx.meta.generatedAt).toISOString()}</updated>
  <author><name>${xml(c.identity.name)}</name></author>
${releases
  .map(
    (r) => `  <entry>
    <title>${xml(r.repo)} ${xml(r.tag)}</title>
    <link href="${xml(r.url)}"/>
    <id>${xml(r.url)}</id>
    <updated>${new Date(r.publishedAt).toISOString()}</updated>
    <summary>${xml(r.repo)} released ${xml(r.tag)}.</summary>
  </entry>`,
  )
  .join('\n')}
</feed>
`;
}

export function sitemap(paths, day) {
  return `<?xml version="1.0" encoding="utf-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map((p) => `  <url><loc>${ORIGIN}${p}</loc><lastmod>${day}</lastmod></url>`).join('\n')}
</urlset>
`;
}

export function searchIndex(ctx) {
  const c = ctx.c;
  const mail = `mailto:${c.identity.email}`;
  return [
    ...ctx.papers.map((p) => ({ t: p.short, u: `/research/${p.slug}/`, d: p.gist, s: `paper research ${p.sub} ${p.keywords.join(' ')} language model llm ai` })),
    { t: c.ongoing.title, u: `/research/${c.ongoing.slug}/`, d: c.ongoing.gist, s: 'paper research draft' },
    ...ctx.projectPages.map((x) => ({ t: x.title, u: pageOf(x.r.name), d: sentence(x.title, x.p.one) || x.p.one, s: `project ${x.r.language} ${(x.r.topics || []).join(' ')}` })),
    ...(ctx.data.posts || []).map((p) => ({ t: p.title, u: `/writing/${p.slug}/`, d: '', s: `post writing blog ${(p.tags || []).join(' ')}` })),
    { t: ctx.c.star.title, u: '/star/', d: ctx.c.star.line, s: 'star astronomy space variable binary light curve ztf demo' },
    { t: 'Pages for Change', u: '/#books', d: 'The student nonprofit I founded.', s: 'books nonprofit charity p4c' },
    { t: 'Email me', u: mail, d: c.identity.email, s: 'contact email hire internship address' },
    ...c.identity.links.map((l) => ({ t: l.label, u: l.href, d: '', s: 'contact profile social' })),
    { t: 'Older versions', u: '/archive/', d: '', s: 'archive past site' },
  ];
}
