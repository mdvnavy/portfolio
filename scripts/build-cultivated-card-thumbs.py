#!/usr/bin/env python3
"""Generate whole-image card derivatives from exact existing Cultivated art.
No crop, framing, colour or background changes. Pillow/WebP required for regeneration only.
"""
from pathlib import Path
from PIL import Image, ImageChops, ImageStat
import hashlib, json, re, sys
from concurrent.futures import ProcessPoolExecutor
ROOT=Path(__file__).resolve().parents[1]
BASE=ROOT/'merch/cultivated'
OUT=BASE/'catalog-thumbs'
ASSET_ROOT='/merch/cultivated/'
WIDTHS=(320,480)
QUALITY=85
# Exactly the live catalog, palette, strip and cart choices, including their approved frames.
def route_sources():
    files=set()
    for name in ('q1-collection.js','combined-release-catalog.js'):
        items=json.loads(re.search(r'const items=(\[.*?\]);',(BASE/name).read_text(),re.S).group(1))
        for item in items:
            files.update(o['src'] for o in item['options'] if not o.get('tonal'))
    products=json.loads((BASE/'collection.js').read_text().split('=',1)[1].strip().rstrip(';'))['products']
    for key,product in products.items():
        if product.get('basicsOptions'):files.update(o['asset'] for o in product['basicsOptions'])
        elif key.startswith('cultivated-uzi-jt-') or key=='high-altitude':files.add(product['images'][0].removeprefix('cultivated/')+'.'+product['imageFormat'])
        elif key=='cultivated-tote':files.update('tote-images/'+(o.get('checkoutDesign') or 'plain')+'.webp' for o in product['designVariants'])
    for slug in ('snowman','snowman-tee-alt','on-ice','snow-globe','santa-shush','dear-santa-letter'):
        sku='cultivated-'+(slug if slug.endswith('-tee-alt') else slug+'-tee')
        files.update('wave-2/'+sku+'-'+c+'-approved.webp' for c in ('black','white'))
    files.update(('q1-community/Community-White-Tee-shop.webp','q1-community/Community-Black-Hoodie-shop.webp','tis-the-season-shop-frame.webp','tis-the-season-transparent.webp','tis-the-season-white-thumbnail.png'))
    files.update('teasers/'+x+'.webp' for x in ('ice-skater','snow-globe','santa-shush-card','dear-santa-letter'))
    frames=json.loads(re.search(r'const garmentFrames=(\{[^;]+\});',(BASE/'retail-layout.js').read_text()).group(1))
    files.update(frames[k].removeprefix(ASSET_ROOT) for k in list(files) if k in frames)
    return [BASE/f for f in files]
FILES=route_sources()

def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()

def generate(src):
    rel=src.relative_to(BASE).as_posix(); digest=sha(src); im=Image.open(src).convert('RGBA'); entry={'sourceSha256':digest,'sourceBytes':src.stat().st_size,'width':im.width,'height':im.height,'variants':[]}
    for width in sorted(set(min(w,im.width) for w in WIDTHS)):
        h=round(im.height*width/im.width); ref=im.resize((width,h),Image.Resampling.LANCZOS); target=OUT/(rel+'-'+digest[:10]+'-'+str(width)+'.webp');target.parent.mkdir(parents=True,exist_ok=True)
        # Reuse only complete deterministic outputs from this workspace; verify all metrics below.
        try:
            dec=Image.open(target).convert('RGBA')
            if dec.size!=ref.size:raise ValueError('stale size')
        except (OSError,ValueError):
            ref.save(target,'WEBP',quality=QUALITY,method=6,lossless=False,alpha_quality=100,exact=True)
            dec=Image.open(target).convert('RGBA')
        alpha=ImageChops.difference(ref.getchannel('A'),dec.getchannel('A')).getextrema()[1]
        if alpha:raise RuntimeError(f'Alpha mismatch {rel} {width}: {alpha}')
        means=[]
        for bg in ('white','#172a35'):
            a=Image.alpha_composite(Image.new('RGBA',ref.size,bg),ref).convert('RGB'); b=Image.alpha_composite(Image.new('RGBA',ref.size,bg),dec).convert('RGB')
            means.append(round(sum(ImageStat.Stat(ImageChops.difference(a,b)).mean)/3,3))
        if max(means)>2.5: raise RuntimeError(f'Colour error exceeds budget {rel} {width}: {means}')
        entry['variants'].append({'src':ASSET_ROOT+target.relative_to(BASE).as_posix(),'width':width,'height':h,'bytes':target.stat().st_size,'sha256':sha(target),'alphaMaxDiff':alpha,'whiteMeanAbsRGB':means[0],'darkMeanAbsRGB':means[1]})
    return ASSET_ROOT+rel,entry

def manifest():
    with ProcessPoolExecutor(max_workers=5) as pool:
        return dict(pool.map(generate,sorted(set(FILES))))

