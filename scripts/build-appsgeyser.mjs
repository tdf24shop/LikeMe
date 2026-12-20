import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const distDir = path.join(rootDir, 'dist');
const distAssetsDir = path.join(distDir, 'assets');
const publicDir = path.join(rootDir, 'public');
const outPublicFile = path.join(publicDir, 'likeme-appsgeyser.html');
const outDistFile = path.join(distDir, 'likeme-appsgeyser.html');

const LIVE_ORIGIN =
  process.env.LIKEME_LIVE_ORIGIN ||
  'https://ais-pre-i7yxmiyu7glopijavbh5g4-464073144186.europe-west2.run.app';

// 1. Run a clean production Vite build so the exported HTML is compact & fast for Android WebView.
execSync('NODE_ENV=production npx vite build', {
  cwd: rootDir,
  stdio: 'inherit',
});

if (!fs.existsSync(distAssetsDir)) {
  throw new Error('dist/assets directory was not generated.');
}

const assets = fs.readdirSync(distAssetsDir);
const cssFile = assets.find((f) => f.endsWith('.css'));
const jsFile = assets.find((f) => f.endsWith('.js'));

if (!cssFile || !jsFile) {
  throw new Error(`Missing built CSS/JS bundle in dist/assets (found: ${assets.join(', ')})`);
}

let css = fs.readFileSync(path.join(distAssetsDir, cssFile), 'utf8');
let js = fs.readFileSync(path.join(distAssetsDir, jsFile), 'utf8');

// 2. Make root-relative asset paths work inside AppsGeyser WebView / file:// HTML mode.
css = css.replace(/url\(\s*['"]?\/(src\/assets\/[^'")]+)['"]?\s*\)/g, (_, rel) => {
  return `url("${LIVE_ORIGIN}/${rel}")`;
});
js = js.replace(/\/src\/assets\/images\/([a-zA-Z0-9_.-]+)/g, (_, fileName) => {
  return `${LIVE_ORIGIN}/src/assets/images/${fileName}`;
});

// 3. Escape closing style/script tags safely so HTML parsing never terminates early.
const safeCss = css.replace(/<\/style/gi, '<\\/style');
const safeJs = js.replace(/<\/script/gi, '<\\/script');

// 4. Construct a single self-contained HTML5 document ready for AppsGeyser HTML/ZIP/APK.
const html = `<!doctype html>
<html lang="bn">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />
    <meta name="theme-color" content="#1877F2" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="default" />
    <meta name="apple-mobile-web-app-title" content="LikeMe.Com" />
    <title>LikeMe.Com — দ্রুত, হালকা ও নিরাপদ সামাজিক নেটওয়ার্ক</title>
    <meta name="description" content="LikeMe.Com — Fast, light and secure Bengali social network (AppsGeyser Android APK single-file HTML build)." />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Hind+Siliguri:wght@400;500;600;700&display=swap" rel="stylesheet" />
    <style>${safeCss}</style>
  </head>
  <body>
    <div id="root"></div>
    <noscript>Please enable JavaScript to run LikeMe.Com.</noscript>
    <script>
      window.addEventListener('DOMContentLoaded', function () {
        try {
          (function () {
${safeJs}
          })();
        } catch (err) {
          var root = document.getElementById('root');
          if (root) {
            root.innerHTML = '<div style="font-family:sans-serif;padding:24px;text-align:center;"><h2>LikeMe.Com</h2><p>' + String(err && err.message ? err.message : err) + '</p></div>';
          }
        }
      });
    </script>
  </body>
</html>
`;

fs.mkdirSync(publicDir, { recursive: true });
fs.writeFileSync(outPublicFile, html, 'utf8');
fs.writeFileSync(outDistFile, html, 'utf8');

const sizeKb = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(1);
console.log(`Generated ${outPublicFile} (${sizeKb} KB)`);
