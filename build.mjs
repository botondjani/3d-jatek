// Bundles the game into one self-contained page: dist/index.html
import { build } from 'esbuild'; import { readFileSync as r, writeFileSync as w, mkdirSync, cpSync } from 'node:fs';
const js = (await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', target: 'es2022', write: false })).outputFiles[0].text;
const f = (s, n) => 'data:font/woff2;base64,' + r(`node_modules/@fontsource/josefin-sans/files/josefin-sans-${s}-${n}-normal.woff2`).toString('base64');
let css = r('src/style.css', 'utf8'); for (const n of [300, 600]) css = css.replace(`L${n}`, () => f('latin', n)).replace(`E${n}`, () => f('latin-ext', n));
mkdirSync('dist', { recursive: true }); const html = r('src/index.html', 'utf8').replace('/*CSS*/', () => css).replace('/*JS*/', () => js.replaceAll('</script', '<\\/script')); w('dist/index.html', html); cpSync('src/static', 'dist', { recursive: true }); console.log((html.length / 1e6).toFixed(2) + ' MB');
