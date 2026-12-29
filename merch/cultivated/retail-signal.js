(()=>{
 'use strict';
 const el=(tag,_text,cls)=>{const node=document.createElement(tag);node.className=cls;return node;};
 let signal=null;
 function paint(){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches||!document.documentElement.animate){return;}
  signal?.remove();
  const stage=el('div','','retail-signal-wipe');
  stage.setAttribute('aria-hidden','true');
  const pixels=el('canvas',null,'retail-signal-raster');
  pixels.width=240;pixels.height=23;
  const ctx=pixels.getContext('2d');
  if(!ctx){return;}
  const ink=['#c13d3570','#277a916b','#13131363','#beaf4f4b','#13131332'];
  // Render fine, broken scanlines in a single pass. Their staggered ends
  // taper the colour into the page instead of presenting rectangular bars.
  for(let y=0;y<pixels.height;y++){
   if(y%5===1||y%7===4)continue;
   const offset=(y*47)%98, count=2+y%3;
   for(let i=0;i<count;i++){
    const x=(offset+i*53+(y%4)*9)%185, span=22+(y*13+i*11)%48;
    ctx.fillStyle=ink[(y+i*2)%ink.length];
    ctx.fillRect(x,y,Math.min(span,240-x),1);
    ctx.fillStyle=ink[(y+i*2+2)%ink.length];
    ctx.fillRect(Math.min(239,x+span+3),y,Math.min(14,240-x-span-3),1);
   }
  }
  stage.append(pixels);document.body.append(stage);signal=stage;
  const remove=()=>{stage.remove();if(signal===stage)signal=null;};
  stage.addEventListener('animationend',e=>{if(e.target===stage)remove();});
  setTimeout(remove,520);
 }

 window.cultivatedSignalWipe=paint;
 const key='cultivated-native-wipe-v1', query=location.pathname+location.search;
 const faqPath=path=>/^\/merch\/cultivated\/faq\/(?:fr\/)?$/.test(path);
 const consume=()=>{
  let handoff;
  try{handoff=JSON.parse(sessionStorage.getItem(key));if(handoff?.to===query)sessionStorage.removeItem(key);}catch{return;}
  if(handoff?.to===query&&Date.now()-handoff.at<15000&&Date.now()>=handoff.at)paint();
 };
 consume();
 window.addEventListener('pageshow',event=>{if(event.persisted)consume();});
 document.addEventListener('click',event=>{
  const a=event.target.closest?.('a[href]');
  if(!a||event.defaultPrevented||event.button!==0||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey||a.hasAttribute('download')||(a.target&&a.target!=='_self'))return;
  const to=new URL(a.href);
  if(to.origin!==location.origin||to.pathname+to.search===query)return;
  const catalog=to.pathname==='/merch/cultivated/'&&(!to.searchParams.has('view')||to.searchParams.get('view')==='all')&&!to.searchParams.has('product');
  if(!faqPath(to.pathname)&&!(faqPath(location.pathname)&&catalog))return;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  try{sessionStorage.setItem(key,JSON.stringify({to:to.pathname+to.search,at:Date.now()}));}catch{}
 });
})();
