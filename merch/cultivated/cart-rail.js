(()=> {
 if(location.protocol!=='https:'||!['cultivatedco.ca','www.cultivatedco.ca'].includes(location.hostname))return;
 const storage='cultivated-stock-cart-v1',summaryKey='cultivated-cart-summary-v1';
 const fr=document.documentElement.lang.toLowerCase().startsWith('fr');
 const el=(tag,text,cl)=>{const node=document.createElement(tag);if(text)node.textContent=text;if(cl)node.className=cl;return node;};
 const rail=el('aside','','cult-side-cart');rail.setAttribute('aria-label',fr?'Résumé du panier':'Cart summary');rail.hidden=true;
 document.body.append(rail);
 const money=new Intl.NumberFormat(fr?'fr-CA':'en-CA',{style:'currency',currency:'CAD'});
 const cartURL='/merch/cultivated/?view=cart';
 function refresh(){
  let raw,lines,record;
  try{raw=localStorage.getItem(storage);lines=JSON.parse(raw);record=JSON.parse(localStorage.getItem(summaryKey));}catch{}
  const count=Array.isArray(lines)?lines.slice(0,24).reduce((n,l)=>n+(typeof l?.sku==='string'&&Number.isInteger(l.opt)?Number.isSafeInteger(l.quantity)&&l.quantity>0?Math.min(l.quantity,10):1:0),0):0;
  const nav=document.querySelector('[data-retail-cart]');
  if(nav){nav.setAttribute('aria-label',fr?'Panier, '+count+' article'+(count===1?'':'s'):'Cart, '+count+' item'+(count===1?'':'s'));const label=nav.querySelector('[data-count]');if(label)label.textContent=String(count);}
  rail.hidden=!count;document.body.toggleAttribute('data-cult-cart-side',count>0);
  if(!count){rail.replaceChildren();return;}
  const line=el('div',fr?count+' article'+(count===1?'':'s')+' dans le panier':count+' item'+(count===1?'':'s')+' in cart');
  const link=el('a',fr?'Voir le panier':'View cart');link.href=cartURL;
  const fresh=record?.raw===raw&&Number.isSafeInteger(record.subtotal)&&record.subtotal>=0&&
   Number.isFinite(record.validUntil)&&Date.now()<record.validUntil;
  rail.replaceChildren(line,...(fresh?[el('div',(fr?'Sous-total ':'subtotal ')+money.format(record.subtotal/100))]:[]),link);
 }
 refresh();
 addEventListener('pageshow',refresh);
 addEventListener('storage',e=>{if(e.key===storage||e.key===summaryKey||e.key===null)refresh();});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh();});
})();
