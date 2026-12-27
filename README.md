# Feras Almomani · Portfolio

**Live:** https://ferasalmomani.github.io/portfolio/ · **CV:** [PDF](cv/Feras_Almomani_CV.pdf) · [Word](cv/Feras_Almomani_CV.docx)

[![Portfolio preview](assets/img/og.jpg)](https://ferasalmomani.github.io/portfolio/)

A scroll-driven 3D portfolio: a WebGL particle field that morphs between shapes as you scroll, a pinned helix gallery of live client sites, and GSAP / Lenis motion throughout. It is a static site with no build step, served by GitHub Pages.

## How it works

One data file drives both the website and the CV.

```
data/profile.json   ← everything about me: summary, skills, experience, clients, projects
data/stats.json     ← generated: merged PRs, commits, PRs per client repo (from GitHub)
        │
        ├── index.html + assets/js/main.js   → the website (Three.js + GSAP, renders from the JSON)
        └── cv/build.mjs                     → cv/Feras_Almomani_CV.pdf + .docx (ATS-friendly, single column)
```

| Command | What it does |
| --- | --- |
| `npm run stats` | Pulls live contribution stats with the GitHub CLI into `data/stats.json` |
| `npm run cv` | Rebuilds the CV (HTML → PDF with headless Chrome, plus DOCX) |
| `npm run update` | Both of the above |
| `./scripts/auto-update.sh` | Update, commit and push if anything changed |

### Keeping it current automatically

`scripts/launchd/com.feras.portfolio-update.plist` runs `auto-update.sh` at login and at 13:00 and 21:00 on my Mac, from a separate clone in `~/.career-kit` (macOS blocks background jobs from reading the Desktop folder). It uses the local `gh` login, so private client contribution counts stay accurate without storing any token in the repo. New merged PRs and new client repos appear in the stats, the CV and the site on the next run.

To add a new job, project or client, edit `data/profile.json`. Placeholders such as `{{merged}}` and `{{commits}}` are filled from the live stats.

## Stack

Three.js (custom GLSL point shader), GSAP + ScrollTrigger, Lenis, vanilla JS modules and CSS. The CV build uses Node, the `docx` package and headless Chrome. Reduced-motion users get a static layout.

## Local preview

```sh
python3 -m http.server 8765   # then open http://localhost:8765
```

© Feras Almomani. Client screenshots belong to their respective owners and are shown as work samples.
