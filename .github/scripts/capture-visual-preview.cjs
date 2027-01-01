const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const { mkdirSync, readFileSync, readdirSync, statSync } = require('node:fs');
const assert = require('node:assert/strict');
const shop = 'https://cultivatedco.ca/merch/cultivated/';
const ids = ['cultivated-tis-the-season-tee','high-altitude','cultivated-snowman-tee','cultivated-snowman-tee-alt','cultivated-on-ice-tee','cultivated-snow-globe-tee','cultivated-santa-shush-tee','cultivated-dear-santa-letter-tee'];
const wordmark = 'cultivated-wordmark-t-shirt';
const fixture = { pickup:true, shipping:false, pickupSkus:[...ids,wordmark], pickupMaxItems:20 };
const clearance = { percent:45, startsAt:Date.parse('2027-01-01T16:13:07Z'), skus:ids };
const sizes = [['desktop',1440,900],['mobile',390,844]];
const contexts = [['before',8001],['after',8002]];
const followup=process.env.CULTIVATED_FOLLOWUP==='true';
const salePrices={high:'$44 CAD',tis:'$38.33 CAD',cart:'$167.33 CAD'};
const expected={before:followup?salePrices:{high:'$80 CAD',tis:'$69.69 CAD',cart:'$234.69 CAD'},after:salePrices};
async function capture(page,side,name,viewport){
  await page.evaluate(()=>document.fonts.ready);
  if(followup&&name.startsWith('cultivated-')){
    // Catalog images load asynchronously after document.load and scroll.
    // Execute a real browser function, assert a nonempty visible card set on
    // catalog captures, and verify decoded, painted visibility before review.
    const catalogCapture=['cultivated-shop','cultivated-categories','cultivated-categories-more','cultivated-category-menu'].includes(name);
    if(catalogCapture){
      const paintStatus=async()=>{
        const catalog=document.querySelector('.retail-catalog-viewport');
        if(!catalog||catalog.closest('[hidden]'))return [];
        const b=catalog.getBoundingClientRect();
        const media=[...catalog.querySelectorAll('article:not([hidden]) .product-media')].filter(m=>{
          if(m.closest('[hidden]'))return false;const a=m.getBoundingClientRect();
          return a.width>0&&a.height>0&&a.bottom>b.top+4&&a.top<b.bottom-4&&a.right>b.left+4&&a.left<b.right-4;
        });
        return Promise.all(media.map(async m=>{
          const i=m.querySelector('img');let decoded=false;
          if(i?.complete&&i.naturalWidth>0&&i.currentSrc){try{await i.decode();decoded=true;}catch{}}
          const st=i?getComputedStyle(i):null, b=i?.getBoundingClientRect();
          return {card:m.closest('article').id,decoded,visible:!!(st&&st.visibility==='visible'&&st.display!=='none'&&Number(st.opacity)>0&&b.width>0&&b.height>0)};
        }));
      };
      const deadline=Date.now()+20000;let status=[];
      do{
        status=await page.evaluate(paintStatus);
        if(status.length&&status.every(x=>x.decoded&&x.visible))break;
        await page.waitForTimeout(200);
      }while(Date.now()<deadline);
      assert(status.length>0&&status.every(x=>x.decoded&&x.visible),`Visible catalog imagery not painted: ${JSON.stringify(status)}`);
      await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
      console.log('Verified visible decoded catalog images',side,name,viewport,JSON.stringify(status));
    }
    if(side==='after'&&viewport==='mobile'&&['cultivated-shop','cultivated-categories','cultivated-categories-more','cultivated-category-menu'].includes(name)){
      const bounds=await page.evaluate(()=>{const sale=document.querySelector('.shop-foot>.retail-flash-footer');const toggle=document.querySelector('.retail-category-toggle');return {bottom:sale.getBoundingClientRect().bottom,bodyBottom:document.body.getBoundingClientRect().bottom,controlsTop:toggle.getBoundingClientRect().top};});
      assert(bounds.bottom<=Math.min(bounds.bodyBottom,bounds.controlsTop)+1,`Mobile footer clipped or covered: ${JSON.stringify(bounds)}`);
    }
  }
  await page.screenshot({path:`shots/${side}/${name}-${viewport}.png`,fullPage:true,animations:'disabled'});
  const file=`shots/${side}/${name}-${viewport}.png`;
  assert(statSync(file).size > 1000);
  const png=readFileSync(file);
  assert.equal(png.readUInt32BE(16),page.viewportSize().width,`Unexpected screenshot width: ${file}`);
  assert(png.readUInt32BE(20)>=page.viewportSize().height,`Unexpected screenshot height: ${file}`);
}
(async()=>{
 const browser=await chromium.launch({headless:true});
 try{
  for(const [side,port] of contexts)for(const [viewport,width,height] of sizes){
   mkdirSync(`shots/${side}`,{recursive:true});
   const local=`http://127.0.0.1:${port}`;
   const ctx=await browser.newContext({viewport:{width,height},serviceWorkers:'block'});
   const changed=process.env.CULTIVATED_CHANGED==='true';
   // All rendering from exact local Git checkouts; no live shop/analytics/checkout requests.
   await ctx.route('**/*',async route=>{
    const req=route.request(), u=new URL(req.url());
    if(req.method()!=='GET')return route.abort();
    if(u.origin===local)return route.continue();
    if(u.origin==='https://bashsystems.net'&&u.pathname==='/api/cultivated-shipping'){
      return route.fulfill({status:200,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'https://cultivatedco.ca'},body:JSON.stringify({...fixture,...(side==='after'||followup?{christmasSale:clearance}:{})})});
    }
    if(u.origin==='https://cultivatedco.ca'){
      const response=await route.fetch({url:local+u.pathname+u.search,maxRedirects:0});
      return route.fulfill({response});
    }
    return route.abort();
   });
   try{
    const page=await ctx.newPage();
    const root=await page.goto(local+'/',{waitUntil:'load'});assert(root?.ok());
    await capture(page,side,'root',viewport);
    if(changed){
     await page.clock.setFixedTime(new Date('2027-01-01T16:30:00Z'));
     const go=async(url)=>{const res=await page.goto(url,{waitUntil:'load'});assert(res?.ok(),url);};
     await go(shop);await page.locator('.cultivated-collection').waitFor();await capture(page,side,'cultivated-shop',viewport);
     if(followup){
      const categories=page.locator('#cultivated-category-options');await categories.waitFor({state:'attached'});
      if(side==='after'){
       await go(shop+'?category=sale');await page.locator('[data-category-filter="sale"][aria-pressed="true"]').waitFor({state:'attached'});
       assert.equal(await page.locator('[data-standard-grid] article[data-sale-product]:not([hidden])').count(),8);
       assert.equal(await page.locator('.retail-sale-tag').count(),8);
       assert.equal(await page.locator('#drop').innerText(),'Christmas Sale');
       assert.equal(await page.locator('.shop-foot>.retail-flash-footer').evaluate(x=>getComputedStyle(x).position),'static');
      }else assert.equal(await categories.locator('[data-category-filter="sale"]').count(),0);
      await capture(page,side,'cultivated-categories',viewport);
      if(viewport==='mobile'){
       await page.locator('.retail-category-toggle').click();await capture(page,side,'cultivated-category-menu',viewport);await page.keyboard.press('Escape');
      }
      const catalog=page.locator('.retail-catalog-viewport');await catalog.evaluate(x=>x.scrollTo({top:x.scrollHeight,behavior:'instant'}));
      await page.waitForTimeout(250);await capture(page,side,'cultivated-categories-more',viewport);
     }
     for(const [sku,label,price] of [[ids[1],'high',expected[side].high],[ids[0],'tis',expected[side].tis],[wordmark,'wordmark','$85 CAD']]){
      await go(shop+'?product='+sku);const amount=page.locator('[data-fashion-price]');await amount.waitFor();
      await page.waitForFunction(({price})=>document.querySelector('[data-fashion-price]').textContent.includes(price),{price});
      if(label!=='wordmark')await capture(page,side,`cultivated-${label}`,viewport);
      const size=page.locator('.retail-size');await size.selectOption('M');
      const add=page.locator('[data-fashion-checkout]');await page.waitForFunction(()=>[...document.querySelectorAll('[data-fashion-checkout]')].some(x=>!x.disabled));await add.click();
     }
     await go(shop+'?view=cart');await page.locator('.retail-summary-total').waitFor();
     await page.waitForFunction(({price})=>document.querySelector('.retail-summary-total').textContent.includes(price),{price:expected[side].cart});
     assert((await page.locator('.retail-summary-total').innerText()).includes(expected[side].cart));
     await capture(page,side,'cultivated-cart',viewport);
    }
   }finally{
    // End the document before removing the network guard. Lazy images may still be
    // in flight after the verified captures; dispose those callbacks only at teardown.
    for(const openPage of ctx.pages())await openPage.goto('about:blank',{waitUntil:'load'});
    await ctx.unrouteAll({behavior:'ignoreErrors'});
    await ctx.close();
   }
  }
 }finally{await browser.close();}
 const count=followup?15:process.env.CULTIVATED_CHANGED==='true'?10:2;
 for(const [side] of contexts)assert.equal(readdirSync(`shots/${side}`).filter(x=>x.endsWith('.png')).length,count);
 console.log('All expected desktop/mobile screenshots present; exact local Git checkouts, synthetic readiness, no live checkout or provider traffic.');
})().catch(e=>{console.error(e);process.exitCode=1;});