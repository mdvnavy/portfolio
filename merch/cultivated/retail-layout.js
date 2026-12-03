(() => {
 'use strict';
 const page=document.querySelector('.cultivated-collection');
 const grid=page?.querySelector('[data-standard-grid]'), panel=page?.querySelector('[data-immersive-product]'), index=page?.querySelector('[data-immersive-index]');
 const nav=page?.querySelector('.retail-nav'), products=window.merchCollection?.products;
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
 function route({sku,all}={}){const url=new URL(location.href);url.searchParams.delete('product');url.searchParams.delete('view');url.hash='';
  if(sku)url.searchParams.set('product',sku);if(all)url.searchParams.set('view','all');return url.pathname+url.search;}
 function link(text,options={}){const a=el('a',text);a.href=route(options);a.dataset.retailLink='';return a;}
 function actionUrl(raw){try{const u=new URL(raw);return u.origin==='https://buy.stripe.com'&&!u.username&&!u.password&&!u.search&&!u.hash&&/^\/[A-Za-z0-9]+$/.test(u.pathname)&&!u.pathname.toLowerCase().startsWith('/test')?u.href:'';}catch{return '';}}
 function currentVerified(item){const a=grid.querySelector('#'+item.card+' '+item.action);return a&&!a.hidden?actionUrl(a.querySelector('a')?.getAttribute('href')):'';}
 let cleanup=()=>{};
 function detail(item){
  let selected=0, serial=0, controller;const p=products[item.sku],opts=optionList(item,p);
  const i=launch.indexOf(item);
  const crumbs=el('nav','','retail-detail-nav');crumbs.setAttribute('aria-label','Product navigation');
  const prev=launch[(i+launch.length-1)%launch.length],next=launch[(i+1)%launch.length];
  crumbs.append(link('← Keep Shopping'),link('Previous Product',{sku:prev.sku}),link('Next Product →',{sku:next.sku}));
  const row=el('div','','retail-product');const media=el('div','','retail-hero'),hero=el('img');hero.dataset.fashionImage='';media.append(hero);
  const details=el('div','','retail-product-info'), h=el('h1',p.name);h.tabIndex=-1;
  const choice=el('p','','retail-option');choice.dataset.fashionOption='';choice.setAttribute('aria-live','polite');
  const description=el('p',p.description.replace(/\s*Free local pickup\.$/i,''),'retail-description');
  const thumbs=el('div','','retail-thumbs');thumbs.setAttribute('role','group');thumbs.setAttribute('aria-label',item.sku==='cultivated-tote'?'Tote designs':'Colours');thumbs.hidden=opts.length<2;
  const buttons=opts.map((o,i)=>{const b=el('button','','retail-thumb');b.type='button';b.setAttribute('aria-label',o.label);b.title=o.label;
    const im=el('img');im.src=o.src;im.alt='';b.append(im);b.addEventListener('click',()=>select(i));thumbs.append(b);return b;});
  const price=el('p','','retail-price');price.dataset.fashionPrice='';
  const pay=el('a','Pre-order','retail-order');pay.dataset.fashionCheckout='';pay.hidden=true;
  const message=el('p','','retail-status');message.dataset.fashionMessage='';message.setAttribute('role','status');
  const foot=el('p',[item.choice,'Free local pickup.'].filter(Boolean).join(' '),'retail-help');
  details.append(h,choice,description,thumbs,price,pay,message,foot);row.append(media,details);panel.replaceChildren(crumbs,row);
  const apply=(url)=>{pay.hidden=!url;message.hidden=!!url;if(url)pay.href=url;else pay.removeAttribute('href');message.textContent=url?'':'Pre-order unavailable';};
  let timer;
  async function select(i){
   selected=i;const x=opts[i], token=++serial;controller?.abort();controller=null;
   hero.src=x.src;hero.alt=p.name+' · '+x.label;choice.textContent=x.label;price.textContent=currency.format(x.cents/100)+' CAD';
   buttons.forEach((b,n)=>b.setAttribute('aria-pressed',String(n===i)));
   message.hidden=false;message.textContent='Checking pre-order availability…';pay.hidden=true;pay.removeAttribute('href');clearTimeout(timer);
   if(!x.checkoutDesign){
    const url=currentVerified(item);
    if(url){apply(url);return;}
    timer=setTimeout(()=>{if(token===serial)apply(currentVerified(item));},5100);
    return;
   }
   if(location.protocol!=='https:'||!['cultivatedco.ca','www.cultivatedco.ca'].includes(location.hostname)){apply('');return;}
   controller=new AbortController();const request=controller,stops=setTimeout(()=>request.abort(),5000);
   try {
    const r=await fetch('https://bashsystems.net/api/merch-graphic-totes',{credentials:'omit',cache:'no-store',signal:request.signal});
    const release=r.ok?await r.json():null;const opt=release?.items?.[x.checkoutDesign];
    if(token!==serial)return;
    apply(release?.open===true&&opt?.cents===4500&&opt.currency==='cad'&&opt.fulfillment==='pickup'?actionUrl(opt.checkout):'');
   }catch{if(token===serial)apply('');}finally{clearTimeout(stops);}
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
 function visualIndex(){
  const h=el('h1','All Products');h.tabIndex=-1;
  const strip=el('div','','retail-strip');
  for(const item of [...launch,...Array.from(grid.querySelectorAll('.cultivated-teaser'))]){
   const future=item instanceof HTMLElement;
   const original=future?item:grid.querySelector('#'+item.card);
   const article=el('article');if(future)article.dataset.coming='';
   const image=original.querySelector('.product-media img').cloneNode(false);image.loading='lazy';image.alt='';
   const name=future?original.querySelector('h3').textContent:products[item.sku].name;
   const display=el('div','','retail-strip-image');display.append(image);
   const description=el('h2',name);
   if(future){article.append(display,description,el('small','Coming soon'));}
   else {const a=link('',{sku:item.sku});a.append(display,description);article.append(a);}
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
  const item=bySku.get(q.get('product')),all=!item&&q.get('view')==='all';
  grid.hidden=!!item||all;panel.hidden=!item;index.hidden=!all;nav.hidden=false;
  page.dataset.retailRoute=item?'product':all?'all':'shop';
  for(const a of nav.querySelectorAll('a'))a.removeAttribute('aria-current');
  if(!item)nav.querySelector(all?'[data-retail-all]':'[data-retail-shop]').setAttribute('aria-current','page');
  const h=item?detail(item):all?visualIndex():grid.querySelector('h1');
  document.title=item?products[item.sku].name+' | Cultivated Shop':all?'All Products | Cultivated Shop':title;
  if(focus){window.scrollTo(0,0);if(h){h.tabIndex=-1;h.focus({preventScroll:true});}}
 }
 document.addEventListener('click',e=>{const a=e.target.closest?.('[data-retail-link]');if(!a||e.defaultPrevented||e.button!==0||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
  e.preventDefault();history.pushState({},'',a.href);show(true);
 });
 window.addEventListener('popstate',()=>show(true));show(false);
})();
