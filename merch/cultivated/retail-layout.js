(() => {
 'use strict';
 const page=document.querySelector('.cultivated-collection');
 const grid=page?.querySelector('[data-standard-grid]'), panel=page?.querySelector('[data-immersive-product]'), index=page?.querySelector('[data-immersive-index]');
 const nav=page?.querySelector('.retail-nav'), mini=page?.querySelector('.retail-mini'), products=window.merchCollection?.products;
 if(!grid||!panel||!index||!nav||!products)return;
 const launch=[
  {sku:'cultivated-tis-the-season-tee',card:'tis-the-season',cents:6969,action:'[data-holiday-tee-action]',choice:'Choose size and colour at checkout.'},
  {sku:'cultivated-tote',card:'cultivated-tote',cents:3500,action:'[data-preorder-sku="cultivated-tote"]',choice:''},
  {sku:'high-altitude',card:'high-altitude',cents:5000,action:'[data-high-altitude-action]',choice:'Choose size at checkout.'}
 ];
 const bySku=new Map(launch.map(x=>[x.sku,x]));
 const snowman=[
  {sku:'cultivated-snowman-tee',card:'snowman-alternate',name:'Do You Wanna Build A Snowman? Tee',hostedCheckout:'https://buy.stripe.com/5kQ9ATbRq3xD33k4ub8og0f'},
  {sku:'cultivated-snowman-tee-alt',card:'snowman-original',name:'Do You Wanna Build A Snowman? Tee Alt',hostedCheckout:'https://buy.stripe.com/14A6oH9Ji0lravM2m38og0g'}
 ].map(x=>({...x,cents:8000,choice:'Confirm size and colour at checkout.'}));
 const snowmanOptions=d=>['Black','White'].map(label=>({label,cents:d.cents,src:'wave-2/'+d.sku+'-'+label.toLowerCase()+'-approved.webp'}));
 const currency=new Intl.NumberFormat('en-CA',{style:'currency',currency:'CAD',minimumFractionDigits:0,maximumFractionDigits:2});
 const optionList=(d,p)=>d.hostedCheckout?snowmanOptions(d):p.designVariants
   ?p.designVariants.map(v=>({...v,src:'tote-images/'+(v.checkoutDesign||'plain')+'.webp'+'?v=3'}))
   :p.colorMockups
    ?p.colorMockups.filter(v=>v.preorder===true).map(v=>({...v,cents:d.cents,src:'../'+v.image+'.jpg'}))
    :[{label:'Washed Charcoal',cents:d.cents,src:'../'+p.images[0]+'.'+p.imageFormat}];
 const el=(tag,text,cl)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cl)n.className=cl;return n;};
 function route({sku,all,cartView}={}){const url=new URL(location.href);url.searchParams.delete('product');url.searchParams.delete('view');url.searchParams.delete('shipping');url.hash='';
  if(sku)url.searchParams.set('product',sku);if(all||cartView)url.searchParams.set('view',cartView?'cart':'all');return url.pathname+url.search;}
 function link(text,options={}){const a=el('a',text);a.href=route(options);a.dataset.retailLink='';return a;}
 function actionUrl(raw){try{const u=new URL(raw);return u.origin==='https://buy.stripe.com'&&!u.username&&!u.password&&!u.search&&!u.hash&&/^\/[A-Za-z0-9]+$/.test(u.pathname)&&!u.pathname.toLowerCase().startsWith('/test')?u.href:'';}catch{return '';}}
 const storage='cultivated-stock-cart-v1', sizes=['S','M','L','XL','2XL'];
 const entries=(raw)=>Array.isArray(raw)?raw.slice(0,24).filter((x,i,a)=>x&&typeof x.sku==='string'&&Number.isInteger(x.opt)&&bySku.has(x.sku)&&optionList(bySku.get(x.sku),products[x.sku])[x.opt]&&(x.size==null||sizes.includes(x.size))&&a.findIndex(y=>y?.sku===x.sku&&y?.opt===x.opt&&y?.size===x.size)===i):[];
 let cart=[], previous=[];try{previous=JSON.parse(localStorage.getItem(storage));cart=entries(previous);}catch{}
 const validHost=()=>location.protocol==='https:'&&['cultivatedco.ca','www.cultivatedco.ca'].includes(location.hostname);
 const releaseCache=new Map();
 const teeEndpoints={'cultivated-tis-the-season-tee':'merch-holiday-tee','high-altitude':'merch-high-altitude'};
 const releaseOrigin='https://bashsystems.net/api/';
 const nap=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 async function readRelease(endpoint){
  const now=Date.now(), cached=releaseCache.get(endpoint);
  if(cached&&now<cached.expires)return cached.pending;
  const record={expires:now+64000};
  record.pending=(async()=>{
   for(let attempt=0;attempt<2;attempt++){
    const ac=new AbortController();
    const timer=setTimeout(()=>ac.abort(),30000);
    try{
     const r=await fetch(releaseOrigin+endpoint+(attempt?'?retry='+Date.now():''),{credentials:'omit',cache:'no-store',signal:ac.signal});
     if(!r.ok)throw new Error('HTTP '+r.status);
     const json=await r.json();
     if(typeof json?.open!=='boolean')throw new Error('Unexpected release data');
     record.expires=Date.now()+15000;
     return json;
    }catch{if(attempt===0)await nap(250);}
    finally{clearTimeout(timer);}
   }
   releaseCache.delete(endpoint);
   return undefined;
  })();
  releaseCache.set(endpoint,record);return record.pending;
 }
 async function checkout(d,x){
  if(!validHost())return {url:'',temporary:false};
  if(d.hostedCheckout)return {url:actionUrl(d.hostedCheckout),temporary:false};
  const graphic=x.checkoutDesign,tee=teeEndpoints[d.sku];
  const release=await readRelease(graphic?'merch-graphic-totes':tee||'merch-release');
  if(!release)return {url:'',temporary:true};
  if(release.open!==true)return {url:'',temporary:false};
  const item=graphic?release.items?.[graphic]:tee?release:release.items?.[d.sku];
  const scopeOK=graphic||tee&&item?.sku===d.sku||!tee&&release.scope==='cultivated-tote';
  const url=scopeOK&&item?.cents===x.cents&&item.currency==='cad'&&item.fulfillment==='pickup'?actionUrl(item.checkout):'';
  return {url,temporary:false};
 }
 function availability(node,result,retry){
  node.replaceChildren();
  if(!result.url){
   node.textContent=result.temporary?'Couldn’t check availability. ':'Pre-order unavailable';
   if(result.temporary){
    const b=el('button','Try again','retail-retry');b.type='button';b.onclick=retry;node.append(b);
   }
  }
  node.hidden=!!result.url;
 }
 function syncCart(){
  try{const pending=Array.isArray(previous)?previous.filter(x=>snowman.some(d=>d.sku===x?.sku)&&!bySku.has(x.sku)):[];localStorage.setItem(storage,JSON.stringify([...cart,...pending]));}catch{}
  const cartTarget=nav.querySelector('[data-retail-cart]');
  cartTarget.href=route({cartView:true});cartTarget.dataset.retailLink='';cartTarget.setAttribute('aria-label','Cart, '+cart.length+' items');
  cartTarget.querySelector('[data-count]').textContent=cart.length;
  mini.hidden=!cart.length||page.dataset.retailRoute==='cart';
  if(mini.hidden)return;
  const subtotal=cart.reduce((sum,x)=>sum+optionList(bySku.get(x.sku),products[x.sku])[x.opt].cents,0);
  mini.replaceChildren(el('div',cart.length+(cart.length===1?' item':' items')+' in cart','retail-mini-count'),el('div','subtotal '+currency.format(subtotal/100),'retail-mini-subtotal'));
  const view=link('view/edit cart',{cartView:true}),pay=link('checkout now',{cartView:true});view.className='retail-mini-edit';pay.className='retail-mini-pay';
  mini.append(view,pay);
 }
 function savedCart(){
  const h=el('h1','Order Summary');
  const body=el('div','','retail-basket');
  body.append(h);
  if(!cart.length){body.append(el('p','Your cart is empty.'),link('keep shopping'));panel.replaceChildren(body);return h;}
  body.append(el('p','For free pickup, each item checks out separately. Confirm your options in checkout.','retail-help'));
  let subtotal=0;
  let active=true;cleanup=()=>{active=false;};
  for(const entry of cart){
   const d=bySku.get(entry.sku),p=products[entry.sku],x=optionList(d,p)[entry.opt];
   const row=el('article','','retail-cart-row');
   const image=el('img');image.src=x.src;image.alt=p.name+' · '+x.label;subtotal+=x.cents;
   const title=link(p.name,{sku:d.sku}),info=el('div');info.append(title,...(entry.size?[el('p','Size: '+entry.size,'retail-line-detail')]:[]),el('p',(d.sku==='cultivated-tote'?'Design: ':'Colour: ')+x.label,'retail-line-detail'));
   const tools=el('div','','retail-line-actions'),pay=el('a','checkout now','retail-order'),status=el('span','Checking availability…','retail-help');
   const remove=el('button','Remove','retail-remove');remove.type='button';remove.setAttribute('aria-label','Remove '+p.name+' '+x.label);
   remove.onclick=()=>{cart=cart.filter(y=>y!==entry);show(false);(panel.querySelector('.retail-remove')||panel.querySelector('h1'))?.focus();};
   tools.append(el('strong',currency.format(x.cents/100)+' CAD','retail-line-price'),pay,status,remove);pay.hidden=true;row.append(image,info,tools);body.append(row);
   async function hydrate(){
    status.hidden=false;status.textContent='Checking availability…';pay.hidden=true;pay.removeAttribute('href');
    const result=await checkout(d,x);if(!active)return;
    if(result.url){pay.hidden=false;pay.href=result.url;}
    availability(status,result,hydrate);
   }
   hydrate();
  }
  const totals=el('div','','retail-summary-total');totals.append(el('span','Merchandise subtotal'),el('strong',currency.format(subtotal/100)+' CAD'));
  const shipping=el('div');
  const items=cart.map(entry=>{const d=bySku.get(entry.sku), option=optionList(d,products[entry.sku])[entry.opt];return {sku:d.sku,option:option.label,size:entry.size||null,quantity:1};});
  body.append(totals,shipping,link('keep shopping'));panel.replaceChildren(body);h.tabIndex=-1;
  mountLiveShipping(shipping,items,subtotal,()=>active);
  return h;
 }
 function mountLiveShipping(container,items,subtotal,active){
  const endpoint='https://bashsystems.net/api/cultivated-shipping';
  if(!validHost()||items.some(x=>x.sku!=='cultivated-tote'&&!x.size))return;
  (async()=>{
   try {
    const res=await fetch(endpoint,{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(4500)});
    if(!res.ok||!active())return;
    const config=await res.json();
    if(!config.shipping||!active())return;
    if(!Array.isArray(config.skus)||!Number.isInteger(config.maxItems))return;
    if(items.some(x=>!config.skus.includes(x.sku))||items.length>config.maxItems){
     container.append(el('p',items.length>config.maxItems?'This cart is too large for flat-rate shipping. Free pickup is available.':'This cart includes a pickup-only item. For Ontario shipping, remove that item and check it out separately.','retail-help'));
     return;
    }
   } catch { return; }
   const fee=subtotal>35000?0:3000;
   const block=el('details','','retail-shipping'), summary=el('summary',fee?'Ship to Ontario · CA$30':'Ship to Ontario · Free');
   const form=el('form'), fields={};
   const guidance=el('p','Tracked shipping within Ontario. Free on merchandise subtotals over CA$350. Orders are made to order; delivery time does not include production.','retail-help');
   form.append(guidance);
   for(const [name,label,max,autocomplete] of [['recipient','Recipient name',120,'shipping name'],['line1','Street address',160,'shipping address-line1'],['line2','Apartment or unit (optional)',100,'shipping address-line2'],['city','City',100,'shipping address-level2'],['postalCode','Ontario postal code',7,'shipping postal-code']]){
    const field=el('input'), wrap=el('label',label);
    field.required=name!=='line2';field.maxLength=max;field.autocomplete=autocomplete;field.name=name;
    if(name==='postalCode')field.autocapitalize='characters';
    fields[name]=field;wrap.append(field);form.append(wrap);
   }
   const total=el('p','Total with shipping: '+currency.format((subtotal+fee)/100)+' CAD');
   const submit=el('button','Continue to secure checkout','retail-order'), msg=el('p','','retail-help');
   submit.type='submit';msg.setAttribute('role','status');
   form.append(total,submit,msg);block.append(summary,form);container.append(block);
   form.onsubmit=async e=>{
    e.preventDefault();submit.disabled=true;msg.textContent='Opening checkout…';
    try{
     const address=Object.fromEntries(Object.entries(fields).map(([key,input])=>[key,input.value]));
     const response=await fetch(endpoint,{method:'POST',credentials:'omit',headers:{'content-type':'application/json'},body:JSON.stringify({items,fulfillment:'ship',shippingAddress:{...address,province:'ON',country:'CA'}}),signal:AbortSignal.timeout(18000)});
     const payload=await response.json();
     if(!active())return;
     if(!response.ok){msg.textContent=payload.message||'Shipping checkout is unavailable. Your cart is still here.';return;}
     const next=new URL(payload.url);
     if(next.origin!=='https://checkout.stripe.com'||!/^\/[cg]\/pay\/cs_live_[A-Za-z0-9_]+$/.test(next.pathname))throw new Error('Unexpected checkout');
     location.assign(next.href);
    }catch{msg.textContent='Shipping checkout did not open. Your cart is still here.';}
    finally{if(active())submit.disabled=false;}
   };
  })();
 }

 let cleanup=()=>{};
 function detail(item){
  let selected=0, serial=0;const p=products[item.sku],opts=optionList(item,p);
  const i=launch.indexOf(item);
  const next=[...launch.slice(i+1),...launch.slice(0,i)].find(d=>d.sku!=='cultivated-tote');
  const row=el('div','','retail-product');const media=el('div','','retail-hero'),hero=el('img');hero.dataset.fashionImage='';media.append(hero);
  const details=el('div','','retail-product-info'), h=el('h1',p.name);h.tabIndex=-1;
  const choice=el('p','','retail-option');choice.dataset.fashionOption='';choice.setAttribute('aria-live','polite');
  const description=el('p',p.description.replace(/\s*Free local pickup\.$/i,''),'retail-description');
  const thumbs=el('div','','retail-thumbs');thumbs.setAttribute('role','group');thumbs.setAttribute('aria-label',item.sku==='cultivated-tote'?'Tote designs':'Colours');thumbs.hidden=opts.length<2;
  const buttons=opts.map((o,i)=>{const b=el('button','','retail-thumb');b.type='button';b.setAttribute('aria-label',o.label);b.title=o.label;
    const im=el('img');im.src=o.src;im.alt='';b.append(im);b.addEventListener('click',()=>select(i));thumbs.append(b);return b;});
  const price=el('p','','retail-price');price.dataset.fashionPrice='';
  const sized=item.sku!=='cultivated-tote';
  const size=sized?el('select','','retail-size'):null;
  if(size){
   size.setAttribute('aria-label','Size');size.required=true;
   const placeholder=el('option','Select Size');placeholder.value='';size.append(placeholder);
   for(const n of sizes)size.append(el('option',n));
  }
  const pay=el('button','add to cart','retail-order');pay.dataset.fashionCheckout='';pay.type='button';pay.disabled=true;
  const remove=el('button','remove','retail-remove-selected');remove.type='button';remove.hidden=true;
  const chosen=()=>cart.find(x=>x.sku===item.sku&&x.opt===selected&&x.size===(size?.value||undefined));
  let available=false;
  function updateAction(){const exists=!!chosen();pay.textContent=exists?'✓ in cart':'add to cart';pay.disabled=!available||exists;remove.hidden=!exists;}
  size?.addEventListener('change',updateAction);
  pay.onclick=()=>{if(pay.disabled)return;if(size&&!size.reportValidity())return;if(cart.length>=24){page.querySelector('[data-retail-announcement]').textContent='Your cart is full.';return;}cart.push({sku:item.sku,opt:selected,size:size?.value||undefined});syncCart();updateAction();remove.focus();page.querySelector('[data-retail-announcement]').textContent=p.name+' added to cart.';};
  remove.onclick=()=>{const entry=chosen();if(!entry)return;cart=cart.filter(x=>x!==entry);syncCart();updateAction();pay.focus();page.querySelector('[data-retail-announcement]').textContent=p.name+' removed from cart.';};
  const message=el('p','','retail-status');message.dataset.fashionMessage='';message.setAttribute('role','status');
  const foot=el('p',[item.choice,'Free local pickup.'].filter(Boolean).join(' '),'retail-help');
  const payment=el('div','','retail-payment'),actions=el('div','','retail-buy-actions');
  const nextLink=link(next.sku==='cultivated-tote'?'next tote ›':'next tee ›',{sku:next.sku});
  nextLink.className='retail-next';
  const keep=link('keep shopping');keep.className='retail-keep';
  const meta=el('div','','retail-selection-meta');meta.append(choice,price);
  actions.append(pay,remove);if(size)payment.append(size);payment.append(actions);
  const more=el('div','','retail-product-more');more.append(keep,nextLink);
  details.append(h,payment,meta,thumbs,description,message,foot,more);row.append(media,details);panel.replaceChildren(row);
  async function select(i){
   selected=i;const x=opts[i],token=++serial;
   hero.src=x.src;hero.alt=p.name+' · '+x.label;choice.textContent=x.label;price.textContent=currency.format(x.cents/100)+' CAD';
   buttons.forEach((b,n)=>b.setAttribute('aria-pressed',String(n===i)));
   message.hidden=false;message.textContent='Checking pre-order availability…';available=false;updateAction();
   const result=await checkout(item,x);if(token!==serial)return;
   available=!!result.url;updateAction();
   availability(message,result,()=>select(i));
  }
  cleanup=()=>{serial++;};
  select(0);
  return h;
 }
 function visualIndex(){
  const h=el('h1','All Products','sr-only');h.tabIndex=-1;
  const strip=el('div','','retail-strip');strip.tabIndex=0;strip.setAttribute('role','region');strip.setAttribute('aria-label','Product designs');
  let idle;strip.addEventListener('scroll',()=>{strip.dataset.scrolling='';clearTimeout(idle);idle=setTimeout(()=>delete strip.dataset.scrolling,550);},{passive:true});
  const items=[...launch,...grid.querySelectorAll('.cultivated-teaser')];
  for(const item of items){
   const future=item instanceof HTMLElement;
   const original=future?item:grid.querySelector('#'+item.card);
   const article=el('article');article.dataset.row=original.id;
   const name=future?original.querySelector('h3').textContent:products[item.sku].name;
   const display=el('div','','retail-strip-image');
   if(!future&&item.sku==='cultivated-tote'){
    for(const o of optionList(item,products[item.sku])){
     const col=el('span','','retail-tote-art'), img=el('img');img.src=o.src;img.alt=o.label;img.loading='lazy';
     img.style.setProperty('--print-y','70.2%');col.append(img);display.append(col);
    }
    display.classList.add('retail-tote-strip');
   }else{const image=original.querySelector('.product-media img').cloneNode(false);image.loading='lazy';image.alt='';display.append(image);}
   if(future){article.setAttribute('aria-label',name+' · Coming soon');article.append(display);}
   else{const a=link('',{sku:item.sku});a.setAttribute('aria-label',name);a.append(display);article.append(a);}
   strip.append(article);
  }
  index.replaceChildren(h,strip);return h;
 }
 nav.querySelector('[data-retail-home]').href=route();nav.querySelector('[data-retail-home]').dataset.retailLink='';
 nav.querySelector('[data-retail-shop]').href=route();nav.querySelector('[data-retail-shop]').dataset.retailLink='';
 nav.querySelector('[data-retail-all]').href=route({all:true});nav.querySelector('[data-retail-all]').dataset.retailLink='';
 for(const item of launch){
  const card=grid.querySelector('#'+item.card);
  if(item.sku==='cultivated-tote')card.querySelector('.product-media img').src=optionList(item,products[item.sku])[0].src;
  const media=card.querySelector('.media-trigger'), title=card.querySelector('.detail-trigger');
  if(media){const a=link('',{sku:item.sku});a.className='retail-media-link';a.setAttribute('aria-label','View '+products[item.sku].name);media.replaceWith(a);}
  if(title){const a=link(products[item.sku].name,{sku:item.sku});a.className='retail-product-link';title.replaceWith(a);}
 }
 const foot=page.querySelector('.retail-foot-nav');foot.hidden=false;
 for(const [sel,options] of [['[data-foot-shop]',{}],['[data-foot-all]',{all:true}]]){
  const a=foot.querySelector(sel);a.href=route(options);a.dataset.retailLink='';
 }
 const title= document.title;
 const orderStatus=el('p','','retail-help');
 orderStatus.setAttribute('role','status');
 orderStatus.hidden=true;
 nav.after(orderStatus);
 function show(focus){
  cleanup();cleanup=()=>{};const q=new URL(location.href).searchParams;
  const returned=q.get('shipping');
  orderStatus.hidden=returned!=='complete'&&returned!=='cancelled';
  orderStatus.textContent=returned==='complete'?'Back from Stripe. Check your payment confirmation before placing another order.':returned==='cancelled'?'Checkout was canceled. Your cart is still here.':'';
  const item=bySku.get(q.get('product')),all=!item&&q.get('view')==='all',cartView=!item&&q.get('view')==='cart';
  grid.hidden=!!item||all||cartView;panel.hidden=!item&&!cartView;index.hidden=!all;nav.hidden=false;
  page.dataset.retailRoute=item?'product':all?'all':cartView?'cart':'shop';
  for(const a of nav.querySelectorAll('a'))a.removeAttribute('aria-current');
  if(!item&&!cartView)nav.querySelector(all?'[data-retail-all]':'[data-retail-shop]').setAttribute('aria-current','page');
  const h=item?detail(item):all?visualIndex():cartView?savedCart():grid.querySelector('h1');syncCart();
  document.title=item?products[item.sku].name+' | Cultivated Shop':all?'All Products | Cultivated Shop':cartView?'Your Cart | Cultivated Shop':title;
  if(focus){window.scrollTo(0,0);if(h){h.tabIndex=-1;h.focus({preventScroll:true});}}
 }
 document.addEventListener('click',e=>{const a=e.target.closest?.('[data-retail-link]');if(!a||e.defaultPrevented||e.button!==0||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
  e.preventDefault();history.pushState({},'',a.href);show(true);
 });
 window.addEventListener('popstate',()=>show(true));show(false);
 async function loadSnowman(){
  if(!validHost())return;
  const links=snowman.map(d=>actionUrl(d.hostedCheckout));
  if(links.some(x=>!x)||new Set(links).size!==2)return;
  const cards=snowman.map(d=>grid.querySelector('#'+d.card));
  const liveGrid=grid.querySelector('.grid:not(.cultivated-teaser-grid)');
  if(!liveGrid||cards.some(c=>!c?.querySelector('.product-media img')||!c?.querySelector('.caption h3')||!c?.querySelector('.product-meta')))return;
  const opts=snowman.flatMap(snowmanOptions);
  const ready=await Promise.all(opts.map(o=>new Promise(resolve=>{
   const im=new Image();im.onload=()=>resolve(true);im.onerror=()=>resolve(false);im.src=o.src;
  })));
  if(ready.some(x=>!x))return;
  snowman.forEach((d,i)=>{
   const card=cards[i];products[d.sku]={name:d.name,description:"Holiday '26 graphic tee."};
   bySku.set(d.sku,d);launch.push(d);
   const im=card.querySelector('img');im.src=opts[i*2].src;im.alt=d.name+' in Black';
   const a=link('',{sku:d.sku});a.className='retail-media-link';a.setAttribute('aria-label','View '+d.name);im.before(a);
   const title=card.querySelector('.caption h3');const h=el('h2');const t=link(d.name,{sku:d.sku});t.className='retail-product-link';h.append(t);title.replaceWith(h);
   const m=card.querySelector('.product-meta');m.replaceChildren(el('span',currency.format(d.cents/100)+' CAD'),el('small','pre-order'));
   card.classList.remove('cultivated-teaser');liveGrid.append(card);
  });
  cart=entries([...cart,...(Array.isArray(previous)?previous.filter(x=>snowman.some(d=>d.sku===x?.sku)):[])]);
  previous=[];show(false);
 }
 loadSnowman();
 if(validHost()&&page.dataset.retailRoute==='shop'){
  for(const endpoint of [...Object.values(teeEndpoints),'merch-release','merch-graphic-totes'])readRelease(endpoint);
 }
})();
