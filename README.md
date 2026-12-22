# About-me

Raphael Benzecry's personal site, built with [Astro](https://astro.build). Live at
<https://rapha019.github.io/About-me/> (EN) and <https://rapha019.github.io/About-me/pt/> (PT).

## Run

```bash
npm install
npm run dev      # http://localhost:4321/About-me/
npm run build    # static site in dist/
npm run check    # type-check .astro and content
```

## Where the content lives

| What | File |
|---|---|
| Site copy, skills, education, languages | `src/content/profile/{en,pt}.md` |
| Jobs | `src/content/experience/*.md` (both languages in each file) |
| Projects | `src/content/projects/{en,pt}/<project>.md`: frontmatter is the card, the body is the case study at `/projects/<project>/` |
| Email, GitHub, LinkedIn, photo | `src/site.ts` |

## Design

- One phone carries the home page (`src/components/Story.astro`): it stays pinned while each project opens on it and floods the page with its colour.
- Project colours live in `src/styles/global.css`, in `[data-project='<slug>']`. A fourth project also needs its step in the `.story[data-step]` rules.
- The phone is `src/components/Device.astro`; the line of code is `src/components/Code.astro`. They talk through `phone:do` (asks) and `phone:did` (reports).
- `--accent` starts orange; the visitor can change it from the line of code. "Layout bounds" in the top bar outlines every box, as in Android's developer options.
- `public/og.jpg` (1200×630) is the preview image on LinkedIn and chat apps. Redo it when the first screen changes.

## Deploy

`.github/workflows/deploy.yml` builds on every PR and publishes to GitHub Pages on `main`
(Settings → Pages → Source must be **GitHub Actions**).
