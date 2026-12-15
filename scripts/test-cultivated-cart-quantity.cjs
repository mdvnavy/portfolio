const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium,webkit}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const site=path.resolve(__dirname,'..');
const origin='https://cultivatedco.ca';
const base=origin+'/merch/cultivated/';
const sku='cultivated-uzi-jt-t-shirt';
const storage='cultivated-stock-cart-v1';
const endpoint='https://bashsystems.net/api/cultivated-shipping';
const localTypes={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2'};
async function run(width,browser){
 const context=await browser.newContext({viewport:{width,height:850},reducedMotion:'reduce',serviceWorkers:'block'});
 const p=await context.newPage(), requests=[], errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 let fixture={pickup:true,shipping:true,pickupSkus:[sku,'cultivated-uzi-jt-crewneck'],skus:[sku,'cultivated-uzi-jt-crewneck'],pickupMaxItems:20,maxItems:8};
 await context.route('**/*',async route=>{
  const req=route.request(),u=new URL(req.url());
  if(req.url()===endpoint){
   if(req.method()==='POST'){requests.push(req.postDataJSON());return route.fulfill({status:409,json:{message:'Fixture only. No checkout was created.'}});}
   return route.fulfill({json:fixture});
  }
  if(u.origin!==origin||req.method()!=='GET')return route.abort();
  if(u.pathname.endsWith('pageview.js'))return route.fulfill({body:'',contentType:'text/javascript'});
  const name=path.resolve(site,'.'+u.pathname+(u.pathname.endsWith('/')?'index.html':''));
  if(!name.startsWith(site+path.sep)||!fs.existsSync(name)||!fs.statSync(name).isFile())return route.fulfill({status:404,body:''});
  return route.fulfill({path:name,contentType:localTypes[path.extname(name)]});
 });
 try{
  await p.addInitScript(k=>{if(!sessionStorage.getItem('testFixture')){localStorage.setItem(k,JSON.stringify([{sku:'cultivated-uzi-jt-t-shirt',opt:0,size:'M'}]));sessionStorage.setItem('testFixture','1');}},storage);
  await p.goto(base+'?view=cart');
  const group=p.getByRole('group',{name:/Quantity for.*Black, M/});
  const up=group.getByRole('button',{name:/Increase quantity/}),down=group.getByRole('button',{name:/Decrease quantity/});
  const qty=group.locator('output'), total=p.locator('.retail-summary-total strong');
  const delivery=p.getByRole('combobox',{name:'Delivery method'});
  await p.waitForFunction(()=>!document.querySelector('[name=fulfillment]').disabled);
  assert.equal(await qty.innerText(),'1');assert.equal(await total.innerText(),'$85 CAD');assert.equal(await down.isDisabled(),true);
  await up.press('Enter');assert.equal(await qty.innerText(),'2');
  assert.equal(await p.locator('.retail-line-price').innerText(),'$170 CAD');assert.equal(await total.innerText(),'$170 CAD');
  assert.equal(await p.getByRole('link',{name:'Cart, 2 items'}).count(),1);
  await p.reload();await qty.waitFor();assert.equal(await qty.innerText(),'2');
  await p.waitForFunction(()=>!document.querySelector('[name=fulfillment]').disabled);
  assert.equal(await delivery.inputValue(),'pickup','Untouched delivery must default to pickup');
  assert.equal(await p.getByText(/Wait for your pickup confirmation/).isVisible(),true);
  await p.getByRole('button',{name:'Checkout',exact:true}).click();
  await p.getByText('Fixture only. No checkout was created.').waitFor();
  assert.deepEqual(requests,[{items:[{sku,option:'Black',size:'M',quantity:2}],fulfillment:'pickup'}]);
  await delivery.selectOption('ship');
  const street=p.getByRole('textbox',{name:'Street address'});await street.fill('100 Example Street');
  assert.equal(await total.innerText(),'$200 CAD');await up.click();await up.click();
  assert.equal(await total.innerText(),'$370 CAD');await up.click();assert.equal(await total.innerText(),'$425 CAD');
  assert.equal(await street.inputValue(),'100 Example Street');assert.equal(await delivery.inputValue(),'ship');
  await down.click();assert.equal(await total.innerText(),'$370 CAD');
  await p.getByRole('textbox',{name:'Recipient name'}).fill('Fixture Test');
  await p.getByRole('textbox',{name:'City'}).fill('Toronto');
  await p.getByRole('textbox',{name:'Ontario postal code'}).fill('M5V 1A1');
  await p.getByRole('button',{name:'Checkout',exact:true}).click();
  await p.getByText('Fixture only. No checkout was created.').waitFor();
  assert.deepEqual(requests[1].items,[{sku,option:'Black',size:'M',quantity:4}]);assert.equal(requests[1].fulfillment,'ship');
  for(let x=4;x<10;x++)await up.click();
  assert.equal(await qty.innerText(),'10');assert.equal(await up.isDisabled(),true);
  assert.equal(await delivery.inputValue(),'pickup');
  assert.equal(await delivery.evaluate(e=>e.options.namedItem('ship')?.disabled ?? [...e.options].find(o=>o.value==='ship').disabled),true);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await p.getByRole('button',{name:/Remove CULTIVATED/}).click();await p.locator('.retail-basket').getByText('Your cart is empty.').waitFor();
  await p.goto(base+'?product='+sku);const size=p.getByRole('combobox',{name:'Size',exact:true});
  const add=p.getByRole('button',{name:'add to cart',exact:true});
  await p.waitForFunction(()=>document.querySelector('[data-fashion-checkout]')&&!document.querySelector('[data-fashion-checkout]').disabled);
  for(const label of ['M','L']){await size.selectOption({label});await add.click();}
  await p.getByRole('link',{name:'Cart, 2 items'}).click();assert.equal(await p.locator('.retail-cart-row').count(),2);
  assert.equal(await p.locator('.retail-summary-total strong').innerText(),'$170 CAD');
  const incs=p.getByRole('button',{name:/Increase quantity for/});for(let row=0;row<2;row++){for(let q=1;q<10;q++)await incs.nth(row).click();} assert.equal(await p.getByRole('link',{name:'Cart, 20 items'}).count(),1); assert.deepEqual(await incs.evaluateAll(es=>es.map(e=>e.disabled)),[true,true]); await p.getByRole('button',{name:/Decrease quantity for/}).first().click();assert.equal(await incs.first().isEnabled(),true); assert.equal(requests.length,2);
  await p.evaluate(({storage,sku})=>localStorage.setItem(storage,JSON.stringify([{sku,opt:0,size:'M',quantity:2}])),{storage,sku});
  fixture={...fixture,pickup:false};await p.reload();
  await p.waitForFunction(()=>!document.querySelector('[name=fulfillment]').disabled);
  assert.equal(await delivery.inputValue(),'ship');
  assert.equal(await p.getByRole('textbox',{name:'Street address'}).isVisible(),true);
  fixture={...fixture,skus:[]};await p.reload();
  await p.getByText(/This cart is too large or has an unavailable item/).waitFor();
  assert.equal(await delivery.inputValue(),'');
  assert.equal(await p.getByRole('button',{name:'Checkout',exact:true}).isDisabled(),true);
  assert.equal(await p.getByText(/Wait for your pickup confirmation/).isVisible(),false);
  assert.equal(requests.length,2);
  assert.deepEqual(errors,[]);console.log(width+'px: legacy cart, keyboard, line totals, persistence, free shipping, address retention, exact mock checkout quantity, limits and mixed sizes passed');
 }finally{await context.close();}
}
(async()=>{const engine=process.env.PLAYWRIGHT_ENGINE==='webkit'?webkit:chromium;const browser=await engine.launch(engine===chromium&&process.env.PLAYWRIGHT_CHROMIUM?{executablePath:process.env.PLAYWRIGHT_CHROMIUM}:{});try{for(const width of [320,390,1440])await run(width,browser)}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});


