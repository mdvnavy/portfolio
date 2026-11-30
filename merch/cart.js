(() => {
  const catalog={tee:{name:'Heavyweight tee', cents:5000},tote:{name:'Canvas tote', cents:3500},set:{name:'Tee + tote set', cents:8000}};
  const key='tia-merch-preview-cart-v1';
  const toggle=document.querySelector('.cart-toggle'), dialog=document.querySelector('.cart');
  const items=dialog.querySelector('.cart-items'), empty=dialog.querySelector('.cart-empty');
  const format=new Intl.NumberFormat('en-CA',{style:'currency',currency:'CAD'});
  let cart={};
  try {const saved=JSON.parse(localStorage.getItem(key)||'{}');for(const sku of Object.keys(catalog)){const n=saved?.[sku];if(Number.isInteger(n)&&n>0&&n<=99)cart[sku]=n;}} catch {}
  function render(){
    const count=Object.values(cart).reduce((a,b)=>a+b,0);
    toggle.querySelector('.count').textContent=count;
    toggle.setAttribute('aria-label','Open cart, '+count+' '+(count===1?'item':'items'));
    let total=0;
    items.replaceChildren();
    for(const [sku, qty] of Object.entries(cart)){
      const product=catalog[sku], row=document.createElement('li'), text=document.createElement('span'), remove=document.createElement('button');
      total+=product.cents*qty;
      text.textContent=product.name+' × '+qty;
      remove.type='button';remove.className='cart-remove';remove.dataset.sku=sku;remove.textContent='Remove one';remove.setAttribute('aria-label','Remove one '+product.name);
      row.append(text,remove);items.append(row);
    }
    empty.hidden=count>0;
    dialog.querySelector('.cart-total strong').textContent=format.format(total/100);
    try{localStorage.setItem(key,JSON.stringify(cart))}catch{}
  }
  function announce(text){document.querySelector('#cart-update').textContent=text;}
  for(const b of document.querySelectorAll('.cart-add')){
    b.hidden=false;
    b.setAttribute('aria-label','Add '+catalog[b.dataset.sku].name+' to cart');
    b.addEventListener('click',()=>{const sku=b.dataset.sku,n=cart[sku]||0;if(n>=99)return;cart[sku]=n+1;render();announce(catalog[sku].name+' added to cart.');});
  }
  toggle.hidden=false;
  toggle.addEventListener('click',()=>dialog.showModal());
  dialog.querySelector('.cart-close').addEventListener('click',()=>dialog.close());
  items.addEventListener('click',e=>{const b=e.target.closest('.cart-remove');if(!b)return;const sku=b.dataset.sku;if(--cart[sku]<=0)delete cart[sku];render();(items.querySelector('button[data-sku="'+sku+'"]')||items.querySelector('button')||dialog.querySelector('.cart-close')).focus();announce(catalog[sku].name+' removed from cart.');});
  render();
})();
