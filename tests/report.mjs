import test from 'node:test'
import assert from 'node:assert/strict'
import {analyze,savedListing} from '../app/lib/report.js'
const ad='Apartament în Gheorgheni, zona Iulius Parc, 2 camere, 53 mp utili, bloc din 1988, 155000 €'
const rows=Array.from({length:6},(_,i)=>({licensed:true,source:'Test sintetic',propertyId:'id'+i,url:'https://example.invalid/'+i,area:53,price:150000+i*1000,city:'Cluj-Napoca',rooms:2,micro:'Iulius Parc',period:'1978-1991',published:analyze(ad).f.date,description:i?'Descriere de test '+i:ad}))
test('text și URL, excludere, preț independent',()=>{
 for(const url of ['',rows[0].url+'?ref=123']){
 for(const p of [155000,199000]){
 const v=analyze(ad.replace('155000',p),url,[...rows,rows[1],{...rows[0],url:rows[1].url+'copy'}]).valuation
 assert.equal(v.e,153000);assert.equal(v.used.length,5)
 }}
 assert.equal(savedListing(rows[0].url,rows).description,ad)
 assert.equal(savedListing(rows[0].url,[{...rows[0],licensed:false}]),undefined)
})
test('date insuficiente și oferte neeligibile',()=>{
 for(const x of [{licensed:false},{published:'2000-01-01'},{area:65},{rooms:3},{period:'2013+'},{micro:'Alta'}]){
 const r=analyze(ad,'',[...rows.slice(0,5),{...rows[5],...x}])
 assert.equal(r.valuation.e,null);assert.equal(r.quality.score,null)
 assert.ok(Object.values(r.scores).every(v=>v.score===null))
 }
})
test('aceeași suprafață, informații diferite',()=>{
 const x=analyze(ad+', etaj 3/5, decomandat, 1 baie, balcon, tripan, centrală pe gaz, clasa energetică B, orientare sud, ferestre mari, vedere liberă, instalații noi, renovat complet, stare bună, parchet masiv, cu lift, boxă, aer condiționat, transport public, magazine, școală, parc, dormitor spre curte, strada rezidențială')
 assert.notDeepEqual(x.scores,analyze(ad).scores)
 for(const [k,v] of Object.entries(x.scores)){assert.ok(v.nums.every(n=>n==null||n>=0&&n<=10));assert.equal(v.score==null,v.coverage<60)}
 assert.ok(x.quality.score>0)
})
test('suprafață construită și localități limitrofe',()=>{
 assert.throws(()=>analyze(ad.replace('utili','construiți')))
 assert.throws(()=>analyze(ad.replace('Gheorgheni','Florești')))
})
