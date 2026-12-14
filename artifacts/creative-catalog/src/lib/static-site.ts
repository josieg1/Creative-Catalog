/** True when the app is built as a read-only static site (GitHub Pages). */
export const isStaticSite = import.meta.env.VITE_STATIC_SITE === 'true';
