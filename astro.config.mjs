// @ts-check
import { defineConfig } from 'astro/config';
import feedbackToolbar from './src/dev/feedback/integration.mjs';

/**
 * Where the site is published. The GitHub Pages workflow (.github/workflows/deploy.yml) sets:
 *   SITE_URL=https://huathuhuong180199.github.io   BASE_PATH=/khoaii.studio
 * Locally both are unset → http://localhost:4321/ as usual.
 * With a custom domain later (e.g. https://khoaii.studio): SITE_URL=that domain, BASE_PATH=/.
 */
const site = process.env.SITE_URL || 'https://huathuhuong180199.github.io';
const base = process.env.BASE_PATH || '/';

// https://docs.astro.build/en/reference/configuration-reference/
export default defineConfig({
  output: 'static',
  site,
  base,
  server: { port: 4321 },
  devToolbar: { enabled: true },
  // dev-only "UI Feedback" app in the Astro dev toolbar (nothing is added to the production build)
  integrations: [feedbackToolbar()],
});
