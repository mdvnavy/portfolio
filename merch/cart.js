(() => {
 const catalog = {
  'bash-edu': {name:'BASH for EDU die-cut sticker', images:['tia-bash-edu'], sized:false, pathImages:true, description:'The approved Born Again Systems for Humans EDU artwork, with four clay characters and the EDU superscript. Planned as a contour-cut vinyl sticker. Pricing, size and the final cut line are not confirmed.'},
  tee: {name:'Heavyweight tee', cents:5000, images:['tee'], sized:true, description:'A natural cream crew-neck tee with a small Tia heart on the left chest. The mark is Tia green with a red heart over the i.'},
  tote: {name:'Canvas tote', cents:3500, images:['tote'], sized:false, description:'A natural canvas tote with two shoulder handles and a centred Tia heart. Made for everyday carry.'},
  set: {name:'Tee + tote set', cents:8000, images:['tee','tote'], sized:true, description:'One Tia tee in your selected size and one natural canvas tote. Both feature the green Tia mark with its red heart accent.'},
 };
 Object.assign(catalog,window.merchPreorders || {});
 const collection=window.merchCollection;
 if(collection){for(const [sku,product] of Object.entries(collection.products))catalog[sku]={...product,...catalog[sku]};}
 const sizes=['S','M','L','XL','2XL'];
 const format=new Intl.NumberFormat('en-CA',{style:'currency',currency:'CAD'});
 const key='tia-merch-preview-cart-v2';
 const toggle=document.querySelector('.cart-toggle'), dialog=document.querySelector('dialog[aria-labelledby="cart-title"]'), details=document.querySelector('.product-details');
 const items=dialog.querySelector('.cart-items'), empty=dialog.querySelector('.cart-empty'), summary=dialog.querySelector('.cart-total'), currency=dialog.querySelector('.cart-currency'), sizeField=details.querySelector('.size-field'), sizeSelect=details.querySelector('select');
 const cart=new Map();
 let activeSku=null, detailOpener=null;
 // Checkout is off unless an authorized preview endpoint reports sandbox mode.
 const checkout=document.createElement('button');
 checkout.type='button';checkout.className='cart-add merch-test-checkout';checkout.textContent='Test checkout';
 checkout.hidden=true;
 const resume=document.createElement('button');
 resume.type='button';resume.className='cart-add merch-test-resume';
 resume.textContent='Start another test';resume.hidden=true;
 const checkoutNote=document.createElement('p');checkoutNote.className='cart-message merch-checkout-status';
 checkoutNote.setAttribute('role','status');
 const receipt=document.createElement('details');
 receipt.hidden=true;receipt.className='merch-receipt';
 const receiptLabel=document.createElement('summary');
 receiptLabel.textContent='Preview confirmation email';
 const receiptText=document.createElement('p');
 receiptText.style.whiteSpace='pre-line';
 receipt.append(receiptLabel,receiptText);
 const terms=document.createElement('p');
 terms.className='cart-message merch-terms';terms.hidden=true;
 terms.textContent='Preorder. These items aren’t ready yet.';
 const fulfillmentLabel=document.createElement('label');
 fulfillmentLabel.className='merch-fulfillment';fulfillmentLabel.hidden=true;
 const fulfillmentSelect=document.createElement('select');
 const fulfillmentTitle=document.createElement('span');
 fulfillmentTitle.textContent='Delivery method';
 fulfillmentLabel.append(fulfillmentTitle,fulfillmentSelect);
 for(const [method,label] of [['ship','Shipping'],['pickup','Free local pickup']]){
  const option=document.createElement('option');option.value=method;option.textContent=label;fulfillmentSelect.append(option);
 }
 const pickupNote=document.createElement('p');pickupNote.className='cart-message';
 pickupNote.textContent='4260 Weston Rd, North York, ON M9L 1W9. Wait for your pickup email before heading over.';
 pickupNote.hidden=true;
 fulfillmentSelect.addEventListener('change',()=>{if(!busy&&!returnState)checkoutNote.textContent='';updateCheckout();});
 dialog.append(terms,fulfillmentLabel,currency,pickupNote,checkout,checkoutNote,receipt,resume);
 const previewBackend='https://merch-tia-drop-01-coming-soo.bashsystems.pages.dev';
 const host=location.hostname;
 const onHostedPreview=host.endsWith('.bashsystems.pages.dev');
 const endpoint=onHostedPreview?'/api/merch-checkout':
  (host==='localhost'||host==='127.0.0.1')?'/api/merch-checkout':
  host==='mdvnavy.github.io'?previewBackend+'/api/merch-checkout':null;
 let testCheckout=false,busy=false,qaToken='',returnState='';
 function updateCheckout(){
  const canCheckout=testCheckout&&cart.size>0&&!returnState;
  checkout.hidden=!canCheckout;checkout.disabled=busy;terms.hidden=!canCheckout;
  checkout.textContent=busy?'Opening Stripe…':'Test checkout';
  fulfillmentLabel.hidden=!canCheckout;fulfillmentSelect.disabled=busy;
  pickupNote.hidden=!canCheckout||fulfillmentSelect.value!=='pickup';
  currency.textContent=testCheckout&&fulfillmentSelect.value==='ship'?'Canadian shipping address required.':'';
  currency.hidden=!canCheckout||!currency.textContent;
  resume.hidden=returnState!=='verified';
 }
 resume.addEventListener('click',()=>{
  returnState='';receipt.open=false;receipt.hidden=true;receiptText.textContent='';checkoutNote.textContent='';
  const url=new URL(location.href);
  url.searchParams.delete('checkout');url.searchParams.delete('session_id');
  try{history.replaceState(history.state,'',url);}catch{}
  updateCheckout();(checkout.hidden?dialog.querySelector('.cart-close'):checkout).focus();
 });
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
    testCheckout=true;dialog.querySelector('.cart-mode').textContent='Test mode. Use a Stripe test card.';updateCheckout();
    const state=params.get('checkout');
    if(state==='test-complete'||state==='cancelled'){
     if(!dialog.open)dialog.showModal();
     if(state==='cancelled'){checkoutNote.textContent='Checkout cancelled. Your cart is unchanged.';return;}
     const session=params.get('session_id')||'';
     if(!/^cs_test_[A-Za-z0-9_]{1,180}$/.test(session)){
      checkoutNote.textContent='Returned from Stripe test mode. No order confirmation is available.';return;
     }
     returnState='checking';updateCheckout();
     checkoutNote.textContent='Checking your test payment…';
     try{
      for(let attempt=0;attempt<4;attempt++){
       const check=await fetch(endpoint,{credentials:'same-origin',headers:{'X-Merch-QA':token,'X-Merch-Session':session},signal:AbortSignal.timeout(4000)});
       if(!check.ok)break;
       const result=await check.json();
       if(result.status==='verified'&&/^BASH-QA-[0-9A-F]{20}$/.test(result.reference)){
        returnState='verified';updateCheckout();
        checkoutNote.textContent='Test payment confirmed. No real order was placed. Reference: '+result.reference+'.';
        if(typeof result.confirmation?.subject==='string'&&typeof result.confirmation?.text==='string'){
         receiptText.textContent=result.confirmation.subject+'\n\n'+result.confirmation.text;receipt.hidden=false;
        }
        return;
       }
       if(result.status!=='pending')break;
       if(attempt<3)await new Promise(resolve=>setTimeout(resolve,1200));
      }
     }catch{}
     checkoutNote.textContent='Payment isn’t confirmed yet. Refresh to check again.';
    }
   }else{
    try{sessionStorage.removeItem('bash-merch-qa');}catch{}
    if(params.get('qa')==='1'){checkoutNote.textContent='Sandbox checkout is not available with that passcode.';if(!dialog.open)dialog.showModal();}
   }
  }catch{}
 }
 checkout.addEventListener('click',async()=>{
  if(!testCheckout||busy||!cart.size||returnState)return;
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
   remove.type='button';remove.className='cart-remove';remove.dataset.line=id;remove.setAttribute('aria-label','Remove one '+name(id));
   remove.innerHTML='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M5 12h14"/></svg><span class="icon-hint" aria-hidden="true">Remove one</span>';
   row.append(text,remove);items.append(row);
  }
  toggle.querySelector('.count').textContent=count;
  toggle.setAttribute('aria-label','Open cart, '+count+' '+(count===1?'item':'items'));
  empty.hidden=count>0;
  summary.hidden=count===0;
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
  if(!busy&&!returnState)checkoutNote.textContent='';
  cart.set(id,quantity+1);render();announce(name(id)+' added to cart.');return true;
 }
 function graphicToteCheckout(sku,controls,variant,note){
  graphicToteCheckout.ticket=null;
  const graphic=details.querySelector('.detail-graphic-preorder');
  const action=graphic?.querySelector('a');
  if(!action)return;
  graphic.hidden=true;action.removeAttribute('href');
  delete action.dataset.design;
  const design=variant?.checkoutDesign;
  if(sku!=='cultivated-tote'||!design||location.protocol!=='https:'||!['cultivatedco.ca','www.cultivatedco.ca'].includes(location.hostname))return;
  const ticket=Symbol(); graphicToteCheckout.ticket=ticket;
  fetch('https://bashsystems.net/api/merch-graphic-totes',{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(5000)})
   .then(r=>r.ok?r.json():null).then(release=>{
    if(graphicToteCheckout.ticket!==ticket||activeSku!==sku||!details.open||!controls.contains(note)||release?.open!==true)return;
    const item=release.items?.[design];
    if(item?.cents!==4500||item.currency!=='cad'||item.fulfillment!=='pickup')return;
    const url=new URL(item.checkout);
    if(url.origin!=='https://buy.stripe.com'||url.username||url.password||url.search||url.hash||!/^\/[A-Za-z0-9]+$/.test(url.pathname)||url.pathname.toLowerCase().startsWith('/test'))return;
    action.href=url.href;action.dataset.design=design;graphic.hidden=false;
    action.setAttribute('aria-label','Preorder the '+variant.label+' tote');
    note.textContent=variant.label+' · pre-order';
   }).catch(()=>{});
 }
 function renderColorMockups(product,gallery,initialDesign=0){
  const controls=details.querySelector('.detail-colors');
  if(!controls)return;
  const designs=product.designVariants;
  const variants=designs||product.colorMockups;
  controls.replaceChildren();controls.hidden=!variants?.length;
  if(controls.hidden)return;
  gallery.classList.add('detail-color-media');
  gallery.removeAttribute('aria-hidden');
  const heading=document.createElement('p');heading.className='detail-colors-heading';heading.textContent=designs?'Design':'Colour Variants';
  const choices=document.createElement('div');choices.className='detail-color-choices';choices.setAttribute('role','group');choices.setAttribute('aria-label',heading.textContent);
  const colorNote=document.createElement('p');colorNote.className='detail-color-note';colorNote.setAttribute('aria-live','polite');
  controls.append(heading,choices,colorNote);
  const img=gallery.querySelector('img');
  const buttons=[];
  function show(selected){
   const color=variants[selected];
   img.src='../'+color.image+'.'+(color.extension||'jpg');
   img.alt=product.name+(designs?' · ':' in ')+color.label;
   for(const [i,button] of buttons.entries())button.setAttribute('aria-pressed',String(i===selected));
   colorNote.textContent=color.label+' · '+(color.preorder?'pre-order':'TBD');
   if(designs){
    const add=details.querySelector('.detail-add');
    add.hidden=add.disabled=!color.preorder||!Number.isInteger(product.cents);
    details.querySelector('.detail-price').textContent=format.format(color.cents/100)+' CAD';
    graphicToteCheckout(activeSku,controls,color,colorNote);
    if(activeSku==='cultivated-tote'&&!color.checkoutDesign)showLivePlainTote(controls);
   }
  }
  for(const [i,color] of variants.entries()){
   const button=document.createElement('button');button.type='button';button.className='detail-color-option';
   const swatch=document.createElement('span');swatch.className='detail-color-dot';swatch.setAttribute('aria-hidden','true');swatch.style.backgroundColor=color.swatch;
   if(!designs)button.append(swatch);
   button.append(color.label);button.addEventListener('click',()=>show(i));buttons.push(button);choices.append(button);
  }
  show(designs&&variants[initialDesign]?initialDesign:0);
 }
 function openDetails(sku, opener){ detailOpener=opener; opener.focus({preventScroll:true});
  const product=catalog[sku];activeSku=sku;
  graphicToteCheckout(sku,null,null,null);
  const title=details.querySelector('#product-title');
  title.textContent=product.name;
  if(product.name.startsWith('’')){
   const apostrophe=document.createElement('span');
   apostrophe.className='leading-apostrophe';apostrophe.textContent='’';
   title.replaceChildren(apostrophe,product.name.slice(1));
  }
  const displayCents=product.cents??product.displayCents;
  details.querySelector('.detail-price').textContent=Number.isInteger(displayCents)?format.format(displayCents/100)+' CAD':'Coming Soon';
  details.querySelector('#product-description').textContent=product.description;
  const gallery=details.querySelector('.detail-media');gallery.replaceChildren();gallery.classList.remove('detail-color-media');gallery.setAttribute('aria-hidden','true');
  for(const id of product.images){const img=document.createElement('img');img.src=(collection?'../':'')+(product.pathImages?id:'tia-'+id)+(product.imageFormat==='jpg'?'.jpg':product.imageFormat==='png'?'.png':'.webp');img.alt='';gallery.append(img);}
  sizeField.hidden=!product.sized;sizeSelect.disabled=!product.sized;sizeSelect.value='';
  const detailAdd=details.querySelector('.detail-add');detailAdd.hidden=!Number.isInteger(product.cents);detailAdd.disabled=false;
  renderColorMockups(product,gallery,sku==='cultivated-tote'?toteCardSelection:0);
  details.showModal();
 }
 window.addEventListener('pageshow',event=>{if(event.persisted){clearLimit();restoreCart();render();}});
 sizeSelect.add(new Option('Size',''));
 for(const size of sizes)sizeSelect.add(new Option(size,size));
 const toteCard=document.querySelector('.cultivated-collection #cultivated-tote');
 const toteCardPicker=toteCard?.querySelector('.tote-card-designs');
 const toteCardImage=toteCard?.querySelector('.product-media img');
 const toteVariants=catalog['cultivated-tote']?.designVariants;
 let toteCardSelection=0;
 function showLivePlainTote(controls){
  const verified=toteCard?.querySelector('[data-preorder-sku="cultivated-tote"]');
  const source=verified?.querySelector('a[data-live-preorder]');
  const graphic=details.querySelector('.detail-graphic-preorder');
  const action=graphic?.querySelector('a');
  if(!verified||verified.hidden||!source?.hasAttribute('href')||!action||activeSku!=='cultivated-tote'||
     controls.querySelector('.detail-color-option[aria-pressed="true"]')!==controls.querySelector('.detail-color-option'))return;
  action.href=source.href;action.setAttribute('aria-label','Preorder the Plain tote');graphic.hidden=false;
  details.querySelector('.detail-add').hidden=true;
 }
 if(toteCardPicker&&toteCardImage&&toteVariants?.length){
  const note=document.createElement('p');note.className='tote-card-note';note.textContent=toteVariants.length+' designs · $35 plain / $45 graphic';
  const choices=document.createElement('div');choices.className='tote-card-choices';choices.setAttribute('role','group');choices.setAttribute('aria-label','Tote designs');
  const status=document.createElement('p');status.className='tote-card-status';status.setAttribute('aria-live','polite');
  const buttons=toteVariants.map((variant,i)=>{
   const button=document.createElement('button');button.type='button';button.setAttribute('aria-label',variant.label);button.title=variant.label;
   const img=document.createElement('img');img.alt='';img.loading='lazy';img.src='../'+variant.image+'.'+(variant.extension||'jpg');
   button.append(img);button.addEventListener('click',()=>preview(i));choices.append(button);return button;
  });
  function preview(index){
   const variant=toteVariants[index];toteCardSelection=index;
   toteCardImage.src='../'+variant.image+'.'+(variant.extension||'jpg');
   toteCardImage.alt=variant.label+' Cultivated canvas tote';
   buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
   status.textContent=variant.label+' · '+new Intl.NumberFormat('en-CA',{style:'currency',currency:'CAD',maximumFractionDigits:0}).format(variant.cents/100)+' CAD';
  }
  toteCardPicker.append(note,choices,status);toteCardPicker.hidden=false;preview(0);
  toteCard.classList.add('has-tote-card-designs');
  const plainRelease=toteCard.querySelector('[data-preorder-sku]');
  if(plainRelease)new MutationObserver(()=>{
   if(details.open&&activeSku==='cultivated-tote')showLivePlainTote(details.querySelector('.detail-colors'));
  }).observe(plainRelease,{attributes:true,attributeFilter:['hidden']});
 }
 for(const b of document.querySelectorAll('[data-details]')){
  b.hidden=false;b.addEventListener('click',()=>openDetails(b.dataset.details,b));
 }
 for(const f of document.querySelectorAll('.detail-fallback'))f.hidden=true;
 for(const b of document.querySelectorAll('.cart-add[data-sku]')){
  const sku=b.dataset.sku, product=catalog[sku];
  b.hidden=false;b.setAttribute('aria-label',product.sized?'Choose a size for '+product.name:'Add '+product.name+' to preview cart');
  if(!product.sized)b.textContent='Add to preview cart';
  if(product.sized){b.textContent='Choose size';b.setAttribute('aria-haspopup','dialog');}
  b.addEventListener('click',()=>product.sized?openDetails(sku,b):add(sku,b));
 }
 details.querySelector('.detail-add').addEventListener('click',event=>{
  const product=catalog[activeSku];
  if(product.sized&&!sizeSelect.reportValidity()){sizeSelect.focus();return;}
  if(add(activeSku+(product.sized?':'+sizeSelect.value:''),event.currentTarget))details.close();
 });
 details.addEventListener('close',()=>{if(details.open)return;clearLimit();if(detailOpener?.isConnected)detailOpener.focus();detailOpener=null;});
 function bindDialogDismissal(panel){
  const close=panel.querySelector('.cart-close');
  let fromBackdrop=false;
  const outside=(e)=>{
   const {left,right,top,bottom}=panel.getBoundingClientRect();
   return e.target===panel&&(e.clientX<left||e.clientX>right||e.clientY<top||e.clientY>bottom);
  };
  close.addEventListener('click',()=>panel.close());
  panel.addEventListener('pointerdown',e=>{fromBackdrop=outside(e);});
  panel.addEventListener('pointercancel',()=>{fromBackdrop=false;});
  panel.addEventListener('click',e=>{if(fromBackdrop&&outside(e))panel.close();fromBackdrop=false;});
 }
 bindDialogDismissal(details);bindDialogDismissal(dialog);
 toggle.hidden=false;toggle.addEventListener('click',()=>dialog.showModal());
 dialog.addEventListener('close',()=>{if(!dialog.open&&toggle.getClientRects().length&&getComputedStyle(toggle).visibility!=='hidden')toggle.focus();});
 items.addEventListener('click',e=>{
  const b=e.target.closest('.cart-remove');if(!b)return;const id=b.dataset.line,n=cart.get(id);
  clearLimit();if(!busy&&!returnState)checkoutNote.textContent='';if(n<=1)cart.delete(id);else cart.set(id,n-1);
  render();(Array.from(items.querySelectorAll('button')).find(b=>b.dataset.line===id)||items.querySelector('button')||dialog.querySelector('.cart-close')).focus();announce(name(id)+' removed from cart.');
 });
 render();
 activateTestCheckout();
})();
