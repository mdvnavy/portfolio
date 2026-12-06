// Requires Playwright (or PLAYWRIGHT_MODULE targeting playwright-core) and Chromium.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE||'playwright');
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined});
const sku='cultivated-tis-the-season-tee';
const origin='http://127.0.0.1:4173';
const url=origin+'/merch/cultivated/?product='+sku;
const root=new URL('../',import.meta.url);
try{
 for(const viewport of [{width:390,height:844},{width:1440,height:900}]){
  for(const fixture of [false,true]){
   for(const tote of [false,true]){
   const page=await browser.newPage({viewport});
   await page.route('**/*',async route=>{
    const u=new URL(route.request().url());
    if(u.origin!==origin)return route.abort();
    let path=u.pathname.slice(1);
    if(path.endsWith('/'))path+='index.html';
    if(!/^[\w./-]+$/.test(path)||path.split('/').includes('..'))return route.abort();
    const types={html:'text/html',js:'text/javascript',css:'text/css',jpg:'image/jpeg',webp:'image/webp',svg:'image/svg'};
    const type=types[path.split('.').at(-1)];
    if(!type)return route.abort();
    let buffer;
    try{buffer=await readFile(fileURLToPath(new URL(path,root)));}catch{return route.fulfill({status:404,body:''});}
    if(fixture&&path.endsWith('/graphic-size.js')){
     const source=buffer.toString('utf8');
     const from='const approved=Object.freeze({});';
     assert(source.includes(from));
     buffer=Buffer.from(source.replace(from,`const approved=Object.freeze({"${sku}":{variants:{"black|M":{verified:true,method:"DTF",widthIn:9,heightIn:10}}},"cultivated-tote":{designs:{plain:{verified:true,method:"DTF",widthIn:8,heightIn:2},nutcracker:{verified:true,method:"DTF",widthIn:7,heightIn:9}}}});`));
    }
    await route.fulfill({status:200,contentType:type,body:buffer});
   });
   await page.goto(tote?url.replace(sku,"cultivated-tote"):url,{waitUntil:"domcontentloaded"});
   if(tote){
    const row=page.locator("[data-graphic-size]");
    const verify=async(label,expected)=>{
     await page.getByRole("button",{name:label,exact:true}).click();
     assert.equal(await row.isVisible(),fixture&&Boolean(expected));
     if(fixture&&expected)assert.equal(await row.innerText(),expected);
    };
    await verify("Plain","Graphic size: 8 \u00d7 2 in (W \u00d7 H)");
    await verify("Nutcracker","Graphic size: 7 \u00d7 9 in (W \u00d7 H)");
    await verify("Jingle Bells",null);
    await verify("Plain","Graphic size: 8 \u00d7 2 in (W \u00d7 H)");
    await page.close();continue;
   }
   const size=page.getByRole('combobox',{name:'Size'});
   const row=page.locator('[data-graphic-size]');
   assert.equal(await row.count(),1);
   assert.equal(await row.isVisible(),false);
   await size.selectOption('M');
   assert.equal(await row.isVisible(),fixture);
   if(fixture){
    assert.equal(await row.innerText(),'Graphic size: 9 \u00d7 10 in (W \u00d7 H)');
    const bounds=await row.boundingBox();
    assert(bounds&&bounds.width>0&&bounds.x>=0&&bounds.x+bounds.width<=viewport.width);
   }
   await page.getByRole('button',{name:'White',exact:true}).click();
   assert.equal(await row.isVisible(),false);
   await page.getByRole('button',{name:'Black',exact:true}).click();
   assert.equal(await row.isVisible(),fixture);
   await size.selectOption('S');
   assert.equal(await row.isVisible(),false);
   await page.close();
   }
  }
 }
 console.log('Cultivated product details passed at 390px and 1440px (verified test variant, unverified variants, and unchanged production records).');
}finally{await browser.close();}

