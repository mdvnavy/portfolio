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
  await page.addInitScript(()=>{
  window.__cultivatedIndexMounts=0;
  new MutationObserver(records=>{
   window.__cultivatedIndexMounts+=records.filter(r=>r.target.nodeType===1&&r.target.matches('[data-immersive-index]')&&[...r.addedNodes].some(n=>n.nodeName==='H1')).length;
  }).observe(document,{childList:true,subtree:true});
 });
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
 assert.equal(await page.evaluate(()=>window.__cultivatedIndexMounts),1,'Mount the complete catalog once');
 const products=names.map(n=>n.trim()); assert.equal(products.length,17, JSON.stringify(names));
 assert.ok(products.every(x=>x.startsWith('CULTIVATED\u00ae ')&&!x.startsWith('CULTIVATED\u00ae CULTIVATED')));
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await page.goto(site+'/merch/cultivated/?product=high-altitude');
 await page.getByRole('heading',{name:'CULTIVATED\u00ae High Guide T-Shirt',exact:true}).waitFor({timeout:5000});
}, site+'/merch/cultivated/?view=all'));
for (const width of [390,1440]) test('T-shirt cards match the High Guide frame at '+width,()=>withFixture(async({page,gate})=>{
 gate.wave.release(true);
 await page.setViewportSize({width,height:900});
 const ids=['#photo-tee','#high-altitude','#tis-the-season','#snowman-alternate','#snowman-original','#ice-skater','#snow-globe','#santa-shush-card','#dear-santa-letter'];
 const stats=[];
 for(const id of ids){
  const pic=page.locator(id+' .product-media img');
  await pic.scrollIntoViewIfNeeded();
  await page.waitForFunction(id=>{const i=document.querySelector(id+' .product-media img');return i?.naturalWidth===1198 && i.naturalHeight===1313;},id);
  stats.push(await pic.evaluate(i=>({ratio:i.getBoundingClientRect().width/i.parentElement.clientWidth,blend:getComputedStyle(i).mixBlendMode,name:i.closest('article').querySelector('h2 a').textContent})));
 }
 assert.ok(stats.every(x=>Math.abs(x.ratio-stats[0].ratio)<.01&&x.blend==='normal'&&/^CULTIVATED\u00ae .+T-Shirt(?: Alt)?$/.test(x.name)), JSON.stringify(stats));
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
},site+'/merch/cultivated/'));

for (const width of [390,1440]) test('Centered listing names and prices, dimensions on product detail only at '+width,()=>withFixture(async({page,gate})=>{
 gate.wave.release(true);
 await page.setViewportSize({width,height:900});
 const cards=page.locator('.cultivated-featured-grid .caption');
 assert.equal(await cards.count(),17);
 const stats=await cards.evaluateAll(nodes=>nodes.map(c=>{
   const title=c.querySelector('h2'),price=c.querySelector('.product-meta'),dim=c.querySelector('.retail-card-graphic'),center=e=>{const r=e.getBoundingClientRect();return r.left+r.width/2;};
   return {stack:price.getBoundingClientRect().top>=title.getBoundingClientRect().bottom,centered:Math.abs(center(c)-center(title))<2&&Math.abs(center(c)-center(price))<2,dim:dim?.textContent,rhs:price.textContent};
 }));
 assert.ok(stats.every(x=>x.stack&&x.centered&&x.rhs.includes('CAD')),JSON.stringify(stats));
 assert.equal(stats.filter(x=>x.dim).length,0);
 assert.equal(await cards.getByText('Graphic size:',{exact:false}).count(),0);
 await page.locator('#snow-globe h2 a').click();
 assert.equal(await page.locator('.retail-product-info .retail-description').count(),1);
 assert.equal(await page.locator('.retail-product-info .retail-description').innerText(),'Graphic size: 9.4 × 10.2 in (W × H)');
 assert.match(await page.locator('.retail-detail-title').innerText(),/Snow Globe T-Shirt\s+\$80 CAD/);
 assert.equal(await page.locator('.retail-detail-title').evaluate(n=>getComputedStyle(n).textAlign),'center');
 await page.goto(site+'/merch/cultivated/?product=cultivated-tis-the-season-tee');
 assert.equal(await page.locator('.retail-product-info .retail-description').innerText(),'Print area: 12 × 14 in (W × H)');
},site+'/merch/cultivated/'));

