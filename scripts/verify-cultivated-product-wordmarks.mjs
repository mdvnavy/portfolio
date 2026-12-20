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
  stats.push(await pic.evaluate(i=>({ratio:i.getBoundingClientRect().width/i.closest('.product-media').clientWidth,blend:getComputedStyle(i).mixBlendMode,name:i.closest('article').querySelector('h2 a').textContent})));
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
 assert.match(await page.locator('.retail-product-info .retail-description').innerText(),/Printed graphic measures 9[.]4 [x\u00d7] 10[.]2 inches[.]/);
 assert.match(await page.locator('.retail-detail-title').innerText(),/Snow Globe T-Shirt/);
 assert.equal(await page.locator('.retail-payment .retail-price').innerText(),'$80 CAD');
 assert.equal(await page.locator('.retail-detail-title').evaluate(n=>getComputedStyle(n).textAlign),'center');
 await page.goto(site+'/merch/cultivated/?product=cultivated-tis-the-season-tee');
 assert.match(await page.locator('.retail-product-info .retail-description').innerText(),/Holiday scene printed on the front [(]12 [x\u00d7] 14 in[)][.]/);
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
 const kb=await keep.boundingBox(), nb=await nav.boundingBox(), pb=await info.locator('[data-fashion-price]').boundingBox();
 assert.ok(Math.abs(mid(ai)-(ab.x+kb.x+kb.width)/2)<1 && ab.height>=44);
 assert.ok(Math.abs(ab.width-kb.width)<1&&Math.abs(ab.y-kb.y)<1&&ab.x+ab.width<=kb.x);
 assert.ok(pb.x+pb.width<=nb.x+1&&pb.y<ab.y);
 assert.ok(Math.abs(mid(ai)-(thumbBoxes[0].x+thumbBoxes.at(-1).x+thumbBoxes.at(-1).width)/2)<1);
 assert.ok(kb.y>nb.y);
 assert.equal(await info.getByText(/Made to order|Free local pickup/).count(),0);
 assert.equal(await footer.locator('.retail-footer-tagline').isVisible(),false);
 assert.equal(await footer.locator('.retail-shipping-note').evaluate(n=>getComputedStyle(n).textAlign),'center');
 const footerLinks=await Promise.all((await footer.getByRole('navigation').getByRole('link').all()).map(a=>a.boundingBox()));
 assert.ok(Math.abs(mid(af)-(footerLinks[0].x+footerLinks.at(-1).x+footerLinks.at(-1).width)/2)<1);
 assert.match(await previous.getAttribute('href'),/product=high-altitude/);
 assert.match(await next.getAttribute('href'),/product=cultivated-snowman-tee-alt/);
 const controls=[info.getByLabel('Size',{exact:true}),info.locator('.retail-size-guide summary'),previous,next,buy,keep];
 await controls[0].focus();
 for(const [i,control] of controls.entries()){
  if(i)await page.keyboard.press('Tab');
  assert.equal(await control.evaluate(el=>document.activeElement===el),true);
 }
 for(let i=controls.length-2;i>=0;i--){
  await page.keyboard.press('Shift+Tab');
  assert.equal(await controls[i].evaluate(el=>document.activeElement===el),true);
 }
 await page.keyboard.press('Tab');
 await page.keyboard.press('Enter');
 assert.equal(await info.locator('.retail-size-guide').getAttribute('open'),'');
 const guide=info.locator('.retail-size-guide');
 const guideSummary=guide.locator('summary');
 const table=guide.locator('table');
 await table.evaluate(el=>{el.tabIndex=-1;el.focus();});
 await page.keyboard.press('Escape');
 assert.equal(await guide.getAttribute('open'),null);
 assert.equal(await guideSummary.evaluate(el=>document.activeElement===el),true);
 await guideSummary.press('Space');
 assert.equal(await guide.getAttribute('open'),'');
 await guideSummary.press('Space');
 assert.equal(await guide.getAttribute('open'),null);
 await guideSummary.press('Enter');
 await footer.locator('[data-subscribe]').click();
 const dialog=page.locator('#cultivated-subscribe');
 assert.equal(await dialog.getAttribute('open'),'');
 await page.keyboard.press('Escape');
 assert.equal(await dialog.getAttribute('open'),null);
 assert.equal(await guide.getAttribute('open'),'');
 await guideSummary.press('Escape');
 assert.equal(await guide.getAttribute('open'),null);
 await next.click();await page.getByRole('heading',{name:/T-Shirt Alt/}).waitFor();
 await page.getByRole('link',{name:'Previous item',exact:true}).click();await page.getByRole('heading',{name:/Do You Wanna Build A Snowman/}).waitFor();
 await page.getByRole('link',{name:'Keep shopping',exact:true}).click();
 await page.locator('.cultivated-featured-grid').waitFor();
 assert.equal(await footer.locator('.retail-footer-tagline').isVisible(),false);
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
},site+'/merch/cultivated/?product=cultivated-snowman-tee'));

