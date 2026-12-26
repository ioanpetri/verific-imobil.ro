// Extract listing-specific metadata, never arbitrary navigation or suggested listings.
const clean=s=>String(s||'').replace(/<[^>]*>/g,' ').replace(/&nbsp;|&#160;/g,' ').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/\s+/g,' ').trim();
const looks=s=>/\b(?:apartament|garsonier[ăa]|camere)\b/i.test(s)&&/\d+\s*(?:mp|m²|camere|EUR|€)/i.test(s);
export function extractListing(html){
 const items=[];
 for(const m of html.matchAll(/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)){
  try{const data=JSON.parse(m[1]);const visit=x=>{if(Array.isArray(x))x.forEach(visit);else if(x&&typeof x==='object'){if([x['@type']].flat().some(t=>['RealEstateListing','Apartment','Residence','Product'].includes(t))){const d=clean([x.name,x.description].filter(v=>typeof v==='string').join(' '));if(looks(d)){const offer=Array.isArray(x.offers)?x.offers[0]:x.offers;const price=offer?.priceCurrency==='EUR'&&Number(offer.price)>0?' Preț: '+Number(offer.price)+' EUR':'';items.push(d+price);}}if(x['@graph'])visit(x['@graph']);}};visit(data);}catch{}
 }
 if(items.length===1)return items[0].slice(0,20000);
 for(const m of html.matchAll(/<meta\b[^>]*>/gi)){const attrs=Object.fromEntries([...m[0].matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map(a=>[a[1].toLowerCase(),a[2]??a[3]]));if(attrs.property==='og:description'&&looks(clean(attrs.content)))return clean(attrs.content).slice(0,20000);}
 return '';
}
