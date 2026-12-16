import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { dirname, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

// Install playwright-core outside the storefront and point to an existing Chromium.
// No network requests are sent to the storefront or Stripe.
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const site = 'https://cultivatedco.ca';
const shop = site + '/merch/cultivated/?view=cart';
const key = 'cultivated-stock-cart-v1';
const snowman = 'cultivated-snowman-tee';
const ice = 'cultivated-on-ice-tee';
const globe = 'cultivated-snow-globe-tee';
const original = [{sku:snowman,opt:0,size:'M'}, {sku:ice,opt:1,size:'L'}, {sku:globe,opt:0,size:'XL'}];
const mime = {'.html':'text/html','.js':'application/javascript','.css':'text/css','.webp':'image/webp','.jpg':'image/jpeg','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2'};
function deferred(){let release; const wait=new Promise(r=>{release=r;});return {wait,release};}

async function withFixture(body){
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
 try {
  const context=await browser.newContext({serviceWorkers:'block'});
  const gate={snowman:deferred(), wave3:deferred()};
  await context.route('**/*',async route=>{
   const u=new URL(route.request().url());
   if(u.origin!==site) return route.fulfill({status:404,body:''});
   const path=resolve(root,'.'+decodeURIComponent(u.pathname)+(u.pathname.endsWith('/')?'index.html':''));
   if(!path.startsWith(root+sep))return route.abort();
   if(/wave-2\/cultivated-snowman-tee-.*-approved\.webp$/.test(u.pathname)) {
    if(!(await gate.snowman.wait))return route.fulfill({status:404});
   }
   if(/wave-2\/cultivated-(?:on-ice|snow-globe)-tee-.*-approved\.webp$/.test(u.pathname)) {
    if(!(await gate.wave3.wait))return route.fulfill({status:404});
   }
   try {await route.fulfill({body:await readFile(path),contentType:mime[extname(path)]||'application/octet-stream'});}
   catch {await route.fulfill({status:404});}
  });
  const page=await context.newPage();
  await page.addInitScript(({key,original})=>{
   if(!sessionStorage.getItem('cart-fixture')){
    localStorage.setItem(key,JSON.stringify(original));
    sessionStorage.setItem('cart-fixture','1');
   }
  },{key,original});
  const stored=()=>page.evaluate(key=>JSON.parse(localStorage.getItem(key)),key);
  await page.goto(shop,{waitUntil:'domcontentloaded'});
  await page.getByRole('heading',{name:'Order Summary'}).waitFor();
  try { await body({page,gate,stored}); }
  finally { gate.snowman.release(true);gate.wave3.release(true); }
 }finally{await browser.close();}
}

function assertEntries(actual,expected){
 assert.deepEqual([...actual].sort((a,b)=>a.sku.localeCompare(b.sku)),[...expected].sort((a,b)=>a.sku.localeCompare(b.sku)));
}
for(const first of ['snowman','wave3']) {
 test(first+' finishes first without erasing another wave or changing variants',()=>withFixture(async({page,gate,stored})=>{
  assertEntries(await stored(),original);
  const second=first==='snowman'?'wave3':'snowman';
  gate[first].release(true);
  await page.locator('.retail-cart-row').nth(first==='snowman'?0:1).waitFor();
  assertEntries(await stored(),original);
  gate[second].release(true);
  await page.locator('.retail-cart-row').nth(2).waitFor();
  assertEntries(await stored(),original);
  assert.equal(await page.locator('.retail-cart-row').count(),3);
  assert.match(await page.locator('.retail-basket').innerText(),/CULTIVATED® Snow Globe T-Shirt/);
  assert.match(await page.locator('.retail-basket').innerText(),/CULTIVATED® On Ice T-Shirt/);
  assert.match(await page.locator('.retail-basket').innerText(),/Size: L/);
  assert.match(await page.locator('.retail-basket').innerText(),/Colour: White/);
  await page.reload({waitUntil:'domcontentloaded'});
  await page.locator('.retail-cart-row').nth(2).waitFor();
  assertEntries(await stored(),original);
 }));
}
test('removing a restored item does not resurrect it when the other wave loads',()=>withFixture(async({page,gate,stored})=>{
 gate.wave3.release(true);
 await page.getByRole('button',{name:'Remove CULTIVATED® On Ice T-Shirt White'}).click();
 assertEntries(await stored(),original.filter(x=>x.sku!==ice));
 gate.snowman.release(true);
 await page.locator('.retail-cart-row').nth(1).waitFor();
 assert.equal(await page.locator('.retail-cart-row').count(),2);
 assertEntries(await stored(),original.filter(x=>x.sku!==ice));
}));
test('a failed Wave 3 image still shows the full saved cart',()=>withFixture(async({page,gate,stored})=>{
 gate.wave3.release(false);
 gate.snowman.release(true);
 await page.locator('.retail-cart-row').nth(2).waitFor();
 assert.equal(await page.locator('.retail-cart-row').count(),3);
 assert.match(await page.locator('.retail-basket').innerText(),/CULTIVATED® On Ice T-Shirt/);
 assert.match(await page.locator('.retail-basket').innerText(),/CULTIVATED® Snow Globe T-Shirt/);
 assertEntries(await stored(),original);
}));
