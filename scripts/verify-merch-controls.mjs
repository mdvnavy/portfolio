import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const css=await readFile('merch/drop.css','utf8'), js=await readFile('merch/cart.js','utf8');
assert.match(css,/\.cart-toggle,\.cart-add,\.cart-close,\.cart-remove\{[^}]*border:0/,'shared cart buttons must be borderless');
assert.match(css,/\.merch-fulfillment\{[^}]*display:grid/,'fulfillment and checkout need separate rows');
assert.match(js,/checkout\.hidden=!canCheckout/,'checkout must hide on a verified return');
assert.match(js,/resume\.textContent='Start another test'/,'testers can intentionally start a new test');
assert.match(js,/function bindDialogDismissal/,'both dialogs support backdrop dismissal');
assert.match(js,/summary\.hidden=count===0/,'empty cart must not show a stale subtotal');
for(const route of ['','bash/','cultivated/']){
 const page=await readFile('merch/'+route+'index.html','utf8');
 assert.match(page,/<p class="cart-message cart-mode">/);
 assert.match(page,/<p class="cart-message cart-currency">/);
}
assert.match(css,/\.cart-close:hover\{color:var\(--red\);background:transparent\}/,'close icon turns red without a hover background');
assert.doesNotMatch(css,/\.cart-close:hover,/,'close icon is not part of the shared hover highlight');
assert.match(css,/\.cart button:focus-visible[^}]+outline:/,'keyboard focus stays visible');
console.log('Shared merch controls regressions pass on three collections.');
const cultivated=await readFile('merch/cultivated/index.html','utf8');
const holiday=cultivated.match(/<article id="tis-the-season">[\s\S]*?<\/article>/)?.[0];
assert.equal((holiday?.match(/data-details="cultivated-tis-the-season-tee"/g)||[]).length,2);
assert.match(holiday,/class="leading-apostrophe"/);
assert.match(holiday,/data-holiday-tee-action hidden/);
const collection=await readFile('merch/cultivated/collection.js','utf8');
const colorProduct=JSON.parse(collection.replace(/^window\.merchCollection =\s*/,'').trim().replace(/;$/,'')).products['cultivated-tis-the-season-tee'];
assert.deepEqual(colorProduct.colorMockups.filter(x=>x.preorder).map(x=>x.label),['Black','Gray','White']);
assert.deepEqual(colorProduct.colorMockups.filter(x=>!x.preorder).map(x=>x.label),['Forest green','Navy']);
for(const color of colorProduct.colorMockups) assert.ok((await readFile('merch/'+color.image+'.jpg')).length>1000);
assert.match(cultivated,/class="detail-colors" hidden/);
