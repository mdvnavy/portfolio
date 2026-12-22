import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import vm from 'node:vm';
const dir='merch/cultivated/', host='https://cultivatedco.ca', check=process.argv.includes('--check');
const read=p=>readFileSync(p,'utf8').replace(/\r\n/g,'\n');
const context=vm.createContext({window:{}});
for(const f of ['collection.js','product-index-data.js'])vm.runInContext(read(dir+f),context,{filename:f});
const {merchCollection,cultivatedIndexPilot:pilot}=context.window;
const shell=read(dir+'index.html');
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
let links='';
for(const sku of pilot.skus){
 const p=merchCollection.products[sku], def=pilot.facts(sku,p), opt=def.options[0], desc=pilot.facts(sku,p,opt.label).description;
 const file=def.path.slice(1)+'index.html', url=host+def.path, title=p.name+' | Cultivated Shop', image=host+pilot.base+opt.asset;
 if(!def.options.every(o=>Number.isSafeInteger(o.cents)&&o.cents>0))throw Error('Missing variant price: '+sku);
 const price=c=>new Intl.NumberFormat('en-CA',{style:'currency',currency:'CAD',minimumFractionDigits:c%100?2:0,maximumFractionDigits:c%100?2:0}).format(c/100)+' CAD';
 const firstPrice=price(opt.cents);
 const schema=JSON.stringify({'@context':'https://schema.org','@type':'Product',name:p.name,image,description:def.description,url,sku,brand:{'@type':'Brand',name:'CULTIVATED CO.'}}).replace(/</g,'\\u003c');
 const product='<section data-immersive-product><div class="retail-product"><div class="retail-hero"><img data-fashion-image src="'+esc(opt.asset)+'" alt="'+esc(p.name+' · '+opt.label)+'"></div><div class="retail-product-info"><div class="retail-detail-title"><h1>'+esc(p.name)+'</h1></div><p class="retail-option">'+esc(opt.label)+'</p><p class="retail-description">'+esc(desc)+'</p><p class="retail-option">'+esc(def.options.map(o=>o.label).join(' · '))+'</p><p class="retail-price">'+esc(firstPrice)+'</p><noscript><p>Enable JavaScript to choose options and check ordering availability.</p></noscript><a class="retail-keep" href="'+pilot.base+'">Keep shopping</a></div></div></section>';
 const html=shell.replace('<head>','<head><base href="'+pilot.base+'">').replace(/<title>[^<]*<\/title>/,'<title>'+esc(title)+'</title>').replace(/(<meta name="description" content=")[^"]*"/,'$1'+esc(def.description)+'"').replace(/(<link rel="canonical" href=")[^"]*"/,'$1'+url+'"').replace('</head>','<meta property="og:title" content="'+esc(title)+'"><meta property="og:description" content="'+esc(def.description)+'"><meta property="og:url" content="'+url+'"><meta property="og:image" content="'+esc(image)+'"><script type="application/ld+json">'+schema+'</script></head>').replace('href="#main"','href="'+def.path+'#main"').replace('<body class="brand-collection cultivated-collection">','<body class="brand-collection cultivated-collection" data-retail-route="product">').replace('<nav class="retail-nav" aria-label="Shop navigation" hidden>','<nav class="retail-nav" aria-label="Shop navigation">').replace('<div data-standard-grid>','<div data-standard-grid hidden>').replace('<section data-immersive-product hidden></section>',product);
 if(check){if(read(file)!==html)throw Error('Stale '+file);}
 else{mkdirSync(dirname(resolve(file)),{recursive:true});writeFileSync(file,html);}
 links+='  <url><loc>'+url+'</loc></url>\n';
}
const start='  <!-- Product index pilot -->\n',end='  <!-- End product index pilot -->\n';
const sitemap=read('sitemap.xml');const out=sitemap.replace(new RegExp(start+'[\\s\\S]*?'+end),'').replace('</urlset>',start+links+end+'</urlset>');
if(check){if(sitemap!==out)throw Error('Stale sitemap');}
else writeFileSync('sitemap.xml',out);
