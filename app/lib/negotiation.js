// Separate, presentation-only negotiation model. No original calculation is modified.
export const MAX_COMPARABLES=12;
export const NEG_KEY='negotiationV1';
export const CRITERIA_LABELS={structural:'Siguranță structurală',layout:'Compartimentare',thermal:'Confort termic',acoustic:'Confort acustic',visual:'Lumină naturală',materials:'Materiale și finisaje',liveability:'Confortul locuirii',neighbourhood:'Cartier și amplasament'};
const pos=n=>typeof n==='number'&&Number.isFinite(n)&&n>0;
const clean=(v,n)=>String(v??'').trim().slice(0,n);
const norm=v=>clean(v,80).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ');
export const zones=['Andrei Mureșanu','Bună Ziua','Mănăștur','Gheorgheni','Mărăști','Zorilor','Grigorescu','Borhanci','Florești','Plopilor','Someșeni','Sopor','Baciu','Apahida','Bulgaria','Iris','Centru','Între Lacuri','Europa','Dâmbul Rotund'];
export function municipality(zone){const z=zones.find(x=>norm(x)===norm(zone));return !z?null:['Florești','Baciu','Apahida'].includes(z)?z:'Cluj-Napoca'}
export function comparableTier(c,facts,expanded=false){
 if(!facts.area||!facts.zone||!facts.rooms||c.rooms!==facts.rooms)return null;
 const diff=Math.abs(c.area/facts.area-1),same=norm(c.zone)===norm(facts.zone);
 if(same&&diff<=.15+1e-10)return 'strict';
 if(expanded&&same&&diff<=.25+1e-10)return 'area';
 if(expanded&&!same&&municipality(c.zone)&&municipality(c.zone)===municipality(facts.zone)&&diff<=.25+1e-10)return 'city';
 return null;
}
export function subjectFacts(result,description=''){
 const p=result?.priceEstimate||{}, m=result?.marketCalibration||{};
 const source=String(description||result?.sourceText||'')+' '+String(result?.summary||'');
 const full=source.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const matched=zones.filter(z=>new RegExp('(^|[^a-z])'+norm(z)+'([^a-z]|$)').test(full));
 const roomsMatch=[...full.matchAll(/\b([1-9])\s*(?:camere|camera)\b/g)].map(x=>Number(x[1]));
 const uniqueRooms=[...new Set(roomsMatch)];
 const area=!p.typical&&pos(p.areaSqm)?p.areaSqm:(!p.typical&&pos(m.areaSqm)?m.areaSqm:null);
 const asking=pos(p.askingPriceEur)?p.askingPriceEur:pos(m.askingPriceEur)?m.askingPriceEur:null;
 const reference=!p.typical&&pos(p.mid)?p.mid:null;
 const interval=reference&&pos(p.low)&&pos(p.high)&&p.low<=reference&&reference<=p.high?[p.low,p.high]:null;
 return {asking,reference,interval,area,zone:matched.length===1?matched[0]:'',rooms:uniqueRooms.length===1?uniqueRooms[0]:null,cityIndex:pos(p.marketEurSqm)?p.marketEurSqm:null,period:p.marketPeriod||'',askingPerSqm:asking&&area?Math.round(asking/area):null,typical:!!p.typical};
}
export function normalizeNegotiation(raw){
 const s=raw&&typeof raw==='object'?raw:{};
 const rate=Number.isFinite(s.rate)?Math.min(15,Math.max(0,Math.round(s.rate))):5;
 return {rate,budget:pos(s.budget)&&s.budget<=100000000?s.budget:null,zone:clean(s.zone,80),rooms:Number.isInteger(s.rooms)&&s.rooms>=1&&s.rooms<=9?s.rooms:null,confirmed:s.confirmed===true,expanded:s.expanded===true,comparables:Array.isArray(s.comparables)?s.comparables.slice(0,MAX_COMPARABLES).map(validateComparable).filter(Boolean):[]};
}
export function validateComparable(raw){
 if(!raw||typeof raw!=='object')return null;
 const area=Number(raw.area),price=Number(raw.price),rooms=Number(raw.rooms),year=raw.year?Number(raw.year):null;
 const zone=clean(raw.zone,64),date=clean(raw.date,10),floor=clean(raw.floor,16),source=clean(raw.source,260),id=clean(raw.id,48);
 let url;try{url=new URL(source);if(url.protocol!=='https:'||url.username||url.password)return null;}catch{return null;}
 if(!id||!zone||!Number.isFinite(area)||area<10||area>1000||!Number.isFinite(price)||price<1000||price>100000000||!Number.isInteger(rooms)||rooms<1||rooms>9||!/^\d{4}-\d{2}-\d{2}$/.test(date)||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date||year!==null&&(!Number.isInteger(year)||year<1800||year>2100))return null;
 return {id,zone,rooms,area,price,year,floor,date,source,...(['published','updated'].includes(raw.dateKind)?{dateKind:raw.dateKind}:{})};
}
export function offerScenario(facts,raw,analysis=null){
 const state=normalizeNegotiation(raw),{asking,reference,area}=facts;
 // A typical-area city example never becomes a property-specific offer. An explicitly identified asking price alone is usable only as a pure price discount scenario.
 const median=pos(analysis?.median)?analysis.median:null;
 const bases=[asking,reference,median].filter(pos);
 const base=bases.length?Math.min(...bases):null;
 if(!base)return {base:null,ceiling:null,target:null,start:null,saving:null,mode:'unavailable',rate:state.rate};
 const cap=state.budget?Math.min(base,state.budget):base;
 const ceiling=Math.floor(cap),target=Math.floor(cap*(100-state.rate)/100+1e-8),start=Math.floor(cap*(100-Math.max(10,state.rate+5))/100+1e-8);
 return {base,ceiling,target,start,saving:asking?Math.round(asking-target):null,discountFromAsk:asking?Math.round((1-target/asking)*1000)/10:null,perSqm:area?Math.round(target/area):null,mode:median?'comparables':asking&&reference?'report':asking?'asking':'reference',rate:state.rate};
}
export function comparableAnalysis(facts,raw,now=new Date()){
 const s=normalizeNegotiation(raw),zone=s.confirmed?s.zone:'',rooms=s.confirmed?s.rooms:null;
 const today=new Date(now).toISOString().slice(0,10),todayMs=Date.parse(today);const seen=new Set();
 const rows=s.comparables.map(c=>{
  const age=Math.floor((todayMs-Date.parse(c.date))/86400000);
  let canonical;try{const u=new URL(c.source);u.hash='';u.search='';canonical=u.hostname+u.pathname.replace(/\/$/,'');}catch{canonical=c.source;}
  const reasons=[];if(seen.has(canonical))reasons.push('Sursă duplicată');seen.add(canonical);
  if(!facts.area||!zone||!rooms)reasons.push('Confirmă zona, camerele și suprafața proprietății');
  else if(!comparableTier(c,{area:facts.area,zone,rooms},s.expanded))reasons.push('Criterii de selecție neîndeplinite');
  if(age<0||age>180)reasons.push('Data în afara ultimelor 180 zile');
  const unit=Math.round(c.price/c.area),normalized=facts.area?Math.round(c.price/c.area*facts.area):null;
  return {...c,tier:comparableTier(c,{area:facts.area,zone,rooms},s.expanded),age,unit,normalized,adjustment:normalized===null?null:normalized-c.price,eligible:reasons.length===0,reasons};
 });
 const eligible=rows.filter(r=>r.eligible);
 // Other districts are alternatives, not evidence for the subject's microzone.
 const strict=eligible.filter(r=>r.tier==='strict'), same=eligible.filter(r=>r.tier!=='city');
 const used=strict.length>=3?strict:same;
 const values=used.map(r=>r.normalized).sort((a,b)=>a-b);const n=values.length;
 const median=n>=3?Math.round((values[Math.floor((n-1)/2)]+values[Math.ceil((n-1)/2)])/2):null;
 return {rows,values,count:eligible.length,medianCount:n,strictCount:strict.length,cityCount:eligible.length-same.length,median,min:n>=3?values[0]:null,max:n>=3?values[n-1]:null,delta:median&&facts.asking?Math.round((facts.asking/median-1)*1000)/10:null};
}
export function negotiationArguments(result){
 const rows=Object.entries(CRITERIA_LABELS).map(([key,label])=>{const c=result?.criteria?.[key]||{};return {key,label,score:Number.isFinite(c.score)?c.score:null,evidence:c.evidence||'unknown',reason:clean(c.reason,1200),verify:clean(c.toVerify,1200)};});
 return {rows,priority:rows.filter(r=>r.score===null||r.score<6.5||!['declared','documented'].includes(r.evidence)).sort((a,b)=>(a.score??0)-(b.score??0)),strengths:rows.filter(r=>r.score>=7.5&&['declared','documented'].includes(r.evidence)).sort((a,b)=>b.score-a.score)};
}
export const euro=n=>Number.isFinite(n)?new Intl.NumberFormat('ro-RO',{style:'currency',currency:'EUR',maximumFractionDigits:0}).format(n):'—';
export function draftNegotiation(facts,scenario,args,analysis=null){
 const priorities=args.priority.slice(0,3).map(x=>x.label.toLocaleLowerCase('ro-RO'));
 const price=scenario.target!=null?`Aș dori să discutăm o ofertă orientativă de ${euro(scenario.target)}, condiționată de vizionare și verificarea documentelor.`:'Aș dori să discutăm prețul după vizionare și verificarea informațiilor.';
 const comparison=analysis?.medianCount>=3&&analysis?.median!=null?` Am analizat ${analysis.medianCount} oferte cerute în același cartier, cu un reper median echivalent de ${euro(analysis.median)}; acestea nu sunt tranzacții confirmate.`:'';
 return `Bună ziua! Mă interesează apartamentul. ${price}${comparison}${priorities.length?` Înainte de a decide, aș dori să clarific aspectele legate de ${priorities.join(', ')}.`:''} Putem discuta condițiile de vânzare și detaliile documentației? Vă mulțumesc!`;
}