if __name__=='__main__':
    data=manifest(); (OUT/'manifest.json').write_text(json.dumps(data,indent=2,sort_keys=True)+'\n')
    # Browser map stores only the necessary paths/dimensions; integrity metadata stays in manifest.
    compact={k:{'w':v['width'],'h':v['height'],'v':[[x['src'],x['width']] for x in v['variants']]} for k,v in data.items()}
    script=BASE/'catalog-thumbnails.js'
    js="(() => {\n 'use strict';\n const entries=MAP_PLACEHOLDER;\n const key=value=>new URL(value,new URL('/merch/cultivated/',location.origin)).pathname;\n const entry=value=>entries[key(value)];\n const sizes='(max-width:740px) 45vw, 228px';\n const attributes=value=>{const e=entry(value);if(!e)return null;return {src:e.v[e.v.length-1][0],srcset:e.v.map(([path,w])=>path+' '+w+'w').join(', '),w:e.w,h:e.h};};\n // Assign responsive candidates before the default src; never attach the large original to a card.\n function set(image,value,displaySizes=sizes){\n  const a=attributes(value);if(!a)return false;\n  image.dataset.cardSource=key(value);image.sizes=displaySizes;image.srcset=a.srcset;image.src=a.src;\n  if(!image.hasAttribute('width'))image.width=a.w;\n  if(!image.hasAttribute('height'))image.height=a.h;\n  image.decoding='async';return true;\n }\n function source(node,value,displaySizes=sizes){const a=attributes(value);if(!a)return false;node.dataset.cardSource=key(value);node.sizes=displaySizes;node.srcset=a.srcset;node.type='image/webp';return true;}\n window.cultivatedCardImages=Object.freeze({key,entry,attributes,set,source,sizes});\n})();\n"
    retry_code="\n // Retry only a failed responsive derivative of the exact selected artwork. A\n // document-level budget survives catalog rerenders; no original or alternate\n // colour is requested, and a failed retry is never repeated.\n const reverse=new Map(Object.entries(entries).flatMap(([original,e])=>e.v.map(([path,w])=>[path,{original,w}])));\n const retryState=new Map(),attempted=new WeakMap(),markers=new WeakMap();\n const retryParam='card-image-retry';\n const container=image=>image.closest('.product-media,.retail-tote-art,.retail-strip-image');\n function selectedNode(image,path){\n  const source=image.parentElement?.matches('picture')?image.parentElement.querySelector('source[data-card-source]'):null;\n  const original=reverse.get(path)?.original;\n  if(source&&source.dataset.cardSource===original)return source;\n  return image.dataset.cardSource===original?image:null;\n }\n function indicate(image,failed){\n  const parent=container(image);if(!parent)return;\n  image.dataset.cardImageUnavailable='';\n  let marker=markers.get(image);\n  if(!marker){marker=document.createElement('span');marker.className='retail-card-image-state';marker.setAttribute('role','status');parent.append(marker);markers.set(image,marker);}\n  marker.textContent=failed?(parent.matches('.retail-tote-art')?'Unavailable':'Image unavailable. Refresh to retry.'):'Retrying image…';\n  marker.setAttribute('aria-label',failed?'Product image unavailable. Refresh this page to retry.':'Retrying product image.');\n }\n function clear(image){\n  delete image.dataset.cardImageUnavailable;\n  markers.get(image)?.remove();markers.delete(image);\n }\n function failure(image){\n  if(!(image instanceof HTMLImageElement)||!image.dataset.cardSource||!container(image))return;\n  const raw=image.currentSrc;if(!raw){indicate(image,true);return;}\n  const url=new URL(raw),path=url.pathname,node=selectedNode(image,path);\n  if(!node||!reverse.has(path)||url.origin!==location.origin)return;\n  const prior=retryState.get(path);\n  if(url.searchParams.has(retryParam)||prior==='failed'){\n   retryState.set(path,'failed');indicate(image,true);return;\n  }\n  // A duplicate event while the same retry is already in flight must not exhaust it.\n  if(attempted.get(image)===path)return;\n  attempted.set(image,path);retryState.set(path,prior||'pending');indicate(image,false);\n  url.searchParams.set(retryParam,'1');\n  const retry=url.pathname+url.search;\n  // Preserve the responsive candidate widths and chosen picture source.\n  // Change only the failed URL; all candidates remain the exact same artwork.\n  const before=node.getAttribute('srcset')||'';\n  const after=before.split(',').map(value=>{const [src,width]=value.trim().split(/\\s+/);return key(src)===path?retry+(width?' '+width:''):value.trim();}).join(', ');\n  if(after===before){retryState.set(path,'failed');indicate(image,true);return;}\n  node.srcset=after;\n  // The browser chooses srcset over src. Do not write src after changing srcset:\n  // that can cause an additional original candidate request in some engines.\n }\n function loaded(image){\n  if(!(image instanceof HTMLImageElement)||!image.dataset.cardSource||!container(image)||!image.complete||!image.naturalWidth)return;\n  const url=new URL(image.currentSrc);\n  if(!reverse.has(url.pathname)||!selectedNode(image,url.pathname))return;\n  if(url.searchParams.has(retryParam))retryState.set(url.pathname,'ok');\n  clear(image);\n }\n document.addEventListener('error',event=>failure(event.target),true);\n document.addEventListener('load',event=>loaded(event.target),true);\n document.addEventListener('DOMContentLoaded',()=>{\n  for(const image of document.querySelectorAll('img[data-card-source]')){\n   if(image.complete&&image.currentSrc&&!image.naturalWidth)failure(image);\n  }\n });\n"
    js=js.replace(' window.cultivatedCardImages=',retry_code+' window.cultivatedCardImages=')
    script.write_text(js.replace('MAP_PLACEHOLDER',json.dumps(compact,separators=(',',':'),sort_keys=True)))
    print(f'{len(data)} source assets; {sum(len(v["variants"]) for v in data.values())} responsive derivatives; source bytes {sum(v["sourceBytes"] for v in data.values())}; derivative bytes {sum(x["bytes"] for v in data.values() for x in v["variants"])}; all exact resized alpha; maximum mean RGB delta {max(max(x["whiteMeanAbsRGB"],x["darkMeanAbsRGB"]) for v in data.values() for x in v["variants"])}')
