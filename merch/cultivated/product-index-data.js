(() => {
 const base='/merch/cultivated/';
 const records={
  'cultivated-wordmark-t-shirt':{slug:'wordmark-tee',cents:8500,material:'280 GSM heavyweight 100% cotton jersey.'},
  'cultivated-tote':{slug:'canvas-tote',material:'310 GSM 100% natural cotton canvas. Measures 18 x 16 x 6 inches, excluding handles.'}
 };
 for(const d of window.cultivatedQ1||[])records[d.sku]={slug:d.slug,q1:d};
 const path=sku=>records[sku]?base+'products/'+records[sku].slug+'/':null;
 function facts(sku,p,colour){
  const record=records[sku]; if(!record)return null;
  if(record.q1)return {path:path(sku),options:record.q1.options,description:record.q1.description};
  const tote=sku==='cultivated-tote';
  const options=tote?p.designVariants.map(v=>({label:v.label,cents:v.cents,asset:'tote-images/'+(v.checkoutDesign||'plain')+'.webp?v=3'})):p.basicsOptions.map(v=>({...v,cents:record.cents}));
  const ink=colour?(colour==='Black'?'White ':'Black '):'';
  return {path:path(sku),options,description:record.material+(tote?'':' '+ink+'CULTIVATED® wordmark on the centre chest.')};
 }
 window.cultivatedIndexPilot={base,path,facts,skus:Object.keys(records),skuAt:p=>Object.keys(records).find(sku=>path(sku)===p)};
})();
