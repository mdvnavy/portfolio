(() => {
 'use strict';
 const action=document.querySelector('[data-holiday-tee-action]');
 const button=action?.querySelector('a');
 if(!button||location.protocol!=='https:'||!['cultivatedco.ca','www.cultivatedco.ca'].includes(location.hostname))return;
 fetch('https://bashsystems.net/api/merch-holiday-tee',{credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(5000)})
  .then(response=>response.ok?response.json():null)
  .then(item=>{
   if(item?.open!==true||item.sku!=='cultivated-tis-the-season-tee'||item.cents!==6969||item.currency!=='cad'||item.fulfillment!=='pickup')return;
   const url=new URL(item.checkout);
   if(url.origin!=='https://buy.stripe.com'||url.username||url.password||url.search||url.hash||!/^\/[A-Za-z0-9]+$/.test(url.pathname)||url.pathname.startsWith('/test'))return;
   button.href=url.href;
   action.hidden=false;
   const status=document.querySelector('[data-holiday-tee-status]');
   if(status)status.textContent='Preorders open';
  }).catch(()=>{});
})();