for (const width of [390,1278]) test('Annotated product controls and footer at '+width,()=>withFixture(async({page,gate})=>{
 gate.wave.release(true);
 await page.setViewportSize({width,height:1118});
 await page.getByRole('heading',{name:/Do You Wanna Build A Snowman/}).waitFor();
 const info=page.locator('.retail-product-info'), buy=info.getByRole('button',{name:'add to cart',exact:true}), swatches=info.getByRole('group',{name:'Colours'});
 const nav=info.getByRole('navigation',{name:'Browse products'}), previous=nav.getByRole('link',{name:'Previous item',exact:true}), next=nav.getByRole('link',{name:'Next item',exact:true}), keep=info.getByRole('link',{name:'Keep shopping',exact:true});
 const footer=page.locator('.shop-foot');
 const mid=r=>r.x+r.width/2, ai=await info.boundingBox(), ab=await buy.boundingBox(), af=await footer.boundingBox();
 const thumbBoxes=await Promise.all((await swatches.getByRole('button').all()).map(b=>b.boundingBox()));
 assert.ok(Math.abs(mid(ai)-mid(ab))<1 && ab.height<44);
 assert.ok(Math.abs(mid(ai)-(thumbBoxes[0].x+thumbBoxes.at(-1).x+thumbBoxes.at(-1).width)/2)<1);
 assert.ok((await keep.boundingBox()).y>(await nav.boundingBox()).y);
 assert.equal(await info.getByText(/Made to order|Free local pickup/).count(),0);
 assert.equal(await footer.locator('.retail-footer-tagline').isVisible(),false);
 assert.equal(await footer.locator('.retail-shipping-note').evaluate(n=>getComputedStyle(n).textAlign),'center');
 const footerLinks=await Promise.all((await footer.getByRole('navigation').getByRole('link').all()).map(a=>a.boundingBox()));
 assert.ok(Math.abs(mid(af)-(footerLinks[0].x+footerLinks.at(-1).x+footerLinks.at(-1).width)/2)<1);
 assert.match(await previous.getAttribute('href'),/product=high-altitude/);
 assert.match(await next.getAttribute('href'),/product=cultivated-snowman-tee-alt/);
 await next.click();await page.getByRole('heading',{name:/T-Shirt Alt/}).waitFor();
 await page.getByRole('link',{name:'Previous item',exact:true}).click();await page.getByRole('heading',{name:/Do You Wanna Build A Snowman/}).waitFor();
 await page.getByRole('link',{name:'Keep shopping',exact:true}).click();
 await page.locator('.cultivated-featured-grid').waitFor();
 assert.equal(await footer.locator('.retail-footer-tagline').isVisible(),false);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
},site+'/merch/cultivated/?product=cultivated-snowman-tee'));

