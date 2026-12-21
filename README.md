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

- Each project is a colour field: `[data-project='<slug>']` in `src/styles/global.css`. A new project needs its own line.
- The phone in the hero is `src/components/Device.astro`. Its apps come from the same content files.
- The code beside it is `src/components/Editor.astro`. The two talk through `phone:do` (code asks) and `phone:did` (phone reports).
- `--accent` starts orange; the visitor can change it from the code. "Layout bounds" in the top bar outlines every box, as in Android's developer options.
- `public/og.jpg` (1200×630) is the preview image on LinkedIn and chat apps. Redo it when the hero changes.

## Deploy

`.github/workflows/deploy.yml` builds on every PR and publishes to GitHub Pages on `main`
(Settings → Pages → Source must be **GitHub Actions**).
