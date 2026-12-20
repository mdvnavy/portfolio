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
   if(u.pathname===sh&&req.method()==='GET')return route.fulfill({headers,json:{shipping:true,pickup:true,skus,maxItems:5,pickupSkus:skus,pickupMaxItems:20,carrierRates:true,carrierCountries:['CA'],carrierExcludedRegions:{CA:['BC','MB','NB','NL','NS','NT','NU','PE','QC','SK','YT']},carrierSkus:[skus[3]],carrierMaxItems:1}});
   if(u.pathname===sh+'/quote'&&req.method()==='POST'){
    calls.push({route:u.pathname,data:req.postDataJSON()});return route.fulfill({headers,json:{quoteId:'private-fr-fixture',shippingCents:1909,taxCents:0,totalCents:10409,currency:'CAD',tracked:true,serviceLabel:'Standard tracked shipping',expiresAt:Date.now()+60000}});
   }
   if(u.pathname===sh&&req.method()==='POST'){calls.push({route:u.pathname,data:req.postDataJSON()});return route.fulfill({headers,json:{url:demo}});}
   return route.fulfill({headers,json:{open:false}});
  }
  if(u.href===demo)return route.fulfill({body:'<p>Private checkout mock</p>',contentType:'text/html'});
  return route.abort();
 });
 const page=await ctx.newPage();page.setDefaultTimeout(5000);page.on('pageerror',e=>errors.push(e.message));
 const shot=name=>page.screenshot({path:resolve(evidence,engine+'-'+width+'-'+name+'.png'),fullPage:true,animations:'disabled'});
 const layout=()=>page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth);
 const scan=async selector=>{
  const texts=await page.locator(selector).evaluate(el=>[el.innerText,...[...el.querySelectorAll('[aria-label],[alt]')].filter(e=>e.getClientRects().length).flatMap(e=>[e.getAttribute('aria-label'),e.getAttribute('alt')])]);
  const found=texts.filter(s=>s&&english.test(s));if(found.length)console.log('EN LEAK',engine,width,selector,JSON.stringify(found).slice(0,1900));return found.length;
 };
 await page.goto(root+'?lang=fr'); assert.equal(await page.locator('html').getAttribute('lang'),'fr-CA');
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
  assert.ok((await p.locator('h1').textContent()).includes('CULTIVATED®')||sku==='cultivated-tis-the-season-tee');
  leaks+=await scan('.retail-product-info');
 }
 await page.goto(root+'?lang=fr&product='+skus[3]);
 const detail=page.locator('.retail-product-info'), en=page.getByRole('link',{name:'English',exact:true});
 const enUrl=new URL(await en.getAttribute('href'),root);assert.equal(enUrl.searchParams.get('lang'),'en');assert.equal(enUrl.searchParams.get('product'),skus[3]);
 await en.click();assert.equal(await page.locator('html').getAttribute('lang'),'en-CA');assert.equal(new URL(page.url()).searchParams.get('product'),skus[3]);
 await page.getByRole('link',{name:'Français',exact:true}).click();assert.equal(await page.locator('html').getAttribute('lang'),'fr-CA');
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
 await form.locator('select[name=fulfillment]').selectOption('ship');await form.locator('select[name=province], select[autocomplete="shipping address-level1"]').selectOption('AB');
 for(const [k,v] of Object.entries({recipient:'Exemple',line1:'800 Macleod Trail SE',city:'Calgary',postalCode:'T2G 2M3'}))await form.locator('[name='+k+']').fill(v);
 await form.getByRole('button',{name:'Obtenir le tarif de livraison',exact:true}).click();
 await page.waitForFunction(()=>document.querySelector('.retail-rate-note')?.textContent.includes('19,09'));
 assert.match(await form.locator('.retail-summary-total').textContent(),/104,09\s+\$ CA/);
 assert.equal(await layout(),true);leaks+=await scan('.retail-checkout');
 await shot('livraison');
 await Promise.all([page.waitForURL(demo),form.getByRole('button',{name:'Passer la commande',exact:true}).click()]);
 assert.deepEqual(calls.map(x=>Object.keys(x.data).sort()),[['items','shippingAddress'],['fulfillment','items','shippingAddress','shippingQuoteId']]);
 for(const x of calls)assert.deepEqual(x.data.items,[{sku:skus[3],option:'White',size:'M',quantity:1}]);
 await page.goto(root+'?view=cart&shipping=cancelled');assert.equal(await page.locator('html').getAttribute('lang'),'fr-CA');
 assert.match(await page.locator('.retail-nav + .retail-help').textContent(),/annulé/);
 await page.locator('[data-shop-faq]').click();assert.equal(page.url(),root+'faq/fr/');
 await page.locator('[data-retail-shop]').click();assert.equal(new URL(page.url()).searchParams.get('lang'),'fr');
 const subscribe=page.locator('.retail-foot-nav [data-subscribe]');await subscribe.click();const dialog=page.locator('#cultivated-subscribe');
 assert.match(await dialog.innerText(),/S’ABONNER/);await page.keyboard.press('Escape');assert.equal(await dialog.getAttribute('open'),null);
 assert.deepEqual(errors,[]);assert.equal(leaks,0);
 console.log('PASS',engine,width,'FR shop/catalog/product, deep links, chart, exact canonical checkout/price, FR return, FAQ, newsletter');
 await ctx.close();
 }finally{await b.close();}
}})().catch(e=>{console.error(e);process.exitCode=1;});
