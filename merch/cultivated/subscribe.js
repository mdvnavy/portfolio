(() => {
 const dialog=document.querySelector('#cultivated-subscribe');
 if(!dialog||typeof dialog.showModal!=='function')return;
 let trigger=null;
 document.querySelectorAll('[data-subscribe]').forEach(link=>link.setAttribute('aria-haspopup','dialog'));
 document.addEventListener('click',event=>{
  if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
  const link=event.target.closest('[data-subscribe]');
  if(!link||dialog.open)return;
  event.preventDefault();trigger=link;dialog.showModal();
 });
 dialog.querySelector('[data-subscribe-close]').addEventListener('click',()=>dialog.close());
 dialog.addEventListener('close',()=>{if(trigger?.isConnected)trigger.focus();trigger=null;});
})();
