# zayd.dpdns.org

Personal site of Zayd Mulani, laid out like a multiple choice answer sheet. It is
rebuilt from live sources every six hours.

Stars, releases, crate and npm versions, Hacker News points, post dates and the
Pages for Change book counts are fetched at build time. Prose lives in
`content.json` and `content/`.

A new public repo gets a row and a page on the next run. `build/auto.mjs` writes its
name and one-line description from the repo's own description or README, in the
style of the rest of the site. Forks, empty repos and junk names are skipped. A
line in `content/lines.json` or a write-up in `content/projects-*.json` replaces
the automatic text.

## Layout

```
content.json          site copy: identity, papers, research draft, featured list
content/              per-project write-ups and the predictions table
build/build.mjs       fetch everything, render, write dist/
build/sources.mjs     every network call, each one allowed to fail
build/pages.mjs       HTML for every page, feeds, sitemap, search index
build/ui.mjs          shared head, header, footer and helpers
build/clean.mjs       cleans README and post HTML, copies images locally
build/og.mjs          one Open Graph image per page
build/check.mjs       checks the retry-storm explorer against the draft's numbers
build/auto.mjs        turns a new repo into a row and a page
build/auto-check.mjs  tests for that
site/sheet.js         the 600 answers
site/split.js         one answer splitting under different settings
site/flip.js          the gzip file you can break and repair
site/plug.js          what a power cut can leave on a disk
site/star.js          a real star you tune until its dips show up
site/                 static assets copied into dist/
site/v/<n>/           earlier versions, frozen
```

## Build

```bash
npm ci
node build/build.mjs               # live
node build/build.mjs --save-cache  # live, and keep a snapshot in build/cache.json
node build/build.mjs --offline     # from the snapshot, for layout work
npx serve dist
```

| Variable | Effect if missing |
| --- | --- |
| `GITHUB_TOKEN` | API limit drops to 60 an hour |
| `VERCEL_TOKEN` | demo URLs fall back to each repo's homepage field |

## Sources

| Source | Used for |
| --- | --- |
| GitHub REST | repos, stars, releases, READMEs |
| Zenodo | paper titles, abstracts, keywords, PDFs |
| Crossref | SSRN posting dates |
| dev.to | full posts, copied here with images |
| crates.io, npm | package versions and downloads |
| Hacker News (Algolia) | points on submissions |
| pagesforchange.org/llms.txt | books collected and other public counts |

If a source fails, the build reuses the matching part of the live
`/build.json` and says so in the footer. It exits non-zero only when the repo
list or the paper metadata is missing with nothing to fall back on, so a bad
run leaves the previous deploy up.

## Privacy

No cookies, no analytics, no third-party requests on load. The simulations load
in a frame only after you start one, and the Content Security Policy
allows those origins and nothing else. `localStorage` holds only the theme
choice.

## Paths

| Path | What |
| --- | --- |
| `/research/` | papers, the retry-storm draft, predictions and outcomes |
| `/research/<slug>/` | abstract, BibTeX, links per paper |
| `/projects/` and `/projects/<repo>/` | every public repo, with write-ups for the main ones |
| `/writing/` and `/writing/<slug>/` | posts |
| `/feed.xml`, `/releases.xml` | Atom feeds for posts and releases |
| `/search.json` | index for the search boxes on the home page |
| `/build.json` | the data the site was rendered from |
| `/v/<n>/` | earlier versions, `noindex` |

## Deploy

GitHub Pages through `.github/workflows/deploy.yml`, on every push to `main`
and every six hours.

Fonts are TeX Gyre Schola and Archivo. Their licenses are in `site/fonts/LICENSE.txt`.
