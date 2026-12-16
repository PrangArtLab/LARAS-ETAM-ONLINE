import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const TMP_OUT = path.join(ROOT_DIR, '.tmp-offline-dist');
const PUBLIC_OUT = path.join(ROOT_DIR, 'public', 'laras-etam-offline.html');
const DIST_OUT = path.join(ROOT_DIR, 'dist', 'laras-etam-offline.html');
const ICON_SVG_PATH = path.join(ROOT_DIR, 'public', 'icon.svg');

function main() {
  if (fs.existsSync(TMP_OUT)) {
    fs.rmSync(TMP_OUT, { recursive: true, force: true });
  }

  const viteBin = path.join(
    ROOT_DIR,
    'node_modules',
    '.bin',
    process.platform === 'win32' ? 'vite.cmd' : 'vite'
  );

  execFileSync(viteBin, ['build', '--outDir', '.tmp-offline-dist', '--emptyOutDir', '--bypass-lock'], {
    cwd: ROOT_DIR,
    stdio: 'inherit',
    env: {
      ...process.env,
      VITE_OFFLINE_SINGLEFILE: '1',
    },
  });

  const builtIndex = path.join(TMP_OUT, 'index.html');
  if (!fs.existsSync(builtIndex)) {
    throw new Error('Berkas bundel single-file tidak ditemukan pada .tmp-offline-dist/index.html');
  }

  let html = fs.readFileSync(builtIndex, 'utf8');

  if (fs.existsSync(ICON_SVG_PATH)) {
    const svgRaw = fs.readFileSync(ICON_SVG_PATH, 'utf8').trim();
    const svgDataUri = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgRaw)}`;
    html = html.replace(
      /<link\s+rel="icon"[^>]*href="\.?\/icon\.svg"[^>]*\/?>/i,
      `<link rel="icon" type="image/svg+xml" href="${svgDataUri}" />`
    );
    html = html.replace(
      /<link\s+rel="apple-touch-icon"[^>]*href="\.?\/apple-touch-icon\.png"[^>]*\/?>/i,
      `<link rel="apple-touch-icon" href="${svgDataUri}" />`
    );
  }

  const fontsDir = path.join(ROOT_DIR, 'public', 'fonts');
  if (fs.existsSync(fontsDir)) {
    const fontFiles = fs.readdirSync(fontsDir).filter((f) => /\.(ttf|otf)$/i.test(f));
    const fontFaceCss = fontFiles
      .map((fileName) => {
        const fontPath = path.join(fontsDir, fileName);
        const buf = fs.readFileSync(fontPath);
        const mime = fileName.toLowerCase().endsWith('.otf') ? 'font/otf' : 'font/ttf';
        const fmt = fileName.toLowerCase().endsWith('.otf') ? 'opentype' : 'truetype';
        const weight = /bold|700/i.test(fileName) ? '700' : '400';
        const b64 = buf.toString('base64');
        return `@font-face{font-family:'Kridhamardawa';src:url(data:${mime};base64,${b64}) format('${fmt}');font-weight:${weight};font-style:normal;font-display:swap;}`;
      })
      .join('');
    if (fontFaceCss) {
      html = html.replace('</head>', `<style>${fontFaceCss}</style></head>`);
    }
  }

  html = html.replace('<!-- laras-etam-offline-marker -->', '');

  fs.mkdirSync(path.dirname(PUBLIC_OUT), { recursive: true });
  fs.writeFileSync(PUBLIC_OUT, html, 'utf8');

  if (fs.existsSync(path.join(ROOT_DIR, 'dist'))) {
    fs.writeFileSync(DIST_OUT, html, 'utf8');
  }

  fs.rmSync(TMP_OUT, { recursive: true, force: true });

  const sizeKb = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(1);
  console.log(`[build-offline] Berhasil membuat laras-etam-offline.html (${sizeKb} KB)`);
}

main();
