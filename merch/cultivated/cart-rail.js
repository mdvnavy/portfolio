(()=> {
 if(location.protocol!=='https:'||!['cultivatedco.ca','www.cultivatedco.ca'].includes(location.hostname))return;
 const storage='cultivated-stock-cart-v1',summaryKey='cultivated-cart-summary-v1';
 const fr=document.documentElement.lang.toLowerCase().startsWith('fr');
 const el=(tag,text,cl)=>{const node=document.createElement(tag);if(text)node.textContent=text;if(cl)node.className=cl;return node;};
 const rail=el('aside','','cult-side-cart');rail.setAttribute('aria-label',fr?'Résumé du panier':'Cart summary');rail.hidden=true;
 document.body.append(rail);
 const money=new Intl.NumberFormat(fr?'fr-CA':'en-CA',{style:'currency',currency:'CAD'});
 const cartURL='/merch/cultivated/?view=cart';
 let summaryExpiry;
 function refresh(){
  clearTimeout(summaryExpiry);
  let raw,lines,record;
  try{raw=localStorage.getItem(storage);lines=JSON.parse(raw);record=JSON.parse(localStorage.getItem(summaryKey));}catch{}
  const count=Array.isArray(lines)?lines.slice(0,24).reduce((n,l)=>n+(typeof l?.sku==='string'&&Number.isInteger(l.opt)?Number.isSafeInteger(l.quantity)&&l.quantity>0?Math.min(l.quantity,10):1:0),0):0;
  const nav=document.querySelector('[data-retail-cart]');
  if(nav){nav.setAttribute('aria-label',fr?'Panier, '+count+' article'+(count===1?'':'s'):'Cart, '+count+' item'+(count===1?'':'s'));const label=nav.querySelector('[data-count]');if(label)label.textContent=String(count);}
  rail.hidden=!count;document.body.toggleAttribute('data-cult-cart-side',count>0);
  if(!count){rail.replaceChildren();return;}
  const line=el('div',fr?count+' article'+(count===1?'':'s')+' dans le panier':count+' item'+(count===1?'':'s')+' in cart','cult-side-count');
  const link=el('a',fr?'Voir/modifier le panier':'View/edit cart','cult-side-edit');link.href=cartURL;
  const checkout=el('a',fr?'Passer à la caisse':'Checkout now');checkout.href=cartURL+'#cultivated-checkout';
  const fresh=record?.pricingVersion==='christmas45-v2'&&record?.raw===raw&&Number.isSafeInteger(record.subtotal)&&record.subtotal>=0&&
   Number.isFinite(record.validUntil)&&Date.now()<record.validUntil;
  const amount=el('div');if(fresh){amount.append(fr?'Sous-total ':'subtotal ',el('em',money.format(record.subtotal/100)));summaryExpiry=setTimeout(refresh,Math.max(1,Math.min(2147483647,record.validUntil-Date.now()+10)));}
  rail.replaceChildren(line,...(fresh?[amount]:[]),link,checkout);
 }
 refresh();
 addEventListener('pageshow',refresh);
 addEventListener('storage',e=>{if(e.key===storage||e.key===summaryKey||e.key===null)refresh();});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
})();
