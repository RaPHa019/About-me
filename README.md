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

## Deploy

`.github/workflows/deploy.yml` builds on every PR and publishes to GitHub Pages on `main`
(Settings → Pages → Source must be **GitHub Actions**).
