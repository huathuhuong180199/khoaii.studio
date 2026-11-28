// @ts-check
/**
 * Dev-only Astro integration: registers the "UI Feedback" app in the Astro dev toolbar
 * and lets the app save feedback as Markdown into notes/feedback/.
 * Does nothing during `astro build` — nothing of this ships to production.
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 9h8M8 13h5"/></svg>`;

const SOURCE_RECORDER = `(() => {
  const map = new WeakMap();
  window.__uiFeedbackSources = map;
  const grab = (el) => {
    const file = el.getAttribute && el.getAttribute('data-astro-source-file');
    if (file) map.set(el, { file, location: el.getAttribute('data-astro-source-loc') });
  };
  const mo = new MutationObserver((records) => {
    for (const r of records) for (const n of r.addedNodes) {
      if (n.nodeType !== 1) continue;
      grab(n);
      n.querySelectorAll('[data-astro-source-file]').forEach(grab);
    }
  });
  mo.observe(document.documentElement, { childList: true, subtree: true });
  addEventListener('load', () => mo.disconnect(), { once: true });
})();`;

/** @returns {import('astro').AstroIntegration} */
export default function feedbackToolbar() {
  /** @type {string} */
  let root = process.cwd();

  return {
    name: 'dev-ui-feedback',
    hooks: {
      'astro:config:setup': ({ addDevToolbarApp, injectScript, command, config }) => {
        if (command !== 'dev') return;
        root = fileURLToPath(config.root);
        // Astro's built-in Audit app strips data-astro-source-file/-loc right after load.
        // Record them while the HTML is being parsed (runs before any module script).
        injectScript('head-inline', SOURCE_RECORDER);
        addDevToolbarApp({
          id: 'ui-feedback',
          name: 'UI Feedback',
          icon: ICON,
          entrypoint: fileURLToPath(new URL('./app.ts', import.meta.url)),
        });
      },

      'astro:server:setup': ({ toolbar, logger }) => {
        toolbar.on('feedback:save', async (/** @type {{ markdown: string }} */ payload) => {
          try {
            const dir = join(root, 'notes', 'feedback');
            await mkdir(dir, { recursive: true });
            const d = new Date();
            const pad = (/** @type {number} */ n) => String(n).padStart(2, '0');
            const name = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}.md`;
            const file = join(dir, name);
            await writeFile(file, payload.markdown, 'utf8');
            const rel = relative(root, file).replaceAll('\\', '/');
            logger.info(`UI feedback saved → ${rel}`);
            toolbar.send('feedback:saved', { ok: true, file: rel });
          } catch (err) {
            logger.error(`Could not save UI feedback: ${err}`);
            toolbar.send('feedback:saved', { ok: false, error: String(err) });
          }
        });
      },
    },
  };
}
