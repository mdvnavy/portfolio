(() => {
 'use strict';
 const items=[{"sku":"cultivated-q1-cultivated-mirror-heart","name":"CULTIVATED® Reflective Love T-shirt","description":"280 GSM heavyweight drop-shoulder tee in 100% cotton jersey. Centre chest graphic.","slug":"q1-cultivated-mirror-heart","card":"q1-cultivated-mirror-heart","cents":7500,"held":false,"q1":true,"sizes":["XS","S","M","L","XL"],"options":[{"label":"Black / Red","blank":"Black","ink":"Red","cents":7500,"src":"q1-2027/cultivated-mirror-heart/black-red.webp","centerY":0.089,"tonal":false},{"label":"Black / Pink","blank":"Black","ink":"Pink","cents":7500,"src":"q1-2027/cultivated-mirror-heart/black-pink.webp","centerY":0.089,"tonal":false},{"label":"Black / Purple","blank":"Black","ink":"Purple","cents":7500,"src":"q1-2027/cultivated-mirror-heart/black-purple.webp","centerY":0.089,"tonal":false},{"label":"White / Red","blank":"White","ink":"Red","cents":7500,"src":"q1-2027/cultivated-mirror-heart/white-red.webp","centerY":-0.488,"tonal":false},{"label":"White / Pink","blank":"White","ink":"Pink","cents":7500,"src":"q1-2027/cultivated-mirror-heart/white-pink.webp","centerY":-0.488,"tonal":false},{"label":"White / Purple","blank":"White","ink":"Purple","cents":7500,"src":"q1-2027/cultivated-mirror-heart/white-purple.webp","centerY":-0.488,"tonal":false}],"default":0,"limited":true,"combined":true},{"sku":"community-white-tee","card":"q1-community-white-tee","slug":"community-white-tee","name":"CULTIVATED® Community T-shirt","cents":7500,"description":"White T-shirt with the Community wordmark and navy heart-R, centred on the chest.","q1":true,"community":true,"combined":true,"sizes":["XS","S","M","L","XL","2XL","3XL","4XL"],"default":0,"options":[{"label":"White","blank":"White","ink":null,"cents":7500,"src":"q1-community/Community-White-Tee.webp","centerY":-2.117,"tonal":false}]},{"sku":"community-black-hoodie","card":"q1-community-black-hoodie","slug":"community-black-hoodie","name":"CULTIVATED® Community Hoodie","cents":12500,"description":"Black hoodie with the Community wordmark and red heart-R, centred on the chest.","q1":true,"community":true,"combined":true,"sizes":["XS","S","M","L","XL","2XL","3XL","4XL"],"default":0,"options":[{"label":"Black","blank":"Black","ink":null,"cents":12500,"src":"q1-community/Community-Black-Hoodie.webp","centerY":-0.1,"tonal":false}]}];
 const root='/merch/cultivated/';
 const ids=items.map(x=>x.sku), skuSet=new Set(ids);
 const match=x=>x===true;
 const includesAll=entries=>Array.isArray(entries)&&ids.every(sku=>entries.includes(sku));
 // Server's explicit coordinated flag plus one common enabled fulfilment.
 // Separate, partial or carrier-only readiness can never launch this group.
 function approved(config) {
  return match(config?.coordinatedCheckoutReady)&&((match(config?.pickup)&&includesAll(config.pickupSkus))||
    (match(config?.shipping)&&includesAll(config.skus)));
 }
 function withoutHeld(config) {
  if(approved(config))return config;
  const next={...config};
  for(const k of ['pickupSkus','skus','carrierSkus'])if(Array.isArray(config?.[k]))next[k]=config[k].filter(sku=>!skuSet.has(sku));
  return next;
 }
 function mount(grid,catalog){
  const fragment=document.createDocumentFragment();
  for(const d of items){
   const option=d.options[d.default], article=document.createElement('article'), media=document.createElement('div'), caption=document.createElement('div');
   article.id=d.card;media.className='product-media';caption.className='caption';
   const image=document.createElement('img'), cover=document.createElement('a'), h=document.createElement('h2'), title=document.createElement('a'), price=document.createElement('div');
   for(const a of [cover,title]){a.href=root+'products/'+d.slug+'/';a.dataset.retailLink='';}
   cover.className='retail-media-link';cover.setAttribute('aria-label','View '+d.name);
   title.className='retail-product-link';title.textContent=d.name;
   price.className='product-meta';price.textContent='CAD $'+(d.cents/100);
   const cardSource=d.sku==='community-white-tee'?'q1-community/Community-White-Tee-shop.webp':d.sku==='community-black-hoodie'?'q1-community/Community-Black-Hoodie-shop.webp':option.src;
   Object.assign(image,{alt:d.name+' — '+option.label,loading:'lazy',decoding:'async'});
   if(!window.cultivatedCardImages?.set(image,cardSource))image.src=cardSource;
   image.width=1128;image.height=1128;
   media.append(cover,image);h.append(title);caption.append(h,price);article.append(media,caption);fragment.append(article);
   catalog[d.sku]={name:d.name,sized:true,description:d.description,q1:d};
  }
  grid.prepend(fragment);
 }
 window.cultivatedCombined=Object.freeze({items,approved,withoutHeld,mount,
  isSku:sku=>skuSet.has(sku),isPath:current=>items.some(d=>current===root+'products/'+d.slug+'/')});
})();
