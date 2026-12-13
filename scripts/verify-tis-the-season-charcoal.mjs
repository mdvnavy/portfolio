import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
import {dirname,extname,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE||'playwright-core');
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const site='https://cultivatedco.ca', sku='cultivated-tis-the-season-tee', shop=site+'/merch/cultivated/';
const type={'.html':'text/html','.js':'application/javascript','.css':'text/css','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png'};
for(const [width,legacy] of [[390,false],[1440,false],[390,true]])test((legacy?'Saved Gray cart reconfirms Charcoal at ':'Charcoal mockup and cart at ')+width,async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH});
 try{
  const page=await browser.newPage({viewport:{width,height:900}});
  const posts=[];
  await page.route('**/*',async route=>{
   const url=new URL(route.request().url());
   if(url.origin==='https://bashsystems.net'){
    if(url.pathname==='/api/merch-holiday-tee')return route.fulfill({json:{open:true,sku,cents:6969,currency:'cad',fulfillment:'pickup',checkout:'https://buy.stripe.com/Fixture'}});
    if(url.pathname==='/api/cultivated-shipping'){
     if(route.request().method()==='POST'){posts.push(route.request().postDataJSON());return route.fulfill({json:{url:'https://checkout.stripe.com/c/pay/cs_live_fixture0000000000000000000000000000'}})}
     return route.fulfill({json:{shipping:true,pickup:true,skus:[sku],pickupSkus:[sku],maxItems:5,pickupMaxItems:20}});
    }
   }
   if(url.origin==='https://checkout.stripe.com')return route.fulfill({contentType:'text/html',body:'<title>Mock checkout</title>'});
   if(url.origin!==site)return route.fulfill({status:404});
   const path=resolve(root,'.'+decodeURIComponent(url.pathname)+(url.pathname.endsWith('/')?'index.html':''));
   if(!path.startsWith(root+sep))return route.abort();
   try{return route.fulfill({body:await readFile(path),contentType:type[extname(path)]||'application/octet-stream'})}catch{return route.fulfill({status:404})}
  });
  if(legacy){
   await page.addInitScript(sku=>{
    if(sessionStorage.getItem('seeded'))return;
    sessionStorage.setItem('seeded','1');
    localStorage.setItem('cultivated-stock-cart-v1',JSON.stringify([{sku,opt:1,size:'M'}]));
   },sku);
   await page.goto(shop+'?view=cart');
   const row=page.locator('.retail-cart-row');
   assert.match(await row.innerText(),/Gray is now Charcoal/);
   assert.equal(await page.getByRole('button',{name:'Checkout',exact:true}).isEnabled(),false);
   assert.equal(posts.length,0);
   await row.getByRole('button',{name:'Confirm Charcoal',exact:true}).click();
   await page.reload();
  } else {
  await page.goto(shop+'?product='+sku);
  const colours=page.getByRole('group',{name:'Colours'});
  assert.deepEqual(await colours.getByRole('button').evaluateAll(xs=>xs.map(x=>x.getAttribute('aria-label'))),['Black','Charcoal','White']);
  await colours.getByRole('button',{name:'Charcoal',exact:true}).click();
  const hero=page.locator('[data-fashion-image]');
  assert.match(await hero.getAttribute('src'),/cultivated-tis-the-season-charcoal[.]png/);
  assert.equal(await hero.evaluate(async im=>{await im.decode();const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const x=c.getContext('2d');x.drawImage(im,0,0);return x.getImageData(0,0,1,1).data[3];}),0);
  await page.getByRole('combobox',{name:'Size'}).selectOption('M');
  await page.getByRole('button',{name:'add to cart',exact:true}).click();
  await page.goto(shop+'?view=cart');
  }
  assert.match(await page.locator('.retail-cart-row').innerText(),/Colour: Charcoal/);
  assert.match(await page.locator('.retail-line-price').innerText(),/69[.]69/);
  await page.getByRole('button',{name:'Checkout',exact:true}).click();
  await page.waitForURL('https://checkout.stripe.com/**');
  assert.deepEqual(posts,[{items:[{sku,option:'Charcoal',size:'M',quantity:1}],fulfillment:'pickup'}]);
 }finally{await browser.close()}
});
