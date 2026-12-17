import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import optimizeImages from './integrations/optimize-images.mjs';

// Keep sitemap lastmod aligned with deliberate editorial updates, not every build.
// Listing pages have their own editorial dates; articles use their frontmatter.
const currentEditorialUpdate = new Date('2026-11-05T00:00:00.000Z');
const contentCleanup = new Date('2026-11-30T00:00:00.000Z');
const recentlyUpdatedPages = new Map([
  ['/', contentCleanup],
  ['/about/', currentEditorialUpdate],
  ['/topics/', contentCleanup],
  ['/topics/ai/', contentCleanup],
  ['/topics/workbuddy/', contentCleanup],
  ['/topics/ai-avatar/', contentCleanup],
  ['/topics/github/', contentCleanup],
  ['/articles/', contentCleanup],
  ['/topics/tools/', contentCleanup],
  ['/topics/web/', contentCleanup],
  ['/privacy/', new Date('2026-12-04T00:00:00.000Z')],
  ['/contact/', contentCleanup],
  ['/projects/', contentCleanup],
]);
const categoryPaths = new Map([
  ['AI 应用', '/topics/ai/'],
  ['GitHub 实践', '/topics/github/'],
  ['建站笔记', '/topics/web/'],
  ['开发工具', '/topics/tools/'],
]);
const setLatest = (path, date) => {
  const previous = recentlyUpdatedPages.get(path);
  if (!previous || previous < date) recentlyUpdatedPages.set(path, date);
};

// Read only the ISO date fields in frontmatter, never dates in the article body.
// These are the same updatedDate/pubDate fields used by BlogPosting metadata.
const blogDirectory = fileURLToPath(new URL('./src/content/blog/', import.meta.url));
for (const filename of readdirSync(blogDirectory, { recursive: true })) {
  if (!filename.endsWith('.md')) continue;
  const source = readFileSync(join(blogDirectory, filename), 'utf8');
  const frontmatter = source.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/)?.[1];
  const readDate = (field) => frontmatter?.match(new RegExp(`^${field}:\\s*["']?([0-9][^"'\\r\\n]*)["']?\\s*$`, 'm'))?.[1]?.trim();
  const published = new Date(readDate('pubDate'));
  if (/^visible:\s*false\s*$/m.test(frontmatter ?? '') || /^draft:\s*true\s*$/m.test(frontmatter ?? '') || published > new Date()) continue;
  const date = new Date(readDate('updatedDate') ?? readDate('pubDate'));
  if (Number.isNaN(date.valueOf())) throw new Error(`Invalid sitemap date in ${filename}`);
  const slug = filename.replaceAll('\\', '/').replace(/\.md$/, '');
  recentlyUpdatedPages.set(`/articles/${slug}/`, date);
  for (const path of ['/', '/articles/', '/topics/']) setLatest(path, date);
  const category = frontmatter?.match(/^category:\s*["']?([^"'\r\n]+)["']?\s*$/m)?.[1]?.trim();
  const categoryPath = categoryPaths.get(category);
  if (categoryPath) setLatest(categoryPath, date);
}

export default defineConfig({
  site: 'https://aicookcode.com',
  output: 'static',
  trailingSlash: 'always',
  integrations: [sitemap({
    filter: (url) => !['/404/', '/404.html'].includes(new URL(url).pathname),
    serialize: (item) => {
      const lastmod = recentlyUpdatedPages.get(new URL(item.url).pathname);
      return lastmod ? { ...item, lastmod } : item;
    },
  }), optimizeImages()],
  server: {
    host: '0.0.0.0',
    port: 3000,
  },
  vite: {
    server: {
      allowedHosts: true,
    },
    preview: {
      allowedHosts: true,
    },
  },
  markdown: {
    shikiConfig: { theme: 'github-dark', wrap: false },
  },
});
