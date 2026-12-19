import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { dirname, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';

const require = createRequire(import.meta.url);
const { chromium, webkit } = require(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const origin = 'https://cultivatedco.ca';
const shop = origin + '/merch/cultivated/';
const snowmen = [
 ['snowman-alternate', 'cultivated-snowman-tee'],
 ['snowman-original', 'cultivated-snowman-tee-alt']
];
const version = 'snowman-locked-ab-1';
const approved = (sku, color) => 'wave-2/'+sku+'-'+color+'-approved.webp?v='+version;
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
const size = l => l.evaluate(e => [e.offsetWidth,e.offsetHeight]);

for (const [name, engine] of [['Chromium', chromium], ['WebKit', webkit]]) {
 for (const width of [390, 1440]) {
  for (const all of [false,true]) {
   for (const failure of [false,true]) {
    const label = [name,width,all?'All Products':'Shop',failure?'404 then reload':'delayed then decoded'].join(' ');
    test(label, { timeout: 45000 }, async () => {
     const browser = await engine.launch({ headless: true, executablePath: name==='Chromium'?process.env.CHROME_PATH:undefined });
     let release;
     const gate = new Promise(r=>{release=r});
     let next = false, attempted = [];
     try {
      const context = await browser.newContext({ viewport: {width,height:844}, serviceWorkers:'block' });
      await context.addInitScript(() => sessionStorage.setItem('cultivated-shop-palette-v1','[0,0,0,0]'));
      await context.route('**/*',async route=>{
       const req=route.request(), u=new URL(req.url());
       if(req.method()!=='GET'||u.origin!==origin) return route.fulfill({status:404,body:''});
       if(/\/wave-2\/cultivated-snowman-tee(?:-alt)?-(?:black|white)-approved\.webp$/.test(u.pathname)){
        attempted.push(u.pathname+u.search);
        const mayProceed=next||await gate;
        if(!mayProceed)return route.fulfill({status:404,body:''});
       }
       const path = resolve(root,'.'+decodeURIComponent(u.pathname)+(u.pathname.endsWith('/')?'index.html':''));
       if(!path.startsWith(root+sep))return route.abort();
       try{return await route.fulfill({body:await readFile(path),contentType:mime[extname(path)]||'application/octet-stream'});}
       catch{return route.fulfill({status:404,body:''}).catch(()=>{});}
      });
      const page = await context.newPage();
      const go=()=>page.goto(shop+(all?'?view=all':''),{waitUntil:'domcontentloaded'});
      await go();
      const rows=snowmen.map(([id,sku])=>({
       wrap:page.locator(all?'[data-row="'+id+'"] .retail-strip-image':'#'+id+' .product-media'),
       link:page.locator((all?'[data-row="'+id+'"]':'#'+id)+' a[href*="product="]').first(),
       sku
      }));
      for(const {wrap} of rows){
       await wrap.scrollIntoViewIfNeeded();
       assert.equal(await wrap.locator('img').evaluate(e=>getComputedStyle(e).visibility),'hidden');
      }
      const initial = await Promise.all(rows.map(r=>size(r.wrap)));
      assert.ok(initial.every(([w,h])=>w>0&&h>0));
      release(!failure);
      for(const [i,{wrap,link,sku}] of rows.entries()){
       await wrap.scrollIntoViewIfNeeded();
       const img=wrap.locator('img');
       await page.waitForFunction(el=>el.complete,await img.elementHandle());
       assert.match(await link.getAttribute('href'),new RegExp('product='+sku+'$'));
       assert.deepEqual(await size(wrap),initial[i]);
       assert.equal(await img.evaluate(e=>getComputedStyle(e).visibility),failure?'hidden':'visible');
       if(!failure)assert.ok((await img.evaluate(e=>e.currentSrc)).endsWith(approved(sku,all||i?'black':'white')));
       assert.ok(attempted.some(url=>url.endsWith(approved(sku,all||i?'black':'white'))));
      }
      if(failure){
       next=true;
       await go();
       for(const [i,{wrap,sku}] of rows.entries()){
        await wrap.scrollIntoViewIfNeeded();
        const img=wrap.locator('img');
        await page.waitForFunction(el=>el.dataset.snowmanArt==='ready',await img.elementHandle());
        assert.ok((await img.evaluate(e=>e.currentSrc)).endsWith(approved(sku,all||i?'black':'white')));
        assert.deepEqual(await size(wrap),initial[i]);
       }
      }
      if(!failure){
       const expected=snowmen.map(([,sku],i)=>'/merch/cultivated/'+approved(sku,all||i?'black':'white')).sort();
       assert.deepEqual([...attempted].sort(),expected,'One request per visible approved variant; no competing preload');
      }
      if(all && !failure) for(const {link,sku} of rows){
       await link.click();
       const hero=page.locator('.retail-hero img');
       await page.waitForFunction(e=>e.complete&&e.naturalWidth>0,await hero.elementHandle());
       assert.ok((await hero.getAttribute('src')).endsWith(approved(sku,'black')));
       await page.getByRole('button',{name:'White',exact:true}).click();
       await page.waitForFunction(e=>e.complete&&e.naturalWidth>0&&e.currentSrc.includes('-white-'),await hero.elementHandle());
       assert.ok((await hero.getAttribute('src')).endsWith(approved(sku,'white')));
       await go();
      }
      assert.ok(attempted.every(u=>u.endsWith('?v='+version)),attempted.join('\n'));
     } finally {release(true);await browser.close();}
    });
   }
  }
 }
}
