// Draws the PNG app icons from public/favicon.svg. Run after changing the logo:
//   node scripts/icons.mjs
// Chrome only notices a new icon in an installed app when its file name changes, so rename the
// files here, in manifest.webmanifest, index.html and README.md when the logo changes.
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const svg = readFileSync('public/favicon.svg', 'utf8');
/** Full-bleed background with room around the bear, because Android cuts the icon into a circle. */
const bleed = svg
  .replace('viewBox="-54 -54 108 108"', 'viewBox="-78 -78 156 156"')
  .replace(
    /<rect x="-54"[^>]*\/>/,
    '<rect x="-78" y="-78" width="156" height="156" fill="#A8326A"/>',
  );
const files = [
  ['splat-icon-192x192', 192, svg],
  ['splat-icon-512x512', 512, svg],
  ['splat-round-192x192', 192, bleed],
  ['splat-round-512x512', 512, bleed],
  ['splat-apple-touch-icon', 180, bleed],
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
