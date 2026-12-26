// Server-side only model for comparable sources. No LLM-generated listing facts.
import {createHash} from 'node:crypto';
import {MAX_COMPARABLES,validateComparable,comparableAnalysis,comparableTier} from './negotiation.js';
const normalize=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase().replace(/\s+/g,' ');
const ZONES=['Andrei Mureșanu','Bună Ziua','Mănăștur','Gheorgheni','Mărăști','Zorilor','Grigorescu','Borhanci','Florești','Plopilor','Someșeni','Sopor','Baciu','Apahida','Bulgaria','Iris','Centru','Între Lacuri','Europa','Dâmbul Rotund'];
const months=['ianuarie','februarie','martie','aprilie','mai','iunie','iulie','august','septembrie','octombrie','noiembrie','decembrie'];
const dateOnly=s=>{if(typeof s!=='string')return null;const m=s.match(/^(\d{4}-\d{2}-\d{2})(?:T.*)?$/);if(!m||!Number.isFinite(Date.parse(m[1]))||new Date(m[1]).toISOString().slice(0,10)!==m[1])return null;return m[1]};
function parseRomanianDate(d,mo,y){const m=months.indexOf(normalize(mo));return m<0?null:dateOnly(`${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`)}
export function listingUrl(value,domains){try{const u=new URL(String(value));if(u.protocol!=='https:'||u.username||u.password||u.port||!domains.includes(u.hostname.toLowerCase().replace(/^www\./,'')))return null;u.hash='';u.search='';if(u.hostname==='imobiliare.ro')u.hostname='www.imobiliare.ro';const canonical=u.toString().replace(/\/$/,'');return canonical.length<=260?canonical:null}catch{return null}}
export function criteriaFromInput(input){if(!input||typeof input!=='object')return null;const zone=ZONES.find(z=>normalize(z)===normalize(input.zone));const rooms=input.rooms,area=input.area;if(!zone||!Number.isInteger(rooms)||rooms<1||rooms>9||typeof area!=='number'||!Number.isFinite(area)||area<18||area>300)return null;const city=['Florești','Baciu','Apahida'].includes(zone)?zone:'Cluj-Napoca';return {zone,rooms,area,city};}
const unique=values=>[...new Set(values.filter(x=>x!=null&&Number.isFinite(x)))];
const parseAmount=v=>Number(String(v).replace(/[.\s]/g,'').replace(',','.'));
const parseArea=v=>Number(String(v).replace(',','.'));
function makeRow({source,zone,rooms,area,price,year,floor,date,dateKind},domains){const url=listingUrl(source,domains);if(!url||!['published','updated'].includes(dateKind))return null;const row=validateComparable({id:createHash('sha256').update(url).digest('hex').slice(0,32),source:url,zone,rooms,area,price,year,floor,date});return row?{...row,dateKind}:null;}
// Only the primary listing section, not other recommendations, financing, or AI snippets.
export function parseImobiliare(result,criteria,domains){
 const url=listingUrl(result?.url,domains);if(!url||new URL(url).hostname.replace(/^www\./,'')!=='imobiliare.ro'||!/^\/oferta\/apartament-de-vanzare-[a-z0-9-]+-\d+$/i.test(new URL(url).pathname)||typeof result.raw_content!=='string')return null;
 const raw=result.raw_content.slice(0,120000).replace(/\r/g,'').replace(/\u00a0/g,' ');
 const start=raw.search(/^\s*#{1,2}\s+[^\n]*apartament[^\n]*$/im);if(start<0)return null;
 let main=raw.slice(start).split(/^\s*#{1,4}\s+(?:Propriet[aă][țt]i similare|Anun[țt]uri similare|Calculator Credit|Detalii de contact|Vezi tot despre)/im)[0].slice(0,18000);
 if(/(?:anun[țt]ul (?:nu mai este|a fost retras|a expirat)|proprietatea (?:nu mai este|a fost v[aâ]ndut[aă]))/i.test(main))return null;
 const header=main.split(/^\s*#{1,4}\s+Descriere/im)[0].slice(0,3500);
 const lines=header.split('\n').map(l=>l.trim().replace(/\*\*/g,''));
 // Location must appear as an explicit primary location line, not merely in a description of nearby places.
 const location=lines.find(l=>normalize(l).includes(normalize(criteria.city))&&normalize(l).includes(normalize(criteria.zone))&&!/^#/.test(l)&&l.length<170);if(!location)return null;
 const priceValues=unique(lines.map(l=>{const m=l.match(/^(\d{1,3}(?:[.\s]\d{3})+|\d{5,7})(?:,\d{1,2})?\s*(?:€|EUR)$/i);return m?parseAmount(m[1]):null}));if(priceValues.length!==1)return null;
 const roomMatches=unique([...header.matchAll(/\b([1-9])\s*camere?\b/gi)].map(m=>Number(m[1])));if(roomMatches.length!==1||roomMatches[0]!==criteria.rooms)return null;
 // Prefer an explicitly labelled useful area; cross-check independent primary feature row if present.
 const areas=unique([...main.matchAll(/(?:suprafa[țt][aă]\s+util[aă]|sup\.\s*util[aă])\s*(?:de|este|:)?\s*(\d{2,3}(?:[.,]\d+)?)\s*(?:mp|m²)\b|\b(\d{2,3}(?:[.,]\d+)?)\s*(?:mp|m²)\s*(?:suprafa[țt][aă]\s+util[aă]|sup\.\s*util[aă])\b/gi)].map(m=>parseArea(m[1]||m[2])));
 const features=unique([...header.matchAll(/\b[1-9]\s*camere?\s+(\d{2,3}(?:[.,]\d+)?)\s*(?:mp|m²)\b/gi)].map(m=>parseArea(m[1])));
 if(areas.length>1||features.length>1||(!areas.length&&!features.length)||areas.length&&features.length&&Math.abs(areas[0]-features[0])>0.1)return null;
 // On this portal the compact room/area feature row is the usable-area field. Do not use any arbitrary area in prose.
 const area=areas[0]??features[0];
 const dm=[...main.matchAll(/\b(Actualizat[aă]?|Publicat[aă]?)\s*(?:la|pe|:)?\s*(\d{1,2})\s+([a-zăâîșț]+)\s+(20\d{2})\b/gi)].map(m=>({date:parseRomanianDate(m[2],m[3],m[4]),kind:normalize(m[1]).startsWith('publicat')?'published':'updated'})).filter(m=>m.date);
 const chosen=dm.sort((a,b)=>b.date.localeCompare(a.date)||Number(b.kind==='published')-Number(a.kind==='published'))[0];if(!chosen)return null;
 const floor=header.match(/\bEtaj(?:ul)?\s+(\d{1,2})(?:\s*\/\s*(\d{1,2}))?/i);const floorLabel=floor?floor[1]+(floor[2]?'/'+floor[2]:''):/\bParter\b/i.test(header)?'Parter':/\bMansard[aă]\b/i.test(header)?'Mansardă':'';
 const yy=header.match(/\b((?:19|20)\d{2})\s*\(Finalizat[aă]\)/i)||main.match(/\b(?:an(?:ul)?\s+(?:construc[țt]iei|construc[țt]ie)|construit[ăa]?\s+în\s+anul)\s*:?\s*((?:19|20)\d{2})\b/i);
 return makeRow({source:url,zone:criteria.zone,rooms:roomMatches[0],area,price:priceValues[0],year:yy?Number(yy[1]):null,floor:floorLabel,date:chosen.date,dateKind:chosen.kind},domains);
}
// Generic contract for an operator-authorized real listings feed, not a fictional vendor API.
export function parseFeedListing(raw,criteria,domains){if(!raw||raw.isTest===true||raw.environment&&raw.environment!=='live'||raw.status!=='active'||raw.transaction!=='sale'||raw.propertyType!=='apartment'||raw.currency!=='EUR'||normalize(raw.city)!==normalize(criteria.city)||normalize(raw.zone)!==normalize(criteria.zone)||raw.rooms!==criteria.rooms||typeof raw.area!=='number'||typeof raw.price!=='number')return null;
 const published=dateOnly(raw.publishedAt),updated=dateOnly(raw.updatedAt);if(!published&&!updated)return null;const isPublished=!!published&&(!updated||published>=updated);
 return makeRow({source:raw.url,zone:raw.zone,rooms:raw.rooms,area:raw.area,price:raw.price,year:raw.year??null,floor:raw.floor??'',date:isPublished?published:updated,dateKind:isPublished?'published':'updated'},domains);
}
export function selectLiveRows(rows,criteria,subjectUrl,domains,now=new Date()){
 const today=Date.parse(now.toISOString().slice(0,10));const subject=listingUrl(subjectUrl,domains);const seen=new Set(),fingerprints=new Set();const filtered=[];
 for(const row of rows){if(!row||row.source===subject||seen.has(row.source)||row.rooms!==criteria.rooms||normalize(row.zone)!==normalize(criteria.zone)||Math.abs(row.area/criteria.area-1)>.15+1e-10||Date.parse(row.date)>today||today-Date.parse(row.date)>180*86400000)continue;seen.add(row.source);const f=[normalize(row.zone),row.rooms,row.area,row.price,row.year,row.floor].join('|');if(fingerprints.has(f))continue;fingerprints.add(f);filtered.push(row);}
 filtered.sort((a,b)=>Math.abs(a.area-criteria.area)-Math.abs(b.area-criteria.area)||b.date.localeCompare(a.date));
 const eligible=comparableAnalysis({area:criteria.area},{confirmed:true,zone:criteria.zone,rooms:criteria.rooms,comparables:filtered.slice(0,MAX_COMPARABLES)},now).rows.filter(r=>r.eligible);
 // Re-rank before clipping: closest sizes, then recency (no price-dependent selection).
 return eligible.sort((a,b)=>Math.abs(a.area-criteria.area)-Math.abs(b.area-criteria.area)||b.date.localeCompare(a.date)).slice(0,MAX_COMPARABLES).map(({id,source,zone,rooms,area,price,year,floor,date,dateKind})=>({id,source,zone,rooms,area,price,year,floor,date,dateKind:dateKind||'updated'}));
}

// Progressive selection, only in the same municipality. No extrapolation across different localities.
export function candidateZones(c){return ZONES.filter(z=>criteriaFromInput({zone:z,rooms:c.rooms,area:c.area})?.city===c.city)}
export function selectProgressiveRows(rows,c,subjectUrl,domains,now=new Date()){
 const today=Date.parse(now.toISOString().slice(0,10)),subject=listingUrl(subjectUrl,domains),seen=new Set(),fingerprints=new Set();
 const valid=[];
 for(const raw of rows){
  const row=validateComparable(raw);if(!row||!['published','updated'].includes(row.dateKind)||!listingUrl(row.source,domains))continue;
  const source=listingUrl(row.source,domains),tier=comparableTier(row,c,true);
  if(!tier||source===subject||seen.has(source)||Date.parse(row.date)>today||today-Date.parse(row.date)>180*86400000)continue;
  const f=[normalize(row.zone),row.rooms,row.area,row.price,row.year,row.floor].join('|');if(fingerprints.has(f))continue;
  seen.add(source);fingerprints.add(f);valid.push({...row,source,tier});
 }
 const rank={strict:0,area:1,city:2};
 valid.sort((a,b)=>rank[a.tier]-rank[b.tier]||Math.abs(a.area-c.area)-Math.abs(b.area-c.area)||b.date.localeCompare(a.date));
 const exact=valid.filter(r=>r.tier==='strict');if(exact.length>=3)return exact.slice(0,MAX_COMPARABLES);
 const local=valid.filter(r=>r.tier!=='city');if(local.length>=3)return local.slice(0,MAX_COMPARABLES);
 return valid.slice(0,MAX_COMPARABLES);
}
