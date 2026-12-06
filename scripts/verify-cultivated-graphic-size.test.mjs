import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const context={};
runInNewContext(readFileSync(new URL('../merch/cultivated/graphic-size.js',import.meta.url),'utf8'),context);
const {measure}=context.cultivatedGraphicSize;
const dtf={verified:true,method:'DTF',widthIn:10.65,heightIn:13.71};
test('reports visible artwork width and height in correct order',()=>assert.equal(measure('a','Black','S',{a:{variants:{'black|S':dtf}}}),'10.65 × 13.71 in (W × H)'));
test('never applies a size-specific number to another size or colour',()=>{
 const t={a:{variants:{'black|S':dtf}}};
 assert.equal(measure('a','Black','M',t),null);
 assert.equal(measure('a','White','S',t),null);
});
test('explicit universal specification can apply before a garment size is picked',()=>assert.equal(measure('a','White','',{a:{sameAcrossVariants:true,all:dtf}}),'10.65 × 13.71 in (W × H)'));
test('unconfirmed, archive, over-limit and prototype inputs stay undisclosed',()=>{
 for(const spec of [{...dtf,verified:false},{...dtf,method:'DTG'},{...dtf,widthIn:14},{...dtf,heightIn:18},{...dtf,widthIn:'10.65'}]){
   assert.equal(measure('a','Black','S',{a:{sameAcrossVariants:true,all:spec}}),null);
 }
 assert.equal(measure('__proto__','Black','S'),null);assert.equal(measure('cultivated-snowman-tee','Black','S'),null);
});

test('totes use stable design keys, enforce the front print area and never fall back',()=>{
 const sku='cultivated-tote';
 const make=(widthIn,heightIn)=>({...dtf,widthIn,heightIn});
 const t={[sku]:{sameAcrossVariants:true,all:make(9,2),designs:{plain:make(8,2),nutcracker:make(7,9),wreath:make(10,10),'jingle-bells':make(11,3),'jingle-bell-rock':make(9,11)}}};
 assert.equal(measure(sku,'plain','',t),'8 \u00d7 2 in (W \u00d7 H)');
 assert.equal(measure(sku,'nutcracker','',t),'7 \u00d7 9 in (W \u00d7 H)');
 assert.equal(measure(sku,'wreath','',t),'10 \u00d7 10 in (W \u00d7 H)');
 for(const key of ['jingle-bells','jingle-bell-rock','little-drummer-boy','__proto__'])assert.equal(measure(sku,key,'',t),null);
});
