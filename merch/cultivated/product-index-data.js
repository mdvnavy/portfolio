(() => {
 const base='/merch/cultivated/';
 const records={
  'cultivated-wordmark-t-shirt':{slug:'wordmark-tee',cents:8500,material:'280 GSM heavyweight 100% cotton jersey.'},
  'cultivated-tote':{slug:'canvas-tote',material:'310 GSM 100% natural cotton canvas. Measures 18 x 16 x 6 inches, excluding handles.'}
 };
 const register=items=>{for(const d of items)records[d.sku]={slug:d.slug,q1:d};};
 register(window.cultivatedQ1||[]);
 const path=sku=>records[sku]?base+'products/'+records[sku].slug+'/':null;
 function facts(sku,p,colour){
  const record=records[sku]; if(!record)return null;
  if(record.q1){
   const ink=typeof colour==='object'?colour?.ink:null;
   const graphic='Centre chest graphic'+(ink?' in '+ink.toLowerCase():'')+'.';
   return {path:path(sku),options:record.q1.options,description:record.q1.description.replace('Centre chest graphic.',graphic)};
  }
  const tote=sku==='cultivated-tote';
  const options=tote?p.designVariants.map(v=>({label:v.label,cents:v.cents,asset:'tote-images/'+(v.checkoutDesign||'plain')+'.webp?v=3'})):p.basicsOptions.map(v=>({...v,cents:record.cents}));
  const ink=colour?(colour==='Black'?'White ':'Black '):'';
  return {path:path(sku),options,description:record.material+(tote?'':' '+ink+'CULTIVATED® wordmark on the centre chest.')};
 }
 window.cultivatedIndexPilot={base,path,facts,register,get skus(){return Object.keys(records);},skuAt:p=>Object.keys(records).find(sku=>path(sku)===p)};
})();
