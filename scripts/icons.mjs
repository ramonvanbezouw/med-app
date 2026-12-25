// Draws the PNG app icons from public/favicon.svg. Run after changing the logo:
//   node scripts/icons.mjs
import { readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const svg = readFileSync('public/favicon.svg', 'utf8');
/** Full-bleed background with the box inside the safe zone, for masks and iOS. */
const bleed = svg
  .replace('viewBox="-54 -54 108 108"', 'viewBox="-62 -62 124 124"')
  .replace(
    /<rect x="-54"[^>]*\/>/,
    '<rect x="-62" y="-62" width="124" height="124" fill="#2F54C8"/>',
  );
const files = [
  ['icon-192x192', 192, svg],
  ['icon-512x512', 512, svg],
  ['maskable-192x192', 192, bleed],
  ['maskable-512x512', 512, bleed],
  ['apple-touch-icon', 180, bleed],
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
