import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { dirname, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

// Checkout integrity under image trouble, Dec 8 wave: with the three-tee
// saved cart (Snowman, Santa Shush, Dear Santa Letter at CA$80 each),
// delaying or failing the Wave 4 product images must never shrink the
// checkout. The shipping endpoint is mocked locally; no live calls and
// no real charges.
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const site = 'https://cultivatedco.ca';
const shop = site + '/merch/cultivated/?view=cart';
const key = 'cultivated-stock-cart-v1';
const snowman = 'cultivated-snowman-tee';
const shush = 'cultivated-santa-shush-tee';
const dear = 'cultivated-dear-santa-letter-tee';
const allSkus = ['cultivated-tis-the-season-tee', 'cultivated-tote', 'high-altitude', snowman, 'cultivated-snowman-tee-alt', 'cultivated-on-ice-tee', 'cultivated-snow-globe-tee', shush, dear];
const cart = [{ sku: snowman, opt: 0, size: 'M' }, { sku: shush, opt: 1, size: 'L' }, { sku: dear, opt: 0, size: 'XL' }];
const mime = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
function deferred() { let release; const wait = new Promise(r => { release = r; }); return { wait, release }; }

async function withFixture(body, url = shop) {
 const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, headless: true });
 try {
  const context = await browser.newContext({ serviceWorkers: 'block' });
  const gate = { wave: deferred() };
  const posts = [];
  const config = { shipping: true, pickup: true, skus: allSkus, pickupSkus: allSkus, maxItems: 20, pickupMaxItems: 20 };
  await context.route('**/*', async route => {
   const u = new URL(route.request().url());
   if (u.origin === 'https://bashsystems.net' && u.pathname === '/api/cultivated-shipping') {
    if (route.request().method() === 'POST') {
     posts.push(JSON.parse(route.request().postData()));
     return route.fulfill({ contentType: 'application/json', body: JSON.stringify({ url: 'https://checkout.stripe.com/c/pay/cs_live_fixture0000000000000000000000000000' }) });
    }
    return route.fulfill({ contentType: 'application/json', body: JSON.stringify(config) });
   }
   if (u.origin === 'https://checkout.stripe.com') return route.fulfill({ contentType: 'text/html', body: '<title>fixture checkout</title>' });
   if (u.origin !== site) return route.fulfill({ status: 404, body: '' });
   if (/wave-2\/cultivated-(?:santa-shush|dear-santa-letter)-tee-.*-approved\.webp$/.test(u.pathname)) {
    if (!(await gate.wave.wait)) return route.fulfill({ status: 404 });
   }
   const path = resolve(root, '.' + decodeURIComponent(u.pathname) + (u.pathname.endsWith('/') ? 'index.html' : ''));
   if (!path.startsWith(root + sep)) return route.abort();
   try { await route.fulfill({ body: await readFile(path), contentType: mime[extname(path)] || 'application/octet-stream' }); }
   catch { await route.fulfill({ status: 404 }); }
  });
  const page = await context.newPage();
  await page.addInitScript(({ key, cart }) => {
   if (!sessionStorage.getItem('checkout-fixture')) {
    localStorage.setItem(key, JSON.stringify(cart));
    sessionStorage.setItem('checkout-fixture', '1');
   }
  }, { key, cart });
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  if (url === shop) await page.getByRole('heading', { name: 'Order Summary' }).waitFor();
  try { await body({ page, gate, posts }); }
  finally { gate.wave.release(true); }
 } finally { await browser.close(); }
}


for (const width of [390,1440]) test('Cultivated names and no overflow at '+width, ()=>withFixture(async ({page,gate})=>{
 gate.wave.release(true);
 await page.setViewportSize({width,height:900});
 await page.locator('[data-row] a').first().waitFor({timeout:5000});
 const names=await page.locator('[data-row] a:visible').evaluateAll(links=>links.map(x=>x.getAttribute('aria-label')));
 const products=names.map(n=>n.trim()).filter(n=>n.startsWith('CULTIVATED\u00ae ')); assert.ok(products.length>=9, JSON.stringify(names));
 assert.ok(products.every(x=>x.startsWith('CULTIVATED\u00ae ')&&!x.startsWith('CULTIVATED\u00ae CULTIVATED')));
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await page.goto(site+'/merch/cultivated/?product=high-altitude');
 await page.getByRole('heading',{name:'CULTIVATED\u00ae High Guide T-Shirt',exact:true}).waitFor({timeout:5000});
}, site+'/merch/cultivated/?view=all'));