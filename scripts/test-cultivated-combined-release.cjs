'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const cx={window:{}};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../merch/cultivated/combined-release-catalog.js'),'utf8'),cx);
const group=cx.window.cultivatedCombined;
const ids=['cultivated-q1-cultivated-mirror-heart','community-white-tee','community-black-hoodie'];
const official={coordinatedCheckoutReady:true,pickup:true,pickupSkus:ids,shipping:false};
test('all three exact SKUs must share one enabled method under verified boolean readiness',()=>{
 assert.equal(group.approved(official),true);
 assert.equal(group.approved({coordinatedCheckoutReady:true,pickup:false,shipping:true,skus:ids}),true);
 for(const opts of [null,{...official,coordinatedCheckoutReady:'true'},{...official,coordinatedCheckoutReady:undefined},{...official,coordinatedCheckoutReady:false},{...official,pickup:1},{...official,pickupSkus:ids.slice(0,-1)},{...official,pickupSkus:ids.slice(0,-1),shipping:true,skus:ids.slice(-1)},{...official,pickupSkus:[],carrierSkus:ids,carrierRates:true}])assert.equal(group.approved(opts),false);
});
test('held lines are removed from every frontend availability list without changing legacy SKUs',()=>{
 const config={...official,coordinatedCheckoutReady:false,pickupSkus:[...ids,'legacy'],skus:['legacy',...ids],carrierSkus:[...ids,'other']};
 const after=group.withoutHeld(config);
 assert.deepEqual([...after.pickupSkus],['legacy']);
 assert.deepEqual([...after.skus],['legacy']);
 assert.deepEqual([...after.carrierSkus],['other']);
 assert.equal(config.pickupSkus.length,4);
 assert.equal(group.withoutHeld(official),official);
});
test('public data carries approved canonical price/option/size and three independent routes',()=>{
 assert.deepEqual([...group.items.map(x=>x.sku)],ids);
 assert.deepEqual([...group.items.map(x=>x.cents)],[7500,7500,12500]);
 assert.deepEqual([...group.items[1].sizes],['XS','S','M','L','XL','2XL','3XL','4XL']);
 assert.deepEqual([...group.items[2].sizes],['XS','S','M','L','XL','2XL','3XL','4XL']);
 assert.equal(group.items[1].options[0].label,'White');assert.equal(group.items[2].options[0].label,'Black');
 for (const p of group.items)assert.equal(group.isPath('/merch/cultivated/products/'+p.slug+'/'),true);
});
