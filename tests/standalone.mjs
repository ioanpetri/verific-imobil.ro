import test from 'node:test';
import assert from 'node:assert/strict';
import {analyzeLocal} from '../app/lib/standalone-analysis.js';
import {extractListing} from '../app/lib/listing-import.js';
import {accountClient,storeReport,listReports,fetchReport,storeComparison,listComparisons,deleteReport} from '../app/lib/account-client.js';
const desc='Apartament 3 camere, 72 mp utili, Gheorgheni, Cluj-Napoca, preț 195.000 €, decomandat, centrală proprie, termopan, construit în 2005, cu balcon.';
test('analysis without API keys, original eight criteria and weighted score',()=>{
 const r=analyzeLocal(desc);
 assert.equal(r.marketCalibration.askingPriceEur,195000);
 assert.equal(r.marketCalibration.areaSqm,72);
 assert.equal(Object.keys(r.criteria).length,8);
 assert.equal(r.general,Math.round((r.quality*.7+r.acquisition.score*.3)*10)/10);
 assert.equal(r.investment.subscores.netYield,5);
 assert.equal(r.acquisition.subscores.priceValue,5);
 assert.deepEqual(r,analyzeLocal(desc));
});
test('unknown facts do not generate fake prices, areas or comparable rows',()=>{
 const r=analyzeLocal('Apartament disponibil pentru vizionare, detaliile nu au fost publicate.');
 assert.equal(r.marketCalibration.askingPriceEur,null);assert.equal(r.marketCalibration.areaSqm,null);assert.equal(r.priceEstimate.mid,undefined);assert.equal(r.priceEstimate.areaSqm,null);
 assert.equal(r.criteria.visual.score,5);
});
test('listing extraction ignores generic page navigation',()=>{
 assert.equal(extractListing('<html><body>100 de apartamente 75 mp de vanzare</body></html>'),'');
 const html='<script type="application/ld+json">'+JSON.stringify({'@type':'Apartment',name:'Apartament 3 camere',description:'Gheorgheni, 72 mp utili',offers:{price:195000,priceCurrency:'EUR'}})+'</script>';
 assert.match(extractListing(html),/195000 EUR/);
});
test('local test account: wrong password, persist, re-login, comparison and deletion',async()=>{
 const storage=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}};
 globalThis.window={};globalThis.localStorage=storage();globalThis.sessionStorage=storage();
 const c=accountClient();assert.ok((await c.auth.signInWithPassword({username:'test',password:'wrong'})).error);
 const {data}=await c.auth.signInWithPassword({username:'test',password:'test123'}),id=data.session.user.id;
 const a={id:crypto.randomUUID(),result:analyzeLocal(desc)},b={...a,id:crypto.randomUUID()};
 await storeReport(c,id,a);await storeReport(c,id,b);await storeComparison(c,id,[a,b]);
 await c.auth.signOut();await assert.rejects(listReports(c,id));
 await c.auth.signInWithPassword({username:'test',password:'test123'});
 assert.equal((await listReports(c,id)).length,2);assert.equal((await fetchReport(c,id,a.id)).result.summary,a.result.summary);assert.equal((await listComparisons(c,id)).length,1);
 await deleteReport(c,id,a.id);assert.equal((await listComparisons(c,id)).length,0);
});
