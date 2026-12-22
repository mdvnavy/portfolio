import {readFileSync,mkdirSync} from 'node:fs';
import {resolve,extname,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
const pw=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const repo=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const shop='https://cultivatedco.ca', root=shop+'/merch/cultivated/', evidence=resolve(process.env.CULTIVATED_FR_EVIDENCE||'cultivated-fr-evidence');
const demo='https://checkout.stripe.com/c/pay/cs_live_MockCultivatedFrench', sh='/api/cultivated-shipping';
const capability=process.env.CULTIVATED_FR_CHECKOUT_LOCALE==='yes';
const skus=['cultivated-uzi-jt-t-shirt','cultivated-uzi-jt-crewneck','cultivated-uzi-jt-hoodie','cultivated-wordmark-t-shirt','cultivated-wordmark-sweater','cultivated-wordmark-hooded-sweater','cultivated-3c-logo-t-shirt','cultivated-3c-logo-hooded-sweater','cultivated-tis-the-season-tee','cultivated-tote','high-altitude',...['snowman-tee','snowman-tee-alt','on-ice-tee','snow-globe-tee','santa-shush-tee','dear-santa-letter-tee'].map(s=>'cultivated-'+s)];
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.woff2':'font/woff2'};
const english=/(?:\b(?:Sweater|Your cart|All Products|Size chart|Select Size|Keep shopping|Add to cart|Previous item|Next item|Coming soon|Free Ontario shipping|Featured Cultivated products|Order Total|Checkout|Cart summary|Free Pickup|Delivery method|Back length|Sleeve|Chest|Canvas Tote)\b)/i;
mkdirSync(evidence,{recursive:true});
(async()=>{for(const [engine,width] of [['chromium',1440],['webkit',390],['chromium',320]]){
 const b=await pw[engine].launch(engine==='chromium'&&process.env.CULTIVATED_CHROME_CHANNEL?{channel:process.env.CULTIVATED_CHROME_CHANNEL}:{});
 try{
 const ctx=await b.newContext({viewport:{width,height:950},isMobile:width<741,hasTouch:width<741,serviceWorkers:'block'});await ctx.routeWebSocket('**/*',r=>r.close());
 const calls=[],errors=[];
 await ctx.route('**/*',async route=>{
  const req=route.request(), u=new URL(req.url());
  if(u.origin===shop&&['GET','HEAD'].includes(req.method())){const p=resolve(repo,'.'+u.pathname+(u.pathname.endsWith('/')?'index.html':''));try{return await route.fulfill({body:readFileSync(p),contentType:mime[extname(p)]||'application/octet-stream'});}catch{return route.abort();}}
  if(u.hostname==='bashsystems.net'&&u.pathname.startsWith('/api/')){
   const headers={'access-control-allow-origin':shop,'access-control-allow-methods':'GET,POST,OPTIONS','access-control-allow-headers':'content-type'};
   if(req.method()==='OPTIONS')return route.fulfill({headers,status:204});
   if(u.pathname===sh&&req.method()==='GET')return route.fulfill({headers,json:{shipping:true,pickup:true,skus,maxItems:5,pickupSkus:skus,pickupMaxItems:20,...(capability?{checkoutLocales:['en-CA','fr-CA']}:{}),carrierRates:true,carrierCountries:['CA'],carrierExcludedRegions:{CA:['BC','MB','NB','NL','NS','NT','NU','PE','QC','SK','YT']},carrierSkus:[skus[3]],carrierMaxItems:1}});
   if(u.pathname===sh+'/quote'&&req.method()==='POST'){
    const data=req.postDataJSON(); calls.push({route:u.pathname,data});return route.fulfill({headers,json:{quoteId:'private-fixture-'+(data.locale||'legacy')+'-'+calls.length,shippingCents:1909,taxCents:0,totalCents:10409,currency:'CAD',tracked:true,serviceLabel:'Standard tracked shipping',expiresAt:Date.now()+60000}});
   }
   if(u.pathname===sh&&req.method()==='POST'){calls.push({route:u.pathname,data:req.postDataJSON()});return route.fulfill({headers,json:{url:demo}});}
   return route.fulfill({headers,json:{open:false}});
  }
  if(u.href===demo)return route.fulfill({body:'<p>Private checkout mock</p>',contentType:'text/html'});
  return route.abort();
 });
 const page=await ctx.newPage();page.setDefaultTimeout(5000);page.on('pageerror',e=>errors.push(e.message));
 const shot=async name=>{
  await page.evaluate(async()=>{window.scrollTo(0,0);await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));});
  return page.screenshot({path:resolve(evidence,engine+'-'+width+'-'+name+'.png'),fullPage:true,animations:'disabled'});
 };
 const layout=()=>page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth);
 const scan=async selector=>{
  const texts=await page.locator(selector).evaluate(el=>[el.innerText,...[...el.querySelectorAll('[aria-label],[alt]')].filter(e=>e.getClientRects().length).flatMap(e=>[e.getAttribute('aria-label'),e.getAttribute('alt')])]);
  const found=texts.filter(s=>s&&english.test(s));if(found.length)console.log('EN LEAK',engine,width,selector,JSON.stringify(found).slice(0,1900));return found.length;
 };
 await page.goto(root+'?lang=fr'); await page.waitForFunction(()=>document.documentElement.lang==='fr-CA');
 assert.equal(await page.getByRole('link',{name:'Français',exact:true}).getAttribute('aria-current'),'page');
 assert.equal(await page.locator('h1').innerText(),'Fêtes 2026');assert.equal(await layout(),true);
 let leaks=await scan('.cultivated-featured-grid');leaks+=await scan('.retail-nav');
 await shot('boutique');
 await page.locator('[data-retail-all]').click();assert.match(page.url(),/lang=fr/);
 assert.equal(await page.locator('[data-immersive-index] h1').textContent(),'Tous les produits');
 leaks+=await scan('[data-immersive-index]');await shot('catalogue');
 for(const sku of (width===320?[skus[3],skus[8],skus[9]]:skus)){
  await page.goto(root+'?lang=fr&product='+sku);const p=page.locator('.retail-product-info');
  await p.locator('h1').waitFor();assert.equal(await layout(),true);
  assert.equal(await p.locator('.retail-size-guide').count(),sku==='cultivated-wordmark-sweater'?0:1);
  assert.match(await p.locator('[data-fashion-price]').textContent(),/\d\s+\$ CA$/);
  assert.ok((await p.locator('h1').textContent()).startsWith('CULTIVATED® '));
  if(sku===skus[3])assert.equal(await p.locator('h1').textContent(),'CULTIVATED® T-shirt à mot-symbole');
  leaks+=await scan('.retail-product-info');
 }
 await page.goto(root+'?lang=fr&product='+skus[3]);
 const detail=page.locator('.retail-product-info'), en=page.getByRole('link',{name:'English',exact:true});
 const enUrl=new URL(await en.getAttribute('href'),root);assert.equal(enUrl.searchParams.get('lang'),'en');assert.equal(enUrl.searchParams.get('product'),skus[3]);
 await en.click();await page.waitForFunction(()=>document.documentElement.lang==='en-CA');assert.equal(new URL(page.url()).searchParams.get('product'),skus[3]);
 const resetEn=page.getByRole('link',{name:'English',exact:true}), resetFr=page.getByRole('link',{name:'Français',exact:true});
 await resetEn.focus();await page.keyboard.press('Tab');assert.ok(await resetFr.evaluate(el=>document.activeElement===el));await page.keyboard.press('Enter');
 await page.waitForFunction(()=>document.documentElement.lang==='fr-CA');
 const group=detail.getByRole('group',{name:'Couleurs',exact:true});await group.getByRole('button',{name:'Blanc',exact:true}).click();
 assert.equal(await detail.locator('[data-fashion-option]').innerText(),'Blanc');
 const size=detail.getByLabel('Taille',{exact:true});await size.selectOption('M');await size.focus();await page.keyboard.press('Tab');
 const summary=detail.locator('.retail-size-guide summary');assert.equal(await summary.evaluate(e=>document.activeElement===e),true);
 await page.keyboard.press('Enter');assert.equal(await detail.locator('.retail-size-guide').getAttribute('open'),'');
 assert.match(await detail.locator('.retail-size-guide table').innerText(),/Poitrine/);
 await shot('produit-guide');
 await page.keyboard.press('Escape');assert.equal(await detail.locator('.retail-size-guide').getAttribute('open'),null);
 await detail.getByRole('button',{name:'Ajouter au panier',exact:true}).click();
 await page.locator('[data-retail-cart]').click();assert.equal(new URL(page.url()).searchParams.get('lang'),'fr');
 assert.equal(await page.locator('.retail-basket h1').textContent(),'RÉCAPITULATIF DE LA COMMANDE');
 assert.match(await page.locator('.retail-line-detail').allInnerTexts().then(x=>x.join(' ')),/Taille : M.*Couleur : Blanc/);
 const form=page.locator('.retail-checkout');await form.locator('select[name=fulfillment]').selectOption('pickup');assert.equal(await form.locator('option[value=pickup]').textContent(),'Ramassage gratuit');
 await shot('panier');
 const fields={recipient:'Exemple',line1:'800 Macleod Trail SE',city:'Calgary',postalCode:'T2G 2M3'};
 const submit=form.locator('button[type=submit]'), rate=form.locator('.retail-quote-button');
 async function quote(locale,tag){
  await form.locator('select[name=fulfillment]').selectOption('ship');
  await form.locator('select[autocomplete="shipping address-level1"]').selectOption('AB');
  assert.equal(await submit.isDisabled(),true,'no prior quote should enable Checkout');
  for(const [k,v] of Object.entries(fields))await form.locator('[name='+k+']').fill(v);
  if(width<=390&&tag){
   const recipient=form.locator('[name=recipient]'), street=form.locator('[name=line1]');
   await page.evaluate(()=>window.scrollTo(0,Math.max(window.scrollY,200)));
   await recipient.focus();await page.keyboard.press('Tab');
   assert.ok(await street.evaluate(e=>document.activeElement===e));
   const geometry=await street.evaluate(el=>{
    const h=document.querySelector('.retail-nav').getBoundingClientRect(),r=el.getBoundingClientRect();
    const x=(r.left+r.right)/2,y=(r.top+r.bottom)/2;
    return {headerBottom:h.bottom,fieldTop:r.top,fieldBottom:r.bottom,viewport:innerHeight,unobscured:document.elementFromPoint(x,y)===el,scrollY};
   });
   assert.ok(geometry.scrollY>0&&geometry.fieldTop>=geometry.headerBottom&&geometry.fieldBottom<=geometry.viewport&&geometry.unobscured,JSON.stringify(geometry));
   console.log('PASS focused address',engine,width,tag,JSON.stringify(geometry));
   await page.screenshot({path:resolve(evidence,engine+'-'+width+'-'+tag+'-focus-viewport.png'),animations:'disabled'});
  }
  if(tag)await shot(tag+'-avant');
  await rate.click();
  await page.waitForFunction(()=>!/Obtenir|Get a shipping/.test(document.querySelector('.retail-summary-total')?.textContent??''));
  assert.equal(await submit.isEnabled(),true);
  assert.match(await form.locator('.retail-summary-total').textContent(),locale==='fr-CA'?/104,09\s+\$ CA/:/\$104\.09 CAD/);
  assert.equal(await layout(),true);
  if(tag)await shot(tag+'-apres');
 }
 await quote('fr-CA','livraison-fr');
 leaks+=await scan('.retail-checkout');
 await page.getByRole('link',{name:'English',exact:true}).click(); await page.waitForFunction(()=>document.documentElement.lang==='en-CA');
 assert.equal(new URL(page.url()).searchParams.get('view'),'cart'); assert.equal(await form.locator('.retail-rate-note').textContent(),'');
 await quote('en-CA','checkout-en');
 await page.getByRole('link',{name:'Français',exact:true}).click();await page.waitForFunction(()=>document.documentElement.lang==='fr-CA');assert.equal(await form.locator('.retail-rate-note').textContent(),'');
 await quote('fr-CA');
 await Promise.all([page.waitForURL(demo),form.getByRole('button',{name:'Passer la commande',exact:true}).click()]);
 const itemKeys=['items','shippingAddress',...(capability?['locale']:[])].sort();
 assert.deepEqual(calls.map(x=>Object.keys(x.data).sort()),[itemKeys,itemKeys,itemKeys,[...itemKeys,'fulfillment','shippingQuoteId'].sort()]);
 assert.deepEqual(calls.map(x=>x.data.locale),capability?['fr-CA','en-CA','fr-CA','fr-CA']:[undefined,undefined,undefined,undefined]);
 assert.equal(calls.at(-1).data.shippingQuoteId,'private-fixture-'+(capability?'fr-CA':'legacy')+'-3');
 for(const x of calls)assert.deepEqual(x.data.items,[{sku:skus[3],option:'White',size:'M',quantity:1}]);
 await page.goto(root+'?view=cart&shipping=cancelled');await page.waitForFunction(()=>document.documentElement.lang==='fr-CA');
 assert.match(await page.locator('.retail-nav + .retail-help').textContent(),/annulé/);
 await page.locator('[data-shop-faq]').click();assert.equal(page.url(),root+'faq/fr/');
 await page.locator('[data-retail-shop]').click();assert.equal(new URL(page.url()).searchParams.get('lang'),'fr');
 const subscribe=page.locator('.retail-foot-nav [data-subscribe]');await subscribe.click();const dialog=page.locator('#cultivated-subscribe');
 assert.match(await dialog.innerText(),/S’ABONNER/);await page.keyboard.press('Escape');assert.equal(await dialog.getAttribute('open'),null);
 assert.deepEqual(errors,[]);assert.equal(leaks,0);
 console.log('PASS',engine,width,'FR shop/catalog/product, deep links, chart, exact canonical checkout/price, FR return, FAQ, newsletter; backend locale advertised:',capability);
 await ctx.close();
 }finally{await b.close();}
}})().catch(e=>{console.error(e);process.exitCode=1;});
