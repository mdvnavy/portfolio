(()=>{
 'use strict';
 const shopWordmark=document.querySelector('.retail-nav [data-retail-home]');
 const el=(tag,text,cl)=>{const n=document.createElement(tag);if(text)n.textContent=text;if(cl)n.className=cl;return n;};
 if(shopWordmark){
  const french=document.documentElement.lang.toLowerCase().startsWith('fr');

  shopWordmark.href='/';shopWordmark.removeAttribute('data-retail-link');
  shopWordmark.setAttribute('aria-label',french?'Accueil CULTIVATED':'CULTIVATED home');
  const stack=el('div','','cult-brand-stack');
  const flagMarkup="<button class=\"flag-trigger\" type=\"button\" aria-label=\"Animate the Canadian flag\"><svg class=\"flag\" viewBox=\"0 0 64 32\" aria-hidden=\"true\"><g class=\"flag-crisp\"><g id=\"storefront-flag-art\"><path d=\"M0 0h16v32H0zm48 0h16v32H48z\" fill=\"currentColor\"/><path fill=\"currentColor\" d=\"m32 3-2.3 5-1.7-.9.9 5.9c.1.6-.6.9-1 .4l-2.1-2.3-.5 1.7-3.2-.8 1 3.3-1.5.8 5.6 4.5-.6 1.9 4.8-.7-.1 5.2h1.3l-.1-5.2 4.8.7-.6-1.9 5.6-4.5-1.5-.8 1-3.3-3.2.8-.5-1.7-2.1 2.3c-.4.5-1.1.2-1-.4l.9-5.9-1.7.9z\"/></g></g><g class=\"flag-slices\"><g class=\"flag-slice\" style=\"--start:0%;--end:72%;--x1:8px;--x2:-6px;--x3:3px\"><use href=\"#storefront-flag-art\"/></g><g class=\"flag-slice\" style=\"--start:28%;--end:48%;--x1:-9px;--x2:6px;--x3:-4px\"><use href=\"#storefront-flag-art\"/></g><g class=\"flag-slice\" style=\"--start:52%;--end:24%;--x1:6px;--x2:-9px;--x3:4px\"><use href=\"#storefront-flag-art\"/></g><g class=\"flag-slice\" style=\"--start:76%;--end:0%;--x1:-7px;--x2:5px;--x3:-3px\"><use href=\"#storefront-flag-art\"/></g></g></svg></button>";
  const tpl=document.createElement('template');tpl.innerHTML=flagMarkup;
  const flag=tpl.content.firstElementChild;
  if(french)flag.setAttribute('aria-label','Animer le drapeau canadien');
  const stamp=el('time');
  shopWordmark.replaceWith(stack);shopWordmark.className='cult-brand-marks';
  for(const face of ['didone','cabrio']){
   const mark=el('img','','cult-brand-'+face);mark.src='/merch/cultivated/header-'+face+'.svg';mark.alt='';mark.width=face==='didone'?136:178;mark.height=face==='didone'?43:22;
   if(face==='didone')shopWordmark.replaceChildren(mark);else shopWordmark.append(mark);
  }
  stack.append(flag,shopWordmark,stamp);
  const animateFlag=()=>{if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&!flag.classList.contains('glitch'))flag.classList.add('glitch');};
  flag.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')animateFlag();});
  flag.addEventListener('click',animateFlag);
  flag.addEventListener('animationend',e=>{if(e.animationName==='flag-normal')flag.classList.remove('glitch');});
  flag.addEventListener('animationcancel',()=>flag.classList.remove('glitch'));
  const opts={timeZone:'America/Toronto'};
  const dateFormat=new Intl.DateTimeFormat('en-CA',{...opts,year:'numeric',month:'short',day:'2-digit'});
  const timeFormat=new Intl.DateTimeFormat('en-CA',{...opts,hour:'2-digit',minute:'2-digit',hour12:true,timeZoneName:'short'});
  const updateClock=()=>{
   const now=new Date(),display=dateFormat.format(now).toUpperCase()+'  ·  '+timeFormat.format(now);
   if(stamp.textContent!==display){stamp.dateTime=now.toISOString();stamp.textContent=display;}
  };
  const sizeMarks=()=>{
   const span=stamp.getBoundingClientRect().width;
   if(span>0){stack.style.setProperty('--store-cabrio',Math.floor(span*.84)+'px');stack.style.setProperty('--store-didone',Math.floor(span*.62)+'px');}
  };
  updateClock();setInterval(updateClock,1000);sizeMarks();
  if('ResizeObserver' in window)new ResizeObserver(sizeMarks).observe(stamp);
 }
})();
