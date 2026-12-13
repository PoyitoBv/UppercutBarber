import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import react from '@astrojs/react';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

// Allow an explicit override if the public origin changes.
const site = process.env.SITE_URL || 'https://uppercutsbarbers.netlify.app';

export default defineConfig({
  site,
  integrations: [react(), {
    name: 'static-sitemap',
    hooks: {
      'astro:build:done': async ({ dir }) => {
        const root = fileURLToPath(dir);
        const pages = [];
        async function collect(folder) {
          for (const entry of await readdir(folder, { withFileTypes: true })) {
            const path = join(folder, entry.name);
            if (entry.isDirectory()) await collect(path);
            else if (entry.name.endsWith('.html')) pages.push(path);
          }
        }
        await collect(root);
        const hashes = new Set();
        for (const page of pages) {
          const html = await readFile(page, 'utf8');
          for (const match of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi)) {
            if (match[1]) hashes.add(`'sha256-${createHash('sha256').update(match[1]).digest('base64')}'`);
          }
        }
        await writeFile(join(root, '_headers'), `/*\n  Content-Security-Policy: script-src 'self' ${[...hashes].join(' ')}\n`);
        if (!site) return;
        const urls = pages.filter((page) => !page.endsWith(`${sep}404.html`)).sort().map((page) => {
          const path = relative(root, page).split(sep).join('/').replace(/(^|\/)index\.html$/, '$1');
          const url = new URL(path, site.endsWith('/') ? site : `${site}/`).href;
          return `  <url><loc>${url.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;')}</loc></url>`;
        });
        await writeFile(join(root, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);
      },
    },
  }],
  vite: { plugins: [tailwindcss()] },
});
