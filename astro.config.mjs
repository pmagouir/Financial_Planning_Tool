// @ts-check
import { defineConfig } from 'astro/config';

import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';

// Canonical origin for absolute URLs (og:image, og:url, canonical). Fixed to the
// custom domain the site is served from (enoughplan.com redirects here), so every
// build, including previews, points crawlers and link previews at one address.
const site = 'https://www.enoughplan.com';

// https://astro.build/config
export default defineConfig({
  site,
  integrations: [react()],

  vite: {
    plugins: [tailwindcss()],
    build: {
      // Emit every font as its own file instead of a base64 data: URI, so the CSP can keep
      // font-src 'self' (no data:). Other small assets keep Vite's default inlining.
      assetsInlineLimit: (filePath) => (/\.woff2?$/.test(filePath) ? false : undefined),
    },
  }
});