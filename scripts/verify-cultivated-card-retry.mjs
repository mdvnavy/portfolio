import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { dirname, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { test } from 'node:test';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),prefix='/merch/cultivated/';
const manifest=JSON.parse(await readFile(root+prefix+'catalog-thumbs/manifest.json'));
const q1=JSON.parse((await readFile(root+prefix+'q1-collection.js','utf8')).match(/const items=(\[.*?\]);/s)[1]);
const labels=q1.map(x=>x.sku==='cultivated-q1-cultivated-upside-down'?'Black / White':x.options.find(o=>!o.tonal).label);
const upside=prefix+'q1-2027/cultivated-upside-down/black-white.webp';
const palette=prefix+'shop-framing/wave-2-cultivated-snowman-tee-white-approved.webp';
const christmas=['cultivated-tis-the-season-tee','high-altitude','cultivated-snowman-tee','cultivated-snowman-tee-alt','cultivated-on-ice-tee','cultivated-snow-globe-tee','cultivated-santa-shush-tee','cultivated-dear-santa-letter-tee'];
const skus=[...christmas,'cultivated-tote','cultivated-q1-cultivated-mirror-heart','community-white-tee','community-black-hoodie'];
const ready={shipping:true,pickup:true,skus,pickupSkus:skus,maxItems:20,pickupMaxItems:20,coordinatedCheckoutReady:true,christmasSale:{percent:45,startsAt:Date.parse('2027-01-01T16:13:07Z'),skus:christmas}};
const mime={'.html':'text/html','.js':'application/javascript','.mjs':'application/javascript','.css':'text/css','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2'};
async function withFailure({suffix='',target=upside,persistent=false,delayReadiness=false}){
 const known=new Set(manifest[target].variants.map(v=>v.src)),attempts=[],otherArtwork=[],posts=[];
 const server=createServer(async(req,res)=>{
  try{
   if(req.method!=='GET'){posts.push(req.method);res.writeHead(405).end();return;}
   const url=new URL(req.url,'http://localhost'),path=url.pathname;
   if(path==='/__fixture-order-status'){if(delayReadiness)await new Promise(r=>setTimeout(r,1400));res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify(ready));return;}
   if(known.has(path)){
    const retry=url.searchParams.get('card-image-retry')==='1';attempts.push({path,retry});
    await new Promise(r=>setTimeout(r,retry?300:450));
    if(!retry||persistent){res.writeHead(503,{'Cache-Control':'no-store'}).end('Fixture transient failure');return;}
   }
   if(target===palette&&path.includes('wave-2-cultivated-snowman-tee-black-approved')&&url.searchParams.has('card-image-retry'))otherArtwork.push(path);
   const file=resolve(root,'.'+decodeURIComponent(path)+(path.endsWith('/')?'index.html':''));
   if(!file.startsWith(root+sep))throw Error('outside fixture');
   let body=await readFile(file);
   // Loopback fixture changes only the host predicate and endpoint; never alter the actual card code.
   if(path===prefix+'retail-layout.js')body=Buffer.from(body.toString().replace("location.protocol==='https:'&&['cultivatedco.ca','www.cultivatedco.ca'].includes(location.hostname)","location.hostname==='127.0.0.1'").replace('https://bashsystems.net/api/cultivated-shipping','/__fixture-order-status'));
   res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream','Cache-Control':'max-age=600'}).end(body);
  }catch{res.writeHead(404).end();}
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
 try{
 const ctx=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true,serviceWorkers:'block'});
 const page=await ctx.newPage(),cdp=await ctx.newCDPSession(page),errors=[],originals=[];
 await cdp.send('Network.enable');await cdp.send('Network.setBlockedURLs',{urls:['https://*']});await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:80,downloadThroughput:1500000,uploadThroughput:187500});
 page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(new URL(r.url()).pathname===target)originals.push(r.url());});
 await page.addInitScript(labels=>{sessionStorage.setItem('cultivated-q1-grid-colours-v1',JSON.stringify(labels));sessionStorage.setItem('cultivated-shop-palette-v1','[0,0,0,0]');},labels);
 await page.goto('http://127.0.0.1:'+server.address().port+prefix+suffix,{waitUntil:'domcontentloaded'});
 const selector=target===palette?'#snowman-alternate .product-media img':suffix?'[data-row="q1-cultivated-upside-down"] img':'#q1-cultivated-upside-down .product-media img';
 // The newly released Sale rail intentionally changes the available Shop stage
 // once readiness resolves. Measure retry geometry after that independent,
 // approved layout change; delayed All Products cases still exercise rerender.
 if(!delayReadiness){await page.locator('.retail-flash-footer').waitFor({state:'visible',timeout:10000});await page.locator(suffix?'[data-row="q1-cultivated-mirror-heart"]':'#q1-cultivated-mirror-heart').waitFor({state:'attached',timeout:10000});}
 const image=page.locator(selector);
 await image.waitFor({state:'attached'});
 const frame=await image.evaluate(el=>el.closest('.product-media,.retail-strip-image').getBoundingClientRect().toJSON());
 await image.evaluate(el=>el.scrollIntoView({block:'center'}));
 if(delayReadiness)await page.locator('[data-row="q1-cultivated-mirror-heart"]').waitFor({state:'attached',timeout:10000});
 const marker=image.locator('xpath=ancestor::*[contains(@class,"product-media") or contains(@class,"retail-strip-image")][1]').locator('.retail-card-image-state');
 if(persistent){
  await page.waitForFunction(s=>document.querySelector(s)?.closest('.product-media,.retail-strip-image')?.querySelector('.retail-card-image-state')?.textContent==='Image unavailable. Refresh to retry.',selector,{timeout:10000});await marker.waitFor({state:'visible'});
  assert.equal(await marker.getAttribute('role'),'status');assert.match(await marker.getAttribute('aria-label'),/Refresh this page/);
  assert.equal(await image.evaluate(el=>getComputedStyle(el).visibility),'hidden');
  // Existing product link remains discoverable and no nested retry button.
  assert.ok(await image.evaluate(el=>!!el.closest('a')||!!el.closest('.product-media').querySelector('a[href]')));
 }else{
  await page.waitForFunction(s=>{const el=document.querySelector(s);return el?.complete&&el.naturalWidth>0&&new URL(el.currentSrc).searchParams.get('card-image-retry')==='1';},selector,{timeout:10000});
  await image.evaluate(el=>el.decode());assert.equal(await marker.count(),0);
  assert.equal(await image.evaluate(el=>getComputedStyle(el).visibility),'visible');
 }
 await page.waitForTimeout(800);
 const result=await image.evaluate(el=>({src:new URL(el.currentSrc).pathname,complete:el.complete,naturalWidth:el.naturalWidth,naturalHeight:el.naturalHeight,frame:el.closest('.product-media,.retail-strip-image').getBoundingClientRect().toJSON()}));
 assert.ok(known.has(result.src),JSON.stringify(result));assert.ok(Math.abs(result.frame.width-frame.width)<1&&Math.abs(result.frame.height-frame.height)<1,'reserved frame changed '+JSON.stringify({before:[frame.width,frame.height],after:[result.frame.width,result.frame.height]}));
 assert.equal(attempts.filter(x=>x.retry).length,1,JSON.stringify(attempts));assert.ok(attempts.some(x=>!x.retry));assert.equal(originals.length,0);assert.deepEqual(otherArtwork,[]);assert.deepEqual(posts,[]);assert.deepEqual(errors,[]);
 console.log(JSON.stringify({suffix,target,persistent,attempts,result:{src:result.src,complete:result.complete,naturalWidth:result.naturalWidth,naturalHeight:result.naturalHeight,frame:[result.frame.width,result.frame.height]}}));
 }catch(error){console.log('failure details',JSON.stringify({suffix,target,persistent,attempts,otherArtwork}));throw error;}finally{await browser.close();server.close();}
}
for(const suffix of ['', '?view=all'])for(const persistent of [false,true])test('same-art 503 retry '+suffix+' persistent='+persistent,()=>withFailure({suffix,persistent}));
for(const persistent of [false,true])test('chosen white holiday picture 503 retry; never swap palette persistent='+persistent,()=>withFailure({target:palette,persistent}));

for(const persistent of [false,true])test('combined readiness rerender keeps bounded same-art retry persistent='+persistent,()=>withFailure({suffix:'?view=all',persistent,delayReadiness:true}));
