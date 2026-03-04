import { Plugin } from 'vite';
import fs from 'fs';
import path from 'path';

/**
 * Vite plugin that generates a public/meta.json with a unique build ID
 * on each production build. The client polls this to detect new versions.
 */
export function versionPlugin(): Plugin {
  return {
    name: 'version-plugin',
    writeBundle(options) {
      const outDir = options.dir || 'dist';
      const version = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
      const meta = { version, buildTime: new Date().toISOString() };
      fs.writeFileSync(path.resolve(outDir, 'meta.json'), JSON.stringify(meta));
    },
  };
}
