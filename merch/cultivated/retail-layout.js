(() => {
 'use strict';
 const page=document.querySelector('.cultivated-collection');
 const grid=page?.querySelector('[data-standard-grid]'), panel=page?.querySelector('[data-immersive-product]'), index=page?.querySelector('[data-immersive-index]');
 const nav=page?.querySelector('.retail-nav'), mini=page?.querySelector('.retail-mini'), products=window.merchCollection?.products;
 if(!grid||!panel||!index||!nav||!products)return;
 const pilot=window.cultivatedIndexPilot, combined=window.cultivatedCombined, cardImages=window.cultivatedCardImages;
 const setCardImage=(image,src,sizes)=>{if(!cardImages?.set(image,src,sizes))image.src=src;};
 let combinedMounted=false, combinedReadiness="pending";
 const pilotPage=()=>pilot?.skuAt(location.pathname);
 const cartTrigger=nav.querySelector('[data-retail-cart]');
 const cartHome=document.createComment('cart control home');cartTrigger.before(cartHome);
 const shopStage=document.createElement('div');shopStage.className='retail-shop-stage';
 const navHome=document.createComment('store navigation home');
 const catalogHomes=new Map([[grid,document.createComment('All Products content home')],[index,document.createComment('Shop grid home')]]);
 nav.before(navHome);
 for(const [target,marker] of catalogHomes)target.before(marker);
 let stageContent=null;
 function mountShopStage(target){
  if(target===stageContent)return;
  if(stageContent)catalogHomes.get(stageContent).after(stageContent);
  if(target){catalogHomes.get(target).after(shopStage);shopStage.append(nav,target);}
  else{navHome.after(nav);shopStage.remove();}
  stageContent=target;
 }
 const mobileCart=matchMedia('(max-width:740px)');
 let mobileCartReturn=null;
 const launch=[
  {sku:'cultivated-uzi-jt-t-shirt',card:'photo-tee',graphic:'5 × 6.24',cents:8500,photoDrop:true,choice:'Made to order.'},
  {sku:'cultivated-uzi-jt-crewneck',card:'photo-crewneck',graphic:'5 × 6.24',cents:10500,photoDrop:true,choice:'Made to order.'},
  {sku:'cultivated-uzi-jt-hoodie',card:'photo-hoodie',graphic:'5 × 6.24',cents:12500,photoDrop:true,choice:'Made to order.'},
  {sku:'cultivated-wordmark-t-shirt',card:'basics-wordmark-t-shirt',cents:pilot?.facts('cultivated-wordmark-t-shirt',products['cultivated-wordmark-t-shirt']).options[0].cents??8500,basics:true,frontMark:'CULTIVATED® wordmark'},
  {sku:'cultivated-wordmark-sweater',card:'basics-wordmark-sweater',cents:10500,basics:true,frontMark:'CULTIVATED® wordmark'},
  {sku:'cultivated-wordmark-hooded-sweater',card:'basics-wordmark-hooded-sweater',cents:12500,basics:true,frontMark:'CULTIVATED® wordmark'},
  {sku:'cultivated-3c-logo-t-shirt',card:'basics-3c-logo-t-shirt',cents:8500,basics:true,frontMark:'3C logo'},
  {sku:'cultivated-3c-logo-hooded-sweater',card:'basics-3c-logo-hooded-sweater',cents:12500,basics:true,frontMark:'3C logo'},
  {sku:'cultivated-tis-the-season-tee',card:'tis-the-season',printArea:'12 × 14',cents:6969,choice:'Made to order.'},
  {sku:'cultivated-tote',card:'cultivated-tote',cents:3500,choice:''},
  {sku:'high-altitude',card:'high-altitude',graphic:'12 × 10.9',cents:8000,choice:'Made to order.'}
 ];
 launch.unshift(...(window.cultivatedQ1||[]));
 const bySku=new Map(launch.map(x=>[x.sku,x]));
 const retiredSnowman={sku:'cultivated-snowman-tee',name:'CULTIVATED® Do You Wanna Build A Snowman? T-Shirt',cents:8000};
 const snowman=[
  {sku:'cultivated-snowman-tee-alt',card:'snowman-original',name:'CULTIVATED® Do You Wanna Build A Snowman? T-Shirt Alt',graphic:'11.2 × 8.7',catalogWave:true}
 ].map(x=>({...x,cents:8000,choice:'Made to order.'}));
 const snowmanOptions=d=>['Black','White'].map(label=>({label,cents:d.cents,src:'wave-2/'+d.sku+'-'+label.toLowerCase()+'-approved.webp?v='+'snowman-locked-ab-1'}));
 // Published holiday tees use the regular catalog and cart.
 const dec06=[
  {sku:'cultivated-on-ice-tee',card:'ice-skater',name:'CULTIVATED® On Ice T-Shirt',graphic:'11.2 × 5.7',catalogWave:true},
  {sku:'cultivated-snow-globe-tee',card:'snow-globe',name:'CULTIVATED® Snow Globe T-Shirt',graphic:'9.4 × 10.2',catalogWave:true}
 ].map(x=>({...x,cents:8000,choice:'Confirm size and colour at checkout.'}));
 const dec08=[
  {sku:'cultivated-santa-shush-tee',card:'santa-shush-card',name:'CULTIVATED® Santa Shush T-Shirt',graphic:'9.8 × 14.0',catalogWave:true},
  {sku:'cultivated-dear-santa-letter-tee',card:'dear-santa-letter',name:'CULTIVATED® Dear Santa Letter T-Shirt',graphic:'10.2 × 14.0',catalogWave:true}
 ].map(x=>({...x,cents:8000,choice:'Confirm size and colour at checkout.'}));
 const wholeCurrency=new Intl.NumberFormat('en-CA',{style:'currency',currency:'CAD',minimumFractionDigits:0,maximumFractionDigits:0});
 const fractionalCurrency=new Intl.NumberFormat('en-CA',{style:'currency',currency:'CAD',minimumFractionDigits:2,maximumFractionDigits:2});
 const formatCents=cents=>(cents%100===0?wholeCurrency:fractionalCurrency).format(cents/100);
 const canadianRegions='AB BC MB NB NL NS NT NU ON PE QC SK YT'.split(' ');
 const hasCarrierMarket=cfg=>cfg?.carrierRates===true&&Array.isArray(cfg.carrierCountries)&&cfg.carrierCountries.some(m=>{
  if(m==='US')return true;
  if(m==='GB')return Number.isSafeInteger(cfg.marketMinSubtotalCents?.GB)&&cfg.marketMinSubtotalCents.GB>0;
  const excluded=cfg.carrierExcludedRegions?.CA;
  return m==='CA'&&Array.isArray(excluded)&&excluded.every(r=>canadianRegions.includes(r))&&canadianRegions.some(r=>r!=='ON'&&!excluded.includes(r)&&(r!=='QC'||cfg.carrierQuebecEnabled===true));
 });
 const carrierItemEligible=(cfg,sku)=>cfg?.shipping===true&&hasCarrierMarket(cfg)&&Number.isSafeInteger(cfg.carrierMaxItems)&&cfg.carrierMaxItems>0&&Array.isArray(cfg.carrierSkus)&&cfg.carrierSkus.includes(sku);
 // Exact server-approved variant/quantity combinations, never extrapolate weights or sizes.
 const measuredCartKey=rows=>{
  if(!Array.isArray(rows)||!rows.length||rows.length>20)return null;
  let count=0;const variants=new Map();
  for(const x of rows){
   if(typeof x?.sku!=='string'||!x.sku||typeof x.option!=='string'||!x.option||!(typeof x.size==='string'&&x.size||x.size===null)||!Number.isSafeInteger(x.quantity)||x.quantity<1||x.quantity>20)return null;
   const key=JSON.stringify([x.sku,x.option,x.size]);count+=x.quantity;variants.set(key,(variants.get(key)||0)+x.quantity);
  }
  return count>=2&&count<=20?JSON.stringify([...variants].sort(([a],[b])=>a<b?-1:a>b?1:0)):null;
 };
 const measuredCartMatches=(rows,lists,sticky=false)=>{
  if(lists===undefined)return false;
  if(!Array.isArray(lists)||lists.length>100)return sticky;
  const keys=lists.map(measuredCartKey);if(keys.includes(null)||new Set(keys).size!==keys.length)return sticky;
  const key=measuredCartKey(rows);return key!==null&&keys.includes(key);
 };
 const regularOptions=(d,p)=>d.q1?d.options:d.basics?p.basicsOptions.map(v=>({label:v.label,cents:d.cents,src:v.asset})):d.photoDrop?[{label:'Black',cents:d.cents,src:'../'+p.images[0]+'.'+p.imageFormat}]:d.catalogWave?snowmanOptions(d):p.designVariants
   ?p.designVariants.map(v=>({...v,src:'tote-images/'+(v.checkoutDesign||'plain')+'.webp'+'?v=3'}))
   :p.colorMockups
    ?p.colorMockups.filter(v=>v.orderable===true).map(v=>({...v,cents:d.cents,src:'../'+v.image+'.'+(v.extension||'jpg')}))
    :[{label:'Washed Charcoal',cents:d.cents,src:'../'+p.images[0]+'.'+p.imageFormat}];
 const flashStart=Date.parse('2026-12-29T05:12:00Z'),flashEnd=flashStart+45*3600000;
 const flashActive=()=>Date.now()>=flashStart&&Date.now()<flashEnd;
 const promotion=window.cultivatedSalePromotion;
 const christmasStart=promotion?.startsAt??Date.parse('2027-01-01T16:13:07Z');
 const christmasSkus=new Set(["cultivated-tis-the-season-tee","high-altitude","cultivated-snowman-tee","cultivated-snowman-tee-alt","cultivated-on-ice-tee","cultivated-snow-globe-tee","cultivated-santa-shush-tee","cultivated-dear-santa-letter-tee"]);
 const christmasActive=()=>Date.now()>=christmasStart;
 const christmasReady=cfg=>promotion?.ready(cfg)===true;
 let saleConfig=null,saleEligibleSkus=new Set(),promoResolved=false,promoExpiry,refreshRoutePromotion=()=>{};
 const checkoutPricingReady=(cfg,rows)=>!christmasActive()||!rows.some(row=>christmasSkus.has(row.sku))||christmasReady(cfg)&&christmasReady(saleConfig);
 const saleCents=(sku,cents)=>christmasActive()?(christmasReady(saleConfig)&&christmasSkus.has(sku)?Math.round(cents*55/100):cents):flashActive()?Math.round(cents*3/4):cents;
 const optionList=(d,p)=>regularOptions(d,p).map(o=>({...o,src:new URL(o.src,new URL('/merch/cultivated/',location.origin)).href,regularCents:o.cents,cents:saleCents(d.sku,o.cents)}));
 const el=(tag,text,cl)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cl)n.className=cl;return n;};
 function keepTeeTogether(node){
  const parts=node.textContent.split(/(T-Shirt)/g);
  if(parts.length>1)node.replaceChildren(...parts.map((part,i)=>i%2?el('span',part,'retail-unbroken'):document.createTextNode(part)));
  return node;
 }
 // Supplier references: Canada Sportswear Urban S05280, Foundry L00585,
 // Forge L00580, Horizon S05670, and Ecorite B9510. Only mapped storefront SKUs.
 const urban='Heavyweight · 280 GSM · 100% cotton jersey';
 const fleece='Heavyweight · 440 GSM · 70% cotton, 30% polyester fleece';
 const fabricBySku=new Map([
  ...(window.cultivatedQ1||[]).map(d=>[d.sku,urban]),
  ['cultivated-uzi-jt-t-shirt',urban],
  ['cultivated-uzi-jt-crewneck',fleece],
  ['cultivated-uzi-jt-hoodie',fleece],
  ['cultivated-wordmark-t-shirt',urban],
 ['cultivated-q1-cultivated-mirror-heart',urban],
 ['community-white-tee',urban],
 ['community-black-hoodie',fleece],
  ['cultivated-3c-logo-t-shirt',urban],
  ['cultivated-wordmark-hooded-sweater',fleece],
  ['cultivated-3c-logo-hooded-sweater',fleece],
  ['cultivated-tote','310 GSM (11 oz) · 100% natural cotton canvas'],
  ['cultivated-tis-the-season-tee',urban],
  ['cultivated-snowman-tee',urban],
  ['cultivated-snowman-tee-alt',urban],
  ['cultivated-on-ice-tee',urban],
  ['cultivated-snow-globe-tee',urban],
  ['cultivated-santa-shush-tee',urban],
  ['cultivated-dear-santa-letter-tee',urban],
  ['high-altitude','240 GSM · 100% cotton jersey · vintage wash']
 ]);
 // Garment measurements are in inches, not body or packed parcel dimensions.
 const chartSizes=['XS','S','M','L','XL','2XL','3XL','4XL'];
 const charts={
  S05280:{model:'Urban heavyweight drop-shoulder cotton T-shirt',rows:[
   [40,43,46,49,52,56,59,62],[27.75,28.5,29.25,30,30.75,31.5,32.25,33],[19.75,20.5,21.25,22,22.75,23.5,24.25,25]]},
  L00585:{model:'Foundry heavyweight crewneck sweatshirt',rows:[
   [42,45,49,53,57,61,65,68],[27.25,28.5,29.75,31,32,33.25,34.5,35.5],[35,36,37,38,39,40,41,42]]},
  L00580:{model:'Forge heavyweight pullover hoodie',rows:[
   [42,45,49,53,57,61,65,68],[26.25,27.5,28.75,30,31,32.25,33.5,34.5],[35,36,37,38,39,40,41,42]]},
  S05670:{model:'Horizon vintage-wash cotton crewneck T-shirt',rows:[
   [34,38,42,45,49,54,58,62],[27.5,28.5,29.5,30.5,32,32.5,33.5,34.5],[15.5,16.5,17.5,18.5,19.5,20.5,21.5,22.5]]}
 };
 function garmentSpecs(item){
  const sku=item.sku, fabric=fabricBySku.get(sku);
  if(!fabric)return null;
  const code=fabric===urban?'S05280':sku==='cultivated-uzi-jt-crewneck'?'L00585':fabric===fleece?'L00580':sku==='high-altitude'?'S05670':sku==='cultivated-tote'?'B9510':null;
  if(!code)return null;
  const block=el('details','','retail-size-guide');
  const summary=el('summary',code==='B9510'?'Bag dimensions':'Size chart');
  block.addEventListener('keydown',event=>{
   if(event.key!=='Escape'||event.defaultPrevented||!block.open||!block.contains(document.activeElement))return;
   event.preventDefault();event.stopPropagation();
   block.open=false;summary.focus({preventScroll:true});
  });
  block.append(summary);
  if(code==='B9510'){
   block.append(el('p','18″ wide × 16″ high × 6″ deep, excluding handles. Handles are 26″ long.'));
  }else{
   const chart=charts[code];
   const table=el('table','','retail-size-table'), caption=el('caption','Garment measurements in inches');
   const head=el('thead'), heading=el('tr'), body=el('tbody');
   for(const label of ['Size','Chest','Back length','Sleeve']){
    const th=el('th',label);th.scope='col';heading.append(th);
   }
   head.append(heading);table.append(caption,head,body);
   for(const size of sizesFor(sku)){
    const i=chartSizes.indexOf(size);if(i<0)continue;
    const row=el('tr'), th=el('th',size);th.scope='row';row.append(th);
    for(const measure of chart.rows)row.append(el('td',String(measure[i])));
    body.append(row);
   }
   block.append(table,el('p','Chest is measured around the garment. Back length runs from the high shoulder point to the back hem; sleeve length starts at the centre back neck and runs over the shoulder.'));
  }
  if(typeof globalThis.HTMLDialogElement?.prototype?.showModal==='function'){
   const widget=el('div','','retail-size-guide');
   const trigger=el('button',summary.textContent,'retail-size-chart-trigger');trigger.type='button';
   trigger.setAttribute('aria-haspopup','dialog');trigger.setAttribute('aria-controls','cultivated-size-chart');
   const dialog=el('dialog','','retail-size-dialog');dialog.id='cultivated-size-chart';
   dialog.setAttribute('aria-labelledby','cultivated-size-chart-title');
   const heading=el('h2',summary.textContent);heading.id='cultivated-size-chart-title';
   const close=el('button','Close','retail-size-chart-close');close.type='button';
   const top=el('header','','retail-size-dialog-title');top.append(heading,close);
   dialog.append(top,...Array.from(block.children).slice(1));
   trigger.onclick=()=>{if(!dialog.open){dialog.showModal();close.focus({preventScroll:true});}};
   close.onclick=()=>dialog.close();
   dialog.addEventListener('close',()=>{if(trigger.isConnected)trigger.focus({preventScroll:true});});
   widget.append(trigger,dialog);return widget;
  }
  return block;
 }
 const priceLabel=cents=>formatCents(cents)+' CAD';
 const priceLabelNodes=(regular,sale,prefix='')=>regular!==sale
   ?[el('del',prefix+priceLabel(regular)),document.createTextNode(' '),el('strong',priceLabel(sale))]
   :[document.createTextNode(prefix+priceLabel(regular))];
 // Source charts: /media/sellsheet/canada-sportswear/{style}-Size-Chart.pdf on blanks.ca.
 // Tote: Ecorite 2024 Showcase, style B9510. Product copy uses the approved catalog, not supplier copy.
 const productDescription=(item,colour)=>{
  const fabric=fabricBySku.get(item.sku);
  const indexed=pilot?.facts(item.sku,products[item.sku],colour); if(indexed)return indexed.description;
  const material=fabric===urban?'280 GSM heavyweight 100% cotton jersey.':fabric===fleece?'440 GSM fleece in 70% cotton, 30% polyester.':item.sku==='high-altitude'?'240 GSM vintage-wash 100% cotton jersey.':'';
  const dimensions=(item.printArea||item.graphic)?.replace(' x ',' × ');
  const ink=colour?(colour==='Black'?'White ':'Black '):'';
  const size=dimensions?' ('+dimensions+' in)':'';
  const artwork=item.photoDrop?'Photo graphic and white wordmark on the centre chest'+size+'.':item.frontMark?((item.frontMark==='3C logo'?'':ink)+item.frontMark+' on the centre chest.'):item.sku==='high-altitude'?'Reindeer graphic on the front'+size+'.':item.sku==='cultivated-tis-the-season-tee'?'Holiday scene graphic on the front'+size+'.':dimensions?'Graphic measures '+dimensions+' inches.':'';
  return [material,artwork].filter(Boolean).join(' ');
 };
 function formatCaption(card,item){
  const caption=card.querySelector('.caption'), meta=caption?.querySelector('.product-meta');
  if(!meta)return;
  caption.querySelectorAll('.retail-help').forEach(node=>node.remove());
  const saleCaption=el('span');saleCaption.append(...priceLabelNodes(item.cents,saleCents(item.sku,item.cents),item.sku==='cultivated-tote'&&products[item.sku].designVariants.length>1?'From ':''));
  const onSale=saleEligibleSkus.has(item.sku);card.toggleAttribute('data-sale-product',onSale);
  meta.replaceChildren(saleCaption,...(onSale?[el('span','SALE · 45% OFF','retail-sale-tag')]:[]));
 }

 function route({sku,all,cartView}={}){const url=new URL(location.href);url.searchParams.delete('product');url.searchParams.delete('view');url.searchParams.delete('shipping');url.searchParams.delete('checkout');url.searchParams.delete('variant');url.searchParams.delete('size');url.searchParams.delete('category');url.hash='';
  const path=pilot?.path(sku); if(pilotPage()||path||combined?.isPath(location.pathname))url.pathname=path||pilot.base;
  if(sku&&!path)url.searchParams.set('product',sku);if(all||cartView)url.searchParams.set('view',cartView?'cart':'all');return url.pathname+url.search;}
 function link(text,options={}){const a=el('a',text);a.href=route(options);a.dataset.retailLink='';return options.sku?keepTeeTogether(a):a;}
 const storage='cultivated-stock-cart-v1', pickupLimit=20, lineLimit=10, sizes=['S','M','L','XL','2XL'];
 // Keep known release lines in storage even before their release loader runs.
 // Loaders register on link and card validation alone, never on image loads,
 // so a delayed or failed image cannot drop a saved line from the cart or
 // shrink a checkout. Rendering and checkout cover every registered line.
 const sizesFor=sku=>bySku.get(sku)?.sizes??(launch.some(item=>(item.photoDrop||item.basics)&&item.sku===sku)?['XS',...sizes,'3XL','4XL']:sizes);
 const deferredItems=new Map([...snowman,...dec06,...dec08].map(d=>[d.sku,d]));
 function validCartOption(x){
  const active=bySku.get(x.sku), deferred=deferredItems.get(x.sku);
  if(active?.q1&&(active.held||!active.sizes.includes(x.size)))return undefined;
  if(active){
   const choice=optionList(active,products[x.sku])[x.opt];
   return choice?.tonal?undefined:choice;
  }
  return deferred?snowmanOptions(deferred)[x.opt]:undefined;
 }
 const isCharcoal=(sku,choice)=>sku==='cultivated-tis-the-season-tee'&&choice?.label==='Charcoal';
 const needsColourConfirm=entry=>isCharcoal(entry.sku,validCartOption(entry))&&entry.confirmedColour!=='Charcoal';
 const entries=(raw)=>Array.isArray(raw)?raw.slice(0,24).filter((x,i,a)=>x&&typeof x.sku==='string'&&Number.isInteger(x.opt)&&validCartOption(x)&&(x.size==null||sizesFor(x.sku).includes(x.size))&&a.findIndex(y=>y?.sku===x.sku&&y?.opt===x.opt&&y?.size===x.size)===i):[];
 const units=x=>Number.isInteger(x.quantity)&&x.quantity>0?Math.min(x.quantity,lineLimit):1;
 const countUnits=lines=>lines.reduce((sum,x)=>sum+units(x),0);
 // A known coordinated product can be saved before its release is verified. Keep
 // only locally valid, distinct lines; they are never silently excluded from checkout.
 const coordinatedItems=new Map((combined?.items||[]).map(item=>[item.sku,item]));
 const savedCoordinated=raw=>Array.isArray(raw)?raw.slice(0,24).filter((x,i,a)=>{
  const item=coordinatedItems.get(x?.sku),choice=item?.options?.[x?.opt];
  return !!(item&&!item.held&&Number.isInteger(x.opt)&&choice&&!choice.tonal&&item.sizes.includes(x.size)
    &&(x.quantity===undefined||Number.isInteger(x.quantity)&&x.quantity>0)
    &&a.findIndex(y=>y?.sku===x.sku&&y?.opt===x.opt&&y?.size===x.size)===i);
 }):[];
 // Retired options retain their former numeric identity only for existing
 // saved carts; never convert an old graphic tote into the Plain tote.
 const retiredToteChoice=x=>x?.sku==='cultivated-tote'&&Number.isInteger(x.opt)&&x.opt>0&&x.size==null?products['cultivated-tote'].retiredToteVariants?.[x.opt-1]:null;
 const savedRetiredTotes=raw=>Array.isArray(raw)?raw.slice(0,24).filter((x,i,a)=>!!(retiredToteChoice(x)&&(x.quantity===undefined||Number.isInteger(x.quantity)&&x.quantity>0)&&a.findIndex(y=>y?.sku===x.sku&&y?.opt===x.opt&&y?.size==null)===i)):[];
 const retiredSnowmanChoice=x=>x?.sku===retiredSnowman.sku&&Number.isInteger(x.opt)&&sizes.includes(x.size)?snowmanOptions(retiredSnowman)[x.opt]:undefined;
 const savedRetiredSnowman=raw=>Array.isArray(raw)?raw.slice(0,24).filter((x,i,a)=>!!(retiredSnowmanChoice(x)&&(x.quantity===undefined||Number.isInteger(x.quantity)&&x.quantity>0)&&a.findIndex(y=>y?.sku===x.sku&&y?.opt===x.opt&&y?.size===x.size)===i)):[];
 const isRetiredSaved=x=>!!(retiredToteChoice(x)||retiredSnowmanChoice(x));
 let cart=[], heldSaved=[];try{const saved=JSON.parse(localStorage.getItem(storage));cart=entries(saved);heldSaved=[...savedCoordinated(saved),...savedRetiredTotes(saved),...savedRetiredSnowman(saved)];}catch{}
 const visibleCart=()=>cart.filter(x=>bySku.has(x.sku));
 const validHost=()=>location.protocol==='https:'&&['cultivatedco.ca','www.cultivatedco.ca'].includes(location.hostname);
 const orderEndpoint='https://bashsystems.net/api/cultivated-shipping';
 const attemptModuleUrl=new URL('checkout-attempt.mjs?v=1',document.currentScript?.src||document.baseURI).href;
 const reflectSku='cultivated-q1-cultivated-mirror-heart';
 let readiness;
 function orderAvailability(){
  if(!validHost())return Promise.resolve(undefined);
  if(readiness&&Date.now()<readiness.expires)return readiness.promise;
  const current={expires:Infinity};
  readiness=current;
  current.promise=fetch(orderEndpoint,{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(4500)})
   .then(async reply=>{
    if(!reply.ok)throw Error('Ordering status unavailable');
    const cfg=await reply.json();
    if(typeof cfg?.pickup!=='boolean'||typeof cfg?.shipping!=='boolean')throw Error('Unexpected ordering status');
    current.expires=Date.now()+15000;
    const approved=combined?combined.withoutHeld(cfg):cfg;
    if(readiness===current)applySaleReadiness(approved);
    return approved;
   }).catch(()=>{if(readiness===current){readiness=undefined;applySaleReadiness(undefined);}return undefined;});
  return current.promise;
 }
 const closeCartToColumns=()=>{
  const routeName=page.dataset.retailRoute;
  if(routeName==='shop'&&innerWidth<=740){
   const cartWidth=cartTrigger.getBoundingClientRect().width;
   if(cartWidth>0)page.style.setProperty('--retail-mobile-cart-width',Math.ceil(cartWidth)+'px');
  }
  const cats=page.querySelector('.retail-category-nav');
  if(innerWidth>740&&(routeName==='all'&&!mini.hidden||routeName==='shop'&&cats)){
   const columns=routeName==='all'?index.querySelector('.retail-strip'):grid.querySelector('.cultivated-featured-grid');
   if(columns){
    const col=columns.getBoundingClientRect();
    const width=routeName==='all'?mini.getBoundingClientRect().width:cats.getBoundingClientRect().width;
    const left=Math.round(col.left-width-12);
    page.style.setProperty('--retail-cart-columns-left',Math.max(8,left)+'px');
    if(routeName==='shop'){
     const stage=grid.querySelector('.retail-catalog-viewport')?.getBoundingClientRect()||col;
     const top=Math.max(8,Math.round(stage.top));
     page.style.setProperty('--retail-catalog-cart-top',top+'px');
     const cartBottom=mini.getBoundingClientRect().bottom;
     page.style.setProperty('--retail-category-top',(mini.hidden?top:Math.round(cartBottom+10))+'px');
    }else{
     const half=mini.getBoundingClientRect().height/2;
     const cap=innerHeight-half-8;
     const midpoint=col.top+col.height/2;
     page.style.setProperty('--retail-shop-cart-center',Math.round(Math.max(half+8,Math.min(cap,midpoint)))+'px');
     page.style.removeProperty('--retail-catalog-cart-top');
     page.style.removeProperty('--retail-category-top');
    }
    return;
   }
  }
  page.style.removeProperty('--retail-cart-columns-left');
  page.style.removeProperty('--retail-category-top');
  page.style.removeProperty('--retail-catalog-cart-top');
  page.style.removeProperty('--retail-shop-cart-center');
 };
 window.addEventListener('resize',closeCartToColumns,{passive:true});
 window.addEventListener('scroll',()=>{if(['shop','all'].includes(page.dataset.retailRoute)&&innerWidth>740)closeCartToColumns();},{passive:true});
 if('ResizeObserver' in window){const positionRails=new ResizeObserver(closeCartToColumns);positionRails.observe(index);positionRails.observe(grid);positionRails.observe(mini);positionRails.observe(nav);positionRails.observe(cartTrigger);}
 function syncCart(){
  try {
   // Preserve valid group lines until coordinated readiness is known. Count them
   // in the cart badge, but never expose a partial payable subtotal.
   localStorage.setItem(storage,JSON.stringify([...cart,...heldSaved]));
  }catch{}
  const visible=visibleCart(),count=countUnits(visible)+countUnits(heldSaved);
  page.toggleAttribute('data-retail-cart-filled',count>0);
  const cartTarget=cartTrigger;
  cartTarget.href=route({cartView:true});cartTarget.dataset.retailLink='';cartTarget.setAttribute('aria-label','Cart, '+count+' items');
  cartTarget.querySelector('[data-count]').textContent=count;
  mini.hidden=!count||page.dataset.retailRoute==='cart';
  const subtotal=visible.reduce((sum,x)=>sum+optionList(bySku.get(x.sku),products[x.sku])[x.opt].cents*units(x),0);
  // The side cart on help and landing pages reads this display snapshot only.
  // Prices are still calculated and validated by the shop and checkout.
  try{
   const raw=localStorage.getItem(storage);
   const containsHoliday=visible.some(x=>christmasSkus.has(x.sku));
   const validUntil=flashActive()?flashEnd:containsHoliday?Math.min(Date.now()+30000,saleConfig?.christmasSale?.endsAt??Infinity):Date.now()+24*3600000;
   if(count&&raw&&!heldSaved.length)localStorage.setItem('cultivated-cart-summary-v1',JSON.stringify({raw,subtotal,validUntil,pricingVersion:'christmas45-v2'}));
   else localStorage.removeItem('cultivated-cart-summary-v1');
  }catch{}
  if(mini.hidden){closeCartToColumns();return;}
  const miniSubtotal=el('div','','retail-mini-subtotal');
  if(heldSaved.length)miniSubtotal.textContent=heldSaved.some(isRetiredSaved)?'Review unavailable saved items':'Saved items awaiting availability';
  else miniSubtotal.append('subtotal ',el('em',formatCents(subtotal),'retail-mini-amount'));
  mini.replaceChildren(el('div',count+(count===1?' item':' items')+' in cart','retail-mini-count'),miniSubtotal);
  const view=link('View/edit cart',{cartView:true});view.className='retail-mini-edit';
  const checkout=el('a',heldSaved.length?'Review saved items':'Checkout now','retail-mini-pay');checkout.href=route({cartView:true})+'#cultivated-checkout';
  mini.append(view,checkout);closeCartToColumns();
 }
 function savedCart(){
  const h=el('h1','ORDER SUMMARY');
  const body=el('div','','retail-basket');
  const close=el('a','Close cart','retail-mobile-cart-close');
  close.href=route();close.addEventListener('click',e=>{if(!mobileCart.matches||e.defaultPrevented||e.button!==0||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;e.preventDefault();closeMobileCart();});
  body.append(h,close);
  // Never mount a payable partial snapshot. The customer can explicitly remove a
  // held line, or retry availability, without disturbing another checkout form.
  if(heldSaved.length){
   const hasPending=heldSaved.some(entry=>!isRetiredSaved(entry));
   const hasRetired=heldSaved.some(isRetiredSaved);
   const hasRetiredSnowman=heldSaved.some(retiredSnowmanChoice);
   const hasRetiredTote=heldSaved.some(retiredToteChoice);
   const pending=hasPending&&combinedReadiness==='pending'&&validHost();
   const notice=el('section','','retail-held-cart retail-checkout-wrap');
   notice.setAttribute('aria-label',hasRetired?'Unavailable saved items':'Saved items awaiting availability');notice.id='cultivated-checkout';
   const status=el('p',hasRetiredSnowman?(hasRetiredTote?'Some saved products are no longer available. Remove them to continue.':'This saved product is no longer available. Remove it to continue.'):hasRetired?'Holiday tote designs have been retired. Remove them to continue.':pending?'Checking availability for your saved items. Please wait.':'Some saved items are not available to order right now.');
   status.setAttribute('role','status');notice.append(status);
   for(const entry of heldSaved){
    const retired=retiredToteChoice(entry),retiredSnow=retiredSnowmanChoice(entry);
    const item=retired?products['cultivated-tote']:retiredSnow?retiredSnowman:coordinatedItems.get(entry.sku),choice=retired||retiredSnow||item.options[entry.opt];
    const line=el('article','','retail-cart-row'),image=el('img'),tools=el('div','','retail-line-actions');
    const src=retired?'tote-images/'+retired.checkoutDesign+'.webp?v=3':choice.src;
    setCardImage(image,src,'72px');image.alt='';image.loading='lazy';image.decoding='async';
    const info=el('div');info.append(el('span',item.name),el('p',[choice.label,retired?'Retired':'Size: '+entry.size,'Quantity: '+units(entry)].join(' · '),'retail-line-detail'));
    const remove=el('button','Remove','retail-remove');remove.type='button';remove.setAttribute('aria-label','Remove saved '+item.name+' '+choice.label+(retired?'':' '+entry.size));
    remove.onclick=()=>{heldSaved=heldSaved.filter(x=>x!==entry);show(false);(panel.querySelector('.retail-held-cart .retail-remove')||panel.querySelector('h1'))?.focus();};
    tools.append(remove);line.append(image,info,tools);notice.append(line);
   }
   if(hasPending&&!pending){const retry=el('button','Check availability again','retail-order');retry.type='button';retry.onclick=()=>location.reload();notice.append(retry);}
   notice.append(el('p',hasRetired?'Your other saved items are kept. Checkout is unavailable until retired items are removed and any other saved items are verified or removed.':'Your other saved items are kept. Checkout is unavailable until these items are verified or you remove them.','retail-help'));
   const blocked=el('button','Checkout','retail-order');blocked.type='button';blocked.disabled=true;notice.append(blocked);
   body.append(notice,link('keep shopping'));panel.replaceChildren(body);h.tabIndex=-1;return h;
  }
  const visible=visibleCart();
  if(!visible.length){body.append(el('p','Your cart is empty.'),link('keep shopping'));panel.replaceChildren(body);return h;}
  const items=()=>visible.map(entry=>{const d=bySku.get(entry.sku), option=optionList(d,products[entry.sku])[entry.opt];return {sku:d.sku,option:option.label,size:entry.size||null,quantity:units(entry)};});
  const subtotal=()=>visible.reduce((sum,x)=>sum+optionList(bySku.get(x.sku),products[x.sku])[x.opt].cents*units(x),0);
  const regularSubtotal=()=>visible.reduce((sum,x)=>sum+regularOptions(bySku.get(x.sku),products[x.sku])[x.opt].cents*units(x),0);
  const quantityRows=[];
  let active=true, checkoutBusy=false, syncCheckout=()=>{};cleanup=()=>{active=false;};
  const updateQuantities=()=>quantityRows.forEach(update=>update());
  const setCheckoutBusy=busy=>{checkoutBusy=busy;updateQuantities();};
  for(const entry of visible){
   const d=bySku.get(entry.sku),p=products[entry.sku],x=optionList(d,p)[entry.opt];
   const row=el('article','','retail-cart-row');
   const image=el('img');setCardImage(image,x.src,'72px');image.alt=p.name+' · '+x.label;
   const title=link(p.name,{sku:d.sku}),info=el('div');info.append(title,...(entry.size?[el('p','Size: '+entry.size,'retail-line-detail')]:[]),el('p',(d.sku==='cultivated-tote'?'Design: ':'Colour: ')+x.label,'retail-line-detail'));
   const tools=el('div','','retail-line-actions');
   const remove=el('button','Remove','retail-remove');remove.type='button';remove.setAttribute('aria-label','Remove '+p.name+' '+x.label);
   remove.onclick=()=>{cart=cart.filter(y=>y!==entry);show(false);(panel.querySelector('.retail-remove')||panel.querySelector('h1'))?.focus();};
   if(needsColourConfirm(entry)){
    info.append(el('p','Gray is now Charcoal. Confirm the colour before checkout.','retail-line-detail'));
    const confirm=el('button','Confirm Charcoal','retail-remove');confirm.type='button';
    confirm.onclick=()=>{entry.confirmedColour='Charcoal';syncCart();show(false);panel.querySelector('h1')?.focus();};
    info.append(confirm);
   }
   const label=[p.name,x.label,entry.size].filter(Boolean).join(', ');
   const stepper=el('div','','retail-quantity');stepper.setAttribute('role','group');stepper.setAttribute('aria-label','Quantity for '+label);
   const minus=el('button','−'), plus=el('button','+'), value=el('output');
   minus.type=plus.type='button';
   minus.setAttribute('aria-label','Decrease quantity for '+label);
   plus.setAttribute('aria-label','Increase quantity for '+label);
   value.setAttribute('aria-label','Quantity');value.setAttribute('aria-live','polite');
   const linePrice=el('strong','','retail-line-price');
   const refreshLine=()=>{
    const count=units(entry);
    value.textContent=String(count);linePrice.textContent=priceLabel(saleCents(d.sku,x.regularCents)*count);
    minus.disabled=checkoutBusy||count<=1;plus.disabled=checkoutBusy||count>=lineLimit||countUnits(cart)>=pickupLimit;
    remove.disabled=checkoutBusy;
   };
   const change=(delta,button,alternate)=>{
    if(button.disabled)return;
    entry.quantity=units(entry)+delta;updateQuantities();syncCart();syncCheckout();
    if(button.disabled)(alternate.disabled?remove:alternate).focus({preventScroll:true});
   };
   minus.onclick=()=>change(-1,minus,plus);plus.onclick=()=>change(1,plus,minus);
   stepper.append(minus,value,plus);quantityRows.push(refreshLine);
   tools.append(linePrice,stepper,remove);row.append(image,info,tools);body.append(row);
  }
  const checkoutBlock=el('div','','retail-checkout-wrap');checkoutBlock.id='cultivated-checkout';checkoutBlock.tabIndex=-1;checkoutBlock.setAttribute('aria-label','Checkout options');
  updateQuantities();
  body.append(checkoutBlock,link('keep shopping'));panel.replaceChildren(body);h.tabIndex=-1;
  if(visible.some(needsColourConfirm)){
   const blocked=el('button','Checkout','retail-order');blocked.type='button';blocked.disabled=true;
   checkoutBlock.append(el('p','Confirm the updated colour above to continue.','retail-help'),blocked);
  }else syncCheckout=mountCartCheckout(checkoutBlock,items,subtotal,regularSubtotal,()=>active,setCheckoutBusy);
  refreshRoutePromotion=()=>{updateQuantities();syncCheckout();};
  if(location.hash==='#cultivated-checkout')requestAnimationFrame(()=>{
   if(checkoutBlock.isConnected){checkoutBlock.scrollIntoView({block:'start'});checkoutBlock.focus({preventScroll:true});}
  });
  return h;
 }
 function mountCartCheckout(container,items,subtotal,regularSubtotal,active,setCheckoutBusy){
   const endpoint=orderEndpoint;
  const form=el('form','','retail-checkout'), method=el('select'), group=el('label','Delivery method');
  const pickup=el('option','Free Pickup'), ship=el('option',regularSubtotal()>35000?'Ontario Shipping (free)':'Ontario Shipping (CA$30)');
  pickup.value='pickup';ship.value='ship';pickup.disabled=true;ship.disabled=true;
  method.name='fulfillment';method.append(pickup,ship);group.append(method);
  const pickupNote=el('p','4260 Weston Rd, North York, ON M9L 1W9. Wait for your pickup confirmation.','retail-help retail-pickup-note');
  const addressBox=el('fieldset','','retail-checkout-address'), fields={};
  addressBox.append(el('legend','Ontario shipping address'));
  for(const [name,label,max,autocomplete] of [['recipient','Recipient name',120,'shipping name'],['line1','Street address',160,'shipping address-line1'],['line2','Apartment or unit (optional)',100,'shipping address-line2'],['city','City',100,'shipping address-level2'],['postalCode','Ontario postal code',7,'shipping postal-code']]){
   const field=el('input'), wrap=el('label',label);
   field.required=name!=='line2';field.maxLength=max;field.autocomplete=autocomplete;field.name=name;
   if(name==='postalCode')field.autocapitalize='characters';
   fields[name]=field;wrap.append(field);addressBox.append(wrap);
  }
  const country=el('select'), region=el('select'), countryLabel=el('label','Country'), regionLabel=el('label','Province or state');
  country.setAttribute('aria-label','Country');region.setAttribute('aria-label','Province or state');countryLabel.append(country);regionLabel.append(region);addressBox.insertBefore(countryLabel,addressBox.children[1]);addressBox.insertBefore(regionLabel,fields.postalCode.parentNode);
  country.autocomplete='shipping country';region.autocomplete='shipping address-level1';country.required=true;region.required=true;
  const regions={CA:'AB BC MB NB NL NS NT NU ON PE QC SK YT',GB:'',US:'AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY'};
  function option(select,value,label=value){const opt=el('option',label);opt.value=value;select.append(opt);}
  option(country,'CA','Canada');
  const quoteButton=el('button','Get shipping quote','retail-order retail-quote-button'),quoteNote=el('p','','retail-help retail-rate-note');
  quoteButton.type='button';quoteNote.setAttribute('role','status');addressBox.append(quoteButton,quoteNote);
  let quote=null,pending=false,pendingKey=null,sequence=0,expiryTimer;
  const markets=()=>config?.carrierRates===true&&Array.isArray(config.carrierCountries)?config.carrierCountries:[];
  const canadianExclusions=()=>{const x=config?.carrierExcludedRegions?.CA;return Array.isArray(x)&&x.every(r=>typeof r==='string'&&regions.CA.split(' ').includes(r))?x:null;};
  const marketRegionAllowed=(market,code)=>{
   if(market==='CA'){
    if(code==='ON')return true;
    const excluded=canadianExclusions();
    return Boolean(markets().includes('CA')&&excluded&&regions.CA.split(' ').includes(code)&&!excluded.includes(code)&&(code!=='QC'||config?.carrierQuebecEnabled===true));
   }
   if(market==='US')return markets().includes('US')&&regions.US.split(' ').includes(code);
   return market==='GB'&&markets().includes('GB')&&Boolean(gbMinimum());
  };
  const ontarioLive=()=>config?.carrierRates===true&&config?.carrierOntarioLive===true;
  const ontarioQuoteRequired=()=>config?.carrierOntarioQuoteRequired===true||ontarioLive();
  const expanded=()=>ontarioQuoteRequired()||markets().some(m=>m==='US'||(m==='CA'&&canadianExclusions())||(m==='GB'&&gbMinimum()));
  function updateRegions(){
   region.replaceChildren();option(region,'','Select province or state');
   if(country.value==='GB'){regionLabel.hidden=true;region.required=false;fields.postalCode.maxLength=8;fields.postalCode.pattern='[A-Za-z0-9]{2,4} ?[0-9][A-Za-z]{2}';return;}
   region.required=true;
   for(const code of regions[country.value].split(' '))if(marketRegionAllowed(country.value,code))option(region,code);
   if(country.value==='CA')region.value='ON';
   fields.postalCode.maxLength=country.value==='US'?10:7;
   fields.postalCode.pattern=country.value==='US'?'[0-9]{5}(?:-[0-9]{4})?':'[A-Za-z][0-9][A-Za-z] ?[0-9][A-Za-z][0-9]';
  }
  const destination=()=>({...Object.fromEntries(Object.entries(fields).map(([key,input])=>[key,input.value.trim()])),province:expanded()?region.value:'ON',country:expanded()?country.value:'CA'});
  const outsideOntario=()=>expanded()&&(country.value!=='CA'||region.value!=='ON');
  const modeledHoodieTee=()=>{const rows=items();return rows.length===2&&rows.every(l=>l.quantity===1)&&rows.some(l=>l.sku==='community-black-hoodie')&&rows.some(l=>l.sku==='cultivated-q1-cultivated-mirror-heart');};
  const fitsEstimate=recipe=>{
   if(!recipe?.skus||!recipe?.families||!items().length)return false;
   let gross=recipe.tare,depth=0;
   for(const row of items()){
    const family=Object.hasOwn(recipe.skus,row.sku)&&recipe.skus[row.sku];
    const small=['XS','S','M'].includes(row.size);
    const numbers=family&&Object.hasOwn(recipe.families,family)&&recipe.families[family][small?0:1];
    if(!Array.isArray(numbers)||!Number.isSafeInteger(row.quantity)||row.quantity<1)return false;
    if(family==='tote'?row.size!==null:!small&&!['L','XL','2XL','3XL','4XL'].includes(row.size))return false;
    gross+=numbers[0]*row.quantity;depth+=numbers[1]*row.quantity;
   }
   return gross<=recipe.maxWeight&&depth<=recipe.maxDepth;
  };
  const ontarioCartRequiresQuote=()=>{
   if(!ontarioQuoteRequired()||regularSubtotal()>35000)return false;
   if(config?.carrierOntarioFlatDisabled===true)return true;
   const skus=config?.carrierOntarioQuoteSkus, maxItems=config?.carrierOntarioQuoteMaxItems;
   // Unknown sticky policy must not silently fall back to the Ontario flat rate.
   if(!Array.isArray(skus)||skus.length===0||!skus.every(sku=>typeof sku==='string'&&sku.length>0)||maxItems!==1)return true;
   return fitsEstimate(config?.carrierOntarioEstimatedCarton)||(config?.carrierOntarioModeledHoodieTeeRequired===true&&modeledHoodieTee())||supportsCart(skus,maxItems)||measuredCartMatches(items(),config?.carrierOntarioQuoteCarts,true);
  };
  const requiresQuote=()=>outsideOntario()||ontarioCartRequiresQuote();
  const quotePaused=()=>!outsideOntario()&&ontarioCartRequiresQuote()&&!ontarioLive();
  const fingerprint=()=>JSON.stringify([items(),destination(),subtotal()]);
  const gbMinimum=()=>{const n=config?.marketMinSubtotalCents?.GB;return Number.isSafeInteger(n)&&n>0?n:null;};
  const gbShortfall=()=>country.value==='GB'&&gbMinimum()?Math.max(0,gbMinimum()-subtotal()):0;
  const blockedByMinimum=()=>country.value==='GB'&&(!gbMinimum()||gbShortfall()>0);
  const approvedDestination=()=>marketRegionAllowed(country.value,region.value);
  const supportsCart=(skus,cap)=>{const rows=items();return Array.isArray(skus)&&Number.isSafeInteger(cap)&&cap>0&&rows.length>0&&rows.reduce((sum,x)=>sum+x.quantity,0)<=cap&&rows.every(x=>skus.includes(x.sku));};
  const carrierCartSupported=()=>supportsCart(config?.carrierSkus,config?.carrierMaxItems)||(country.value==='CA'&&config?.carrierRates===true&&(fitsEstimate(config?.carrierEstimatedCarton)||(config?.carrierModeledHoodieTee===true&&modeledHoodieTee())||measuredCartMatches(items(),config?.carrierMeasuredCarts)));
  const legacyCartSupported=()=>supportsCart(config?.skus,!outsideOntario()&&regularSubtotal()>35000?(config?.freeOntarioMaxItems??config?.maxItems):config?.maxItems);
  const currentQuote=()=>carrierCartSupported()&&!quotePaused()&&approvedDestination()&&!blockedByMinimum()&&quote&&quote.key===fingerprint()&&quote.expiresAt>Date.now()?quote:null;
  function invalidate(){quote=null;pending=false;pendingKey=null;++sequence;clearTimeout(expiryTimer);quoteNote.textContent='';}
  country.onchange=()=>{updateRegions();invalidate();refresh();};
  addressBox.addEventListener('input',e=>{if(e.target!==country){invalidate();refresh();}});
  quoteButton.onclick=async()=>{
   if(!requiresQuote()||!carrierCartSupported()||quotePaused()||!approvedDestination()||blockedByMinimum()||pending||!form.reportValidity())return;
   const key=fingerprint(), generation=++sequence;quote=null;pending=true;pendingKey=key;refresh();quoteNote.textContent='Getting a shipping quote.';
   try{
    const res=await fetch(endpoint+'/quote',{method:'POST',credentials:'omit',headers:{'content-type':'application/json'},body:JSON.stringify({items:items(),shippingAddress:destination()}),signal:AbortSignal.timeout(12000)});
    if(!res.ok)throw Error('Quote unavailable');
    const data=await res.json();
    if(!active()||sequence!==generation||key!==fingerprint())return;
    if(typeof data.quoteId!=='string'||!data.quoteId||!Number.isSafeInteger(data.shippingCents)||data.shippingCents<=0||!Number.isSafeInteger(data.taxCents)||data.taxCents<0||(data.dutiesCents!==undefined&&data.dutiesCents!==0)||!Number.isSafeInteger(data.totalCents)||data.totalCents!==subtotal()+data.shippingCents+data.taxCents||data.currency!=='CAD'||data.tracked!==true||!Number.isSafeInteger(data.expiresAt)||data.expiresAt<=Date.now()||data.expiresAt-Date.now()>900000)throw Error('Invalid quote');
    quote={...data,key};quoteNote.replaceChildren(el('strong',data.serviceLabel==='Standard tracked shipping'?'Standard tracked shipping':'Tracked shipping'),document.createTextNode(' · '+formatCents(data.shippingCents)+' CAD'));
    expiryTimer=setTimeout(()=>{if(sequence===generation){invalidate();quoteNote.textContent='Shipping quote expired. Request a new quote.';refresh();}},data.expiresAt-Date.now());
   }catch{if(active()&&sequence===generation)quoteNote.textContent='Shipping quote unavailable. Check the address and try again, or choose pickup.';}
   finally{if(active()&&sequence===generation){pending=false;pendingKey=null;refresh();}}
  };
  const shipNote=el('p','Orders are made to order; carrier transit starts after production.','retail-help');
  const taxLine=el('div','','retail-selection-meta'), taxAmount=el('span');
  taxLine.append(el('span','Tax'),taxAmount);
  const total=el('div','','retail-summary-total'), amount=el('strong');
  total.append(el('span','Order total'),amount);
  const submit=el('button','Checkout','retail-order'), msg=el('p','Checking checkout availability.','retail-help retail-checkout-status');
  submit.type='submit';msg.setAttribute('role','status');
  form.append(group,pickupNote,addressBox,shipNote,total,submit,msg);container.append(form);
  let busy=false, ready=false, config=null;
  const deliverySelected=()=> (method.value==='pickup'&&!pickup.disabled)||(method.value==='ship'&&!ship.disabled);
  function refresh(){
   const shipping=method.value==='ship', goods=subtotal(), shippingFee=regularSubtotal()>35000?0:3000;
   ship.textContent=requiresQuote()?'Tracked shipping':shippingFee?'Ontario Shipping (CA$30)':'Ontario Shipping (free)';
   method.disabled=busy||!ready;
   pickupNote.hidden=!ready||method.value!=='pickup';
   addressBox.hidden=!ready||!shipping;addressBox.disabled=busy||addressBox.hidden;
   shipNote.hidden=addressBox.hidden;
   shipNote.classList.toggle('retail-import-note',Boolean(shipping&&requiresQuote()&&currentQuote()?.dutyResponsibility==='recipient_on_delivery'));
   if((quote&&quote.key!==fingerprint())||(pendingKey&&pendingKey!==fingerprint()))invalidate();
   const rated=shipping&&requiresQuote(), legacyUnavailable=shipping&&!rated&&!legacyCartSupported();
   countryLabel.hidden=regionLabel.hidden=!expanded();regionLabel.hidden=!expanded()||country.value==='GB';country.disabled=!expanded();region.disabled=!expanded()||country.value==='GB';
   if(rated&&(!carrierCartSupported()||blockedByMinimum())&&(quote||pending))invalidate();
   quoteButton.hidden=quoteNote.hidden=!rated;quoteButton.disabled=pending||busy||!carrierCartSupported()||blockedByMinimum()||(rated&&(!approvedDestination()||quotePaused()));
   if(quoteNote.dataset.carrierIneligible==='true'){quoteNote.textContent='';delete quoteNote.dataset.carrierIneligible;}
   if(quoteNote.dataset.marketPause==='true'){quoteNote.textContent='';delete quoteNote.dataset.marketPause;}
   if(rated&&quotePaused()){quoteNote.dataset.marketPause='true';quoteNote.textContent='Tracked shipping is temporarily unavailable. Try again later or choose free pickup.';}
   if(quoteNote.dataset.marketMinimum==='true'){quoteNote.textContent='';delete quoteNote.dataset.marketMinimum;}
   if(rated&&country.value==='GB'&&blockedByMinimum()){quoteNote.dataset.marketMinimum='true';quoteNote.textContent=gbMinimum()?'UK shipping requires at least '+formatCents(gbMinimum())+' CAD in merchandise after discounts, before shipping and taxes. Add '+formatCents(gbShortfall())+' CAD to request a quote.':'UK shipping is not available for this cart.';}
   if(rated&&!carrierCartSupported()&&!quotePaused()){quoteNote.dataset.carrierIneligible='true';quoteNote.textContent='Tracked shipping is not available for this item selection or quantity. Try a different cart or choose free pickup if available.';}
   shipNote.textContent=legacyUnavailable?'Shipping is unavailable for this cart and destination. Choose another available destination or change your cart.':rated?(country.value!=='CA'&&currentQuote()?.dutyResponsibility==='recipient_on_delivery'?'Import duties, taxes and brokerage are not included. The recipient may owe them on delivery.':'Carrier transit begins after production.'):'Orders are made to order; carrier transit starts after production.';
   const verifiedTax=rated?currentQuote()?.taxCents:0;
   if(verifiedTax>0){taxAmount.textContent=formatCents(verifiedTax)+' CAD';if(!taxLine.isConnected)total.before(taxLine);}else taxLine.remove();
   amount.textContent=legacyUnavailable?'Shipping unavailable':rated&&(!carrierCartSupported()||quotePaused())?'Shipping quote unavailable':rated&&blockedByMinimum()?'Minimum not met':rated&&!currentQuote()?'Get a shipping quote':formatCents((rated?currentQuote().totalCents:goods+(shipping?shippingFee:0)))+' CAD';
   submit.disabled=busy||!ready||!deliverySelected()||(shipping&&(rated?!currentQuote():!legacyCartSupported()));
  }
  function refreshOptions(){
   if(config){
    if(!checkoutPricingReady(config,items())){pickup.disabled=true;ship.disabled=true;ready=false;method.value='';msg.textContent='Christmas pricing is updating. Refresh and try again.';refresh();return;}
    pickup.disabled=config.pickup!==true||!supportsCart(config.pickupSkus,config.pickupMaxItems);
    ship.disabled=config.shipping!==true||(!legacyCartSupported()&&!(expanded()&&carrierCartSupported()));
    ready=!pickup.disabled||!ship.disabled;
    if(ready){
     if(!deliverySelected())method.value=pickup.disabled?'ship':'pickup';
     msg.textContent=pickup.disabled?'Free pickup is not available for this cart.':ship.disabled&&config.shipping===true?'Shipping is not available for this cart size or item selection.':'';
    }else{
     method.value='';
     msg.textContent='This cart is too large or has an unavailable item. Review your items and try again.';
    }
   }
   refresh();
  }
  refresh();
  method.onchange=()=>{msg.textContent=method.value==='pickup'&&ship.disabled?'Shipping isn’t available for every item in this cart.':'';refresh();};
  (async()=>{
   try{
    if(!validHost())throw Error('Unexpected storefront');
    if(items().some(x=>x.sku!=='cultivated-tote'&&!x.size)){
     msg.textContent='Choose a size for every garment before checking out. Remove any item missing a size, then add it back with a size.';return;
    }
    const res=await fetch(endpoint,{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(4500)});
    if(!res.ok)throw Error('Readiness unavailable');
    const loaded=await res.json();
    if(!active())return;
    if(loaded.pickup!==true&&loaded.shipping!==true)throw Error('Checkout disabled');
    applySaleReadiness(loaded);config=loaded;if(expanded()){if(markets().includes('US'))option(country,'US','United States');if(markets().includes('GB')&&gbMinimum())option(country,'GB','United Kingdom');updateRegions();addressBox.firstChild.textContent='Shipping address';fields.postalCode.parentNode.firstChild.textContent='Postal code or ZIP';}refreshOptions();
   }catch{if(active()){applySaleReadiness(undefined);msg.textContent='Checkout is temporarily unavailable. Your cart is still here.';}}
   finally{if(active())refresh();}
  })();
  form.onsubmit=async e=>{
   e.preventDefault();
   if(!ready||busy||!deliverySelected()||!form.reportValidity()||(method.value==='ship'&&(requiresQuote()?!currentQuote():!legacyCartSupported())))return;
   const fulfillment=method.value, data={items:items(),fulfillment};
   if(fulfillment==='ship'){
    data.shippingAddress=expanded()?destination():{...Object.fromEntries(Object.entries(fields).map(([key,input])=>[key,input.value])),province:'ON',country:'CA'};
    if(requiresQuote())data.shippingQuoteId=currentQuote().quoteId;
   }
   busy=true;setCheckoutBusy(true);refresh();msg.textContent='Opening checkout.';
   try{
    const headers={'content-type':'application/json'};
    if(!data.shippingQuoteId&&data.items.some(item=>item.sku===reflectSku)){
     const {checkoutAttemptHeader,limitedCheckoutAttempt}=await import(attemptModuleUrl);
     const attempt=await limitedCheckoutAttempt(data);
     if(!attempt)throw Error('Checkout attempt unavailable');
     headers[checkoutAttemptHeader]=attempt;
    }
    if(!active())return;
    if(christmasActive()&&data.items.some(row=>christmasSkus.has(row.sku))){const priceCheck=await fetch(endpoint,{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(4500)});const fresh=priceCheck.ok?await priceCheck.json():undefined;applySaleReadiness(fresh);if(!checkoutPricingReady(fresh,data.items)){msg.textContent='Christmas pricing is updating. Refresh and try again.';return;}}
    const response=await fetch(endpoint,{method:'POST',credentials:'omit',headers,body:JSON.stringify(data),signal:AbortSignal.timeout(18000)});
    const payload=await response.json();
    if(!active())return;
    if(!response.ok){if(response.status===409&&fulfillment==='ship'&&requiresQuote()){invalidate();quoteNote.textContent='Refresh the shipping quote before checking out.';msg.textContent='';return;}msg.textContent=payload.message||'Checkout is unavailable. Your cart is still here.';return;}
    const next=new URL(payload.url);
    if(next.origin!=='https://checkout.stripe.com'||next.username||next.password||!/^\/[cg]\/pay\/cs_live_[A-Za-z0-9_]+$/.test(next.pathname))throw Error('Unexpected checkout');
    location.assign(next.href);
   }catch{if(active())msg.textContent='Checkout did not open. Your cart is still here.';}
   finally{if(active()){busy=false;setCheckoutBusy(false);refresh();}}
  };
  return refreshOptions;
 }

 let productPhoto;
 function openProductPhoto(opener,hero){
  const src=hero.currentSrc||hero.src;
  if(!src||!hero.complete||!hero.naturalWidth)return;
  if(!productPhoto){
   const dialog=el('dialog','','retail-photo-dialog');dialog.setAttribute('aria-label','Product image');
   const tools=el('div','','retail-photo-tools');
   const amount=el('button','Zoom in');amount.type='button';amount.setAttribute('aria-pressed','false');
   const close=el('button','Close');close.type='button';close.setAttribute('aria-label','Close image');close.autofocus=true;
   const view=el('div','','retail-photo-viewport');view.tabIndex=0;view.setAttribute('role','region');view.setAttribute('aria-label','Image preview');
   const image=el('img');view.append(image);tools.append(amount,close);dialog.append(tools,view);document.body.append(dialog);
   close.onclick=()=>dialog.close();
   dialog.addEventListener('click',event=>{if(event.target===dialog)dialog.close();});
   function setZoom(on){
    amount.setAttribute('aria-pressed',String(on));amount.textContent=on?'Zoom out':'Zoom in';
    view.classList.toggle('is-zoomed',on);
    view.scrollTo(on?(view.scrollWidth-view.clientWidth)/2:0,on?(view.scrollHeight-view.clientHeight)/2:0);
   }
   amount.onclick=()=>setZoom(!view.classList.contains('is-zoomed'));
   productPhoto={dialog,image,setZoom,close,opener:null};
   dialog.addEventListener('close',()=>{const back=productPhoto.opener;if(back?.isConnected)back.focus({preventScroll:true});});
  }
  const {dialog,image,setZoom,close}=productPhoto;
  productPhoto.opener=opener;image.alt=hero.alt;image.src=src;
  if(!dialog.open)dialog.showModal();
  setZoom(false);close.focus({preventScroll:true});
 }

 let cleanup=()=>{};
 function detail(item){
  let selected=0, serial=0;const p=products[item.sku],opts=optionList(item,p);
  const i=launch.indexOf(item);
  const previous=launch[(i+launch.length-1)%launch.length], next=launch[(i+1)%launch.length];
  const row=el('div','','retail-product');if(item.community)row.dataset.community='';const media=el('div','','retail-hero'),hero=el('img');hero.dataset.fashionImage='';
  if(typeof globalThis.HTMLDialogElement?.prototype?.showModal==='function'){
   const zoom=el('button','','retail-photo-trigger');zoom.type='button';zoom.setAttribute('aria-label','Zoom product image');zoom.setAttribute('aria-haspopup','dialog');
   const hint=el('span','Zoom','retail-photo-hint');hint.setAttribute('aria-hidden','true');zoom.append(hero,hint);media.append(zoom);
   zoom.addEventListener('click',()=>openProductPhoto(zoom,hero));
  }else media.append(hero);
  const details=el('div','','retail-product-info'), h=keepTeeTogether(el('h1',p.name));h.tabIndex=-1;
  if(item.community&&p.name.endsWith(' T-shirt'))h.replaceChildren(document.createTextNode(p.name.slice(0,-7)),el('span','T-shirt','retail-unbroken'));
  const choice=el('p','','retail-option');choice.dataset.fashionOption='';choice.setAttribute('aria-live','polite');
  const thumbs=el('div','','retail-thumbs');thumbs.setAttribute('role','group');thumbs.setAttribute('aria-label',item.sku==='cultivated-tote'?'Tote designs':'Colours');thumbs.hidden=opts.length<2;
  if(item.q1||p.colorMockups||item.basics||item.catalogWave)thumbs.classList.add('retail-variant-gallery');
  const buttons=opts.map((o,i)=>{
   const b=el('button','','retail-thumb');b.type='button';
   b.setAttribute('aria-label',o.label+(o.tonal?' (preview only)':''));
   b.title=b.getAttribute('aria-label');
   const im=el('img');im.alt='';im.decoding='async';
   const source=new URL(o.src);
   const visual=item.q1&&source.pathname.match(/\/q1-2027\/(.+)\.webp$/);
   if(visual){
    const name='/merch/cultivated/variant-thumbs/'+visual[1];
    im.src=name+'-shirt.webp';im.width=192;im.height=192;b.append(im);
   }else{
    setCardImage(im,item.sku==='cultivated-tis-the-season-tee'?(o.label==='Black'?'tis-the-season-transparent.webp':o.label==='White'?'tis-the-season-white-thumbnail.png':o.src):o.src,'64px');
    b.append(im);
   }
   b.addEventListener('click',()=>select(i));thumbs.append(b);return b;
  });
  const price=el('p','','retail-price');price.dataset.fashionPrice='';price.setAttribute('aria-live','polite');
  const sized=item.sku!=='cultivated-tote';
  const size=sized?el('select','','retail-size'):null;
  if(size){
   size.setAttribute('aria-label','Size');size.required=true;
   const placeholder=el('option','Select Size');placeholder.value='';size.append(placeholder);
   for(const n of sizesFor(item.sku))size.append(el('option',n));
  }
  const pay=el('button','add to cart','retail-order');pay.dataset.fashionCheckout='';pay.type='button';pay.disabled=true;
  const remove=el('button','remove','retail-remove-selected');remove.type='button';remove.hidden=true;
  const chosen=()=>cart.find(x=>x.sku===item.sku&&x.opt===selected&&x.size===(size?.value||undefined));
  let available=false;
  function updateAction(){const exists=!!chosen();pay.textContent=exists?'✓ in cart':'add to cart';pay.disabled=!available||exists;remove.hidden=!exists;}
  size?.addEventListener('change',updateAction);
  pay.onclick=()=>{if(pay.disabled)return;if(size&&!size.reportValidity())return;if(countUnits(cart)+countUnits(heldSaved)>=pickupLimit){page.querySelector('[data-retail-announcement]').textContent='Your cart is full.';return;}cart.push({sku:item.sku,opt:selected,size:size?.value||undefined,quantity:1,...(isCharcoal(item.sku,opts[selected])?{confirmedColour:'Charcoal'}:{})});syncCart();updateAction();remove.focus();page.querySelector('[data-retail-announcement]').textContent=p.name+' added to cart.';};
  remove.onclick=()=>{const entry=chosen();if(!entry)return;cart=cart.filter(x=>x!==entry);syncCart();updateAction();pay.focus();page.querySelector('[data-retail-announcement]').textContent=p.name+' removed from cart.';};
  const message=el('p','','retail-status');message.dataset.fashionMessage='';message.setAttribute('role','status');
  const payment=el('div','','retail-payment'),actions=el('div','','retail-buy-actions');
  const previousLink=link('Previous item',{sku:previous.sku}), nextLink=link('Next item',{sku:next.sku});
  const prevArrow=el('span','‹','retail-neighbor-arrow'), nextArrow=el('span','›','retail-neighbor-arrow');
  prevArrow.setAttribute('aria-hidden','true');nextArrow.setAttribute('aria-hidden','true');
  previousLink.prepend(prevArrow);nextLink.append(nextArrow);
  const keep=link('Keep shopping');keep.className='retail-keep';
  // Keep native link semantics and the visual tab order on browsers that skip plain links.
  for(const action of [previousLink,nextLink,keep])action.tabIndex=0;
  const specs=garmentSpecs(item);
  const neighbors=el('nav','','retail-product-neighbors');
  neighbors.setAttribute('aria-label','Browse products');neighbors.append(previousLink,nextLink);
  actions.append(pay,remove,keep);
  const productShipping=el('p','* Free Ontario shipping on eligible orders over CA$350.','retail-product-shipping');
  const priceSize=el('div','','retail-price-size');
  if(size)priceSize.append(price,size);else{priceSize.classList.add('retail-price-only');priceSize.append(price);}
  payment.append(priceSize,actions,neighbors,productShipping,message);
  if(specs)payment.append(specs);
  const titleBlock=el('div','','retail-detail-title');titleBlock.append(h);if(item.limited||item.held&&!item.community)titleBlock.append(el('p','LIMITED EDITION','retail-edition'));
  const copy=productDescription(item);
  const description=copy?el('p',copy,'retail-description'):null;
  function describe(text){
   if(!description)return;
   const label=text.includes('navy heart-R')?'navy heart-R':'heart-R',at=item.sku==='community-white-tee'?text.indexOf(label):-1;
   if(at<0){description.textContent=text;return;}
   const mark=el('img');
   mark.src='/merch/cultivated/q1-community/community-heart-registration-navy.png';
   mark.alt='heart-shaped registered mark';
   mark.width=142;mark.height=170;
   Object.assign(mark.style,{height:'1.05em',width:'auto',verticalAlign:'-0.13em'});
   description.replaceChildren(text.slice(0,at),mark,text.slice(at+label.length));
  }
  describe(copy);
  details.append(titleBlock,choice,...(description?[description]:[]),thumbs,payment);
  row.append(media,details);panel.replaceChildren(row);
  const fitTitle=()=>{
   h.style.removeProperty('font-size');
   const available=titleBlock.clientWidth;
   const full=h.scrollWidth;
   if(available&&full>available){
    const start=parseFloat(getComputedStyle(h).fontSize);
    h.style.fontSize=Math.floor(start*(available-1)/full*10)/10+'px';
   }
  };
  fitTitle();
  if('ResizeObserver' in window){
   const titleSizer=new ResizeObserver(fitTitle);titleSizer.observe(titleBlock);
   cleanup=()=>titleSizer.disconnect();
  }
  function refreshPrice(){const x=opts[selected],cents=saleCents(item.sku,x.regularCents);if(x.regularCents!==cents)price.replaceChildren(...priceLabelNodes(x.regularCents,cents));else price.textContent=item.q1?'CAD '+formatCents(cents):formatCents(cents)+' CAD';}
  function showAvailability(cfg){
   available=!!(cfg&&checkoutPricingReady(cfg,[{sku:item.sku}])&&(cfg.pickup===true&&Array.isArray(cfg.pickupSkus)&&cfg.pickupSkus.includes(item.sku)||cfg.shipping===true&&Array.isArray(cfg.skus)&&cfg.skus.includes(item.sku)||carrierItemEligible(cfg,item.sku)));
   updateAction();message.hidden=available;
   if(!available){
    message.textContent=cfg&&!checkoutPricingReady(cfg,[{sku:item.sku}])?'Christmas pricing is updating. Refresh and try again.':cfg?'Not available to order.':'Couldn’t check order availability. ';
    if(!cfg){const retry=el('button','Try again','retail-retry');retry.type='button';retry.onclick=()=>select(selected);message.append(retry);}
   }
  }
  refreshRoutePromotion=cfg=>{if(christmasSkus.has(item.sku)){refreshPrice();showAvailability(cfg);}};
  async function select(i){
   selected=i;const x=opts[i],token=++serial;
   hero.src=x.src;hero.style.setProperty('--retail-art-center-y',Number.isFinite(x.centerY)?x.centerY+'%':'0%');hero.alt=p.name+' · '+x.label;choice.textContent=x.blank||x.label;refreshPrice();
   if(description)describe(productDescription(item,item.q1?x:x.label));
   buttons.forEach((b,n)=>b.setAttribute('aria-pressed',String(n===i)));
   message.hidden=false;message.textContent='Checking order availability…';available=false;updateAction();
   if(item.q1&&(item.held||x.tonal||!validHost())){
    if(item.held){message.hidden=true;return;}
    message.textContent=x.tonal?'Tonal graphic preview. Ordering is not open.':'Private review. No payment is taken.';
    return;
   }
   const cfg=await orderAvailability();
   if(token!==serial)return;
   refreshPrice();showAvailability(cfg);
  }
  cleanup=()=>{serial++;if(productPhoto?.dialog.open)productPhoto.dialog.close();};
  // Owned catalogue deep links are initial choices only. Never add to cart,
  // bypass order availability, accept preview-only ink, or reuse across products.
  const request=new URL(location.href).searchParams;
  const variantTokens=request.getAll('variant'), sizeTokens=request.getAll('size');
  if(item.sku==='cultivated-tote'&&variantTokens.length===1&&p.retiredToteVariants?.some(v=>v.label===variantTokens[0])){
   const retired=el('p','That Holiday tote design has been retired. Only the Plain tote is offered.','retail-help');
   retired.setAttribute('role','status');payment.prepend(retired);
  }
  const skuTokens=request.getAll('product');
  const consistentSku=skuTokens.length===0||(skuTokens.length===1&&skuTokens[0]===item.sku);
  let initial=item.default??0;
  const exactIndex=variantTokens.length===1?opts.findIndex(o=>o.label===variantTokens[0]&&!o.tonal):-1;
  const allowedTote=item.sku!=='cultivated-tote'||p.designVariants?.some(o=>o.label===variantTokens[0]&&o.orderable===true);
  const exactSize=size?sizeTokens.length===1&&sizesFor(item.sku).includes(sizeTokens[0]):sizeTokens.length===0;
  if(consistentSku&&!item.held&&!item.limited&&exactIndex>=0&&allowedTote&&exactSize){
   initial=exactIndex;if(size)size.value=sizeTokens[0];
  }
  select(initial);
  return h;
 }
 // Hide an undecoded or failed listing image, not its link or reserved space.
 // Keep its approved URL in place; the browser can recover on a new load.
 function showSnowmanArtWhenReady(image, item, frame=false){
  image.dataset.snowmanArt='';
  const reveal=()=>{image.dataset.snowmanArt=image.complete&&image.naturalWidth>0?'ready':'';};
  image.addEventListener('load',reveal);
  image.addEventListener('error',()=>{image.dataset.snowmanArt='';});
  const src=snowmanOptions(item)[0].src;
  if(frame&&framedSource(src)){image.dataset.shopScaleOriginal=cardImages?.key(src)||src;image.dataset.garmentFramed='';image.width=1128;image.height=1128;}
  const chosen=frame?(framedSource(src)||src):src;
  if(image.dataset.cardSource!==cardImages?.key(chosen))setCardImage(image,chosen);
  reveal();
 }
 let selectedIndexCategory='all';
 document.addEventListener('pointerdown',event=>{
  const open=page.querySelector('.retail-category-nav[data-open]');
  if(open&&!open.contains(event.target))open.querySelector('.retail-category-toggle').click();
 });
 const indexCategories=[
  ['all','All Products'],['new','New'],['sale','Sale'],['tees','T-shirts'],['hoodies','Hoodies'],
  ['sweats','Sweatshirts'],['bags','Bags'],['accessories','Accessories']
 ];
 const indexProductType=name=>
  /hoodie|hooded/i.test(name)?'hoodies':
  /crewneck|sweatshirt|sweater/i.test(name)?'sweats':
  /t[- ]?shirt|tee/i.test(name)?'tees':
  /tote|bag/i.test(name)?'bags':'accessories';
 const indexIsNew=item=>item.q1===true||item.community===true;
 function categoryLabel(label){
  const left=el('span','[','retail-category-bracket'),right=el('span',']','retail-category-bracket');
  left.setAttribute('aria-hidden','true');right.setAttribute('aria-hidden','true');
  return [left,document.createTextNode(label),right];
 }
 function visualIndex(){
  const h=el('h1','Shop','sr-only');h.tabIndex=-1;
  const strip=el('div','','retail-strip');strip.tabIndex=0;strip.setAttribute('role','region');strip.setAttribute('aria-label','Product designs');
  let idle;strip.addEventListener('scroll',()=>{strip.dataset.scrolling='';clearTimeout(idle);idle=setTimeout(()=>delete strip.dataset.scrolling,550);},{passive:true});
  const items=[...launch.filter(indexIsNew),...launch.filter(item=>!indexIsNew(item)),...grid.querySelectorAll('.cultivated-teaser')];
  for(const item of items){
   const future=item instanceof HTMLElement;
   const original=future?item:grid.querySelector('#'+item.card);
   const article=el('article');article.dataset.row=original.id;
   const name=future?original.querySelector('h3').textContent:products[item.sku].name;
   const display=el('div','','retail-strip-image');
   if(!future&&item.sku==='cultivated-tote'&&products[item.sku].designVariants.length>1){
    for(const o of optionList(item,products[item.sku])){
     const col=el('span','','retail-tote-art'), img=el('img');img.loading='lazy';setCardImage(img,o.src,'96px');img.alt=o.label;
     img.style.setProperty('--print-y','70.2%');col.append(img);display.append(col);
    }
    display.classList.add('retail-tote-strip');
   }else{const template=original.querySelector('.product-media img'),image=el('img');
    for(const attr of template.attributes)if(!['src','srcset','sizes','data-card-source','data-garment-framed','data-shop-scale-original'].includes(attr.name))image.setAttribute(attr.name,attr.value);
    image.loading='lazy';const source=item.community?item.options[item.default].src:(template.dataset.shopScaleOriginal||template.dataset.cardSource||template.getAttribute('src'));
    if(!future&&item.sku==='cultivated-tote'){
     // A single Plain tote uses the complete existing print window, not one
     // cell in the retired six-design grid. Keep its established print anchor.
     article.style.setProperty('--print-y','70.2%');
     setCardImage(image,optionList(item,products[item.sku])[0].src);
    }else if(!future&&[...snowman,...dec06,...dec08].includes(item))showSnowmanArtWhenReady(image,item);else if(source)setCardImage(image,source);
    image.alt='';display.append(image);}
   if(future){article.setAttribute('aria-label',name+' · Coming soon');article.append(display);}
   else{const a=link('',{sku:item.sku});a.setAttribute('aria-label',name);a.append(display,keepTeeTogether(el('h2',name)));const pp=el('p','','retail-index-price');pp.append(...priceLabelNodes(item.cents,saleCents(item.sku,item.cents),item.sku==='cultivated-tote'&&products[item.sku].designVariants.length>1?'From ':''));article.append(a,pp);}
   strip.append(article);
  }
  index.replaceChildren(h,strip);return h;
 }
 function attachProductCategories(){
  const cards=[];
  for(const item of launch){
   const card=grid.querySelector('#'+item.card);
   if(!card)continue;
   card.dataset.category=indexProductType(products[item.sku].name);
   card.toggleAttribute('data-new-product',indexIsNew(item));card.toggleAttribute('data-sale-product',saleEligibleSkus.has(item.sku));cards.push(card);
  }
  for(const card of grid.querySelectorAll('.cultivated-teaser')){
   card.dataset.category=indexProductType(card.querySelector('h3').textContent);
   card.removeAttribute('data-new-product');card.removeAttribute('data-sale-product');cards.push(card);
  }
  const more=grid.querySelector('.cultivated-teasers');
  const features=grid.querySelector('.cultivated-featured-grid');
  let viewport=grid.querySelector('.retail-catalog-viewport');
  if(!viewport&&features){
   viewport=el('div','','retail-catalog-viewport');
   viewport.tabIndex=0;viewport.id='cultivated-catalog';
   viewport.setAttribute('role','region');viewport.setAttribute('aria-label','All Products grid');
   features.before(viewport);viewport.append(features);if(more)viewport.append(more);
   viewport.addEventListener('keydown',event=>{
    if(event.target!==viewport||!['ArrowDown','ArrowUp','PageDown','PageUp','Home','End'].includes(event.key))return;
    event.preventDefault();
    const row=parseFloat(getComputedStyle(features).gridAutoRows)||0;
    const gap=parseFloat(getComputedStyle(features).rowGap)||0;
    const step=row+gap;if(!step)return;
    const position=Math.round(viewport.scrollTop/step);
    const top=event.key==='Home'?0:event.key==='End'?viewport.scrollHeight:(position+(['ArrowDown','PageDown'].includes(event.key)?1:-1))*step;
    viewport.scrollTo({top,behavior:'instant'});
   });
  }
  const activeButton=document.activeElement?.closest('.retail-category-nav button')?.dataset.categoryFilter;
  const categories=el('div','','retail-category-nav');categories.setAttribute('role','group');categories.setAttribute('aria-label','Product categories');
  const toggle=el('button','','retail-category-toggle');toggle.type='button';
  toggle.setAttribute('aria-controls','cultivated-category-options');toggle.setAttribute('aria-expanded','false');
  const options=el('div','','retail-category-options');options.id='cultivated-category-options';
  const setOpen=open=>{categories.toggleAttribute('data-open',open);toggle.setAttribute('aria-expanded',String(open));};
  toggle.addEventListener('click',()=>setOpen(!categories.hasAttribute('data-open')));
  categories.addEventListener('keydown',event=>{
   if(event.key==='Escape'&&categories.hasAttribute('data-open')){setOpen(false);toggle.focus();}
  });
  categories.append(toggle,options);
  const summary=el('p','','sr-only');summary.setAttribute('role','status');
  const matches=(item,id)=>id==='all'||(id==='new'?item.hasAttribute('data-new-product'):id==='sale'?item.hasAttribute('data-sale-product'):item.dataset.category===id);
  const available=indexCategories.filter(([id])=>id==='all'||cards.some(item=>matches(item,id)));
  const requested=new URL(location.href).searchParams.getAll('category');
  const saleRequested=requested.length===1&&requested[0]==='sale';
  if(saleRequested&&available.some(([id])=>id==='sale'))selectedIndexCategory='sale';
  else if(selectedIndexCategory==='sale'||!available.some(([id])=>id===selectedIndexCategory))selectedIndexCategory='all';
  if(saleRequested&&promoResolved&&!available.some(([id])=>id==='sale')){const u=new URL(location.href);u.searchParams.delete('category');history.replaceState(history.state,'',u.pathname+u.search+u.hash);}
  const apply=()=>{
   let count=0;
   for(const item of cards){
    const visible=matches(item,selectedIndexCategory);
    item.hidden=!visible;if(visible)count++;
   }
   for(const b of options.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.categoryFilter===selectedIndexCategory));
   const label=available.find(([id])=>id===selectedIndexCategory)?.[1]||'All Products';
   const heading=grid.querySelector('#drop');if(heading){heading.dataset.defaultTitle??=heading.textContent;heading.textContent=selectedIndexCategory==='sale'?'Christmas Sale':heading.dataset.defaultTitle;}
   const selectedLabel=el('span');selectedLabel.append(...categoryLabel(label));toggle.replaceChildren(selectedLabel);toggle.dataset.selectedCategory=selectedIndexCategory;
   toggle.setAttribute('aria-label','Product categories: '+label);
   summary.textContent=count+(count===1?' product':' products');
   if(features)features.hidden=!Array.from(features.children).some(card=>!card.hidden);
   if(more)more.hidden=!cards.some(card=>more.contains(card)&&!card.hidden);
   closeCartToColumns();
  };
  for(const [id,label] of available){
   const b=el('button');b.type='button';b.dataset.categoryFilter=id;b.setAttribute('aria-label',label);b.append(...categoryLabel(label));
   b.addEventListener('click',()=>{
    selectedIndexCategory=id;const u=new URL(location.href);if(id==='sale')u.searchParams.set('category','sale');else u.searchParams.delete('category');history.replaceState(history.state,'',u.pathname+u.search+u.hash);apply();if(viewport)viewport.scrollTop=0;
    if(categories.hasAttribute('data-open')){setOpen(false);toggle.focus();}
   });
   options.append(b);
  }
  page.querySelector('.retail-category-nav')?.remove();
  grid.querySelector('.retail-category-summary')?.remove();
  summary.classList.add('retail-category-summary');
  grid.prepend(categories,summary);
  mountFooterDock();
  apply();
  if(activeButton)categories.querySelector('[data-category-filter="'+activeButton+'"]')?.focus({preventScroll:true});
 }
 for(const item of launch){
  const card=grid.querySelector('#'+item.card);
  if(item.sku==='cultivated-tote')setCardImage(card.querySelector('.product-media img'),optionList(item,products[item.sku])[0].src);
  const media=card.querySelector('.media-trigger'), title=card.querySelector('.detail-trigger');
  if(media){const a=link('',{sku:item.sku});a.className='retail-media-link';a.setAttribute('aria-label','View '+products[item.sku].name);media.replaceWith(a);}
  if(title){const a=link(products[item.sku].name,{sku:item.sku});a.className='retail-product-link';title.replaceWith(a);}
  if(pilot?.path(item.sku))for(const a of card.querySelectorAll('.retail-media-link,.retail-product-link'))a.href=route({sku:item.sku});
  formatCaption(card,item);
 }
 const foot=page.querySelector('.retail-foot-nav');foot.hidden=false;
 const footer=foot.parentElement;page.append(footer);page.setAttribute('data-retail-footer-layout','');
 footer.setAttribute('role','contentinfo');footer.setAttribute('aria-label','Store footer');
 const mobileDock=el('div','','retail-mobile-footer-dock');mobileDock.hidden=true;footer.append(mobileDock);
 const saleStrip=el('p','','retail-flash-footer');saleStrip.hidden=true;footer.append(saleStrip);
 function mountFooterDock(){
  const isMobile=mobileCart.matches,routeName=page.dataset.retailRoute,cats=page.querySelector('.retail-category-nav');
  mobileDock.hidden=!isMobile||routeName==='cart'||routeName==='product';
  if(routeName==='product'){
   const info=panel.querySelector('.retail-product-info');
   if(info){
    let row=info.querySelector('.retail-product-cart-control');
    if(!row){row=el('div','','retail-product-cart-control');info.prepend(row);}
    if(cartTrigger.parentElement!==row)row.append(cartTrigger);
   }else if(cartTrigger.parentElement!==nav)cartHome.after(cartTrigger);
   if(cats&&cats.parentElement===mobileDock)grid.prepend(cats);
  }else if(isMobile&&routeName!=='cart'){
   if(cartTrigger.parentElement!==mobileDock)mobileDock.append(cartTrigger);
   if(routeName==='shop'&&cats&&cats.parentElement!==mobileDock)mobileDock.prepend(cats);
   else if(routeName!=='shop'&&cats&&cats.parentElement===mobileDock)grid.prepend(cats);
  }else{
   if(cartTrigger.parentElement!==nav)cartHome.after(cartTrigger);
   if(cats&&cats.parentElement===mobileDock)grid.prepend(cats);
  }
 }
 mobileCart.addEventListener('change',()=>{mountFooterDock();closeCartToColumns();});
 function applySaleReadiness(cfg){
  const first=!promoResolved,prior=Boolean(saleConfig),priorSkus=[...saleEligibleSkus].join('|');promoResolved=true;
  saleConfig=christmasReady(cfg)?cfg:null;
  saleEligibleSkus=new Set(saleConfig?promotion.eligible(cfg,carrierItemEligible).filter(sku=>sku!==retiredSnowman.sku):[]);
  clearTimeout(promoExpiry);const endsAt=saleConfig?.christmasSale?.endsAt;
  if(Number.isSafeInteger(endsAt))promoExpiry=setTimeout(()=>applySaleReadiness(undefined),Math.max(0,Math.min(2147483647,endsAt-Date.now()+10)));
  const on=Boolean(saleConfig)&&saleEligibleSkus.size>0;
  saleStrip.hidden=!on&&!flashActive();saleStrip.textContent=on?promotion.label(false):flashActive()?'FLASH SALE: 25% OFF · ENDS DEC 30, 9:12 P.M. ET':'';
  if(first||prior!==Boolean(saleConfig)||priorSkus!==[...saleEligibleSkus].join('|')){
   for(const item of launch){const card=grid.querySelector('#'+item.card);if(card)formatCaption(card,item);const pp=index.querySelector('[data-row="'+item.card+'"] .retail-index-price');if(pp)pp.replaceChildren(...priceLabelNodes(item.cents,saleCents(item.sku,item.cents),item.sku==='cultivated-tote'&&products[item.sku].designVariants.length>1?'From ':''));}
   if(page.dataset.retailRoute==='shop')attachProductCategories();
   refreshRoutePromotion(cfg);
  }
  syncCart();
 }
 for(const [sel,options] of [['[data-foot-shop]',{all:true}],['[data-foot-all]',{}]]){
  const a=foot.querySelector(sel);a.href=route(options);a.dataset.retailLink='';
 }
 const title= document.title;
 const orderStatus=el('p','','retail-help');
 orderStatus.setAttribute('role','status');
 orderStatus.hidden=true;
 nav.after(orderStatus);
 let shopPaletteSet=false;
 const garmentFrames={"wave-2/cultivated-dear-santa-letter-tee-black-approved.webp":"/merch/cultivated/shop-framing/wave-2-cultivated-dear-santa-letter-tee-black-approved.webp","wave-2/cultivated-dear-santa-letter-tee-white-approved.webp":"/merch/cultivated/shop-framing/wave-2-cultivated-dear-santa-letter-tee-white-approved.webp","wave-2/cultivated-on-ice-tee-black-approved.webp":"/merch/cultivated/shop-framing/wave-2-cultivated-on-ice-tee-black-approved.webp","wave-2/cultivated-on-ice-tee-white-approved.webp":"/merch/cultivated/shop-framing/wave-2-cultivated-on-ice-tee-white-approved.webp","wave-2/cultivated-santa-shush-tee-black-approved.webp":"/merch/cultivated/shop-framing/wave-2-cultivated-santa-shush-tee-black-approved.webp","wave-2/cultivated-santa-shush-tee-white-approved.webp":"/merch/cultivated/shop-framing/wave-2-cultivated-santa-shush-tee-white-approved.webp","wave-2/cultivated-snow-globe-tee-black-approved.webp":"/merch/cultivated/shop-framing/wave-2-cultivated-snow-globe-tee-black-approved.webp","wave-2/cultivated-snow-globe-tee-white-approved.webp":"/merch/cultivated/shop-framing/wave-2-cultivated-snow-globe-tee-white-approved.webp","wave-2/cultivated-snowman-tee-alt-black-approved.webp":"/merch/cultivated/shop-framing/wave-2-cultivated-snowman-tee-alt-black-approved.webp","wave-2/cultivated-snowman-tee-alt-white-approved.webp":"/merch/cultivated/shop-framing/wave-2-cultivated-snowman-tee-alt-white-approved.webp","wave-2/cultivated-snowman-tee-black-approved.webp":"/merch/cultivated/shop-framing/wave-2-cultivated-snowman-tee-black-approved.webp","wave-2/cultivated-snowman-tee-white-approved.webp":"/merch/cultivated/shop-framing/wave-2-cultivated-snowman-tee-white-approved.webp","basics/3c-logo-hooded-sweater-black.webp":"/merch/cultivated/shop-framing/basics-3c-logo-hooded-sweater-black-v2.webp","basics/3c-logo-hooded-sweater-ivory.webp":"/merch/cultivated/shop-framing/basics-3c-logo-hooded-sweater-ivory-v2.webp","basics/3c-logo-t-shirt-black-high-guide.webp":"/merch/cultivated/shop-framing/basics-3c-logo-t-shirt-black-high-guide.webp","basics/3c-logo-t-shirt-black.webp":"/merch/cultivated/shop-framing/basics-3c-logo-t-shirt-black.webp","basics/3c-logo-t-shirt-white.webp":"/merch/cultivated/shop-framing/basics-3c-logo-t-shirt-white.webp","basics/wordmark-hooded-sweater-black.webp":"/merch/cultivated/shop-framing/basics-wordmark-hooded-sweater-black-v2.webp","basics/wordmark-hooded-sweater-ivory.webp":"/merch/cultivated/shop-framing/basics-wordmark-hooded-sweater-ivory-v2.webp","basics/wordmark-sweater-black.webp":"/merch/cultivated/shop-framing/basics-wordmark-sweater-black.webp","basics/wordmark-sweater-ivory.webp":"/merch/cultivated/shop-framing/basics-wordmark-sweater-ivory.webp","basics/wordmark-t-shirt-black-high-guide.webp":"/merch/cultivated/shop-framing/basics-wordmark-t-shirt-black-high-guide.webp","basics/wordmark-t-shirt-black.webp":"/merch/cultivated/shop-framing/basics-wordmark-t-shirt-black.webp","basics/wordmark-t-shirt-white.webp":"/merch/cultivated/shop-framing/basics-wordmark-t-shirt-white.webp","private-drop/photo-tee-high-guide.webp":"/merch/cultivated/shop-framing/private-drop-photo-tee-high-guide.webp","private-drop/photo-crewneck.png":"/merch/cultivated/shop-framing/private-drop-photo-crewneck.webp","private-drop/photo-hoodie-print-scale.png":"/merch/cultivated/shop-framing/private-drop-photo-hoodie-print-scale-v2.webp","high-guide-transparent.webp":"/merch/cultivated/shop-framing/high-guide-transparent.webp","tis-the-season-shop-frame.webp":"/merch/cultivated/shop-framing/tis-the-season-shop-frame.webp"};
 const framedSource=value=>{
  if(!value)return null;
  const path=new URL(value,new URL('/merch/cultivated/',location.origin)).pathname;
  const prefix='/merch/cultivated/';
  return path.startsWith(prefix)?garmentFrames[path.slice(prefix.length)]??null:null;
 };
 function frameGarmentMedia(node){
  if(!node.closest('.grid .product-media'))return;
  const attr=node.matches('source')?'srcset':'src';
  const src=node.getAttribute(attr), next=framedSource(src);
  if(!next)return;
  if(attr==='src'){node.dataset.shopScaleOriginal=new URL(src,new URL('/merch/cultivated/',location.origin)).href;node.dataset.garmentFramed='';node.width=1128;node.height=1128;}
  if(attr==='src')setCardImage(node,next);else if(!cardImages?.source(node,next))node.setAttribute(attr,next);
 }
 const frameObserver=new MutationObserver(entries=>{
  for(const entry of entries){
   if(entry.type==='attributes')frameGarmentMedia(entry.target);
   else for(const node of entry.addedNodes)if(node.nodeType===1){
    if(node.matches('img,source'))frameGarmentMedia(node);
    else node.querySelectorAll('img,source').forEach(frameGarmentMedia);
   }
  }
 });
 frameObserver.observe(grid,{subtree:true,childList:true,attributes:true,attributeFilter:['src','srcset']});
 grid.querySelectorAll('.product-media img,.product-media source').forEach(frameGarmentMedia);
 function setShopPalette(){
  // Keep the same mix while navigating or reloading this tab. No user ID or cart state.
  const key='cultivated-shop-palette-v1';
  let choices;
  try{choices=JSON.parse(sessionStorage.getItem(key));}catch{}
  if(!Array.isArray(choices)||choices.length!==4||choices.some((x,i)=>!Number.isInteger(x)||x<0||x>(i===0?2:1))){
   choices=[Math.floor(Math.random()*3),...Array.from({length:3},()=>Math.floor(Math.random()*2))];
   try{sessionStorage.setItem(key,JSON.stringify(choices));}catch{}
  }
  const fleece=['cultivated-wordmark-sweater','cultivated-wordmark-hooded-sweater','cultivated-3c-logo-hooded-sweater'];
  const picks=[...fleece.filter((_,i)=>i!==choices[0]),...[
   ['cultivated-snowman-tee','cultivated-snowman-tee-alt'],
   ['cultivated-on-ice-tee','cultivated-snow-globe-tee'],
   ['cultivated-santa-shush-tee','cultivated-dear-santa-letter-tee']
  ].map((pair,i)=>pair[choices[i+1]])];
  for(const sku of picks){
   const item=bySku.get(sku);
   if(!item)continue;
   const product=products[sku], choice=optionList(item,product).find(o=>o.label==='White'||o.label==='Ivory');
   const image=grid.querySelector('#'+item.card+' .product-media img');
   if(!image||!choice)continue;
   // The catalog strip clones just the img, so its approved default art stays intact.
   const picture=el('picture'),source=el('source'),defaultAlt=image.alt;
   if(item.catalogWave)image.dataset.shopWave='';
   if(!cardImages?.source(source,framedSource(choice.src)||choice.src)){source.srcset=choice.src;source.type='image/webp';}
   image.before(picture);picture.append(source,image);
   image.alt=product.name+' in '+choice.label;
   image.addEventListener('error',()=>{
    if(!source.isConnected||source.dataset.cardSource)return;
    source.remove();image.alt=defaultAlt;
   });
  }
 }
 function show(focus){
  cleanup();cleanup=()=>{};refreshRoutePromotion=()=>{};const q=new URL(location.href).searchParams;
  const returned=q.get('checkout')||q.get('shipping');
  orderStatus.hidden=returned!=='complete'&&returned!=='cancelled';
  orderStatus.textContent=returned==='complete'?'Back from Stripe. Check your payment confirmation before placing another order.':returned==='cancelled'?'Checkout was canceled. Your cart is still here.':'';
  const isRetired=q.get('product')===retiredSnowman.sku;
  const isHeld=isRetired||!combinedMounted&&(combined?.isPath(location.pathname)||combined?.isSku(q.get('product')));
  const item=bySku.get(pilotPage()||q.get('product')),all=!item&&!isHeld&&q.get('view')==='all',cartView=!item&&!isHeld&&q.get('view')==='cart';
  grid.hidden=!!item||all||cartView||isHeld;panel.hidden=!item&&!cartView&&!isHeld;index.hidden=!all;nav.hidden=false;
  if(isHeld){
   const pending=!isRetired&&combinedReadiness==='pending';
   const h=el('h1',pending?'Loading product…':!isRetired&&combinedReadiness==='unreachable'?'Could not load this product':'This product is not available');
   if(pending)h.setAttribute('role','status');
   const back=el('a','Keep shopping');back.href=pilot.base;
   panel.replaceChildren(h);
   if(!pending){
    if(!isRetired&&combinedReadiness==='unreachable'){const retry=el('button','Try again');retry.type='button';retry.addEventListener('click',()=>location.reload());panel.append(retry);}
    panel.append(back);
   }
  }
  page.dataset.retailRoute=item?'product':isHeld?'held':all?'all':cartView?'cart':'shop';
  mountShopStage(all?index:page.dataset.retailRoute==='shop'?grid:null);
  mountFooterDock();
  if(page.dataset.retailRoute==='shop'){
   if(!shopPaletteSet){
    shopPaletteSet=true;
    // Install the chosen picture source before giving it a default src.
    // Avoid requesting a Black pre-load for a White card or a hidden Shop.
    setShopPalette();
    for(const d of snowman){
     const image=grid.querySelector('#'+d.card+' .product-media img');
     if(bySku.has(d.sku)&&image)showSnowmanArtWhenReady(image,d,true);
    }
   }
   attachProductCategories();
  }
  for(const a of foot.querySelectorAll('[data-foot-shop],[data-foot-all]'))a.removeAttribute('aria-current');
  if(!item&&!cartView&&!isHeld)foot.querySelector(all?'[data-foot-shop]':'[data-foot-all]')?.setAttribute('aria-current','page');
  const h=item?detail(item):isHeld?panel.querySelector('h1'):all?visualIndex():cartView?savedCart():grid.querySelector('h1');mountFooterDock();syncCart();
  document.title=item?products[item.sku].name+' | Cultivated Shop':all?'Shop | CULTIVATED':cartView?'Your Cart | Cultivated Shop':'All Products | CULTIVATED';
  if(focus){scrollShopTo(0);if(h){h.tabIndex=-1;h.focus({preventScroll:true});}}
 }
 function scrollShopTo(y){
  if(mobileCart.matches&&page.dataset.retailRoute!=='cart')page.scrollTo(0,y);
  else window.scrollTo(0,y);
 }
 function closeMobileCart(){
  if(mobileCartReturn&&history.state?.cultivatedMobileCart===true){history.back();return;}
  history.replaceState({},'',route());show(true);cartTrigger.focus({preventScroll:true});
 }
 document.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||e.defaultPrevented||!mobileCart.matches||page.dataset.retailRoute!=='cart'||document.querySelector('dialog[open]'))return;
  e.preventDefault();closeMobileCart();
 });
 function openWithSignal(a){
  window.cultivatedSignalWipe?.();
  history.pushState({},'',a.href);show(true);
 }
 document.addEventListener('click',e=>{const a=e.target.closest?.('[data-retail-link]');if(!a||e.defaultPrevented||e.button!==0||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
  const next=new URL(a.href);
  const navSku=pilot?.skuAt(next.pathname)||next.searchParams.get('product');
  const storeHome=next.pathname==='/merch/cultivated/'&&!navSku&&
    (!next.searchParams.has('view')||next.searchParams.get('view')==='all');
  const navigatesStore=next.origin===location.origin&&next.href!==location.href&&(storeHome||bySku.has(navSku));
  if(navigatesStore){e.preventDefault();openWithSignal(a);return;}
  if(a===cartTrigger&&mobileCart.matches&&page.dataset.retailRoute!=='cart'){
   e.preventDefault();mobileCartReturn={href:location.href,y:page.scrollTop};history.pushState({cultivatedMobileCart:true},'',a.href);show(true);return;
  }
  if(new URL(a.href).pathname!==location.pathname)return;
  e.preventDefault();history.pushState({},'',a.href);show(true);
 });
 window.addEventListener('popstate',()=>{
  if(mobileCartReturn?.href===location.href&&page.dataset.retailRoute==='cart'){
   const {y}=mobileCartReturn;mobileCartReturn=null;show(false);
   requestAnimationFrame(()=>{scrollShopTo(y);cartTrigger.focus({preventScroll:true});});
  }else show(true);
 });
 async function loadSnowman(){
  if(!validHost())return;
  const cards=snowman.map(d=>grid.querySelector('#'+d.card));
  const liveGrid=grid.querySelector('.grid:not(.cultivated-teaser-grid)');
  if(!liveGrid||cards.some(c=>!c?.querySelector('.product-media img')||!c?.querySelector('.caption h3')||!c?.querySelector('.product-meta')))return;
  snowman.forEach((d,i)=>{
   const card=cards[i];products[d.sku]={name:d.name,description:"Holiday '26 graphic tee. Front graphic: "+d.graphic+" in (W × H)."};
   bySku.set(d.sku,d);launch.push(d);
   const im=card.querySelector('img');im.alt=d.name+' in Black';
   const a=link('',{sku:d.sku});a.className='retail-media-link';a.setAttribute('aria-label','View '+d.name);im.before(a);
   const title=card.querySelector('.caption h3');const h=el('h2');const t=link(d.name,{sku:d.sku});t.className='retail-product-link';h.append(t);title.replaceWith(h);
   formatCaption(card,d);
   card.classList.remove('cultivated-teaser');liveGrid.append(card);
  });
 }
 loadSnowman();
 async function loadDec06(){
  if(!validHost())return;
  const cards=dec06.map(d=>grid.querySelector('#'+d.card));
  const liveGrid=grid.querySelector('.grid:not(.cultivated-teaser-grid)');
  if(!liveGrid||cards.some(c=>!c?.querySelector('.product-media img')||!c?.querySelector('.caption h3')||!c?.querySelector('.product-meta')))return;
  dec06.forEach((d,i)=>{
   const card=cards[i];products[d.sku]={name:d.name,description:"Holiday '26 graphic tee. Front graphic: "+d.graphic+" in (W × H)."};
   bySku.set(d.sku,d);launch.push(d);
   const im=card.querySelector('img');im.alt=d.name+' in Black';
   const a=link('',{sku:d.sku});a.className='retail-media-link';a.setAttribute('aria-label','View '+d.name);im.before(a);
   const title=card.querySelector('.caption h3');const h=el('h2');const t=link(d.name,{sku:d.sku});t.className='retail-product-link';h.append(t);title.replaceWith(h);
   formatCaption(card,d);
   card.classList.remove('cultivated-teaser');liveGrid.append(card);
  });
  // Render the approved card derivative lazily; failed imagery stays hidden while links remain usable.
  dec06.forEach((d,i)=>{const target=cards[i].querySelector('.product-media img');target.loading='lazy';showSnowmanArtWhenReady(target,d,true);});
 }
 loadDec06();
 async function loadDec08(){
  if(!validHost())return;
  const cards=dec08.map(d=>grid.querySelector('#'+d.card));
  const liveGrid=grid.querySelector('.grid:not(.cultivated-teaser-grid)');
  if(!liveGrid||cards.some(c=>!c?.querySelector('.product-media img')||!c?.querySelector('.caption h3')||!c?.querySelector('.product-meta')))return;
  dec08.forEach((d,i)=>{
   const card=cards[i];products[d.sku]={name:d.name,description:"Holiday '26 graphic tee. Front graphic: "+d.graphic+" in (W × H)."};
   bySku.set(d.sku,d);launch.push(d);
   const im=card.querySelector('img');im.alt=d.name+' in Black';
   const a=link('',{sku:d.sku});a.className='retail-media-link';a.setAttribute('aria-label','View '+d.name);im.before(a);
   const title=card.querySelector('.caption h3');const h=el('h2');const t=link(d.name,{sku:d.sku});t.className='retail-product-link';h.append(t);title.replaceWith(h);
   formatCaption(card,d);
   card.classList.remove('cultivated-teaser');liveGrid.append(card);
  });
  // Render the approved card derivative lazily; failed imagery stays hidden while links remain usable.
  dec08.forEach((d,i)=>{const target=cards[i].querySelector('.product-media img');target.loading='lazy';showSnowmanArtWhenReady(target,d,true);});
 }
 loadDec08();
 // Resolve deep links with the complete catalog before mounting the route.
 show(false);
 if(validHost()){
  orderAvailability();
  setInterval(()=>{if(!document.hidden)orderAvailability();},30000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)orderAvailability();});
 }
 if(combined&&validHost())orderAvailability().then(cfg=>{
  combinedReadiness=cfg?'resolved':'unreachable';
  if(combinedMounted)return;
  if(!combined.approved(cfg)){
   if(combined.isPath(location.pathname)||combined.isSku(new URL(location.href).searchParams.get('product'))||(heldSaved.length&&page.dataset.retailRoute==='cart'))show(false);
   return;
  }
  combinedMounted=true;
  combined.mount(grid.querySelector('.grid'),products);
  pilot.register(combined.items);
  launch.unshift(...combined.items);
  for(const item of combined.items){
   bySku.set(item.sku,item);
   const combinedCard=grid.querySelector('#'+item.card);
   if(combinedCard)formatCaption(combinedCard,item);
  }
  cart=entries([...cart,...heldSaved]);
  heldSaved=heldSaved.filter(isRetiredSaved);
  const q=new URL(location.href).searchParams;
  // Only carts without unresolved valid group lines can already have a checkout
  // form. Preserve such a form and its values; held carts are rendered afresh.
  if(q.get('view')==='cart'&&panel.querySelector('.retail-checkout')){syncCart();return;}
  // A late catalog response must not replace an already usable product
  // form and discard a size, colour or the shopper's current focus.
  if(page.dataset.retailRoute==='product'&&panel.querySelector('.retail-product')){syncCart();return;}
  show(false);
 }).catch(()=>{
  combinedReadiness='unreachable';
  if(heldSaved.length&&page.dataset.retailRoute==='cart')show(false);
 });

})();
