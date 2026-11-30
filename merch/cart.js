(() => {
 const catalog = {
  'bash-edu': {name:'BASH for EDU die-cut sticker', images:['tia-bash-edu'], sized:false, pathImages:true, description:'The approved Born Again Systems for Humans EDU artwork, with four clay characters and the EDU superscript. Planned as a contour-cut vinyl sticker. Pricing, size and the final cut line are not confirmed.'},
  tee: {name:'Heavyweight tee', cents:5000, images:['tee'], sized:true, description:'A natural cream crew-neck tee with a small Tia heart on the left chest. The mark is Tia green with a red heart over the i.'},
  tote: {name:'Canvas tote', cents:3500, images:['tote'], sized:false, description:'A natural canvas tote with two shoulder handles and a centered Tia heart. Made for everyday carry.'},
  set: {name:'Tee + tote set', cents:8000, images:['tee','tote'], sized:true, description:'One Tia tee in your selected size and one natural canvas tote. Both feature the green Tia mark with its red heart accent.'},
 };
 Object.assign(catalog,window.merchPreorders || {});
 const collection=window.merchCollection;
 if(collection){for(const [sku,product] of Object.entries(collection.products))catalog[sku]={...product,...catalog[sku]};}
 const sizes=['S','M','L','XL','2XL'];
 const format=new Intl.NumberFormat('en-CA',{style:'currency',currency:'CAD'});
 const key='tia-merch-preview-cart-v2';
 const toggle=document.querySelector('.cart-toggle'), dialog=document.querySelector('dialog[aria-labelledby="cart-title"]'), details=document.querySelector('.product-details');
 const items=dialog.querySelector('.cart-items'), empty=dialog.querySelector('.cart-empty'), sizeField=details.querySelector('.size-field'), sizeSelect=details.querySelector('select');
 const cart=new Map();
 let activeSku=null, pointerOutside=false, detailOpener=null;
 // Checkout is off unless an authorized preview endpoint reports sandbox mode.
 const checkout=document.createElement('button');
 checkout.type='button';checkout.className='cart-add merch-test-checkout';checkout.textContent='Test checkout';
 checkout.hidden=true;
 const checkoutNote=document.createElement('p');checkoutNote.className='cart-message';
 checkoutNote.setAttribute('role','status');
 const receipt=document.createElement('details');
 receipt.hidden=true;
 const receiptLabel=document.createElement('summary');
 receiptLabel.textContent='Preview confirmation email';
 const receiptText=document.createElement('p');
 receiptText.style.whiteSpace='pre-line';
 receipt.append(receiptLabel,receiptText);
 const terms=document.createElement('p');
 terms.className='cart-message';terms.hidden=true;
 terms.textContent='These items are preorders, not in stock. If you need them by a specific date, wait until they are available.';
 const fulfillmentLabel=document.createElement('label');
 fulfillmentLabel.className='cart-message';fulfillmentLabel.hidden=true;
 const fulfillmentSelect=document.createElement('select');
 fulfillmentLabel.append('Fulfillment ',fulfillmentSelect);
 for(const [method,label] of [['ship','Shipping'],['pickup','Free local pickup']]){
  const option=document.createElement('option');option.value=method;option.textContent=label;fulfillmentSelect.append(option);
 }
 const pickupNote=document.createElement('p');pickupNote.className='cart-message';
 pickupNote.textContent='4260 Weston Rd, North York, ON M9L 1W9. Wait for a ready-for-pickup email.';
 pickupNote.hidden=true;
 fulfillmentSelect.addEventListener('change',()=>updateCheckout());
 dialog.append(terms,fulfillmentLabel,pickupNote,checkout,checkoutNote,receipt);
 const previewBackend='https://merch-tia-drop-01-coming-soo.bashsystems.pages.dev';
 const host=location.hostname;
 const onHostedPreview=host.endsWith('.bashsystems.pages.dev');
 const endpoint=onHostedPreview?'/api/merch-checkout':
  (host==='localhost'||host==='127.0.0.1')?'/api/merch-checkout':
  host==='mdvnavy.github.io'?previewBackend+'/api/merch-checkout':null;
 let testCheckout=false,busy=false,qaToken='';
 function updateCheckout(){
  checkout.hidden=!testCheckout||!cart.size;checkout.disabled=busy;terms.hidden=checkout.hidden;
  fulfillmentLabel.hidden=checkout.hidden;fulfillmentSelect.disabled=busy;
  pickupNote.hidden=checkout.hidden||fulfillmentSelect.value!=='pickup';
 }
 async function activateTestCheckout(){
  if(!endpoint)return;
  const params=new URLSearchParams(location.search);
  let token='';
  try{token=sessionStorage.getItem('bash-merch-qa')||'';}catch{}
  if(!token&&params.get('qa')!=='1')return;
  if(!token)token=window.prompt('Enter the BASH sandbox checkout passcode')||'';
  if(!/^[a-zA-Z0-9_-]{43,96}$/.test(token))return;
  try{
   const r=await fetch(endpoint,{credentials:'same-origin',headers:{'X-Merch-QA':token},cache:'no-store',signal:AbortSignal.timeout(4000)});
   if(r.ok&&(await r.json()).mode==='test'){
    qaToken=token;
    try{sessionStorage.setItem('bash-merch-qa',token);}catch{}
    testCheckout=true;dialog.querySelector('.cart-message').textContent='Stripe sandbox only. Do not use real card details.';updateCheckout();
    const state=params.get('checkout');
    if(state==='test-complete'||state==='cancelled'){
     if(!dialog.open)dialog.showModal();
     if(state==='cancelled'){checkoutNote.textContent='Checkout cancelled. Your cart is unchanged.';return;}
     const session=params.get('session_id')||'';
     if(!/^cs_test_[A-Za-z0-9_]{1,180}$/.test(session)){
      checkoutNote.textContent='Returned from Stripe test mode. No order confirmation is available.';return;
     }
     checkoutNote.textContent='Checking your test payment...';
     try{
      for(let attempt=0;attempt<4;attempt++){
       const check=await fetch(endpoint,{credentials:'same-origin',headers:{'X-Merch-QA':token,'X-Merch-Session':session},signal:AbortSignal.timeout(4000)});
       if(!check.ok)break;
       const result=await check.json();
       if(result.status==='verified'&&/^BASH-QA-[0-9A-F]{20}$/.test(result.reference)){
        checkoutNote.textContent='Test payment confirmed. Reference: '+result.reference+'. No real order was placed.';
        if(typeof result.confirmation?.subject==='string'&&typeof result.confirmation?.text==='string'){
         receiptText.textContent=result.confirmation.subject+'\n\n'+result.confirmation.text;receipt.hidden=false;
        }
        return;
       }
       if(result.status!=='pending')break;
       if(attempt<3)await new Promise(resolve=>setTimeout(resolve,1200));
      }
     }catch{}
     checkoutNote.textContent='Test payment not yet confirmed. Refresh this page to check again. Your cart is unchanged.';
    }
   }else{
    try{sessionStorage.removeItem('bash-merch-qa');}catch{}
    if(params.get('qa')==='1'){checkoutNote.textContent='Sandbox checkout is not available with that passcode.';if(!dialog.open)dialog.showModal();}
   }
  }catch{}
 }
 checkout.addEventListener('click',async()=>{
  if(!testCheckout||busy||!cart.size)return;
  busy=true;updateCheckout();checkoutNote.textContent='Opening Stripe in test mode…';
  try{
   const res=await fetch(endpoint,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-Merch-QA':qaToken},body:JSON.stringify({
    path:collection?(location.pathname.includes('/cultivated')?'/merch/cultivated/':'/merch/bash/'):'/merch/',
    fulfillment:fulfillmentSelect.value,
    items:Array.from(cart,([id,quantity])=>({id,quantity}))
   }),signal:AbortSignal.timeout(16000)});
   const body=await res.json();
   if(!res.ok){checkoutNote.textContent=body.message||'Test checkout unavailable. Your cart is unchanged.';return;}
   const url=new URL(body.url);
   if(url.origin!=='https://checkout.stripe.com'||!/^\/[cg]\/pay\/cs_test_[A-Za-z0-9_]+$/.test(url.pathname))throw Error('Invalid test URL');
   location.assign(url.href);
  }catch{checkoutNote.textContent='Test checkout unavailable. Your cart is unchanged.';}
  finally{busy=false;updateCheckout();}
 });

 const lookup=(id)=>{
  const [sku,size,...rest]=id.split(':');
  if(rest.length || !Object.hasOwn(catalog,sku) || !Number.isInteger(catalog[sku].cents))return null;
  const p=catalog[sku];
  return p.sized?sizes.includes(size)?p:null:size===undefined?p:null;
 };
 // Match the sandbox checkout's per-line and cart-wide limits.
 const maxPerLine=10, maxInCart=20;
 function restoreCart(){
  cart.clear();
  let remaining=maxInCart;
  try{
   for(const [id,n] of Object.entries(JSON.parse(localStorage.getItem(key)||'{}'))){
    if(!lookup(id)||!Number.isInteger(n)||n<1)continue;
    const quantity=Math.min(n,maxPerLine,remaining);
    cart.set(id,quantity);remaining-=quantity;
    if(!remaining)break;
   }
  }catch{}
 }
 restoreCart();
 function name(id){const size=id.split(':')[1];return lookup(id).name+(size?' · '+size:'');}
 function announce(text){document.querySelector('#cart-update').textContent=text;}
 function render(){
  let count=0,total=0;items.replaceChildren();
  for(const [id,qty] of cart){
   count+=qty;total+=lookup(id).cents*qty;
   const row=document.createElement('li'), text=document.createElement('span'), remove=document.createElement('button');
   text.textContent=name(id)+' × '+qty;
   remove.type='button';remove.className='cart-remove';remove.dataset.line=id;remove.textContent='Remove one';remove.setAttribute('aria-label','Remove one '+name(id));
   row.append(text,remove);items.append(row);
  }
  toggle.querySelector('.count').textContent=count;
  toggle.setAttribute('aria-label','Open cart, '+count+' '+(count===1?'item':'items'));
  empty.hidden=count>0;
  updateCheckout();
  dialog.querySelector('.cart-total strong').textContent=format.format(total/100);
  try{localStorage.setItem(key,JSON.stringify(Object.fromEntries(cart)))}catch{}
 }
 let limitNote;
 function clearLimit(){limitNote?.remove();limitNote=null;}
 function add(id,control){
  clearLimit();
  if(!lookup(id))return false;
  const quantity=cart.get(id)||0;
  const total=Array.from(cart.values()).reduce((sum,n)=>sum+n,0);
  const warning=quantity>=maxPerLine?'Limit of '+maxPerLine+' per item or size.':
   total>=maxInCart?'Limit of '+maxInCart+' items per cart.':'';
  if(warning){
   limitNote=document.createElement('p');
   limitNote.className='cart-message';limitNote.setAttribute('role','status');
   control.insertAdjacentElement('afterend',limitNote);limitNote.textContent=warning;
   return false;
  }
  cart.set(id,quantity+1);render();announce(name(id)+' added to cart.');return true;
 }
 function openDetails(sku, opener){ detailOpener=opener; opener.focus({preventScroll:true});
  const product=catalog[sku];activeSku=sku;
  details.querySelector('#product-title').textContent=product.name;
  details.querySelector('.detail-price').textContent=Number.isInteger(product.cents)?format.format(product.cents/100)+' CAD':'Coming Soon';
  details.querySelector('#product-description').textContent=product.description;
  const gallery=details.querySelector('.detail-media');gallery.replaceChildren();
  for(const id of product.images){const img=document.createElement('img');img.src=(collection?'../':'')+(product.pathImages?id:'tia-'+id)+'.webp';img.alt='';gallery.append(img);}
  sizeField.hidden=!product.sized;sizeSelect.disabled=!product.sized;sizeSelect.value='';details.querySelector('.detail-add').hidden=!Number.isInteger(product.cents);
  pointerOutside=false;details.showModal();
 }
 window.addEventListener('pageshow',event=>{if(event.persisted){clearLimit();restoreCart();render();}});
 sizeSelect.add(new Option('Size',''));
 for(const size of sizes)sizeSelect.add(new Option(size,size));
 for(const b of document.querySelectorAll('[data-details]')){
  b.hidden=false;b.addEventListener('click',()=>openDetails(b.dataset.details,b));
 }
 for(const f of document.querySelectorAll('.detail-fallback'))f.hidden=true;
 for(const b of document.querySelectorAll('.cart-add[data-sku]')){
  const sku=b.dataset.sku, product=catalog[sku];
  b.hidden=false;b.setAttribute('aria-label',product.sized?'Choose a size for '+product.name:'Add '+product.name+' to cart');
  if(product.sized){b.textContent='Choose size';b.setAttribute('aria-haspopup','dialog');}
  b.addEventListener('click',()=>product.sized?openDetails(sku,b):add(sku,b));
 }
 details.querySelector('.detail-add').addEventListener('click',event=>{
  const product=catalog[activeSku];
  if(product.sized&&!sizeSelect.reportValidity()){sizeSelect.focus();return;}
  if(add(activeSku+(product.sized?':'+sizeSelect.value:''),event.currentTarget))details.close();
 });
 details.addEventListener('close',()=>{if(details.open)return;clearLimit();if(detailOpener?.isConnected)detailOpener.focus();detailOpener=null;});
 details.querySelector('.cart-close').addEventListener('click',()=>details.close());
 function outside(event){const r=details.getBoundingClientRect();return event.target===details&&(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom);}
 details.addEventListener('pointerdown',e=>{pointerOutside=outside(e);});
 details.addEventListener('click',e=>{if(pointerOutside&&outside(e))details.close();pointerOutside=false;});
 toggle.hidden=false;toggle.addEventListener('click',()=>dialog.showModal());
 dialog.querySelector('.cart-close').addEventListener('click',()=>dialog.close());
 items.addEventListener('click',e=>{
  const b=e.target.closest('.cart-remove');if(!b)return;const id=b.dataset.line,n=cart.get(id);
  clearLimit();if(n<=1)cart.delete(id);else cart.set(id,n-1);
  render();(Array.from(items.querySelectorAll('button')).find(b=>b.dataset.line===id)||items.querySelector('button')||dialog.querySelector('.cart-close')).focus();announce(name(id)+' removed from cart.');
 });
 render();
 activateTestCheckout();
})();
