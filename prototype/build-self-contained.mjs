import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { readDesign, webRequire } from './read-design.mjs';

const { build, loadEnv } = await import(webRequire.resolve('vite'));
const { default: vue } = await import(webRequire.resolve('@vitejs/plugin-vue'));
const root = fileURLToPath(new URL('../web/', import.meta.url));
const app = fileURLToPath(new URL('./app/', import.meta.url));
const design = readDesign(join(root, 'src/vue'));
const context = Object.fromEntries(Object.entries(loadEnv('acceptance', root, 'VITE_'))
  .filter(([key, value]) => /^VITE_[A-Z_]+_ID$/.test(key) && /^[0-9a-f-]{36}$/i.test(value))
  .map(([key, value]) => ['import.meta.env.' + key, JSON.stringify(value)]));
function records() {
  const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
  const json = path => JSON.parse(read(path));
  const { paths, components } = json('../contracts/openapi.json');
  const api = Object.entries(paths).flatMap(([path, methods]) => Object.entries(methods)
    .filter(([, op]) => op.operationId).map(([method, op]) => {
      const type = op.requestBody?.content?.['application/json']?.schema?.$ref?.split('/').at(-1);
      const schema = type && components.schemas[type];
      return [path, method.toUpperCase(), op.operationId, type ?? '', schema?.required?.join(' · ') ?? ''];
    }));
  const { events, agents, operation_overrides } = json('../contracts/governance.source.json');
  const clinical = json('./data/clinical.json');
  const aliases = json('./data/display-names.json');
  const ids = new Set(clinical.patients.rows.map(([id]) => id));
  if (ids.size !== Object.keys(aliases).length || ids.size !== new Set(Object.values(aliases)).size ||
      [...ids].some(id => !aliases[id]?.trim())) throw new Error('患者与演示化名需要逐人对应');
  return {
    clinical, aliases, license: read('./data/ODbL.txt'),
    paths: json('./data/pathways.json'), specialty: json('./data/specialty.json'), api, agents, events, policies: operation_overrides,
    skills: json('../src/main/resources/medical-agents/skills-v1.json'),
    tools: json('../src/main/resources/medical-agents/tools-v1.json').tools,
    packages: json('../web/package.json').dependencies,
  };
}
const artwork = {
  '/brand/ai-medical-assistant-eva.png': 'evaPortrait',
  '/brand/ai-medical-assistant-eva-workbench.png': 'evaWorkspace',
};
const images = Object.entries(artwork).map(([path, name]) => {
  const data = readFileSync(join(root, 'public', path)).toString('base64');
  return `const ${name} = "data:image/png;base64,${data}";`;
});
const result = await build({
  root, configFile: false, publicDir: false, envDir: false, envPrefix: 'HAOEMR_OFFLINE_PROTOTYPE_',
  plugins: [vue({ template: { transformAssetUrls: { includeAbsolute: true } } }), {
    name: 'offline-records',
    resolveId(id) {
      if (id === 'virtual:records') return '\0offline-records';
    },
    load(id) {
      if (id === '\0offline-records') return 'export default JSON.parse(' +
        JSON.stringify(JSON.stringify(records())) + ')';
    },
  }],
  resolve: {
    alias: {
      '@web': join(root, 'src'), '/brand': join(root, 'public/brand'),
    },
    dedupe: ['vue', 'vue-router', 'pinia', '@tanstack/vue-query'],
  },
  define: { ...context, 'import.meta.env.VITE_ADMIN_ROLE_ASSIGNMENT_ID': '"018f0000-0000-7000-8000-00000000aa09"',
    __DESIGN__: JSON.stringify(design), 'process.env.NODE_ENV': '"production"' },
  build: {
    write: false, cssCodeSplit: false, modulePreload: false, minify: true,
    lib: { entry: join(app, 'preview.js'), name: 'HaoEmrPreview', formats: ['iife'] },
    rolldownOptions: { external: Object.keys(artwork), output: { globals: artwork, codeSplitting: false } },
  },
});
const files = [result].flat().flatMap(r => r.output);
const scripts = files.filter(f => f.type === 'chunk');
const styles = files.filter(f => f.fileName.endsWith('.css'));
if (scripts.length !== 1 || styles.length !== 1 || files.length !== 2) throw new Error(files.map(f => f.fileName).join(', '));
if (!scripts[0].code.includes('eva-run-history')) throw new Error('未包含 EVA 历史记录组件');
const html = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; connect-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data: blob: 'self'; font-src data:; form-action 'none'; base-uri 'none'">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>HaoEMR · 交互原型</title>
  <link rel="icon" href="data:,">
  <style>${styles[0].source}</style>
</head>
<body>
  <div id="root"></div>
  <script>${images.join('\n')}
  ${scripts[0].code.replaceAll(/<\/script/gi, '<\\/script').replaceAll(/^[ \t]+$/gm, '')}</script>
</body>
</html>`;
writeFileSync(new URL('./prototype.html', import.meta.url), html);
console.log({ bytes: Buffer.byteLength(html), views: Object.keys(design.views).length });
if (process.argv.includes('--connected')) await import('./serve.mjs');
