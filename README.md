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

- The whole site lives in a window the visitor can resize by dragging its edges (`src/window.ts`). At phone width it becomes an app with a tab bar; at watch width, a watch face. Below 900px of screen there is no window: the page is the phone version.
- Layout answers to the window, never the screen: use `@container win`, not `@media`.
- `[data-fit]` text always touches both sides. The width axis of Roboto Flex is solved for each line; the number is the largest size in pixels.
- The first visit of a session opens as a phone and stretches to the full screen. "Reduce motion" skips it.
- Project colours live in `[data-project='<slug>']`, in `src/styles/global.css`.
- `public/og.jpg` (1200×630) is the preview image on LinkedIn and chat apps. Redo it when the first screen changes.

## Deploy

`.github/workflows/deploy.yml` builds on every PR and publishes to GitHub Pages on `main`
(Settings → Pages → Source must be **GitHub Actions**).
