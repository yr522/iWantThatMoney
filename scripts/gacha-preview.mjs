/** Packs the draw prototype into one HTML file that opens anywhere: node scripts/gacha-preview.mjs <out.html> */
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const CLIENT = fileURLToPath(new URL('../apps/client/', import.meta.url));
const out = process.argv[2];
if (!out) {
  console.error('사용법: node scripts/gacha-preview.mjs <만들 파일.html>');
  process.exit(1);
}
const pack = async (entry) => {
  const { outputFiles } = await build({
    entryPoints: [CLIENT + entry], bundle: true, write: false, minify: true, format: 'esm', target: 'es2022', charset: 'utf8',
    loader: { '.webp': 'dataurl', '.woff2': 'dataurl' }, define: { 'import.meta.env': '{"DEV":true}' }, legalComments: 'none',
  });
  return outputFiles[0].text;
};
const [html, js, css] = await Promise.all([readFile(`${CLIENT}gacha-preview.html`, 'utf8'), pack('src/gacha/preview.ts'), pack('src/gacha/preview.css')]);
// Replacement functions: the packed text may contain "$&".
const page = html
  .replace(/<link rel="stylesheet"[^>]*>/, () => `<style>${css}</style>`)
  .replace(/<script type="module" src="[^"]*"><\/script>/, () => `<script type="module">${js.replaceAll('</script', '<\\/script')}</script>`);
await writeFile(out, page);
console.log(`${out} ${(page.length / 1048576).toFixed(1)}MB`);
