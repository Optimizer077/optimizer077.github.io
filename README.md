# Academic Portfolio — Static Site

A lightweight static academic website. Pure **HTML + CSS + vanilla JS** — no build step, no frameworks, deploys directly to GitHub Pages.

---

## Pages

| File | Purpose |
|---|---|
| `index.html` | Home page — bio, research interests, news, publications, experience, projects, honors |
| `reading.html` | Paper reading list, auto-populated from Zotero CSV exports |
| `seminar.html` | Lab seminar slide decks (Google Slides embeds) |

---

## Reading List

Papers are loaded from CSV files in the repo root. Each CSV maps to one section in `reading.html`:

| CSV file | Section |
|---|---|
| `Autonomous_Drive.csv` | VLN / VLA / Autonomous Driving |
| `vlm.csv` | Vision-Language / Multimodal Models |
| `reasoning.csv` | Reasoning Models |
| `token.csv` | Token Reduction |
| `diffusion.csv` | Diffusion Models |
| `inr.csv` | Implicit Neural Representations |
| `retrieval.csv` | Instance Retrieval |
| `mri.csv` | MRI Papers |
| `hyperspectral.csv` | Hyperspectral Imaging |
| `misc.csv` | Misc / Interesting Papers |

`assets/js/reading.js` fetches each CSV at page load, merges papers that appear in several topics, and renders a searchable list with topic chips, a papers-per-year chart (click a bar to filter), a "recently added" strip (from Zotero's `Date Added`), and abs/PDF/DOI links. Filters are kept in the URL hash, e.g. `reading.html#q=diffusion&topic=vlm`. No build step required.

---

## Syncing from Zotero

Run `zotero_sync.py` to refresh the CSVs directly from your local Zotero library:

```bash
# Refresh all sections silently
python zotero_sync.py --refresh

# Interactive — choose which sections to update
python zotero_sync.py
```

Requirements: Python 3 (stdlib only). Zotero must be installed locally. The script copies the Zotero SQLite to a temp file so Zotero can stay open while syncing.

After running, commit and push the updated CSV files to publish changes.

---

## Structure

```
optimizer077.github.io/
├── index.html
├── reading.html
├── seminar.html
├── style.css
├── zotero_sync.py        # Zotero -> CSV sync utility
├── build_math.py         # LaTeX -> MathML for the equations, plus the BibTeX blocks
├── stamp_assets.py       # adds ?v=<hash> to CSS/JS links before a deploy
├── Autonomous_Drive.csv
├── vlm.csv
├── reasoning.csv
├── diffusion.csv
├── inr.csv
├── token.csv
├── retrieval.csv
├── mri.csv
├── hyperspectral.csv
├── misc.csv
├── 404.html              # Custom not-found page (served by GitHub Pages)
├── favicon.svg, apple-touch-icon.png
├── robots.txt, sitemap.xml
├── assets/
│   ├── meta/og-card.png  # Link-preview image (Open Graph / X)
│   ├── img/              # Profile photo (portrait.webp is what the site loads)
│   ├── Pub/              # Publication thumbnail images
│   └── js/
│       ├── site.js       # Nav, theme toggle, "show all" lists, GitHub stars, figure lightbox, BibTeX copy
│       ├── gemma-chat.js # Ask-about-Ali chat: instant answers, optional on-device Gemma 4 E2B (MediaPipe / WebGPU)
│       ├── gemma-rag.js  # Retrieval for the chat: passages from this page, BM25, no model download
│       ├── ali-facts.js  # Hand-written facts the page does not state in one place (nationality, career order)
│       └── reading.js    # Reading page: search, filters, year chart
└── _includes/
    └── header.html
```

---

## Design

The site is still on purpose: no animation, no canvas, small pictures and one plain column. The last part of `style.css`
(after `==== Minimal layer ====`) sets this and overrides the rules above it. Longer material stays on the page but is folded:
equations and the SPAN-INR architecture figure (`<details class="more">`), older news and side projects ("Show all", `foldList` in
`site.js`). Publication figures open large on click. The earlier animated version is in the git history before this layer.

### Equations and citations

`build_math.py` (Python, standard library only) turns the LaTeX written in it into MathML, which browsers typeset
natively, so no maths library is loaded. Run `python build_math.py` after editing it: it rewrites the blocks between the `<!--math:…-->` and `<!--cite:…-->` markers in
`index.html` (each publication's key equation and its BibTeX "Cite" panel with a copy button).
`python build_math.py --check` only parses everything. The I-INR and DescanDiffusion equations are quoted from their
papers; the FCRN and KMBE ones are marked "schematically" because those papers' full text was not available to check.

### Ask Gemma (the side tab on the homepage)

The **Ask Gemma** tab sits on the right edge of the homepage, the reading list and the seminar page, at every screen
size. The first click loads three files listed in its `data-scripts` attribute (`ali-facts.js`, `gemma-rag.js`,
`gemma-chat.js`; `stamp_assets.py` fingerprints them like the other assets) and opens a panel to the left of the tab.

**Instant answers need no download.** `gemma-rag.js` reads the homepage's text (About, news, learning, side projects,
publications with their equations and captions, patents, experience, projects, honors) plus `ali-facts.js`, splits it into passages
of at most 520 characters and ranks them for a question with BM25 (light stemming, stop words, a few intent
expansions such as "from" → nationality, "paper" → publications). Without the model, the panel shows the best passages
and a "From:" row of links. On the homepage the passages come from the live DOM and a link scrolls to the passage and
marks it; on the other pages `index.html` is fetched once and read the same way, and a link opens the homepage section.
Editing the homepage therefore updates what the chat knows; only `ali-facts.js` needs editing by hand, for things the
page does not say in one place. A question about something the page does not mention gets no passages and the reply
"I could not find that on this page", not the nearest topic.

**Optional on-device model.** *Download & run* (*Load Gemma* once the model is saved) fetches
[`litert-community/gemma-4-E2B-it-litert-lm`](https://huggingface.co/litert-community/gemma-4-E2B-it-litert-lm)
(`gemma-4-E2B-it-web.task`, ~2.0 GB, Apache-2.0) and runs it with `@mediapipe/tasks-genai@0.10.29` on WebGPU. Before
anything is downloaded it warns about size, battery and memory (with extra warnings on phones and metered
connections). The model is saved in the Origin Private File System after the first download and runs entirely in the
browser. With the model loaded, each question is answered from the retrieved passages (the prompt keeps to 1300 of the
model's 2048 tokens: the weakest passage is dropped first, then the oldest exchange). The system prompt states that Ali
is from Pakistan and is not Korean, because the page mentions Korea often (Kyung Hee University, a Korean patent).

To test the prompt without the 2 GB download, set `window.__gemmaMock = { sizeInTokens, generateResponse, … }` before
clicking *Load Gemma*; the chat then uses that object in place of the model.

---

## Local Preview

```bash
python -m http.server 8080
```

Then open `http://localhost:8080`. (Direct `file://` access may block CSV fetches in some browsers.)

---

## Deployment

1. If you changed an equation or a BibTeX entry in `build_math.py`, run `python build_math.py` first.
   Then, if you changed `style.css` or anything in `assets/js/`, run `python stamp_assets.py`. It adds a content
   fingerprint (`?v=…`) to those links so phones and browsers download the new files immediately instead of
   using a cached copy.
2. Push to the `main` branch — GitHub Pages serves the site automatically (desktop and mobile are the same
   responsive pages).
