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
 const currency=new Intl.NumberFormat('en-CA',{style:'currency',currency:'CAD'});
 const optionList=(d,p)=>p.designVariants
   ?p.designVariants.map(v=>({...v,src:'../'+v.image+'.'+v.extension}))
   :p.colorMockups
    ?p.colorMockups.filter(v=>v.preorder===true).map(v=>({...v,cents:d.cents,src:'../'+v.image+'.jpg'}))
    :[{label:'Washed Charcoal',cents:d.cents,src:'../'+p.images[0]+'.'+p.imageFormat}];
 const el=(tag,text,cl)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cl)n.className=cl;return n;};
 function route({sku,all,cartView}={}){const url=new URL(location.href);url.searchParams.delete('product');url.searchParams.delete('view');url.hash='';
  if(sku)url.searchParams.set('product',sku);if(all||cartView)url.searchParams.set('view',cartView?'cart':'all');return url.pathname+url.search;}
 function link(text,options={}){const a=el('a',text);a.href=route(options);a.dataset.retailLink='';return a;}
 function actionUrl(raw){try{const u=new URL(raw);return u.origin==='https://buy.stripe.com'&&!u.username&&!u.password&&!u.search&&!u.hash&&/^\/[A-Za-z0-9]+$/.test(u.pathname)&&!u.pathname.toLowerCase().startsWith('/test')?u.href:'';}catch{return '';}}
 function currentVerified(item){const a=grid.querySelector('#'+item.card+' '+item.action);return a&&!a.hidden?actionUrl(a.querySelector('a')?.getAttribute('href')):'';}
 const storage='cultivated-stock-cart-v1';
 const entries=(raw)=>Array.isArray(raw)?raw.slice(0,24).filter((x,i,a)=>x&&typeof x.sku==='string'&&Number.isInteger(x.opt)&&bySku.has(x.sku)&&optionList(bySku.get(x.sku),products[x.sku])[x.opt]&&a.findIndex(y=>y?.sku===x.sku&&y?.opt===x.opt)===i):[];
 let cart=[];try{cart=entries(JSON.parse(localStorage.getItem(storage)));}catch{}
 const validHost=()=>location.protocol==='https:'&&['cultivatedco.ca','www.cultivatedco.ca'].includes(location.hostname);
 async function checkout(d,x,signal){
  if(!x.checkoutDesign)return currentVerified(d);
  if(!validHost())return '';
  try {
   const r=await fetch('https://bashsystems.net/api/merch-graphic-totes',{credentials:'omit',cache:'no-store',signal});
   const release=r.ok?await r.json():null,opt=release?.items?.[x.checkoutDesign];
   return release?.open===true&&opt?.cents===x.cents&&opt.currency==='cad'&&opt.fulfillment==='pickup'?actionUrl(opt.checkout):'';
  }catch{return '';}
 }
 function syncCart(){
  try{localStorage.setItem(storage,JSON.stringify(cart));}catch{}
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
  const h=el('h1','Your Cart');
  const body=el('div','','retail-basket');
  body.append(h);
  if(!cart.length){body.append(el('p','Your cart is empty.'),link('keep shopping'));panel.replaceChildren(body);return h;}
  body.append(el('p','Each item checks out separately. Choose shirt size and colour at checkout.','retail-help'));
  const scope=new AbortController();cleanup=()=>scope.abort();
  for(const entry of cart){
   const d=bySku.get(entry.sku),p=products[entry.sku],x=optionList(d,p)[entry.opt];
   const row=el('article','','retail-cart-row');
   const image=el('img');image.src=x.src;image.alt='';
   const title=link(p.name,{sku:d.sku}),info=el('div');info.append(title,el('p',x.label+' · '+currency.format(x.cents/100),'retail-help'));
   const tools=el('div','','retail-line-actions'),pay=el('a','checkout now','retail-order'),status=el('span','Checking availability…','retail-help');
   const remove=el('button','Remove','retail-remove');remove.type='button';remove.setAttribute('aria-label','Remove '+p.name+' '+x.label);
   remove.onclick=()=>{cart=cart.filter(y=>y!==entry);show(false);(panel.querySelector('.retail-remove')||panel.querySelector('h1'))?.focus();};
   tools.append(pay,status,remove);pay.hidden=true;row.append(image,info,tools);body.append(row);
   const finish=(url)=>{if(scope.signal.aborted)return;pay.hidden=!url;status.hidden=!!url;if(url)pay.href=url;else status.textContent='Pre-order unavailable';};
   if(x.checkoutDesign){const signal=AbortSignal.any([scope.signal,AbortSignal.timeout(5000)]);checkout(d,x,signal).then(finish);}
   else {const hold=grid.querySelector('#'+d.card+' '+d.action);const url=currentVerified(d);
    if(url)finish(url);else {const watch=new MutationObserver(()=>{const href=currentVerified(d);if(href){watch.disconnect();finish(href);}});
     if(hold)watch.observe(hold,{subtree:true,attributes:true,attributeFilter:['hidden','href']});
     const timer=setTimeout(()=>{watch.disconnect();finish(currentVerified(d));},5100);
     scope.signal.addEventListener('abort',()=>{clearTimeout(timer);watch.disconnect();},{once:true});
    }}
  }
  body.append(link('keep shopping'));panel.replaceChildren(body);h.tabIndex=-1;return h;
 }
 let cleanup=()=>{};
 function detail(item){
  let selected=0, serial=0, controller;const p=products[item.sku],opts=optionList(item,p);
  const i=launch.indexOf(item);
  const next=launch[(i+1)%launch.length];
  const row=el('div','','retail-product');const media=el('div','','retail-hero'),hero=el('img');hero.dataset.fashionImage='';media.append(hero);
  const details=el('div','','retail-product-info'), h=el('h1',p.name);h.tabIndex=-1;
  const choice=el('p','','retail-option');choice.dataset.fashionOption='';choice.setAttribute('aria-live','polite');
  const description=el('p',p.description.replace(/\s*Free local pickup\.$/i,''),'retail-description');
  const thumbs=el('div','','retail-thumbs');thumbs.setAttribute('role','group');thumbs.setAttribute('aria-label',item.sku==='cultivated-tote'?'Tote designs':'Colours');thumbs.hidden=opts.length<2;
  const buttons=opts.map((o,i)=>{const b=el('button','','retail-thumb');b.type='button';b.setAttribute('aria-label',o.label);b.title=o.label;
    const im=el('img');im.src=o.src;im.alt='';b.append(im);b.addEventListener('click',()=>select(i));thumbs.append(b);return b;});
  const price=el('p','','retail-price');price.dataset.fashionPrice='';
  const pay=el('button','add to cart','retail-order');pay.dataset.fashionCheckout='';pay.type='button';pay.disabled=true;
  pay.onclick=()=>{if(pay.disabled)return;const opt=p.colorMockups?0:selected;const novel=!cart.some(x=>x.sku===item.sku&&x.opt===opt);if(cart.length>=24&&novel)return;if(novel)cart.push({sku:item.sku,opt});syncCart();page.querySelector('[data-retail-announcement]').textContent=p.name+(novel?' added to cart.':' is already in your cart.');};
  const message=el('p','','retail-status');message.dataset.fashionMessage='';message.setAttribute('role','status');
  const foot=el('p',[item.choice,'Free local pickup.'].filter(Boolean).join(' '),'retail-help');
  const payment=el('div','','retail-payment'),actions=el('div','','retail-buy-actions');
  const nextLink=link(next.sku==='cultivated-tote'?'next tote ›':'next tee ›',{sku:next.sku});
  nextLink.className='retail-next';
  const keep=link('keep shopping');keep.className='retail-keep';
  actions.append(pay,keep);payment.append(nextLink,actions);
  details.append(h,choice,description,thumbs,price,payment,message,foot);row.append(media,details);panel.replaceChildren(row);
  const apply=(url)=>{pay.disabled=!url;message.hidden=!!url;message.textContent=url?'':'Pre-order unavailable';};
  let timer;
  async function select(i){
   selected=i;const x=opts[i], token=++serial;controller?.abort();controller=null;
   hero.src=x.src;hero.alt=p.name+' · '+x.label;choice.textContent=x.label;price.textContent=currency.format(x.cents/100)+' CAD';
   buttons.forEach((b,n)=>b.setAttribute('aria-pressed',String(n===i)));
   message.hidden=false;message.textContent='Checking pre-order availability…';pay.disabled=true;clearTimeout(timer);
   if(!x.checkoutDesign){
    const url=currentVerified(item);
    if(url){apply(url);return;}
    timer=setTimeout(()=>{if(token===serial)apply(currentVerified(item));},5100);
    return;
   }
   controller=new AbortController();const request=controller,stops=setTimeout(()=>request.abort(),5000);
   try{const url=await checkout(item,x,request.signal);if(token===serial)apply(url);}finally{clearTimeout(stops);}
  }
  const original=grid.querySelector('#'+item.card+' '+item.action);
  const observer=new MutationObserver(()=>{
   if(!opts[selected].checkoutDesign&&currentVerified(item)){clearTimeout(timer);apply(currentVerified(item));}
  });
  if(original)observer.observe(original,{attributes:true,subtree:true,attributeFilter:['hidden','href']});
  cleanup=()=>{serial++;clearTimeout(timer);controller?.abort();observer.disconnect();};
  select(0);
  return h;
 }
 const yByArt={tote:66.633,"jingle-bells":74.155,"jingle-bell-rock":74.343,wreath:76.751,nutcracker:58.676,"little-drummer-boy":58.998};
 function visualIndex(){
  const h=el('h1','All Products','sr-only');h.tabIndex=-1;
  const strip=el('div','','retail-strip');strip.tabIndex=0;strip.setAttribute('role','region');strip.setAttribute('aria-label','Product designs');
  let idle;strip.addEventListener('scroll',()=>{strip.dataset.scrolling='';clearTimeout(idle);idle=setTimeout(()=>delete strip.dataset.scrolling,550);},{passive:true});
  const ordered=[...launch.filter(d=>d.sku!=='cultivated-tote'),launch.find(d=>d.sku==='cultivated-tote')];
  const items=[...ordered,...grid.querySelectorAll('.cultivated-teaser')];
  for(const item of items){
   const future=item instanceof HTMLElement;
   const original=future?item:grid.querySelector('#'+item.card);
   const article=el('article');article.dataset.row=original.id;
   const name=future?original.querySelector('h3').textContent:products[item.sku].name;
   const display=el('div','','retail-strip-image');
   if(!future&&item.sku==='cultivated-tote'){
    for(const o of optionList(item,products[item.sku])){
     const col=el('span','','retail-tote-art'), img=el('img');img.src=o.src;img.alt=o.label;img.loading='lazy';
     img.style.setProperty('--print-y',(yByArt[o.checkoutDesign||'tote']||72)+'%');col.append(img);display.append(col);
    }
    display.classList.add('retail-tote-strip');
   }else{const image=original.querySelector('.product-media img').cloneNode(false);image.loading='lazy';image.alt='';display.append(image);}
   if(future){article.setAttribute('aria-label',name+' · Coming soon');article.append(display);}
   else{const a=link('',{sku:item.sku});a.setAttribute('aria-label',name);a.append(display);article.append(a);}
   strip.append(article);
  }
  index.replaceChildren(h,strip);return h;
 }
 nav.querySelector('[data-retail-shop]').href=route();nav.querySelector('[data-retail-shop]').dataset.retailLink='';
 nav.querySelector('[data-retail-all]').href=route({all:true});nav.querySelector('[data-retail-all]').dataset.retailLink='';
 for(const item of launch){
  const card=grid.querySelector('#'+item.card);
  const media=card.querySelector('.media-trigger'), title=card.querySelector('.detail-trigger');
  if(media){const a=link('',{sku:item.sku});a.className='retail-media-link';a.setAttribute('aria-label','View '+products[item.sku].name);media.replaceWith(a);}
  if(title){const a=link(products[item.sku].name,{sku:item.sku});a.className='retail-product-link';title.replaceWith(a);}
 }
 const footer=page.querySelector('.shop-foot'), collectionLinks=grid.querySelector('.collection-nav');
 if(footer&&collectionLinks)footer.append(collectionLinks);
 const title= document.title;
 function show(focus){
  cleanup();cleanup=()=>{};const q=new URL(location.href).searchParams;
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
})();