for(const width of [741,768,1024,1278,1280,1440])test('Longest displayed price and both links stay on one desktop row at '+width,()=>withFixture(async({page,gate})=>{
 gate.wave.release(true);
 await page.setViewportSize({width,height:900});
 const info=page.locator('.retail-product-info'), price=info.locator('[data-fashion-price]');
 await price.waitFor();
 assert.equal(await price.textContent(),'$69.69 CAD');
 const links=info.getByRole('navigation',{name:'Browse products'}).getByRole('link');
 const [p,prev,next]=await Promise.all([price.boundingBox(),links.nth(0).boundingBox(),links.nth(1).boundingBox()]);
 assert.ok(p.x+p.width<=prev.x+1&&prev.x+prev.width<=next.x+1);
 for(const link of [prev,next])assert.ok(link.y<p.y+p.height&&link.y+link.height>p.y);
},site+'/merch/cultivated/?product=cultivated-tis-the-season-tee'));

for (const width of [320,390,1440]) test('Shop footer layout at '+width,()=>withFixture(async({page,gate})=>{
 gate.wave.release(true);
 await page.setViewportSize({width,height:900});
 const footer=page.locator('.shop-foot'), nav=footer.getByRole('navigation',{name:'Shop footer'}), note=footer.locator('.retail-shipping-note');
 await nav.waitFor();
 assert.equal(await page.getByRole('heading',{name:/More Holiday/}).count(),0);
 assert.equal(await page.getByRole('heading',{name:/^Holiday/}).count(),1);
 assert.equal(await footer.locator('.retail-footer-tagline').isVisible(),false);
 const sharedLinks=['Shop','All Products','Subscribe','FAQ'];
 assert.deepEqual(await nav.getByRole('link').allTextContents(),sharedLinks);
 assert.equal(await nav.getByRole('link',{name:'FAQ',exact:true}).getAttribute('href'),'/merch/cultivated/faq/');
 assert.match(await nav.getByRole('link',{name:'Subscribe'}).getAttribute('href'),/^https:\/\/mailchi\.mp\//);
 assert.match(await note.innerText(),/Free Ontario shipping on eligible orders over CA\$350/);
 const [f,n,s]=await Promise.all([footer.boundingBox(),nav.boundingBox(),note.boundingBox()]);
 const mid=r=>r.x+r.width/2;
 assert.ok(n.y+n.height<=s.y&&Math.abs(mid(f)-mid(n))<1&&Math.abs(mid(f)-mid(s))<1);
 assert.equal(await note.evaluate(n=>getComputedStyle(n).textAlign),'center');
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
 await nav.getByRole('link',{name:'All Products'}).click();
 assert.equal(await footer.locator('.retail-footer-tagline').isVisible(),false);
 assert.deepEqual(await nav.getByRole('link').allTextContents(),sharedLinks);
 assert.equal(await nav.evaluate(n=>n.previousElementSibling.className),'retail-shipping-note');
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

for (const width of [320,390,1440]) test('Verified fabric and scoped navy prices at '+width,()=>withFixture(async({page,gate})=>{
 gate.wave.release(true);
 await page.setViewportSize({width,height:900});
 const navy='rgb(20, 39, 71)';
 const browse=site+'/merch/cultivated/';
 const row=(selector)=>page.locator(selector).first();
 const ink=(selector)=>row(selector).evaluate(e=>getComputedStyle(e).color);
 const noOverflow=()=>page.evaluate(()=>document.documentElement.scrollWidth===document.documentElement.clientWidth);
 assert.equal(await ink('.grid .product-meta span'), 'rgb(69, 87, 71)');
 assert.equal(await ink('.retail-mini-amount'),navy);
 const variants=[
  ['cultivated-uzi-jt-t-shirt',/280 GSM.*100% cotton jersey/],
  ['cultivated-uzi-jt-crewneck',/440 GSM.*70% cotton, 30% polyester/],
  ['cultivated-uzi-jt-hoodie',/440 GSM.*70% cotton, 30% polyester/],
  ['cultivated-tis-the-season-tee',/280 GSM.*100% cotton jersey/],
  ['cultivated-dear-santa-letter-tee',/280 GSM.*100% cotton jersey/],
  ['high-altitude',/240 GSM.*vintage-wash.*100% cotton jersey/],
  ['cultivated-wordmark-t-shirt',/280 GSM.*100% cotton jersey/],
  ['cultivated-3c-logo-t-shirt',/280 GSM.*100% cotton jersey/],
  ['cultivated-wordmark-hooded-sweater',/440 GSM.*70% cotton, 30% polyester/],
  ['cultivated-3c-logo-hooded-sweater',/440 GSM.*70% cotton, 30% polyester/],
  ['cultivated-wordmark-sweater',null],
  ['cultivated-tote',/310 GSM.*100% natural cotton canvas/]
 ];
 for(const [sku,expected] of variants){
  await page.goto(browse+'?product='+sku);
  await row('.retail-payment .retail-price').waitFor();
  assert.equal(await ink('.retail-payment .retail-price'),navy);
  const spec=page.locator('.retail-product-info > .retail-description');
  if(expected)assert.match(await spec.innerText(),expected);
  else assert.doesNotMatch(await spec.innerText(),/GSM|fleece|fabric/i);
  if(sku.startsWith('cultivated-wordmark-')&&expected){
   await page.getByRole('button',{name:/^(Ivory|White)$/}).click();
   assert.match(await spec.innerText(),expected);
  }
  assert.ok(await noOverflow(),sku+' overflows');
 }
 await page.goto(browse+'?view=cart');
 await row('.retail-summary-total strong').waitFor();
 for(const selector of ['.retail-line-price','.retail-summary-total strong']) assert.equal(await ink(selector),navy);
 assert.ok(await noOverflow());
}, site+'/merch/cultivated/'));

for (const [width,seed] of [[320,0],[1440,.999]]) test('Approved shop colour mix at '+width,()=>withFixture(async({page,gate})=>{
 gate.wave.release(true);
 await page.setViewportSize({width,height:900});
 await page.evaluate(()=>sessionStorage.removeItem('cultivated-shop-palette-v1'));
 await page.addInitScript(value=>{Math.random=()=>value;},seed);
 await page.reload({waitUntil:'domcontentloaded'});
 const grid=page.locator('[data-standard-grid]');
 const picks=()=>grid.locator('picture source').evaluateAll(nodes=>nodes.map(n=>[n.closest('article').id,n.getAttribute('srcset')]));
 const first=await picks();
 assert.equal(first.length,5);
 assert.equal(first.filter(([,s])=>s.includes('ivory')).length,2);
 assert.equal(first.filter(([,s])=>s.includes('white-approved')).length,3);
 assert.ok(first.every(([id])=>!id.startsWith('photo-')));
 for(const [id,src] of first){
  const img=page.locator('#'+id+' picture img');
  await img.scrollIntoViewIfNeeded();
  await page.waitForFunction(({id,src})=>{
   const im=document.querySelector('#'+id+' picture img');
   if(!im||!im.complete||!im.naturalWidth||!im.currentSrc.endsWith(src))return false;
   return true;
  },{id,src},{timeout:3000}).catch(async e=>{throw Error(id+' '+JSON.stringify(await img.evaluate(im=>[im.currentSrc,im.complete,im.naturalWidth,im.getBoundingClientRect().toJSON(),im.closest('.product-media').getBoundingClientRect().toJSON()]))+' '+e.message);});
  const fit=await img.evaluate(im=>{
   const cn=document.createElement('canvas');cn.width=128;cn.height=128;
   const c=cn.getContext('2d');c.drawImage(im,0,0,128,128);
   const pixels=c.getImageData(0,0,128,128).data,b=im.getBoundingClientRect(),f=im.closest('.product-media').getBoundingClientRect();
   let left=128,top=128,right=0,bottom=0;
   for(let y=0;y<128;y++) for(let x=0;x<128;x++) if(pixels[(y*128+x)*4+3]>24){
    left=Math.min(left,x);top=Math.min(top,y);right=Math.max(right,x+1);bottom=Math.max(bottom,y+1);
   }
   const fit=getComputedStyle(im).objectFit;
   let w=b.width,h=b.height;
   if(fit==='contain'||fit==='cover'){const scale=(fit==='contain'?Math.min:Math.max)(w/im.naturalWidth,h/im.naturalHeight);w=scale*im.naturalWidth;h=scale*im.naturalHeight;}
   if(fit==='none'){w=im.naturalWidth;h=im.naturalHeight;}
   const x=b.x+(b.width-w)/2,y=b.y+(b.height-h)/2;
   return [x+w*left/128-f.left,y+h*top/128-f.top,f.right-x-w*right/128,f.bottom-y-h*bottom/128];
  });
  assert.ok(fit.every(x=>x>=-1.5),id+' garment alpha bounds clipped: '+JSON.stringify(fit));

 }
 await page.reload({waitUntil:'domcontentloaded'});
 assert.deepEqual(await picks(),first);
 const waveId=first.find(([,s])=>s.includes('white-approved'))[0];
 await grid.locator('#'+waveId+' h2 a').click();
 assert.match(await page.locator('.retail-hero img').getAttribute('src'),/-black-approved\.webp/);
 await page.getByRole('link',{name:'All Products',exact:true}).first().click();
 assert.match(await page.locator('[data-row="'+waveId+'"] img').getAttribute('src'),/-black-approved\.webp/);
}, site+'/merch/cultivated/'));

for(const width of [320,390,620,740]) test('Mobile detail image and existing typography centred at '+width,()=>withFixture(async({page,gate})=>{
 gate.wave.release(true);
 await page.setViewportSize({width,height:900});
 await page.goto(site+'/merch/cultivated/?product=cultivated-wordmark-t-shirt');
 const hero=page.locator('.retail-hero img');
 await hero.waitFor({state:'visible'});
 const specs=page.locator('.retail-description');
 assert.match(await specs.innerText(),/280 GSM.*100% cotton jersey/);
 assert.match(await specs.innerText(),/White CULTIVATED® wordmark on the centre chest\./);
 const metrics=await hero.evaluate(img=>{
  const box=img.getBoundingClientRect(), details=document.querySelector('.retail-product-info').getBoundingClientRect();
  const title=getComputedStyle(document.querySelector('.retail-product-info h1'));
  const fit=getComputedStyle(img).objectFit;
  return {mediaCenter:(box.left+box.right)/2,detailsCenter:(details.left+details.right)/2,viewport:document.documentElement.clientWidth,scroll:document.documentElement.scrollWidth,fit,font:title.fontFamily,weight:title.fontWeight};
 });
 assert.ok(Math.abs(metrics.mediaCenter-metrics.viewport/2)<=1,JSON.stringify(metrics));
 assert.ok(Math.abs(metrics.mediaCenter-metrics.detailsCenter)<=1,JSON.stringify(metrics));
 assert.equal(metrics.scroll,metrics.viewport);
 assert.equal(metrics.fit,'contain');
 assert.equal(metrics.font,'system-ui, sans-serif');
 assert.equal(metrics.weight,'680');
 await page.getByRole('button',{name:'White',exact:true}).click();
 assert.match(await specs.innerText(),/Black CULTIVATED® wordmark on the centre chest\./);
 await page.goto(site+'/merch/cultivated/?product=cultivated-uzi-jt-t-shirt');
 assert.match(await page.locator('.retail-description').innerText(),/5 [x\u00d7] 6[.]24 in/);
}));

for(const [sku,alternate] of [['cultivated-3c-logo-t-shirt','White'],['cultivated-3c-logo-hooded-sweater','Ivory']]){
 test('3C graphic specs do not guess ink for '+sku,()=>withFixture(async({page,gate})=>{
  gate.wave.release(true);
  await page.goto(site+'/merch/cultivated/?product='+sku);
  const specs=page.locator('.retail-description');
  await specs.waitFor();
  assert.match(await specs.innerText(),/3C logo on the centre chest\./);
  assert.doesNotMatch(await specs.innerText(),/(?:black|white) 3C logo/i);
  const hero=page.locator('.retail-hero img');
  const black=await hero.getAttribute('src');
  await page.getByRole('button',{name:alternate,exact:true}).click();
  assert.match(await specs.innerText(),/3C logo on the centre chest\./);
  assert.doesNotMatch(await specs.innerText(),/(?:black|white) 3C logo/i);
  assert.notEqual(await hero.getAttribute('src'),black);
 }));
}
