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
const unusedCart = [{ sku: snowman, opt: 0, size: 'M' }, { sku: shush, opt: 1, size: 'L' }, { sku: dear, opt: 0, size: 'XL' }];
const basics=['wordmark-t-shirt','wordmark-sweater','wordmark-hooded-sweater','3c-logo-t-shirt','3c-logo-hooded-sweater'].map(x=>'cultivated-'+x);
const drop=['cultivated-uzi-jt-t-shirt','cultivated-uzi-jt-crewneck','cultivated-uzi-jt-hoodie']; const cart=[]; const mime = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
function deferred() { let release; const wait = new Promise(r => { release = r; }); return { wait, release }; }

async function withFixture(body, url, enable=true, width=390) {
 const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, headless: true });
 try {
  const context = await browser.newContext({ serviceWorkers: 'block', viewport:{width,height:900},hasTouch:width===390 });
  const gate = { wave: deferred() };
  const posts = [];
  const config = { shipping: true, pickup: true, skus: enable?[...allSkus,...drop,...basics]:allSkus, pickupSkus: enable?[...allSkus,...drop,...basics]:allSkus, maxItems: 20, pickupMaxItems: 20 };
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


for(const [method,width] of [['pickup',390],['ship',1440]]) test('private '+method+' checkout at '+width,()=>withFixture(async({page,gate,posts})=>{
 gate.wave.release(true);
 for(let i=0;i<drop.length;i++){
  await page.goto(site+'/merch/cultivated/?product='+drop[i]);
  const size=page.getByRole('combobox',{name:'Size'}); await size.selectOption(i?'L':'M');
  await page.getByRole('button',{name:'add to cart',exact:true}).click({timeout:5000});
  const hero=page.locator('[data-fashion-image]');
  await hero.evaluate(im=>im.decode()); assert.deepEqual(await hero.evaluate(im=>[im.naturalWidth,im.naturalHeight]),i===0?[1198,1313]:[1050,1050]);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 }
 await page.goto(shop);
 assert.equal(await page.locator('.retail-cart-row').count(),3);
 assert.deepEqual(await page.locator('.retail-line-price').allTextContents(),['$85 CAD','$105 CAD','$125 CAD']);
 if(method==='ship'){
  const select=page.locator('select[name="fulfillment"]'); await select.selectOption('ship');
  for(const [k,v] of Object.entries({recipient:'Fixture Buyer',line1:'1 Fixture Street',city:'Toronto',postalCode:'M5V 1J1'}))await page.fill('input[name="'+k+'"]',v);
 }
 assert.match(await page.locator('.retail-summary-total').innerText(),method==='ship'?/\$345 CAD/:/\$315 CAD/);
 await page.locator('.retail-order').click();
 await page.waitForURL('https://checkout.stripe.com/**');
 assert.equal(posts.length,1);
 assert.equal(posts[0].fulfillment,method);
 assert.deepEqual(posts[0].items,drop.map((sku,i)=>({sku,option:'Black',size:i?'L':'M',quantity:1})));
},site+'/merch/cultivated/',true,width));

test('products cannot be added without backend availability',()=>withFixture(async({page,gate,posts})=>{
 gate.wave.release(true);
 await page.getByText('Not available to order yet.',{exact:true}).waitFor({timeout:5000});
 assert.equal(await page.getByRole('button',{name:'add to cart',exact:true}).isEnabled(),false);
 assert.equal(posts.length,0);
},site+'/merch/cultivated/?product='+drop[0],false));
for (const [i,cents] of [8500,10500,12500].entries()) test('one item: '+drop[i]+' at '+cents+' CAD cents',()=>withFixture(async({page,gate,posts})=>{
 gate.wave.release(true);
 const choose=page.getByRole('combobox',{name:'Size'});
 const add=page.getByRole('button',{name:'add to cart',exact:true});
 const opts=await choose.locator('option').evaluateAll(xs=>xs.map(x=>x.value).filter(Boolean));
 assert.deepEqual(opts,['XS','S','M','L','XL','2XL','3XL','4XL']);
 await add.click({timeout:5000});
 assert.equal(await choose.evaluate(el=>el.validity.valueMissing),true);
 assert.equal(await page.evaluate(k=>JSON.parse(localStorage.getItem(k)||'[]').length,key),0);
 await choose.selectOption(['XS','3XL','4XL'][i]);
 await add.click();
 await page.goto(shop);
 assert.equal(await page.locator('.retail-cart-row').count(),1);
 assert.equal(await page.locator('.retail-line-price').innerText(),'$'+cents/100+' CAD');
 assert.match(await page.locator('.retail-cart-row').innerText(),new RegExp('Size: '+['XS','3XL','4XL'][i]));
 await page.locator('.retail-order').click();
 await page.waitForURL('https://checkout.stripe.com/**');
 assert.equal(posts.length,1);
 assert.equal(posts[0].fulfillment,'pickup');
 assert.deepEqual(posts[0].items,[{sku:drop[i],option:'Black',size:['XS','3XL','4XL'][i],quantity:1}]);
},site+'/merch/cultivated/?product='+drop[i],true,[390,1440,390][i]));

for(const [width,mode] of [[390,'tap'],[1440,'keyboard']])test('Shop cards open all three details by '+mode,()=>withFixture(async({page,gate})=>{
 gate.wave.release(true);
 const labels=['T-Shirt','Sweater','Hooded Sweater'];
 const ids=['photo-tee','photo-crewneck','photo-hoodie'];
 for(const [index,id] of ids.entries()){
  await page.goto(site+'/merch/cultivated/');
  const card=page.locator('#'+id);
  const media=card.getByRole('link',{name:'View CULTIVATED® Uzi + JT '+labels[index],exact:true});
  const title=card.getByRole('link',{name:'CULTIVATED® Uzi + JT '+labels[index],exact:true});
  assert.equal(await media.count(),1);
  assert.equal(await title.count(),1);
  if(mode==='keyboard'){
   await title.focus();
   assert.equal(await title.evaluate(x=>x===document.activeElement),true);
   await title.press('Enter');
  }else await media.tap();
  assert.equal(new URL(page.url()).searchParams.get('product'),drop[index]);
  assert.equal(await page.getByRole('heading',{name:'CULTIVATED® Uzi + JT '+labels[index],level:1,exact:true}).isVisible(),true);
 }
},site+'/merch/cultivated/',true,width));


for (const [method,width] of [['pickup',390],['ship',1440]]) test('Basics '+method+' checkout at '+width,()=>withFixture(async({page,gate,posts})=>{
 gate.wave.release(true);
 const white=[0,3], expected=[];
 for(let i=0;i<basics.length;i++){
  await page.goto(site+'/merch/cultivated/?product='+basics[i]);
  const size=page.getByRole('combobox',{name:'Size'}), info=page.locator('.retail-product-info');
  const swatches=info.getByRole('group',{name:'Colours'}), colour=white.includes(i)?'White':'Ivory';
  await swatches.getByRole('button',{name:colour,exact:true}).click();
  assert.equal(await info.locator('.retail-option').innerText(),colour);
  assert.equal(await swatches.getByRole('button',{name:white.includes(i)?'Ivory':'White',exact:true}).count(),0);
  assert.deepEqual(await size.locator('option').evaluateAll(nodes=>nodes.map(n=>n.value).filter(Boolean)),['XS','S','M','L','XL','2XL','3XL','4XL']);
  await size.selectOption('4XL'); await info.getByRole('button',{name:'add to cart',exact:true}).click({timeout:5000});
  const hero=page.locator('[data-fashion-image]');await hero.evaluate(im=>im.decode());
  assert.equal(await hero.evaluate(im=>im.naturalWidth),1400);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
  expected.push({sku:basics[i],option:white.includes(i)?'White':'Ivory',size:'4XL',quantity:1});
 }
 await page.goto(shop);
 assert.deepEqual(await page.locator('.retail-line-price').allTextContents(),['$85 CAD','$105 CAD','$125 CAD','$85 CAD','$125 CAD']);
 if(method==='ship'){
  await page.locator('select[name="fulfillment"]').selectOption('ship');
  for(const [k,v] of Object.entries({recipient:'Fixture Buyer',line1:'1 Fixture Street',city:'Toronto',postalCode:'M5V 1J1'}))await page.fill('input[name="'+k+'"]',v);
 }
 assert.match(await page.locator('.retail-summary-total').innerText(),/\$525 CAD/);
 await page.locator('.retail-order').click();await page.waitForURL('https://checkout.stripe.com/**');
 assert.deepEqual(posts,[{items:expected,fulfillment:method,...(method==='ship'?{shippingAddress:posts[0].shippingAddress}:{})}]);
},site+'/merch/cultivated/',true,width));
