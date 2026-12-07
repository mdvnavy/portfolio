import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { dirname, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

// Checkout integrity under image trouble: with the three-tee saved cart
// (Snowman, On Ice, Snow Globe at CA$80 each), delaying or failing the
// Wave 3 product images must never shrink the checkout. The shipping
// endpoint is mocked locally; no live calls and no real charges.
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const site = 'https://cultivatedco.ca';
const shop = site + '/merch/cultivated/?view=cart';
const key = 'cultivated-stock-cart-v1';
const snowman = 'cultivated-snowman-tee';
const ice = 'cultivated-on-ice-tee';
const globe = 'cultivated-snow-globe-tee';
const allSkus = ['cultivated-tis-the-season-tee', 'cultivated-tote', 'high-altitude', snowman, 'cultivated-snowman-tee-alt', ice, globe];
const cart = [{ sku: snowman, opt: 0, size: 'M' }, { sku: ice, opt: 1, size: 'L' }, { sku: globe, opt: 0, size: 'XL' }];
const mime = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
function deferred() { let release; const wait = new Promise(r => { release = r; }); return { wait, release }; }

async function withFixture(body) {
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
   if (/wave-2\/cultivated-(?:on-ice|snow-globe)-tee-.*-approved\.webp$/.test(u.pathname)) {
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
  await page.goto(shop, { waitUntil: 'domcontentloaded' });
  await page.getByRole('heading', { name: 'Order Summary' }).waitFor();
  try { await body({ page, gate, posts }); }
  finally { gate.wave.release(true); }
 } finally { await browser.close(); }
}

function assertFullOrder(post, fulfillment) {
 assert.equal(post.fulfillment, fulfillment);
 const skus = post.items.map(x => x.sku).sort();
 assert.deepEqual(skus, [globe, ice, snowman].sort());
 for (const item of post.items) assert.equal(item.quantity, 1);
}

test('delayed Wave 3 images: full three-tee cart checks out by pickup at CA$240', () => withFixture(async ({ page, posts }) => {
 // The image gate is never released before checkout: images stay pending.
 assert.equal(await page.locator('.retail-cart-row').count(), 3);
 const submit = page.locator('.retail-order');
 await submit.waitFor({ state: 'visible' });
 await page.waitForFunction(() => !document.querySelector('.retail-order').disabled);
 assert.match(await page.locator('.retail-summary-total').innerText(), /\$240 CAD/);
 await submit.click();
 await page.waitForFunction(() => document.title === 'fixture checkout' || location.hostname === 'checkout.stripe.com').catch(() => {});
 assert.equal(posts.length, 1);
 assertFullOrder(posts[0], 'pickup');
}));

test('failed Wave 3 images: full three-tee cart checks out by Ontario shipping at CA$270', () => withFixture(async ({ page, gate, posts }) => {
 gate.wave.release(false);
 assert.equal(await page.locator('.retail-cart-row').count(), 3);
 const submit = page.locator('.retail-order');
 await page.waitForFunction(() => !document.querySelector('.retail-order').disabled);
 await page.selectOption('select[name="fulfillment"]', 'ship');
 await page.fill('input[name="recipient"]', 'Fixture Buyer');
 await page.fill('input[name="line1"]', '1 Fixture Street');
 await page.fill('input[name="city"]', 'Toronto');
 await page.fill('input[name="postalCode"]', 'M5V 1J1');
 assert.match(await page.locator('.retail-summary-total').innerText(), /\$270 CAD/);
 await submit.click();
 await page.waitForFunction(() => location.hostname === 'checkout.stripe.com').catch(() => {});
 assert.equal(posts.length, 1);
 assertFullOrder(posts[0], 'ship');
 assert.equal(posts[0].shippingAddress.province, 'ON');
 assert.equal(posts[0].shippingAddress.country, 'CA');
}));
