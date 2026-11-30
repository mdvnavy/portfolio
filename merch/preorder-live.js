(() => {
 'use strict';
 const storefronts=new Set(['bashsystems.net','www.bashsystems.net','cultivatedco.ca','www.cultivatedco.ca']);
 const button=document.querySelector('[data-live-preorder]');
 const note=document.querySelector('[data-live-pickup-note]');
 if(!storefronts.has(location.hostname)||location.protocol!=='https:'||!button||!note)return;
 fetch('https://bashsystems.net/api/merch-release',{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(5000)})
  .then(response=>response.ok?response.json():null)
  .then(release=>{
   if(release?.open!==true||release.sku!=='tia-tote'||release.cents!==3500)return;
   const url=new URL(release.checkout);
   if(url.origin!=='https://buy.stripe.com'||url.username||url.password||url.search||url.hash||!/^\/[A-Za-z0-9]+$/.test(url.pathname))return;
   document.documentElement.dataset.preorderRelease='pickup';
   button.href=url.href;
   button.hidden=false;
   note.hidden=false;
   const status=document.querySelector('[data-release-status]');
   if(status)status.textContent='Tote preorder open';
  }).catch(()=>{});
})();
