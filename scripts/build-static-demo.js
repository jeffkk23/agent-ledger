#!/usr/bin/env node
'use strict';

/**
 * Builds a 100% self-contained, zero-server interactive HTML demo bundle:
 *  - docs/index.html (for instant GitHub Pages live preview)
 *  - Optional --out <path> (e.g., Desktop standalone file anyone can double-click)
 *
 * Precomputes all 3 developer presets across all 15 country/region leaderboards so
 * country switching, preset switching, EN/ZH toggle, GitHub SVG badge, and 2x PNG
 * receipt export all work completely offline with zero backend.
 */

const fs = require('fs');
const path = require('path');
const { runDemoReport } = require('../src/index');
const { DEMO_PRESETS } = require('../src/core/demo-data');
const { COUNTRIES } = require('../src/core/leaderboard');

const ROOT = path.join(__dirname, '..');
const WEB_DIR = path.join(ROOT, 'web');

function buildBundleData() {
  const presets = {};
  for (const presetKey of Object.keys(DEMO_PRESETS)) {
    presets[presetKey] = {};
    for (const c of COUNTRIES) {
      presets[presetKey][c.code] = runDemoReport({ preset: presetKey, country: c.code });
    }
  }
  return {
    generatedAt: new Date().toISOString(),
    presets,
  };
}

function buildStandaloneHtml() {
  const html = fs.readFileSync(path.join(WEB_DIR, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(WEB_DIR, 'styles.css'), 'utf8');
  const cardJs = fs.readFileSync(path.join(WEB_DIR, 'card-export.js'), 'utf8');
  const appJs = fs.readFileSync(path.join(WEB_DIR, 'app.js'), 'utf8');
  const faviconPath = path.join(WEB_DIR, 'favicon.svg');
  const faviconDataUri = fs.existsSync(faviconPath)
    ? 'data:image/svg+xml;base64,' + fs.readFileSync(faviconPath).toString('base64')
    : '';
  const bundle = buildBundleData();

  // Safely escape closing </script> tags in JSON
  const safeJson = JSON.stringify(bundle).replace(/<\//g, '<\\/');

  const faviconRe = /<link\s+rel="icon"\s+type="image\/svg\+xml"\s+href="\.\/favicon\.svg"\s*\/?>/;
  const cssRe = /<link\s+rel="stylesheet"\s+href="\.\/styles\.css"\s*\/?>/;
  const scriptRe = /<script\s+src="\.\/card-export\.js"><\/script>\s*<script\s+src="\.\/app\.js"><\/script>/;
  if (!cssRe.test(html)) throw new Error('Failed to inline styles.css into HTML');
  if (!scriptRe.test(html)) throw new Error('Failed to inline JS bundles into HTML');

  let out = html;
  if (faviconDataUri && faviconRe.test(out)) {
    out = out.replace(faviconRe, () => `<link rel="icon" type="image/svg+xml" href="${faviconDataUri}" />`);
  }
  return out
    .replace(cssRe, () => `<style>\n${css}\n</style>`)
    .replace(
      scriptRe,
      () => `<script>\nwindow.__STATIC_DEMO_BUNDLE__ = ${safeJson};\n</script>\n<script>\n${cardJs}\n</script>\n<script>\n${appJs}\n</script>`
    );
}

function main() {
  const outIdx = process.argv.indexOf('--out');
  const extraOut = outIdx !== -1 ? process.argv[outIdx + 1] : null;

  const standalone = buildStandaloneHtml();
  const docsOut = path.join(ROOT, 'docs', 'index.html');
  fs.mkdirSync(path.dirname(docsOut), { recursive: true });
  fs.writeFileSync(docsOut, standalone, 'utf8');
  console.log(`Built GitHub Pages demo: ${docsOut} (${(standalone.length / 1024).toFixed(1)} KB)`);

  if (extraOut) {
    fs.mkdirSync(path.dirname(extraOut), { recursive: true });
    fs.writeFileSync(extraOut, standalone, 'utf8');
    console.log(`Built standalone copy:   ${extraOut} (${(standalone.length / 1024).toFixed(1)} KB)`);
  }
}

if (require.main === module) main();
module.exports = { buildStandaloneHtml };
