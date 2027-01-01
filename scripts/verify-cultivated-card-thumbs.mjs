import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { dirname, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'), site='https://cultivatedco.ca', shop=site+'/merch/cultivated/';
const manifest=JSON.parse(await readFile(root+'/merch/cultivated/catalog-thumbs/manifest.json'));
const variants=new Map(Object.entries(manifest).flatMap(([src,e])=>e.variants.map(v=>[v.src,{...v,src}])));
const christmas=['cultivated-tis-the-season-tee','high-altitude','cultivated-snowman-tee','cultivated-snowman-tee-alt','cultivated-on-ice-tee','cultivated-snow-globe-tee','cultivated-santa-shush-tee','cultivated-dear-santa-letter-tee'];
const skus=[...christmas,'cultivated-tote','cultivated-q1-cultivated-wordmark','cultivated-q1-cultivated-mirror-heart','community-white-tee','community-black-hoodie'];
const cfg={shipping:true,pickup:true,skus,pickupSkus:skus,maxItems:20,pickupMaxItems:20,coordinatedCheckoutReady:true,christmasSale:{percent:45,startsAt:Date.parse('2027-01-01T16:13:07Z'),skus:christmas}};
const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2'};
async function fixture(width,url,body,cart=[],ready=true){
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
 try{
 const context=await browser.newContext({viewport:{width,height:900},deviceScaleFactor:width<500?2:1,serviceWorkers:'block'});
 const originals=[],posts=[],errors=[];
 await context.route('**/*',async route=>{
 const u=new URL(route.request().url());
 if(u.hostname==='bashsystems.net'&&u.pathname==='/api/cultivated-shipping'){
 if(route.request().method()==='POST'){posts.push(JSON.parse(route.request().postData()));return route.fulfill({status:409,contentType:'application/json',body:'{}'});}
 const config={...cfg};if(!ready)delete config.christmasSale;
 return route.fulfill({contentType:'application/json',body:JSON.stringify(config)});
 }
 if(u.origin!==site||route.request().method()!=='GET')return route.fulfill({status:404,body:''});
 if(manifest[u.pathname])originals.push(u.pathname);
 const p=resolve(root,'.'+decodeURIComponent(u.pathname)+(u.pathname.endsWith('/')?'index.html':''));
 if(!p.startsWith(root+sep))return route.abort();
 try{return route.fulfill({body:await readFile(p),contentType:mime[extname(p)]||'application/octet-stream'});}catch{return route.fulfill({status:404});}
 });
 const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(cart=>{localStorage.setItem('cultivated-stock-cart-v1',JSON.stringify(cart));Math.random=()=>.17;},cart);
 await page.goto(url);await page.waitForLoadState('networkidle');await body({page,originals,posts});
 assert.deepEqual(errors,[]);
 }finally{await browser.close();}
}
for(const width of [390,1440])for(const suffix of ['', '?view=all'])test('catalog derivative provenance '+width+' '+suffix,()=>fixture(width,shop+suffix,async({page,originals})=>{
 const selector=suffix?'[data-row] img':'[data-standard-grid] article .product-media img';
 const images=page.locator(selector);
 const seen=[];
 for(const image of await images.all()){
  if(!await image.evaluate(el=>el.getClientRects().length>0&&!!el.closest('article,a,[data-row]')))continue;
  await image.evaluate(el=>el.scrollIntoView({block:'center'}));
  if(!await image.getAttribute('data-card-source'))continue;
  await image.evaluate(el=>el.decode());
  const rendered=await image.evaluate(el=>({complete:el.complete,naturalWidth:el.naturalWidth,naturalHeight:el.naturalHeight,visibility:getComputedStyle(el).visibility,rect:el.getBoundingClientRect().toJSON()}));
  assert.ok(rendered.complete&&rendered.naturalWidth>0&&rendered.naturalHeight>0&&rendered.visibility==='visible'&&rendered.rect.width>0&&rendered.rect.height>0,JSON.stringify(rendered));
  const src=await image.evaluate(el=>new URL(el.currentSrc||el.src).pathname);
  const v=variants.get(src);assert.ok(v,src);
  assert.equal(v.alphaMaxDiff,0);seen.push(src);
 }
 assert.ok(seen.length>=15,'only '+seen.length+' images');assert.deepEqual([...new Set(originals)],[]);
 if(process.env.ARTIFACT_DIR)await page.screenshot({path:resolve(process.env.ARTIFACT_DIR,'catalog-'+width+(suffix?'all':'shop')+'.png'),fullPage:true});
 console.log('verified',seen.length,'rendered derivatives');
}));
test('mixed Christmas/Q1 pickup totals and intercepted checkout',()=>fixture(390,shop,async({page,posts})=>{
 await page.getByRole('link',{name:'View CULTIVATED® Reflective Love T-shirt'}).first().waitFor().catch(()=>{});
 await page.locator('[data-retail-cart]').click();
 await page.locator('.retail-order[type=submit]').waitFor();await page.waitForFunction(()=>!document.querySelector('.retail-order[type=submit]').disabled);
 assert.equal(await page.locator('.retail-cart-row').count(),2);
 assert.match(await page.locator('.retail-summary-total').innerText(),/\$119 CAD/);
 await page.locator('.retail-order[type=submit]').click();await page.waitForTimeout(500);
 assert.equal(posts.length,1);assert.deepEqual(posts[0].items.map(x=>x.sku).sort(),['cultivated-q1-cultivated-wordmark','cultivated-snowman-tee']);assert.ok(posts[0].items.every(x=>x.quantity===1));
},[{sku:'cultivated-snowman-tee',opt:0,size:'M'},{sku:'cultivated-q1-cultivated-wordmark',opt:0,size:'M'}]));
test('missing promotion metadata fails closed',()=>fixture(390,shop+'?view=cart',async({page,posts})=>{
 await page.locator('.retail-order[type=submit]').waitFor();assert.equal(await page.locator('.retail-order[type=submit]').isDisabled(),true);assert.equal(posts.length,0);
},[{sku:'cultivated-snowman-tee',opt:0,size:'M'}],false));

test('PDP retains full approved hero and zoom source',()=>fixture(390,shop+'products/wordmark-tee/',async({page})=>{
 const hero=page.locator('.retail-hero img');await hero.waitFor();
 assert.match(await hero.getAttribute('src'),/basics\/wordmark-t-shirt-black-high-guide\.webp/);
 await page.getByRole('button',{name:'White',exact:true}).click();
 assert.match(await hero.getAttribute('src'),/basics\/wordmark-t-shirt-white\.webp/);
 await page.getByRole('button',{name:'Zoom product image'}).click();
 assert.match(await page.locator('.retail-photo-dialog img').getAttribute('src'),/basics\/wordmark-t-shirt-white\.webp/);
}));
