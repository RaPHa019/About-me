// Facts shared by both languages.
export const SITE = {
  name: 'Raphael Benzecry',
  email: 'rapha07.el@gmail.com',
  github: { label: 'github.com/RaPHa019', href: 'https://github.com/RaPHa019' },
  // Taken from the social accounts on github.com/RaPHa019.
  linkedin: {
    label: 'linkedin.com/in/raphael-coimbra-4a3956172',
    href: 'https://www.linkedin.com/in/raphael-coimbra-4a3956172/',
  },
  photo: '55861844.jpg',
} as const;

export type Lang = 'en' | 'pt';

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

/** Path inside the site, with the base and the language prefix (EN has none). */
export function href(lang: Lang, path = '/'): string {
  const clean = path.startsWith('/') ? path : `/${path}`;
  return `${BASE}${lang === 'pt' ? '/pt' : ''}${clean}`;
}

/** URL of a static file in public/. */
export function asset(file: string): string {
  return `${BASE}/${file}`;
}
