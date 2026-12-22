const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {execFileSync}=require('node:child_process');
const test=require('node:test');
const base='/merch/cultivated/';
const origin='https://cultivatedco.ca';
const read=p=>fs.readFileSync(p,'utf8');
test('generated PDPs match the live retail shell and catalogue source',()=>{
 execFileSync(process.execPath,['scripts/build-cultivated-product-index.mjs','--check']);
 for(const slug of ['wordmark-tee','canvas-tote']){
  const path=base+'products/'+slug+'/';const html=read('.'+path+'index.html');
  for(const match of [/<title>/g,/rel="canonical"/g,/application\/ld\+json/g])assert.equal([...html.matchAll(match)].length,1);
  assert.ok(html.includes('rel="canonical" href="'+origin+path+'"'));
  const data=JSON.parse(html.match(/<script type="application\/ld\+json">(.+?)<\/script>/)[1]);
  assert.equal(data.url,origin+path);assert.equal(data['@type'],'Product');
  for(const key of ['offers','review','aggregateRating','availability'])assert.ok(!(key in data));
  assert.ok(read('sitemap.xml').includes('<loc>'+data.url+'</loc>'));
  assert.ok(html.includes('data-standard-grid hidden'));assert.match(html,/<section data-immersive-product><div class="retail-product"/);
 }
});
test('the combined sitemap preserves both FAQs and adds exactly two public product URLs',()=>{
 const urls=[...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]);
 assert.deepEqual(urls,[
  base,base+'faq/',base+'faq/fr/',base+'products/wordmark-tee/',base+'products/canvas-tote/',
 ].map(path=>origin+path));
});
test('pageview stays origin/privacy scoped and sends the same aggregate-only request once',()=>{
 for(const [o,path,gpc,dnt,count] of [
  [origin,base,false,'0',1],[origin,base+'products/wordmark-tee/',false,'0',1],
  [origin,base+'products/canvas-tote/',false,'0',1],[origin,base+'products/unknown/',false,'0',0],
  ['https://preview.invalid',base+'products/wordmark-tee/',false,'0',0],
  [origin,base+'products/canvas-tote/',true,'0',0],[origin,base+'products/wordmark-tee/',false,'1',0]
 ]){
  const events=[];const context=vm.createContext({window:{},location:{origin:o,pathname:path},navigator:{globalPrivacyControl:gpc,doNotTrack:dnt},fetch:(...args)=>{events.push(args);return Promise.resolve();}});
  vm.runInContext(read('merch/cultivated/product-index-data.js'), context);
  vm.runInContext(read('merch/cultivated/pageview.js'),context);
  assert.equal(events.length,count,path);
  if(count)assert.deepEqual(JSON.parse(JSON.stringify(events[0])),['https://bashsystems.net/api/cultivated-pageview',{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',keepalive:true}]);
 }
});
