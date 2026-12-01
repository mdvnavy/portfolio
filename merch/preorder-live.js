(() => {
 'use strict';
 const storefronts=new Set(['bashsystems.net','www.bashsystems.net','cultivatedco.ca','www.cultivatedco.ca']);
 const totes=['tia-tote','bash-tote','cultivated-tote'];
 const action=document.querySelector('[data-preorder-sku]');
 const button=action?.querySelector('[data-live-preorder]');
 const sku=action?.dataset.preorderSku;
 if(!storefronts.has(location.hostname)||location.protocol!=='https:'||!totes.includes(sku)||!button)return;
 fetch('https://bashsystems.net/api/merch-release',{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(5000)})
  .then(response=>response.ok?response.json():null)
  .then(release=>{
   if(release?.open!==true)return;
   const isCultivatedRelease=release.scope==='cultivated-tote';
   if(isCultivatedRelease&&(sku!=='cultivated-tote'||!['cultivatedco.ca','www.cultivatedco.ca'].includes(location.hostname)))return;
   const expected=isCultivatedRelease?[sku]:totes;
   const urls=new Map();
   for(const code of expected){
    const item=release.items?.[code];
    if(item?.cents!==3500||(isCultivatedRelease&&(item.currency!=='cad'||item.fulfillment!=='pickup')))return;
    const url=new URL(item.checkout);
    if(url.origin!=='https://buy.stripe.com'||url.username||url.password||url.search||url.hash||!/^\/[A-Za-z0-9]+$/.test(url.pathname)||url.pathname.startsWith('/test'))return;
    urls.set(code,url.href);
   }
   if(new Set(urls.values()).size!==expected.length)return;
   button.href=urls.get(sku);
   action.hidden=false;
   document.documentElement.dataset.preorderRelease='pickup';
   const status=document.querySelector('[data-release-status]');
   if(status)status.textContent='Tote preorder open';
  }).catch(()=>{});
})();
