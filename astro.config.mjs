import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';
import react from '@astrojs/react';
import { readdir, writeFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

// Set SITE_URL to the public origin when deploying.
const site = process.env.SITE_URL;

export default defineConfig({
  site,
  integrations: [react(), {
    name: 'static-sitemap',
    hooks: {
      'astro:build:done': async ({ dir }) => {
        if (!site) return;
        const root = fileURLToPath(dir);
        const pages = [];
        async function collect(folder) {
          for (const entry of await readdir(folder, { withFileTypes: true })) {
            const path = join(folder, entry.name);
            if (entry.isDirectory()) await collect(path);
            else if (entry.name.endsWith('.html') && entry.name !== '404.html') pages.push(path);
          }
        }
        await collect(root);
        const urls = pages.sort().map((page) => {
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
