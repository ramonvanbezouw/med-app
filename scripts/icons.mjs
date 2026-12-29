// Draws the PNG app icons from public/favicon.svg. Run after changing the logo:
//   node scripts/icons.mjs
// Chrome only notices a new icon in an installed app when its file name changes, so rename the
// files here, in manifest.webmanifest, index.html and README.md when the logo changes.
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const svg = readFileSync('public/favicon.svg', 'utf8');
/** Full-bleed background with room around the bear, because Android cuts the icon into a circle. */
const bleed = svg
  .replace('viewBox="-54 -54 108 108"', 'viewBox="-72 -74 144 144"')
  .replace(
    /<rect x="-54"[^>]*\/>/,
    '<rect x="-72" y="-74" width="144" height="144" fill="#2F54C8"/>',
  );
const files = [
  ['bear-icon-192x192', 192, svg],
  ['bear-icon-512x512', 512, svg],
  ['bear-round-192x192', 192, bleed],
  ['bear-round-512x512', 512, bleed],
  ['bear-apple-touch-icon', 180, bleed],
];

const browser = await chromium.launch(
  process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
);
const page = await browser.newPage();
for (const [name, size, source] of files) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>body{margin:0}svg{display:block;width:100vw}</style>${source}`);
  await page.screenshot({ path: `public/icons/${name}.png`, omitBackground: true });
}
await browser.close();
