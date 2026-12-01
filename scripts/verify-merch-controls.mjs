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
console.log('Shared merch controls regressions pass on three collections.');