for (const width of [320,390,1440]) test('Shop footer layout at '+width,()=>withFixture(async({page,gate})=>{
 gate.wave.release(true);
 await page.setViewportSize({width,height:900});
 const footer=page.locator('.shop-foot'), nav=footer.getByRole('navigation',{name:'Shop footer'}), note=footer.locator('.retail-shipping-note');
 await nav.waitFor();
 assert.equal(await page.getByRole('heading',{name:/More Holiday/}).count(),0);
 assert.equal(await page.getByRole('heading',{name:/^Holiday/}).count(),1);
 assert.equal(await footer.locator('.retail-footer-tagline').isVisible(),false);
 assert.deepEqual(await nav.getByRole('link').allTextContents(),['Shop','All Products','Subscribe']);
 assert.match(await nav.getByRole('link',{name:'Subscribe'}).getAttribute('href'),/^https:\/\/mailchi\.mp\//);
 assert.match(await note.innerText(),/Free Ontario shipping on eligible orders over CA\$350/);
 const [f,n,s]=await Promise.all([footer.boundingBox(),nav.boundingBox(),note.boundingBox()]);
 const mid=r=>r.x+r.width/2;
 assert.ok(n.y+n.height<=s.y&&Math.abs(mid(f)-mid(n))<1&&Math.abs(mid(f)-mid(s))<1);
 assert.equal(await note.evaluate(n=>getComputedStyle(n).textAlign),'center');
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await nav.getByRole('link',{name:'All Products'}).click();
 assert.equal(await footer.locator('.retail-footer-tagline').isVisible(),true);
 await nav.getByRole('link',{name:'Shop',exact:true}).click();
 assert.equal(await nav.evaluate(n=>n.nextElementSibling.className),'retail-shipping-note');
},site+'/merch/cultivated/'));

for (const width of [390,1440]) test('Uzi + JT is first in release order at '+width,()=>withFixture(async({page,gate})=>{
 gate.wave.release(true);
 await page.setViewportSize({width,height:900});
 const cards=page.locator('.cultivated-featured-grid>article');
 await cards.nth(16).waitFor();
 assert.equal(await page.locator('.mast').getByText('Pre-orders',{exact:true}).count(),0);
 assert.deepEqual(await cards.evaluateAll(cards=>cards.map(c=>c.id)),[
  'photo-tee','photo-crewneck','photo-hoodie','basics-wordmark-t-shirt','basics-wordmark-sweater','basics-wordmark-hooded-sweater','basics-3c-logo-t-shirt','basics-3c-logo-hooded-sweater','tis-the-season','cultivated-tote','high-altitude',
  'snowman-alternate','snowman-original','ice-skater','snow-globe','santa-shush-card','dear-santa-letter',
 ]);
 assert.deepEqual(await cards.locator('h2 a').evaluateAll(links=>links.slice(0,3).map(a=>new URL(a.href).searchParams.get('product'))),[
  'cultivated-uzi-jt-t-shirt','cultivated-uzi-jt-crewneck','cultivated-uzi-jt-hoodie',
 ]);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
},site+'/merch/cultivated/'));

for (const width of [320,390,780,1024,1440]) test('Storefront fit and cart handoff at '+width,()=>withFixture(async({page,gate})=>{
 gate.wave.release(true);
 await page.setViewportSize({width,height:900});
 const mini=page.getByRole('complementary',{name:'Cart summary'});
 const view=mini.getByRole('link',{name:'View cart'});
 await view.waitFor();
 const axis=await view.evaluate(e=>{
  const a=e.getBoundingClientRect(), p=e.parentElement.getBoundingClientRect();
  return Math.abs((a.left+a.right-p.left-p.right)/2);
 });
 if(width<=620)assert.ok(axis<0.15,'View cart must be centered in the mobile summary: '+axis);
 const grid=await page.locator('[data-standard-grid] .grid article:visible').evaluateAll(nodes=>{
  const [a,b]=nodes.map(n=>n.getBoundingClientRect());
  const foot=document.querySelector('.shop-foot').getBoundingClientRect();
  const grid=nodes[0].parentElement.getBoundingClientRect();
  return {gap:b.left-a.right, widthError:Math.abs(a.width-b.width),axisError:Math.abs(grid.left+grid.right-foot.left-foot.right)/2};
 });
 assert.ok(Math.abs(grid.gap-(width<=620?9:16))<0.15,JSON.stringify(grid));
 assert.ok(grid.widthError<0.15 && grid.axisError<0.15,JSON.stringify(grid));
 await view.press('Enter');
 await page.getByRole('heading',{name:'Order Summary'}).waitFor();
 const note=page.locator('.retail-pickup-note');
 await note.waitFor();
 await page.evaluate(()=>document.fonts.ready);
 const lines=await note.evaluate(e=>{const r=document.createRange();r.selectNodeContents(e);return new Set([...r.getClientRects()].map(b=>b.top)).size;});
 if(width>=780)assert.equal(lines,1,'pickup note fits on one line when the basket has room');
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth===document.documentElement.clientWidth));
 const tees=page.locator('.retail-cart-row .retail-unbroken');
 assert.ok(await tees.count()>0);
 assert.ok((await tees.evaluateAll(spans=>spans.map(e=>[e.textContent,e.getClientRects().length]))).every(([t,n])=>t==='T-Shirt'&&n===1));
 await page.goBack();
 await page.getByRole('heading',{name:'Holiday ’26'}).waitFor();
 await page.goto(site+'/merch/cultivated/?product='+dear);
 await page.getByRole('heading',{name:/Dear Santa Letter T-Shirt/}).waitFor();
 const title = page.getByRole('heading',{name:/Dear Santa Letter T-Shirt/});
 assert.deepEqual(await title.locator('.retail-unbroken').evaluate(e => [
  getComputedStyle(e).color, getComputedStyle(e.parentElement).color, getComputedStyle(e).whiteSpace
 ]), await title.evaluate(e => [getComputedStyle(e).color, getComputedStyle(e).color, 'nowrap']),
 'Keeping T-Shirt together must not change the product title colour');
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth===document.documentElement.clientWidth));
}, site+'/merch/cultivated/'));
