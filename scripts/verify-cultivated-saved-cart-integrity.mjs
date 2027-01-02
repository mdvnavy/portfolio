import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {dirname,extname,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'), site='https://cultivatedco.ca', shop=site+'/merch/cultivated/', endpoint='https://bashsystems.net/api/cultivated-shipping';
const snow='cultivated-snowman-tee-alt',mirror='cultivated-q1-cultivated-mirror-heart',wordmark='cultivated-q1-cultivated-wordmark', christmas=['cultivated-tis-the-season-tee','high-altitude','cultivated-snowman-tee',snow,'cultivated-on-ice-tee','cultivated-snow-globe-tee','cultivated-santa-shush-tee','cultivated-dear-santa-letter-tee'];
const skuList=[...christmas.filter(s=>s!=='cultivated-snowman-tee'),mirror,wordmark,'community-white-tee','community-black-hoodie','cultivated-tote'];
const config={shipping:true,pickup:true,skus:skuList,pickupSkus:skuList,maxItems:20,pickupMaxItems:20,coordinatedCheckoutReady:true,christmasSale:{percent:45,startsAt:Date.parse('2027-01-01T16:13:07Z'),skus:christmas}};
const mixed=[{sku:snow,opt:0,size:'M'},{sku:mirror,opt:0,size:'M'}];
const mime={'.html':'text/html','.js':'application/javascript','.mjs':'application/javascript','.css':'text/css','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2'};
const gate=()=>{let release;const wait=new Promise(r=>{release=r;});return{release,wait};};
async function fixture(body,{cart=mixed,width=390,url=shop+'?view=cart',defer=true,approved=true,unreachable=false,holdAfterFirst=false}={}){
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
 const latch=gate(), posts=[], errors=[];let gets=0;
 try{
 const ctx=await browser.newContext({viewport:{width,height:900},deviceScaleFactor:width<500?2:1,serviceWorkers:'block'});
 await ctx.route('**/*',async route=>{
  const req=route.request(),u=new URL(req.url());
  if(u.origin==='https://bashsystems.net'&&u.pathname==='/api/cultivated-shipping'){
   if(req.method()==='POST'){posts.push({data:JSON.parse(req.postData()),attempt:req.headers()['x-cultivated-checkout-attempt']});return route.fulfill({status:409,contentType:'application/json',body:JSON.stringify({message:'Fixture only; no order.'})});}
   gets++;if(defer&&(!holdAfterFirst||gets>1))await latch.wait;
   if(unreachable)return route.fulfill({status:503,body:''});
   return route.fulfill({contentType:'application/json',body:JSON.stringify({...config,coordinatedCheckoutReady:approved})});
  }
  if(u.origin!==site||req.method()!=='GET')return route.fulfill({status:404,body:''});
  const p=resolve(root,'.'+decodeURIComponent(u.pathname)+(u.pathname.endsWith('/')?'index.html':''));if(!p.startsWith(root+sep))return route.abort();
  try{return route.fulfill({body:await readFile(p),contentType:mime[extname(p)]||'application/octet-stream'});}catch{return route.fulfill({status:404});}
 });
 const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(cart=>{if(!sessionStorage.getItem('seeded')){localStorage.setItem('cultivated-stock-cart-v1',JSON.stringify(cart));sessionStorage.setItem('seeded','1');}},cart);
 await page.goto(url,{waitUntil:'domcontentloaded'});
 try{await body({page,posts,release:latch.release,setApproved:value=>{approved=value;}});}finally{latch.release();}
 assert.deepEqual(errors,[]);
 }finally{await browser.close();}
}
const stored=page=>page.evaluate(()=>JSON.parse(localStorage.getItem('cultivated-stock-cart-v1')));
const checkout=page=>page.getByRole('button',{name:'Checkout',exact:true});
const form=page=>page.locator('.retail-order[type=submit]');
async function ready(page){await form(page).waitFor();await page.waitForFunction(()=>!document.querySelector('.retail-order[type=submit]').disabled);}
async function pending(page,posts){await page.getByText('Checking availability for your saved items. Please wait.').waitFor();assert.equal(await checkout(page).isDisabled(),true);assert.equal(await page.locator('.retail-checkout').count(),0);await checkout(page).evaluate(el=>el.click());assert.equal(posts.length,0);assert.equal((await stored(page)).length,2);assert.equal(await page.evaluate(()=>localStorage.getItem('cultivated-cart-summary-v1')),null);}
for(const width of [390,1440])test('direct mixed pickup, pending and rapid click safe '+width,()=>fixture(async({page,posts,release})=>{
 await pending(page,posts);if(process.env.ARTIFACT_DIR)await page.screenshot({path:resolve(process.env.ARTIFACT_DIR,'pending-'+width+'.png')});release();await ready(page);
 assert.equal(await page.locator('.retail-cart-row').count(),2);if(process.env.ARTIFACT_DIR)await page.screenshot({path:resolve(process.env.ARTIFACT_DIR,'ready-'+width+'.png')});assert.match(await page.locator('.retail-summary-total').innerText(),/\$119 CAD/);
 await form(page).click();await page.waitForFunction(()=>document.querySelector('.retail-checkout').innerText.includes('Fixture only'));
 assert.equal(posts.length,1);assert.equal(posts[0].data.fulfillment,'pickup');assert.deepEqual(posts[0].data.items.map(x=>x.sku).sort(),[snow,mirror].sort());assert.ok(posts[0].attempt);assert.equal((await stored(page)).length,2);
},{width}));
test('mixed shipping preserves both lines and address; quantity and failure leave cart intact',()=>fixture(async({page,posts,release})=>{
 await pending(page,posts);release();await ready(page);
 await page.getByRole('button',{name:/Increase quantity.*Snowman/}).click();
 assert.match(await page.locator('.retail-summary-total').innerText(),/\$163 CAD/);
 await page.selectOption('select[name=fulfillment]','ship');
 await page.fill('input[name=recipient]','Fixture Buyer');await page.fill('input[name=line1]','1 Fixture Street');await page.fill('input[name=city]','Toronto');await page.fill('input[name=postalCode]','M5V 1J1');
 assert.match(await page.locator('.retail-summary-total').innerText(),/\$193 CAD/);
 await form(page).click();await page.waitForFunction(()=>document.querySelector('.retail-checkout').innerText.includes('Fixture only'));
 assert.equal(posts.length,1);assert.equal(posts[0].data.fulfillment,'ship');assert.deepEqual(posts[0].data.items.map(x=>[x.sku,x.quantity]).sort(),[[mirror,1],[snow,2]].sort());
 assert.equal(posts[0].data.shippingAddress.line1,'1 Fixture Street');assert.equal(await page.inputValue('input[name=line1]'),'1 Fixture Street');assert.equal((await stored(page)).length,2);assert.ok(posts[0].attempt);
}));
for(const failure of ['denied','unreachable'])test('failed coordinated readiness retained, disabled, explicit remove '+failure,()=>fixture(async({page,posts,release})=>{
 await pending(page,posts);release();await page.getByText('Some saved items are not available to order right now.').waitFor();
 assert.equal(await checkout(page).isDisabled(),true);assert.equal(await page.getByRole('button',{name:'Check availability again'}).count(),1);assert.equal((await stored(page)).length,2);assert.equal(posts.length,0);
 await page.getByRole('button',{name:/Remove saved.*Reflective Love/}).click();await (failure==='unreachable'?form(page).waitFor():ready(page));assert.equal((await stored(page)).length,1);assert.equal((await stored(page))[0].sku,snow);
 assert.equal(await page.locator('.retail-cart-row').count(),1);assert.equal(await form(page).isDisabled(),failure==='unreachable');assert.equal(posts.length,0);
},{approved:false,unreachable:failure==='unreachable'}));
test('explicit remove pending line permits normal cart; late reply does not replace address form',()=>fixture(async({page,posts,release})=>{
 await pending(page,posts);await page.getByRole('button',{name:/Remove saved.*Reflective Love/}).click();await form(page).waitFor();
 const marker=await page.locator('.retail-checkout').elementHandle();release();await ready(page);
 assert.equal(await page.evaluate(el=>el===document.querySelector('.retail-checkout'),marker),true);
 await page.selectOption('select[name=fulfillment]','ship');await page.fill('input[name=recipient]','Fixture Buyer');await page.fill('input[name=line1]','1 Fixture Street');
 assert.equal(await page.inputValue('input[name=line1]'),'1 Fixture Street');assert.equal((await stored(page)).length,1);assert.equal(posts.length,0);
}));
test('ordinary saved cart has no held gate, late coordinated readiness preserves form and cancellation',()=>fixture(async({page,posts,release})=>{
 await form(page).waitFor();const marker=await page.locator('.retail-checkout').elementHandle();release();await ready(page);
 assert.equal(await page.evaluate(el=>el===document.querySelector('.retail-checkout'),marker),true);
 assert.equal(await page.locator('.retail-cart-row').count(),2);assert.match(await page.locator('.retail-summary-total').innerText(),/\$119 CAD/);
 await page.goto(shop+'?view=cart&checkout=cancelled',{waitUntil:'domcontentloaded'});await page.getByText('Checkout was canceled. Your cart is still here.').waitFor();assert.equal((await stored(page)).length,2);assert.equal(posts.length,0);
},{cart:[mixed[0],{sku:wordmark,opt:0,size:'M'}]}));
test('malformed held lines are not counted or blocked; valid held-only cart safely mounts',()=>fixture(async({page,posts,release})=>{
 await page.getByText('Checking availability for your saved items. Please wait.').waitFor();assert.equal(await page.locator('.retail-held-cart .retail-cart-row').count(),1);assert.equal((await stored(page)).length,1);assert.equal(await checkout(page).isDisabled(),true);
 release();await ready(page);assert.equal(await page.locator('.retail-cart-row').count(),1);assert.match(await page.locator('.retail-summary-total').innerText(),/\$75 CAD/);assert.equal(posts.length,0);
},{cart:[mixed[1],{sku:mirror,opt:999,size:'M'},{sku:mirror,opt:1,size:'BAD'},{sku:mirror,opt:2,size:'M',quantity:-1},{sku:mirror,opt:0,size:'M'}]}));

test('explicit retry after denied readiness restores every saved line',()=>fixture(async({page,posts,release,setApproved})=>{
 await pending(page,posts);release();await page.getByText('Some saved items are not available to order right now.').waitFor();
 setApproved(true);await page.getByRole('button',{name:'Check availability again'}).click();await ready(page);
 assert.equal(await page.locator('.retail-cart-row').count(),2);assert.match(await page.locator('.retail-summary-total').innerText(),/\$119 CAD/);assert.equal((await stored(page)).length,2);assert.equal(posts.length,0);
},{approved:false}));
test('active ordinary shipping address survives separately delayed group readiness',()=>fixture(async({page,posts,release})=>{
 await ready(page);const marker=await page.locator('.retail-checkout').elementHandle();await page.selectOption('select[name=fulfillment]','ship');
 await page.fill('input[name=recipient]','Fixture Buyer');await page.fill('input[name=line1]','1 Fixture Street');await page.fill('input[name=city]','Toronto');
 release();await page.waitForLoadState('networkidle');
 assert.equal(await page.evaluate(el=>el===document.querySelector('.retail-checkout'),marker),true);
 assert.equal(await page.inputValue('input[name=line1]'),'1 Fixture Street');assert.equal(await page.inputValue('input[name=recipient]'),'Fixture Buyer');assert.equal(posts.length,0);
},{cart:[mixed[0]],holdAfterFirst:true}));

const retiredLabels=['Jingle Bells','Jingle Bell Rock','Wreath','Nutcracker','Little Drummer Boy'];
for(const width of [390,1440])test('retired Holiday totes block saved cart until explicitly removed; Plain and coordinated line preserved '+width,()=>fixture(async({page,posts,release})=>{
 const notice=page.getByText('Holiday tote designs have been retired. Remove them to continue.',{exact:true});
 await notice.waitFor();assert.equal(await checkout(page).isDisabled(),true);assert.equal(await page.locator('.retail-checkout').count(),0);
 await checkout(page).evaluate(el=>el.click());assert.equal(posts.length,0);
 assert.equal((await stored(page)).length,7);
 release();await page.waitForFunction(()=>document.querySelectorAll('.retail-held-cart .retail-remove').length===5);
 assert.equal(await checkout(page).isDisabled(),true);
 assert.equal(await page.evaluate(()=>localStorage.getItem('cultivated-cart-summary-v1')),null);
 await page.reload();await notice.waitFor();assert.equal((await stored(page)).length,7);
 assert.equal(await checkout(page).isDisabled(),true);
 for(const label of retiredLabels)await page.getByRole('button',{name:'Remove saved CULTIVATED® Canvas Tote '+label,exact:true}).click();
 await ready(page);
 assert.match(await page.locator('.retail-summary-total').innerText(),/\$110 CAD/);
 assert.deepEqual((await stored(page)).map(x=>x.sku).sort(),['cultivated-tote',mirror].sort());
 assert.equal(posts.length,0);
 await page.goto(shop+'products/canvas-tote/?variant=Jingle%20Bells');
 await page.getByText('That Holiday tote design has been retired. Only the Plain tote is offered.',{exact:true}).waitFor();
 assert.equal(await page.getByRole('button',{name:'Jingle Bells',exact:true}).count(),0);
 assert.equal(await page.locator('.retail-price').innerText(),'$35 CAD');
 assert.equal(posts.length,0);
},{width,cart:[{sku:'cultivated-tote',opt:0},...retiredLabels.map((_,i)=>({sku:'cultivated-tote',opt:i+1})),mixed[1]]}));
for(const width of [390,1440])test('single Plain tote has exact price and uses normal full strip window '+width,()=>fixture(async({page,posts,release})=>{
 release();
 const tile=page.locator('#cultivated-tote');
 await tile.waitFor();assert.equal(await tile.locator('.product-meta').innerText(),'$35 CAD');
 await page.goto(shop+'?view=all');
 const strip=page.locator('[data-row="cultivated-tote"]');
 await strip.waitFor();
 assert.equal(await strip.locator('.retail-index-price').textContent(),'$35 CAD');
 assert.equal(await strip.locator('.retail-tote-strip').count(),0);
 const window=strip.locator('.retail-strip-image');await window.scrollIntoViewIfNeeded();
 const geometry=await window.evaluate(e=>{const image=e.querySelector('img'),outer=e.getBoundingClientRect(),inner=image.getBoundingClientRect();return{width:outer.width,height:outer.height,innerWidth:inner.width,source:image.getAttribute('data-card-source')||image.getAttribute('src')};});
 assert.ok(geometry.width>100&&geometry.height>30&&geometry.innerWidth>=110);
 assert.match(geometry.source,/plain\.webp/);
 assert.equal(posts.length,0);
},{width,cart:[],url:shop,defer:false}));

for(const width of [390,1440])test('retired main Snowman deep-link, both stale saved variants and explicit removal preserve unrelated lines '+width,()=>fixture(async({page,posts,release})=>{
 const message='This saved product is no longer available. Remove it to continue.';
 await page.getByText(message,{exact:true}).waitFor();
 assert.equal(await checkout(page).isDisabled(),true);assert.equal(await page.locator('.retail-held-cart .retail-remove').count(),2);
 assert.equal((await stored(page)).length,4);release();
 await page.reload();await page.getByText(message,{exact:true}).waitFor();
 assert.equal((await stored(page)).length,4);assert.equal(await checkout(page).isDisabled(),true);
 await page.locator('.retail-held-cart .retail-remove').first().click();assert.equal(await checkout(page).isDisabled(),true);
 await page.locator('.retail-held-cart .retail-remove').first().click();await ready(page);
 assert.deepEqual((await stored(page)).map(x=>x.sku).sort(),[snow,wordmark].sort());assert.equal(posts.length,0);
 await page.goto(shop+'?product=cultivated-snowman-tee&variant=Black&size=M');
 await page.getByRole('heading',{name:'This product is not available'}).waitFor();
 assert.equal(await page.locator('[data-fashion-checkout]').count(),0);
 await page.goto(shop+'?category=sale');
 assert.equal(await page.locator('#snowman-alternate').count(),0);
 assert.equal(await page.locator('[href$="product=cultivated-snowman-tee"]').count(),0);
 assert.ok(await page.locator('[href$="product='+snow+'"]').count());
 assert.equal(posts.length,0);
},{width,cart:[{sku:'cultivated-snowman-tee',opt:0,size:'S',quantity:1},{sku:'cultivated-snowman-tee',opt:1,size:'M',quantity:2},mixed[0],{sku:wordmark,opt:0,size:'M'}]}));

for(const width of [390,1440])test('prior tote plus new Snowman retirement coexist across reload, original Plain and alternate remain '+width,()=>fixture(async({page,posts,release})=>{
 const message='Some saved products are no longer available. Remove them to continue.';
 await page.getByText(message,{exact:true}).waitFor();
 assert.equal(await checkout(page).isDisabled(),true);assert.equal(await page.locator('.retail-held-cart .retail-remove').count(),7);
 assert.equal((await stored(page)).length,9);release();
 await page.reload();await page.getByText(message,{exact:true}).waitFor();
 assert.equal(await page.locator('.retail-held-cart .retail-remove').count(),7);
 for(const label of retiredLabels)await page.getByRole('button',{name:'Remove saved CULTIVATED® Canvas Tote '+label,exact:true}).click();
 assert.equal(await checkout(page).isDisabled(),true);assert.equal(await page.locator('.retail-held-cart .retail-remove').count(),2);
 await page.locator('.retail-held-cart .retail-remove').first().click();assert.equal(await checkout(page).isDisabled(),true);
 await page.locator('.retail-held-cart .retail-remove').first().click();await ready(page);
 assert.deepEqual((await stored(page)).map(x=>x.sku).sort(),[snow,'cultivated-tote'].sort());
 assert.match(await page.locator('.retail-summary-total').innerText(),/\$79 CAD/);assert.equal(posts.length,0);
},{width,cart:[{sku:'cultivated-tote',opt:0},...retiredLabels.map((_,i)=>({sku:'cultivated-tote',opt:i+1})),{sku:'cultivated-snowman-tee',opt:0,size:'S',quantity:1},{sku:'cultivated-snowman-tee',opt:1,size:'M',quantity:2},mixed[0]]}));
