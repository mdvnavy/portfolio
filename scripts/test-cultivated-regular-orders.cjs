const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium,webkit}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'..'), origin='https://cultivatedco.ca', base=origin+'/merch/cultivated/';
const endpoint='https://bashsystems.net/api/cultivated-shipping';
const skus=['cultivated-wordmark-t-shirt','cultivated-wordmark-sweater','cultivated-wordmark-hooded-sweater','cultivated-3c-logo-t-shirt','cultivated-3c-logo-hooded-sweater','cultivated-tis-the-season-tee','high-altitude','cultivated-tote','cultivated-snowman-tee','cultivated-snowman-tee-alt','cultivated-on-ice-tee','cultivated-snow-globe-tee','cultivated-santa-shush-tee','cultivated-dear-santa-letter-tee','cultivated-uzi-jt-t-shirt','cultivated-uzi-jt-crewneck','cultivated-uzi-jt-hoodie'];
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.svg':'image/svg+xml','.woff2':'font/woff2'};
async function test(browser,width){
 const errors=[],attempts=[],old=[];
 let offline=true,allowed=skus;
 const cfg=()=>({shipping:true,pickup:true,pickupSkus:allowed,skus:allowed,pickupMaxItems:20,maxItems:5});
 const headers={'access-control-allow-origin':origin,'access-control-allow-methods':'GET, POST, OPTIONS','access-control-allow-headers':'content-type'};
 const context=await browser.newContext({viewport:{width,height:850},serviceWorkers:'block',reducedMotion:'reduce'});
 try{
 await context.route('**/*',async r=>{
  const q=r.request(),u=new URL(q.url());
  if(u.hostname==='bashsystems.net'&&u.pathname.startsWith('/api/merch-')){old.push(u.pathname);return r.abort();}
  if(u.href===endpoint){
   if(q.method()==='POST'){attempts.push(q.postDataJSON());return r.fulfill({headers,status:409,json:{message:'Fixture: no payment created.'}});}
   if(q.method()==='OPTIONS')return r.fulfill({headers,status:204});
   return r.fulfill({headers,status:offline?503:200,json:offline?{}:cfg()});
  }
  if(q.method()!=='GET'||u.origin!==origin)return r.abort();
  if(u.pathname.endsWith('/pageview.js'))return r.fulfill({body:'',contentType:'text/javascript'});
  const f=path.resolve(root,'.'+u.pathname+(u.pathname.endsWith('/')?'index.html':''));
  if(!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return r.fulfill({status:404,body:''});
  return r.fulfill({path:f,contentType:mime[path.extname(f)]||'application/octet-stream'});
 });
 const p=await context.newPage();p.setDefaultTimeout(6500);p.on('pageerror',e=>errors.push(e.message));
 const add=()=>p.getByRole('button',{name:'add to cart',exact:true});
 const waitAdd=()=>p.waitForFunction(()=>document.querySelector('[data-fashion-checkout]')?.disabled===false);
 const product=sku=>base+'?product='+sku;
 await p.goto(base);assert.doesNotMatch(await p.locator('body').innerText(),/\bpre[- ]?order/i);
 await p.goto(product('cultivated-tote'));
 const retry=p.getByRole('button',{name:'Try again'});await retry.waitFor();
 assert.equal(await add().isDisabled(),true);offline=false;await retry.press('Enter');await waitAdd();
 assert.equal(await p.locator('.retail-price').innerText(),'$35 CAD');
 // Exercise canonical product links and full-page history before adding to cart.
 await p.goto(base);
 for(const [id,slug,price] of [
  ['basics-wordmark-t-shirt','wordmark-tee','$85 CAD'],
  ['cultivated-tote','canvas-tote','$35 CAD'],
 ]){
  const url=base+'products/'+slug+'/';
  await p.locator('#'+id+' h2 a').click();await p.waitForURL(url);
  await waitAdd();
  assert.equal(await p.locator('link[rel=canonical]').getAttribute('href'),url);
  assert.equal(await p.locator('.retail-price:visible').innerText(),price);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),slug+' clipped');
  await p.reload();await waitAdd();
  await p.goBack();await p.waitForURL(base);
  await p.goForward();await p.waitForURL(url);await waitAdd();
  await p.goBack();await p.waitForURL(base);
 }
 await p.goto(base+'products/canvas-tote/');await waitAdd();
 await add().press('Enter');
 await p.getByRole('button',{name:'Jingle Bells',exact:true}).click();await waitAdd();
 assert.equal(await p.locator('.retail-price').innerText(),'$45 CAD');
 await add().click();
 for(const sku of skus.filter(s=>s!=='cultivated-tote')){
  await p.goto(product(sku));await waitAdd();
  assert.doesNotMatch(await p.locator('body').innerText(),/\bpre[- ]?order/i);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),sku+' clipped');
 }
 await p.goto(product('high-altitude'));await waitAdd();
 await p.getByRole('combobox',{name:'Size',exact:true}).selectOption('M');await add().click();
 await p.getByRole('link',{name:'Cart, 3 items'}).click();
 assert.equal(await p.locator('.retail-summary-total strong').innerText(),'$160 CAD');
 await p.waitForFunction(()=>!document.querySelector('[name=fulfillment]').disabled);
 await p.getByRole('button',{name:'Checkout',exact:true}).click();
 await p.getByText('Fixture: no payment created.').waitFor();
 assert.deepEqual(attempts,[{items:[
  {sku:'cultivated-tote',option:'Plain',size:null,quantity:1},
  {sku:'cultivated-tote',option:'Jingle Bells',size:null,quantity:1},
  {sku:'high-altitude',option:'Washed Charcoal',size:'M',quantity:1}],fulfillment:'pickup'}]);
 allowed=skus.filter(s=>s!=='cultivated-uzi-jt-t-shirt');
 await p.goto(product('cultivated-uzi-jt-t-shirt'));
 await p.getByText('Not available to order.',{exact:true}).waitFor();
 assert.equal(await add().isDisabled(),true);
 assert.deepEqual(old,[]);assert.deepEqual(errors,[]);
 console.log(width+' px: all 17 products, retry, disabled SKU, no preorder calls, mock regular cart passed');
 }finally{await context.close();}
}
(async()=>{for(const [engine,widths] of [[chromium,[320,390,1440]],[webkit,[390,1440]]]){
 const browser=await engine.launch(engine===chromium&&process.env.PLAYWRIGHT_CHROMIUM?{executablePath:process.env.PLAYWRIGHT_CHROMIUM}:{});
 try{for(const w of widths)await test(browser,w);}finally{await browser.close();}
}})().catch(e=>{console.error(e);process.exitCode=1;});
