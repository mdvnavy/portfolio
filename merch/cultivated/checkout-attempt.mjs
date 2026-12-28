const sku='cultivated-q1-cultivated-mirror-heart';
export const checkoutAttemptHeader='X-Cultivated-Checkout-Attempt';
const stateKey='cultivated-limited-checkout-attempts-v1';
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const hash=/^[a-f0-9]{64}$/;
export function needsCheckoutAttempt(checkout){
 return !checkout?.shippingQuoteId&&['ship','pickup'].includes(checkout?.fulfillment)&&checkout.items?.some(line=>line.sku===sku)===true;
}
function fingerprintInput(checkout){
 const text=x=>typeof x==='string'?x.trim():'';
 const a=checkout.shippingAddress??{};
 const address=checkout.fulfillment==='ship'?[text(a.country).toUpperCase(),text(a.province).toUpperCase(),text(a.postalCode).toUpperCase().replace(/ /g,''),text(a.recipient),text(a.line1),text(a.line2),text(a.city)]:null;
 return [checkout.fulfillment,checkout.items.map(line=>[line.sku,line.option,line.size,line.quantity]),address];
}
function read(store){
 const raw=store.getItem(stateKey);
 if(raw===null)return null;
 const state=JSON.parse(raw);
 if(!uuid.test(state?.nonce??'')||!Array.isArray(state.attempts)||state.attempts.length>64||state.attempts.some(x=>!Array.isArray(x)||!hash.test(x[0]??'')||!uuid.test(x[1]??'')))throw Error('Invalid saved checkout attempt state');
 return state;
}
let lock=Promise.resolve();
export function limitedCheckoutAttempt(checkout,{store,cryptoApi}={}){
 if(!needsCheckoutAttempt(checkout))return Promise.resolve(null);
 const task=lock.then(async()=>{
  const storage=store??globalThis.sessionStorage, crypto=cryptoApi??globalThis.crypto;
  if(!storage||!crypto?.randomUUID||!crypto?.subtle)throw Error('Checkout attempt unavailable');
  if(!read(storage)){
   const nonce=crypto.randomUUID();
   if(!uuid.test(nonce))throw Error('Checkout attempt unavailable');
   storage.setItem(stateKey,JSON.stringify({nonce,attempts:[]}));
  }
  const initial=read(storage);
  if(!initial)throw Error('Checkout attempt not saved');
  const bytes=new TextEncoder().encode(JSON.stringify([initial.nonce,fingerprintInput(checkout)]));
  const fingerprint=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
  const current=read(storage);
  if(current?.nonce!==initial.nonce)throw Error('Checkout attempt state changed');
  const prior=current.attempts.find(([h])=>h===fingerprint);
  if(prior)return prior[1];
  // Don't evict or age an attempt blindly: a timed-out request may have opened Stripe.
  if(current.attempts.length>=64)throw Error('Checkout attempt storage full');
  const id=crypto.randomUUID();
  if(!uuid.test(id))throw Error('Checkout attempt unavailable');
  storage.setItem(stateKey,JSON.stringify({...current,attempts:[...current.attempts,[fingerprint,id]]}));
  if(read(storage)?.attempts.find(([h])=>h===fingerprint)?.[1]!==id)throw Error('Checkout attempt not saved');
  return id;
 });
 lock=task.catch(()=>{});
 return task;
}
