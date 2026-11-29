import { getCollection, getEntry } from 'astro:content';
import type { Lang } from './site';

export async function getProfile(lang: Lang) {
  const entry = await getEntry('profile', lang);
  if (!entry) throw new Error(`Missing src/content/profile/${lang}.md`);
  return entry.data;
}

export async function getProjects(lang: Lang) {
  const all = await getCollection('projects', (p) => p.data.lang === lang);
  return all.sort((a, b) => a.data.order - b.data.order);
}

export async function getExperience() {
  const all = await getCollection('experience');
  return all.sort((a, b) => a.data.order - b.data.order);
}

/** Short commit and date of the build, shown in the footer. */
export function buildInfo() {
  const sha = (process.env.GITHUB_SHA ?? 'local').slice(0, 7);
  const date = new Date().toISOString().slice(0, 10);
  return { sha, date };
}
