// @ts-check
import { defineConfig } from 'astro/config';

// While there is no custom domain, the site lives at https://rapha019.github.io/About-me/.
// When raphaelbenzecry.dev is set up (PR 4), change `site` to it and drop `base`.
export default defineConfig({
  site: 'https://rapha019.github.io',
  base: '/About-me',
  trailingSlash: 'ignore',
  i18n: {
    defaultLocale: 'en',
    locales: ['en', 'pt'],
    routing: { prefixDefaultLocale: false },
  },
});
