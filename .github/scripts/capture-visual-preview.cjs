const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const { mkdirSync, readFileSync, readdirSync, statSync } = require('node:fs');
const assert = require('node:assert/strict');
const shop = 'https://cultivatedco.ca/merch/cultivated/';
const ids = ['cultivated-tis-the-season-tee','high-altitude','cultivated-snowman-tee','cultivated-snowman-tee-alt','cultivated-on-ice-tee','cultivated-snow-globe-tee','cultivated-santa-shush-tee','cultivated-dear-santa-letter-tee'];
const wordmark = 'cultivated-wordmark-t-shirt';
const fixture = { pickup:true, shipping:false, pickupSkus:[...ids,wordmark,...(process.env.CULTIVATED_FULLBLEED==='true'?['cultivated-q1-cultivated-mirror-heart','community-white-tee','community-black-hoodie']:[])], pickupMaxItems:20, ...(process.env.CULTIVATED_FULLBLEED==='true'?{coordinatedCheckoutReady:true}:{}) };
const clearance = { percent:45, startsAt:Date.parse('2027-01-01T16:13:07Z'), skus:ids };
const sizes = [['desktop',1440,900],['mobile',390,844]];
const contexts = [['before',8001],['after',8002]];
const footerFollowup=process.env.CULTIVATED_FULLBLEED==='true';
const followup=process.env.CULTIVATED_FOLLOWUP==='true'||footerFollowup;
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
      const bounds=await page.evaluate(()=>{const sale=document.querySelector('.shop-foot>.retail-flash-footer');const dock=document.querySelector('.retail-mobile-footer-dock');const toggle=document.querySelector('.retail-category-toggle');const cart=document.querySelector('[data-retail-cart]');const box=sale.getBoundingClientRect();return {left:box.left,right:box.right,bottom:box.bottom,top:box.top,bodyBottom:document.body.getBoundingClientRect().bottom,width:innerWidth,dockBottom:dock.getBoundingClientRect().bottom,toggleBottom:toggle.getBoundingClientRect().bottom,cartBottom:cart.getBoundingClientRect().bottom};});
      assert(Math.abs(bounds.left)<=1&&Math.abs(bounds.right-bounds.width)<=1&&Math.abs(bounds.bottom-bounds.bodyBottom)<=1&&Math.max(bounds.dockBottom,bounds.toggleBottom,bounds.cartBottom)<=bounds.top+1,`Mobile footer not full width at document end below controls: ${JSON.stringify(bounds)}`);
    }
  }
  if(footerFollowup&&side==='after'&&['cultivated-high','cultivated-tis','cultivated-community-cart-top','cultivated-community-footer-end'].includes(name)){
    const b=await page.evaluate(()=>{const nav=document.querySelector('.retail-nav').getBoundingClientRect(),stack=document.querySelector('.cult-brand-stack').getBoundingClientRect(),hero=document.querySelector('.retail-hero').getBoundingClientRect();return {navBottom:nav.bottom,stackBottom:stack.bottom,heroTop:hero.top};});
    assert(b.navBottom>=b.stackBottom-1&&b.heroTop>=b.stackBottom,`PDP brand stack overlaps the hero: ${JSON.stringify(b)}`);
  }
  // Internal body scrollers need a real viewport screenshot. Chromium fullPage
  // expands the hidden body scroll extent and adds a misleading blank tail.
  const innerScroll=footerFollowup&&viewport==='mobile'&&await page.evaluate(()=>getComputedStyle(document.documentElement).overflowY==='hidden'&&getComputedStyle(document.body).overflowY==='auto');
  await page.screenshot({path:`shots/${side}/${name}-${viewport}.png`,fullPage:!innerScroll,animations:'disabled'});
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
    if(footerFollowup)await page.clock.setFixedTime(new Date('2027-01-01T16:30:00Z'));
    const root=await page.goto(footerFollowup?'https://cultivatedco.ca/':local+'/',{waitUntil:'load'});assert(root?.ok());
    if(footerFollowup&&side==='after')await page.locator('.cultivated-static-sale-footer').waitFor();
    await capture(page,side,'root',viewport);
    if(footerFollowup){
     for(const [path,name] of [['/terms/','terms'],['/privacy/','privacy'],['/accessibility/','accessibility'],['/merch/cultivated/faq/','faq'],['/merch/cultivated/faq/fr/','faq-fr']]){
      const response=await page.goto('https://cultivatedco.ca'+path,{waitUntil:'load'});assert(response?.ok(),path);
      if(side==='after'){
       const rail=page.locator('.cultivated-static-sale-footer');await rail.waitFor();assert.equal(await rail.innerText(),name==='faq-fr'?'VÊTEMENTS DE NOËL · 45 % DE RABAIS':'CHRISTMAS APPAREL · 45% OFF');
       await page.evaluate(()=>{if(innerWidth<=740&&document.body.dataset.retailRoute==='faq')document.body.scrollTop=document.body.scrollHeight;else window.scrollTo(0,document.documentElement.scrollHeight);});
       const bounds=await rail.evaluate(x=>{const a=x.getBoundingClientRect(),dock=document.querySelector('.cultivated-static-sale-dock:not([hidden])')?.getBoundingClientRect();return {left:a.left,right:a.right,bottom:a.bottom,top:a.top,width:innerWidth,height:innerHeight,dock:dock?.bottom??null};});
       assert(Math.abs(bounds.left)<=1&&Math.abs(bounds.right-bounds.width)<=1&&Math.abs(bounds.bottom-bounds.height)<=1.1&&(bounds.dock===null||bounds.dock<=bounds.top+1),`Static footer not full-bleed document end ${path}: ${JSON.stringify(bounds)}`);
      }
      await capture(page,side,`cultivated-static-${name}`,viewport);
     }
    }
    if(changed){
     await page.clock.setFixedTime(new Date('2027-01-01T16:30:00Z'));
     const go=async(url)=>{const res=await page.goto(url,{waitUntil:'load'});assert(res?.ok(),url);};
     await go(shop);await page.locator('.cultivated-collection').waitFor();await capture(page,side,'cultivated-shop',viewport);
     if(followup){
      const categories=page.locator('#cultivated-category-options');await categories.waitFor({state:'attached'});
      if(side==='after'||footerFollowup){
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
      if(label!=='wordmark'){
       await capture(page,side,`cultivated-${label}`,viewport);
       if(footerFollowup&&viewport==='mobile'){
        await page.evaluate(()=>{document.body.scrollTop=document.body.scrollHeight;});
        if(side==='after'){
         const w=await page.locator('.retail-flash-footer').evaluate(x=>{const a=x.getBoundingClientRect();return {left:a.left,right:a.right,bottom:a.bottom,width:innerWidth,height:innerHeight,docHeight:document.documentElement.scrollHeight};});
         assert(Math.abs(w.left)<=1&&Math.abs(w.right-w.width)<=1&&Math.abs(w.bottom-w.height)<=1.1&&w.docHeight===w.height,`PDP footer not true viewport bottom: ${JSON.stringify(w)}`);
        }
        await capture(page,side,`cultivated-${label}-footer-end`,viewport);
       }
      }
      const size=page.locator('.retail-size');await size.selectOption('M');
      const add=page.locator('[data-fashion-checkout]');await page.waitForFunction(()=>[...document.querySelectorAll('[data-fashion-checkout]')].some(x=>!x.disabled));await add.click();
     }
     await go(shop+'?view=cart');await page.locator('.retail-summary-total').waitFor();
     await page.waitForFunction(({price})=>document.querySelector('.retail-summary-total').textContent.includes(price),{price:expected[side].cart});
     assert((await page.locator('.retail-summary-total').innerText()).includes(expected[side].cart));
     await capture(page,side,'cultivated-cart',viewport);
     if(footerFollowup){
      await go(shop+'products/community-black-hoodie/');await page.locator('.retail-product-info h1').waitFor();
      if(side==='after'){
       const cart=page.locator('.retail-product-info .retail-product-cart-control>[data-retail-cart]');assert.equal(await cart.count(),1);assert.equal(await page.locator('[data-retail-cart]').count(),1);assert(await page.locator('.retail-mobile-footer-dock').isHidden());
       const bounds=await cart.evaluate(x=>{const a=x.getBoundingClientRect(),b=x.closest('.retail-product-info').getBoundingClientRect();return {left:a.left-b.left,top:a.top-b.top,w:a.width,h:a.height};});
       assert(Math.abs(bounds.left)<=1&&bounds.top>=0&&bounds.top<=10&&bounds.w>=44&&bounds.h>=44,`PDP cart not upper-left of product details: ${JSON.stringify(bounds)}`);
       await cart.evaluate(x=>x.scrollIntoView({block:'center'}));
      }else await page.locator('.retail-product-info').evaluate(x=>x.scrollIntoView({block:'center'}));
      await capture(page,side,'cultivated-community-cart-top',viewport);
      await page.evaluate(()=>{if(innerWidth<=740)document.body.scrollTop=document.body.scrollHeight;else window.scrollTo(0,document.documentElement.scrollHeight);});
      if(side==='after'){
       const bounds=await page.locator('.shop-foot>.retail-flash-footer').evaluate(x=>{const a=x.getBoundingClientRect();return {position:getComputedStyle(x).position,left:a.left,right:a.right,bottom:a.bottom,width:innerWidth,height:innerHeight,docWidth:document.documentElement.scrollWidth};});
       assert(bounds.position==='static'&&Math.abs(bounds.left)<=1&&Math.abs(bounds.right-bounds.width)<=1&&Math.abs(bounds.bottom-bounds.height)<=1&&bounds.docWidth===bounds.width,`PDP footer not at true full-width bottom: ${JSON.stringify(bounds)}`);
      }
      await capture(page,side,'cultivated-community-footer-end',viewport);
     }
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
 const count=footerFollowup?31:followup?15:process.env.CULTIVATED_CHANGED==='true'?10:2;
 for(const [side] of contexts)assert.equal(readdirSync(`shots/${side}`).filter(x=>x.endsWith('.png')).length,count);
 console.log('All expected desktop/mobile screenshots present; exact local Git checkouts, synthetic readiness, no live checkout or provider traffic.');
})().catch(e=>{console.error(e);process.exitCode=1;});