import {parseImobiliare,parseFeedListing,candidateZones,criteriaFromInput,selectProgressiveRows} from './live-comparables.js';
export async function searchListings(c,settings,request=fetch,wide=false){
 const start=new Date(Date.now()-180*86400000).toISOString().slice(0,10);let response;
 if(settings.provider==='tavily'){
  const query=`apartament de vânzare ${c.rooms} camere ${wide?'':c.zone} ${c.city} suprafață utilă aproximativ ${Math.round(c.area)} mp preț euro anunț actualizat`;
  response=await request('https://api.tavily.com/search',{method:'POST',headers:{Authorization:`Bearer ${settings.key}`,'Content-Type':'application/json'},body:JSON.stringify({query,search_depth:'advanced',max_results:20,include_raw_content:true,include_answer:false,include_domains:settings.domains}),signal:AbortSignal.timeout(18000),cache:'no-store',redirect:'error'});
 }else response=await request(settings.url,{method:'POST',headers:{Authorization:`Bearer ${settings.key}`,'Content-Type':'application/json'},body:JSON.stringify({city:c.city,...(wide?{zones:candidateZones(c)}:{zone:c.zone}),rooms:c.rooms,minArea:c.area*(wide?.75:.85),maxArea:c.area*(wide?1.25:1.15),updatedSince:start,limit:40,transaction:'sale',propertyType:'apartment',currency:'EUR'}),signal:AbortSignal.timeout(18000),cache:'no-store',redirect:'error'});
 if(!response.ok)throw Error('provider');const body=await response.json();const arr=settings.provider==='tavily'?body.results:body.listings;if(!Array.isArray(arr))throw Error('schema');
 const candidates=wide?candidateZones(c).map(zone=>criteriaFromInput({...c,zone})).filter(Boolean):[c];
 const rows=arr.slice(0,40).map(x=>{const parsed=candidates.map(candidate=>settings.provider==='tavily'?parseImobiliare(x,candidate,settings.domains):parseFeedListing(x,candidate,settings.domains)).filter(Boolean);return parsed.length===1?parsed[0]:null}).filter(Boolean);
 return {rows,scanned:Math.min(arr.length,40),searchedAt:new Date().toISOString()};
}
export async function searchProgressively(c,settings,subjectUrl,request=fetch,now=new Date()){
 const primary=await searchListings(c,settings,request);
 const initial=selectProgressiveRows(primary.rows,c,subjectUrl,settings.domains,now);
 if(initial.filter(r=>r.tier==='strict').length>=3)return primary;
 try{const wider=await searchListings(c,settings,request,true);return {rows:[...primary.rows,...wider.rows],scanned:primary.scanned+wider.scanned,searchedAt:wider.searchedAt};}
 catch{return primary;}
}
