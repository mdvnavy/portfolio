(function(root){
 'use strict';
 const format=(n)=>new Intl.NumberFormat('en-CA',{maximumFractionDigits:2,useGrouping:false}).format(n);
 // Only Cultivated's verified visible DTF dimensions belong here. Never enter platen,
 // canvas, artwork master, or mockup estimates. Per-variant rows take precedence.
 const approved=Object.freeze({});
 function measure(product, colour, size, records=approved){
   if(!Object.hasOwn(records,product))return null;
   const record=records[product];
   const colourKey=String(colour??'').trim().toLowerCase();
   const sizeKey=String(size??'').trim().toUpperCase();
   const variant=record.variants;
   const key=colourKey+'|'+sizeKey;
   const tote=product==='cultivated-tote';
   const designs=record.designs;
   const spec=tote?(designs&&Object.hasOwn(designs,colourKey)?designs[colourKey]:null)
     :variant&&Object.hasOwn(variant,key)?variant[key]:record.sameAcrossVariants===true?record.all:null;
   if(spec?.verified!==true||spec.method!=='DTF'||!Number.isFinite(spec.widthIn)||!Number.isFinite(spec.heightIn)||
      spec.widthIn<=0||spec.heightIn<=0||spec.widthIn>(tote?10:12)||spec.heightIn>(tote?10:14))return null;
   return format(spec.widthIn)+' × '+format(spec.heightIn)+' in (W × H)';
 }
 root.cultivatedGraphicSize=Object.freeze({measure});
})(globalThis);
