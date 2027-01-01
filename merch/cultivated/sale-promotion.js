(() => {
 'use strict';
 // Exact existing backend contract, shared by catalog and static brand shells.
 const startsAt=Date.parse('2027-01-01T16:13:07Z');
 const skus=Object.freeze(['cultivated-tis-the-season-tee','high-altitude','cultivated-snowman-tee','cultivated-snowman-tee-alt','cultivated-on-ice-tee','cultivated-snow-globe-tee','cultivated-santa-shush-tee','cultivated-dear-santa-letter-tee']);
 const allowed=new Set(skus),regions='AB BC MB NB NL NS NT NU ON PE QC SK YT'.split(' ');
 const ready=(cfg,now=Date.now())=>{const sale=cfg?.christmasSale;return now>=startsAt&&sale?.percent===45&&sale.startsAt===startsAt&&(sale.endsAt===undefined||Number.isSafeInteger(sale.endsAt)&&sale.endsAt>startsAt&&now<sale.endsAt)&&Array.isArray(sale.skus)&&sale.skus.length===allowed.size&&new Set(sale.skus).size===allowed.size&&sale.skus.every(sku=>allowed.has(sku));};
 const carrierEligible=(cfg,sku)=>cfg?.shipping===true&&cfg?.carrierRates===true&&Array.isArray(cfg.carrierCountries)&&cfg.carrierCountries.some(m=>{
  if(m==='US')return true;
  if(m==='GB')return Number.isSafeInteger(cfg.marketMinSubtotalCents?.GB)&&cfg.marketMinSubtotalCents.GB>0;
  const excluded=cfg.carrierExcludedRegions?.CA;
  return m==='CA'&&Array.isArray(excluded)&&excluded.every(r=>regions.includes(r))&&regions.some(r=>r!=='ON'&&!excluded.includes(r)&&(r!=='QC'||cfg.carrierQuebecEnabled===true));
 })&&Number.isSafeInteger(cfg.carrierMaxItems)&&cfg.carrierMaxItems>0&&Array.isArray(cfg.carrierSkus)&&cfg.carrierSkus.includes(sku);
 const eligible=(cfg,carrier=carrierEligible,now=Date.now())=>ready(cfg,now)?skus.filter(sku=>cfg.pickup===true&&Array.isArray(cfg.pickupSkus)&&cfg.pickupSkus.includes(sku)||cfg.shipping===true&&Array.isArray(cfg.skus)&&cfg.skus.includes(sku)||carrier(cfg,sku)):[];
 const label=fr=>fr?'VÊTEMENTS DE NOËL · 45 % DE RABAIS':'CHRISTMAS APPAREL · 45% OFF';
 window.cultivatedSalePromotion=Object.freeze({startsAt,skus,ready,eligible,label});
 const page=document.body;
 // Storefront runtime already resolves readiness. Only explicit static brand
 // shells use this separate, read-only bootstrap; no analytics or payment calls.
 if(!page?.hasAttribute('data-cultivated-static-promo')||location.protocol!=='https:'||!['cultivatedco.ca','www.cultivatedco.ca'].includes(location.hostname))return;
 const fr=document.documentElement.lang.toLowerCase().startsWith('fr');
 const footer=document.createElement('footer');footer.className='cultivated-static-sale-footer';footer.hidden=true;footer.setAttribute('aria-label',fr?'Promotion':'Sale announcement');
 const rail=document.createElement('p');rail.className='retail-flash-footer';footer.append(rail);
 const cart=page.dataset.retailRoute==='faq'?page.querySelector('[data-retail-cart]'):null;
 const dock=document.createElement('div');dock.className='cultivated-static-sale-dock';dock.hidden=true;
 let cartHome=null;if(cart){cartHome=document.createComment('FAQ cart control home');cart.before(cartHome);page.append(dock);}
 page.append(footer);
 const mobile=matchMedia('(max-width:740px)');let active=false,expiry=0,next=0,request=null,validUntil=0;
 function arrange(){
  dock.hidden=!(active&&mobile.matches&&cart);
  if(cart){if(!dock.hidden&&cart.parentElement!==dock)dock.append(cart);else if(dock.hidden&&cart.parentElement===dock)cartHome.after(cart);}
 }
 function setActive(on){active=on;footer.hidden=!on;rail.textContent=on?label(fr):'';page.toggleAttribute('data-cultivated-sale-active',on);arrange();}
 function scheduleExpiry(){clearTimeout(expiry);if(active)expiry=setTimeout(()=>{if(Date.now()>=validUntil)setActive(false);else scheduleExpiry();},Math.max(1,Math.min(2147483647,validUntil-Date.now())));}
 function hide(){validUntil=0;clearTimeout(expiry);setActive(false);}
 async function refresh(){
  if(request||document.hidden)return;
  clearTimeout(next);const current=new AbortController();request=current;const limit=setTimeout(()=>current.abort(),4500);
  try{
   const resp=await fetch('https://bashsystems.net/api/cultivated-shipping',{method:'GET',credentials:'omit',cache:'no-store',signal:current.signal});
   if(!resp.ok)throw Error('Unavailable');const cfg=await resp.json();
   if(document.hidden||current.signal.aborted||typeof cfg?.pickup!=='boolean'||typeof cfg?.shipping!=='boolean'||!eligible(cfg).length){hide();return;}
   validUntil=Math.min(Date.now()+15000,cfg.christmasSale.endsAt??Infinity);setActive(true);scheduleExpiry();
  }catch{hide();}
  finally{clearTimeout(limit);request=null;next=setTimeout(refresh,10000);}
 }
 mobile.addEventListener('change',arrange);
 addEventListener('pageshow',event=>{if(event.persisted){hide();refresh();}});
 addEventListener('pagehide',()=>{clearTimeout(next);request?.abort();hide();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){clearTimeout(next);request?.abort();hide();}else refresh();});
 refresh();
})();
