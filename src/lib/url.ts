/**
 * Prefix a root-relative path with the site's base path (astro.config `base`).
 * On GitHub Pages the site lives under /khoaii.studio/, locally under /.
 *   withBase('/favicon-32.png') → '/khoaii.studio/favicon-32.png' (Pages) or '/favicon-32.png' (local)
 *   withBase('/')               → '/khoaii.studio/' or '/'
 */
export function withBase(path: string): string {
  const base = import.meta.env.BASE_URL.replace(/\/+$/, '');
  return `${base}/${path.replace(/^\/+/, '')}`;
}
