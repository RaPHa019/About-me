import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const lang = z.enum(['en', 'pt']);
const i18n = z.object({ en: z.string(), pt: z.string() });

// One file per project and language: src/content/projects/<lang>/<slug>.md.
// Frontmatter feeds the card; the Markdown body is the case study page.
const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
  schema: z.object({
    lang,
    project: z.string(),
    order: z.number(),
    name: z.string(),
    year: z.string(),
    status: z.string(),
    role: z.string(),
    category: z.string(),
    stack: z.array(z.string()),
    blurb: z.string(),
    /** App icon in public/, e.g. img/waikru/icon.webp. Without it a letter tile is drawn. */
    icon: z.string().optional(),
    /** Real screens in public/, the first three fan out on the home page. */
    shots: z.array(z.object({ src: z.string(), alt: z.string() })).default([]),
    links: z.array(z.object({ label: z.string(), href: z.url() })).default([]),
  }),
});

// One file per job, both languages in the frontmatter.
const experience = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/experience' }),
  schema: z.object({
    order: z.number(),
    company: z.string(),
    location: z.string(),
    role: i18n,
    period: i18n,
    bullets: z.object({ en: z.array(z.string()), pt: z.array(z.string()) }),
  }),
});

// Site copy, one file per language: src/content/profile/<lang>.md.
const profile = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/profile' }),
  schema: z.object({
    lang,
    title: z.string(),
    description: z.string(),
    city: z.string(),
    tagline: z.string(),
    sections: z.object({
      work: z.string(), about: z.string(), experience: z.string(),
      education: z.string(), languages: z.string(), contact: z.string(), now: z.string(),
    }),
    aboutLead: z.string(),
    aboutParagraphs: z.array(z.string()),
    facts: z.array(z.object({ k: z.string(), v: z.string() })),
    skills: z.array(z.object({ group: z.string(), items: z.array(z.string()) })),
    education: z.array(z.object({ school: z.string(), degree: z.string(), period: z.string(), location: z.string() })),
    languages: z.array(z.object({ lang: z.string(), level: z.string() })),
    now: z.object({
      title: z.string(),
      updated: z.string(),
      updatedLabel: z.string(),
      items: z.array(z.object({ k: z.string(), v: z.string(), href: z.string().optional() })),
    }),
    contactBlurb: z.string(),
    contactHello: z.string(),
    footer: z.string(),
    /** The lines under the hero, drawn as a diff: `+` numbers are additions. Only facts that are already in experience/ or projects/. */
    proof: z.array(z.object({ n: z.string(), t: z.string() })),
    ui: z.object({
      menu: z.object({ work: z.string(), experience: z.string(), contact: z.string() }),
      theme: z.string(), skip: z.string(), phone: z.string(), seeWork: z.string(),
      write: z.string(), copy: z.string(), copied: z.string(), caseStudy: z.string(), store: z.string(),
      nextScreen: z.string(), home: z.string(), refill: z.string(), coffee: z.string(),
      coffeeNote: z.string(), career: z.string(), stack: z.string(), screens: z.string(), demo: z.string(),
      nextProject: z.string(), allProjects: z.string(),
      editor: z.object({ label: z.string(), hint: z.string(), accent: z.string(), open: z.string(), bounds: z.string() }),
    }),
    caseStudy: z.object({ role: z.string(), year: z.string(), status: z.string(), stack: z.string() }),
  }),
});

export const collections = { projects, experience, profile };
