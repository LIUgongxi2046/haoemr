import { fileURLToPath } from 'node:url';
import { mkdirSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';
import { webRequire } from './read-design.mjs';

const { preview } = await import(webRequire.resolve('vite'));
const root = fileURLToPath(new URL('../web/', import.meta.url));
const outDir = join(root, '../.local-preview/native-review/public');
mkdirSync(outDir, { recursive: true });
const html = readFileSync(new URL('./prototype.html', import.meta.url));
const gzip = gzipSync(html, { level: 3 });
const server = await preview({
  root, configFile: false, envDir: false, publicDir: false, build: { outDir },
  plugins: [{
    name: 'haoemr-review',
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = new URL(req.url, 'http://127.0.0.1').pathname;
        if (!['/', '/index.html', '/prototype.html'].includes(path)) return next();
        const compressed = req.headers['accept-encoding']?.includes('gzip');
        res.setHeader('Content-Type', 'text/html; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('Vary', 'Accept-Encoding');
        if (compressed) res.setHeader('Content-Encoding', 'gzip');
        res.end(compressed ? gzip : html);
      });
    },
  }],
  preview: { host: '127.0.0.1', port: Number(process.env.PREVIEW_PORT ?? 4173), strictPort: true,
    proxy: { '/api': 'http://127.0.0.1:8096' } },
});
server.printUrls();
