import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

function buildSubpathSafe404Html() {
  return `<!doctype html>
<html lang="id" class="dark">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
    <title>Laras Etam — Mengalihkan ke Beranda</title>
    <script>
      (function () {
        try {
          var raw = localStorage.getItem('tamu:laras_etam_prefs_v3');
          if (raw && JSON.parse(raw).tema === 'light') {
            document.documentElement.classList.remove('dark');
          }
        } catch (e) {}
      })();
    </script>
    <style>
      :root {
        --bg: #e6ebf4;
        --card: #ffffff;
        --border: #cbd5e6;
        --text: #0f172a;
        --muted: #475569;
        --accent: #b48612;
        --accent-text: #ffffff;
      }
      html.dark {
        --bg: #050a14;
        --card: #091224;
        --border: #1f355e;
        --text: #f1f5fb;
        --muted: #9eb0ce;
        --accent: #d4af37;
        --accent-text: #050a14;
      }
      * { box-sizing: border-box; }
      body {
        margin: 0;
        min-height: 100vh;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 24px;
        font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
        background: var(--bg);
        color: var(--text);
      }
      .card {
        max-width: 440px;
        width: 100%;
        padding: 24px;
        border-radius: 14px;
        border: 1px solid var(--border);
        background: var(--card);
        box-shadow: 0 12px 32px rgba(0, 0, 0, 0.18);
      }
      h1 {
        margin: 0 0 8px;
        font-size: 18px;
        line-height: 1.35;
      }
      p {
        margin: 0 0 18px;
        font-size: 13px;
        line-height: 1.55;
        color: var(--muted);
      }
      .actions {
        display: flex;
        flex-wrap: wrap;
        gap: 10px;
      }
      .btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        padding: 10px 16px;
        border-radius: 8px;
        font-size: 13px;
        font-weight: 600;
        text-decoration: none;
        cursor: pointer;
        border: 1px solid var(--border);
        background: transparent;
        color: var(--text);
      }
      .btn-primary {
        border-color: var(--accent);
        background: var(--accent);
        color: var(--accent-text);
      }
    </style>
  </head>
  <body>
    <main class="card" role="main">
      <h1>Membuka Laras Etam…</h1>
      <p id="status-msg">
        Rute tidak ditemukan secara langsung. Aplikasi sedang mencari direktori beranda yang tepat agar partitur tetap terbuka tanpa layar kosong.
      </p>
      <div class="actions">
        <a id="home-link" class="btn btn-primary" href="./">Buka Beranda Aplikasi</a>
        <button id="retry-btn" class="btn" type="button">Muat Ulang</button>
      </div>
    </main>
    <script>
      (function () {
        var statusEl = document.getElementById('status-msg');
        var homeLink = document.getElementById('home-link');
        var retryBtn = document.getElementById('retry-btn');
        if (retryBtn) {
          retryBtn.addEventListener('click', function () {
            window.location.reload();
          });
        }

        function buildBaseCandidates() {
          var pathname = window.location.pathname || '/';
          var parts = pathname.split('/').filter(Boolean);
          if (parts.length > 0 && /\\.html?$/i.test(parts[parts.length - 1])) {
            parts.pop();
          }
          var candidates = [];
          for (var i = parts.length; i >= 0; i--) {
            var prefix = i === 0 ? '/' : '/' + parts.slice(0, i).join('/') + '/';
            if (candidates.indexOf(prefix) === -1) {
              candidates.push(prefix);
            }
          }
          return candidates;
        }

        function probeCandidate(idx, candidates) {
          if (idx >= candidates.length) {
            if (statusEl) {
              statusEl.textContent = 'Tautan tidak ditemukan di jalur ini. Klik tombol di bawah untuk kembali ke beranda Laras Etam.';
            }
            return;
          }
          var base = candidates[idx];
          fetch(base + 'index.html', { cache: 'no-store' })
            .then(function (res) {
              if (!res.ok) throw new Error('not-ok');
              return res.text();
            })
            .then(function (html) {
              if (html.indexOf('id="root"') !== -1 && html.indexOf('Laras Etam') !== -1) {
                if (homeLink) homeLink.setAttribute('href', base);
                var target = base + (window.location.search || '') + (window.location.hash || '');
                window.location.replace(target);
                return;
              }
              probeCandidate(idx + 1, candidates);
            })
            .catch(function () {
              probeCandidate(idx + 1, candidates);
            });
        }

        var candidates = buildBaseCandidates();
        if (homeLink && candidates.length > 0) {
          homeLink.setAttribute('href', candidates.length > 1 ? candidates[1] : candidates[0]);
        }
        probeCandidate(0, candidates);
      })();
    </script>
  </body>
</html>
`;
}

function assertExists(relPath) {
  const fullPath = path.join(DIST_DIR, relPath);
  if (!fs.existsSync(fullPath)) {
    throw new Error(`[postbuild-pages] Artefak wajib tidak ditemukan: dist/${relPath}`);
  }
  return fullPath;
}

function main() {
  if (!fs.existsSync(DIST_DIR)) {
    throw new Error('[postbuild-pages] Direktori dist/ belum ada. Jalankan vite build terlebih dahulu.');
  }

  // 1. Pastikan GitHub Pages tidak memproses folder berawalan underscore atau file statis dengan Jekyll
  fs.writeFileSync(path.join(DIST_DIR, '.nojekyll'), '', 'utf8');

  // 2. Tulis 404.html mandiri yang aman untuk subpath GitHub Pages apa pun
  fs.writeFileSync(path.join(DIST_DIR, '404.html'), buildSubpathSafe404Html(), 'utf8');

  // 3. Verifikasi artefak kritis GitHub Pages & PWA
  const indexHtmlPath = assertExists('index.html');
  const indexHtml = fs.readFileSync(indexHtmlPath, 'utf8');
  if (!indexHtml.includes('id="root"') || !indexHtml.includes('<script')) {
    throw new Error('[postbuild-pages] dist/index.html tidak valid (missing #root or script).');
  }

  assertExists('404.html');
  assertExists('.nojekyll');
  assertExists('manifest.webmanifest');
  assertExists('sw.js');
  assertExists('laras-etam-offline.html');
  assertExists('fonts/kridhamardawa-regular.otf');
  assertExists('fonts/kridhamardawa-bold.otf');
  assertExists('samples/kendang/Kendang - 0033 - Audio - Dhah.wav');

  const assetsDir = assertExists('assets');
  const assetFiles = fs.readdirSync(assetsDir);
  const jsFiles = assetFiles.filter((f) => f.endsWith('.js'));
  const cssFiles = assetFiles.filter((f) => f.endsWith('.css'));

  if (jsFiles.length === 0 || cssFiles.length === 0) {
    throw new Error('[postbuild-pages] dist/assets/ harus memiliki bundel JS dan CSS.');
  }

  for (const cssFile of cssFiles) {
    const cssText = fs.readFileSync(path.join(assetsDir, cssFile), 'utf8');
    if (cssText.includes('url("./fonts/') || cssText.includes('url(./fonts/')) {
      throw new Error(
        `[postbuild-pages] ${cssFile} masih memakai ./fonts/ yang akan 404 dari dist/assets/.`
      );
    }
  }

  console.log(
    `[postbuild-pages] Siap deploy GitHub Pages (${jsFiles.length} JS, ${cssFiles.length} CSS, .nojekyll, & 404.html subpath-safe terverifikasi).`
  );
}

main();
