import { Plugin } from 'vite';
import fs from 'fs';
import path from 'path';

/**
 * Vite plugin that:
 * 1. Generates public/version.json with a unique build ID on each production build
 * 2. Injects window.APP_VERSION into the HTML entry point
 * The client polls version.json to detect new deployments.
 */
export function versionPlugin(): Plugin {
  const version = generateVersion();
  const buildTime = new Date().toISOString();
  let isDev = false;

  return {
    name: 'version-plugin',

    configResolved(config) {
      isDev = config.command === 'serve';

      // In dev mode, write a static version.json to public/ so the dev server can serve it
      if (isDev) {
        const publicDir = config.publicDir || path.resolve(config.root || process.cwd(), 'public');
        const devMeta = { version: 'dev', build_time: new Date().toISOString() };
        fs.writeFileSync(path.resolve(publicDir, 'version.json'), JSON.stringify(devMeta));
      }
    },

    // Inject APP_VERSION into HTML so it's available immediately
    transformIndexHtml() {
      const v = isDev ? 'dev' : version;
      return [
        {
          tag: 'script',
          attrs: { type: 'text/javascript' },
          children: `window.APP_VERSION = "${v}";`,
          injectTo: 'head-prepend',
        },
        // Prevent aggressive HTML caching
        {
          tag: 'meta',
          attrs: { 'http-equiv': 'Cache-Control', content: 'no-cache, no-store, must-revalidate' },
          injectTo: 'head',
        },
        {
          tag: 'meta',
          attrs: { 'http-equiv': 'Pragma', content: 'no-cache' },
          injectTo: 'head',
        },
        {
          tag: 'meta',
          attrs: { 'http-equiv': 'Expires', content: '0' },
          injectTo: 'head',
        },
      ];
    },

    // Write version.json into dist after build
    writeBundle(options) {
      const outDir = options.dir || 'dist';
      const meta = { version, build_time: buildTime };
      fs.writeFileSync(path.resolve(outDir, 'version.json'), JSON.stringify(meta));
      // Keep legacy meta.json for backwards compat during rollout
      fs.writeFileSync(path.resolve(outDir, 'meta.json'), JSON.stringify({ version, buildTime }));
    },
  };
}

function generateVersion(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const seq = Math.floor(now.getHours() * 60 + now.getMinutes()); // unique per-minute build number
  return `${y}.${m}.${d}.${seq}`;
}
