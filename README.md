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

- The home page is one flight over a city, drawn with [three.js](https://threejs.org) (`src/scene/`). `world.ts` owns the camera, light and ball; `venues.ts` the four places; `city.ts` the city, at real scale; `sky.ts` the sky and haze; `kit.ts` the phone, surfaces and small parts; `lens.ts` the glow and film curve.
- Surface scans in `public/tex/` are from [Poly Haven](https://polyhaven.com), CC0. `public/img/city.webp` is a still from the scene.
- The page's scroll says where the camera is (`src/components/Story.astro`). The copy is plain HTML on top. Without WebGL or JavaScript it becomes a page of screenshots (`.story.flat`).
- A fourth project needs its own place in `venues.ts` and a position in `at` (`world.ts`), and a roof in `ROOFS` so the city puts a building under it.
- The switch in the top bar turns day into night, in the scene and on the page.
- Nothing is drawn while the scene is off screen or the tab is hidden. With "reduce motion" on, the camera cuts instead of flying.
- `public/og.jpg` (1200×630) is the preview image on LinkedIn and chat apps. Redo it when the first screen changes.

## Deploy

`.github/workflows/deploy.yml` builds on every PR and publishes to GitHub Pages on `main`
(Settings → Pages → Source must be **GitHub Actions**).
