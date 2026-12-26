import {subjectFacts,municipality} from './negotiation.js';
export const WEIGHTS={structural:15,layout:15,thermal:12,acoustic:10,visual:10,materials:10,liveability:10,neighbourhood:18};
export const evidenceLabel={declared:'Declarat în anunț',documented:'Menționat ca documentat',inferred:'Dedus',estimated:'Estimare',unknown:'Necunoscut'};
const normalize=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export function mentions(text,regex){const pieces=String(text||'').split(/[\n;!?]+|\.(?=\s+[A-ZĂÂÎȘȚ])/).map(s=>s.trim()).filter(Boolean);const hit=pieces.find(s=>regex.test(normalize(s)));if(!hit)return null;const normalized=normalize(hit),match=normalized.match(regex),start=Math.max(0,(match?.index??0)-65);return (start?'…':'')+hit.slice(start,start+190)+(hit.length>start+190?'…':'');}
const zoneDefinitions=[
 ['transport','Transport și servicii',/\b(?:transport|statie|autobuz|tramvai|troleibuz|magazin|supermarket|scoala|gradinita|farmacie)\b/,'Verifică traseul efectiv către locul de muncă și servicii, la orele tale obișnuite.'],
 ['walking','Acces pietonal',/\b(?:pietonal|trotuar|parc|alei|mers pe jos|minute pe jos)\b/,'Parcurge drumul pe jos până la stație și magazine; verifică trotuarele, panta și iluminatul.'],
 ['quiet','Liniște și trafic',/\b(?:liniste|linistit|trafic|zgomot|artera|bulevard|strada principala|cale ferata)\b/,'Vizitează la ore de vârf și seara; testează zgomotul cu geamul deschis și închis.'],
 ['parking','Parcare și acces',/\b(?:parcare|garaj|subteran|loc de parcare|acces auto)\b/,'Confirmă dacă parcarea este inclusă, dreptul de utilizare și costul ei.']];
export function zoneInsights(result,description){
 const source=result?.sourceText||description||'',facts=subjectFacts(result,description),c=result?.criteria?.neighbourhood||{};
 return {facts,municipality:municipality(facts.zone),score:c.score,base:c.neighbourhoodBase,adjustment:c.microzoneAdjustment,
  evidence:c.evidence,reason:c.reason,verify:c.toVerify,items:zoneDefinitions.map(([id,label,regex,action])=>({id,label,score:c.subcriteria?.[id]?.score,mention:mentions(source,regex),action}))};
}
export function riskInsights(result,description){
 const source=result?.sourceText||description||'',s=result?.structuralScreening||{},c=result?.criteria?.structural||{};
 const risk=mentions(source,/\b(?:rs\s*[1-4iv]+|risc seismic|bulina rosie|fisuri|tasari|infiltratii|pereti demolati|modificari structurale)\b/);
 const energy=result?.thermalScreening?.facts?.clasa_energetica;
 return {score:c.score,evidence:c.evidence,year:s.year,structure:s.structure,confidence:s.confidence,screeningStatus:s.status,screeningScore:s.confidence>=.4?s.score10:null,interval:s.confidence>=.4?s.interval:null,
 risk,energy,flags:Array.isArray(s.flags)?s.flags:[],veto:Array.isArray(s.veto)?s.veto:[],questions:[...new Set([...(s.questions||[]),...(result?.warnings||[]),...(result?.missing||[])])],reason:c.reason,verify:c.toVerify,subcriteria:c.subcriteria||{}};
}
