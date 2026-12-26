import {test} from 'node:test';
import assert from 'node:assert/strict';
import {analyzeLocal} from '../app/lib/standalone-analysis.js';
import {subjectFacts,offerScenario,comparableAnalysis,draftNegotiation,negotiationArguments} from '../app/lib/negotiation.js';
import {selectProgressiveRows,criteriaFromInput} from '../app/lib/live-comparables.js';
import {searchProgressively} from '../app/lib/comparables-provider.js';
import {zoneInsights,riskInsights,WEIGHTS} from '../app/lib/report-insights.js';
const now=new Date('2026-12-26'),domain='listing.example.com',criteria=criteriaFromInput({zone:'Gheorgheni',rooms:3,area:72});
const row=(i,zone='Gheorgheni',area=72,price=200000+i*2000)=>({id:'c'+i,source:'https://'+domain+'/listing/'+i,zone,rooms:3,area,price,date:'2026-12-01',dateKind:'published'});
const state={rate:5,zone:'Gheorgheni',rooms:3,confirmed:true,expanded:true};
test('progressive comparison prefers same district; other districts are alternatives not market median',()=>{
 const rows=selectProgressiveRows([row(1),row(2,'Gheorgheni',87),row(3,'Zorilor'),row(4,'Florești'),row(5,'Gheorgheni',100)],criteria,'',[domain],now);
 assert.deepEqual(rows.map(x=>x.tier),['strict','area','city']);
 const a=comparableAnalysis({...criteria,asking:210000},{...state,comparables:rows},now);assert.equal(a.count,3);assert.equal(a.median,null);assert.equal(a.cityCount,1);
 const local=selectProgressiveRows([...rows,row(6,'Gheorgheni',86)],criteria,'',[domain],now);
 const b=comparableAnalysis({...criteria,asking:210000},{...state,comparables:local},now);assert.equal(b.medianCount,3);assert.ok(b.median>0);assert.equal(b.cityCount,0);
});
test('offer scenarios use known asking/reference or qualified median, cap by budget, never invent price',()=>{
 const facts={asking:210000,reference:200000,area:72};const a={median:190000,medianCount:3};
 assert.equal(offerScenario(facts,state,a).target,180500);assert.equal(offerScenario(facts,{...state,budget:160000},a).ceiling,160000);
 assert.equal(offerScenario({asking:null,reference:200000,area:72},state).mode,'reference');assert.equal(offerScenario({},state).target,null);
 assert.match(draftNegotiation(facts,offerScenario(facts,state,a),negotiationArguments({}),a),/3 oferte cerute/);
});
test('progressive provider makes a wider request only when needed',async()=>{
 const settings={provider:'feed',domains:[domain],url:'https://feed.example.com',key:'test-fixture'};
 const calls=[];const fake=(i,zone,area)=>({url:'https://'+domain+'/listing/'+i,status:'active',transaction:'sale',propertyType:'apartment',currency:'EUR',city:'Cluj-Napoca',zone,rooms:3,area,price:200000+i*2000,publishedAt:'2026-12-01'});
 const res=await searchProgressively(criteria,settings,'',async(url,init)=>{const body=JSON.parse(init.body);calls.push(body);return {ok:true,json:async()=>({listings:body.zone?[fake(1,'Gheorgheni',72)]:[fake(2,'Gheorgheni',86),fake(3,'Zorilor',72)]})}},now);
 assert.equal(calls.length,2);assert.ok(calls[1].zones.includes('Zorilor'));assert.equal(selectProgressiveRows(res.rows,criteria,'',[domain],now).length,3);
});
test('zone and risk models show explicit evidence, preserve score values, no fabricated details',()=>{
 const d='Apartament 3 camere, 72 mp utili, Gheorgheni, Cluj-Napoca, pret 195000 EUR, construit în 2005, parcare inclusă; stație de autobuz. Clasa energetică B.';
 const r=analyzeLocal(d),before=JSON.stringify(r),z=zoneInsights(r,d),risk=riskInsights(r,d);
 assert.equal(z.facts.zone,'Gheorgheni');assert.equal(z.score,r.criteria.neighbourhood.score);assert.ok(z.items.find(x=>x.id==='parking').mention);assert.equal(z.items.find(x=>x.id==='quiet').mention,null);
 assert.equal(risk.score,r.criteria.structural.score);assert.equal(risk.energy,'B');assert.equal(JSON.stringify(r),before);assert.equal(Object.values(WEIGHTS).reduce((a,b)=>a+b),100);
 const missing=zoneInsights(analyzeLocal('Apartament disponibil pentru vizionare, detaliile nu au fost publicate.'));assert.equal(missing.facts.zone,'');assert.equal(missing.items.filter(x=>x.mention).length,0);
});
