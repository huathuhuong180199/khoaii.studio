// @ts-check
import { defineConfig } from 'astro/config';
import feedbackToolbar from './src/dev/feedback/integration.mjs';

// https://docs.astro.build/en/reference/configuration-reference/
export default defineConfig({
  output: 'static',
  // TODO(T8.3): set the real domain once known, used for sitemap & OG URLs.
  site: 'https://example.com',
  server: { port: 4321 },
  devToolbar: { enabled: true },
  // dev-only "UI Feedback" app in the Astro dev toolbar (nothing is added to the production build)
  integrations: [feedbackToolbar()],
});
