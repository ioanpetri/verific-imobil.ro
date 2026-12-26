import {toRow,fromRow,comparisonSignature} from './account-model.js';
// Demonstration account only, isolated in this browser. Not production authentication.
export const accountConfigured=true;
const USER={id:'11111111-1111-4111-8111-111111111111',email:'test'};
const KEY='vi-v50-local-account-v1', SESSION=KEY+'-session';
const listeners=new Set();
const read=()=>{const v=localStorage.getItem(KEY);return v?JSON.parse(v):{reports:[],comparisons:[]}};
const write=v=>localStorage.setItem(KEY,JSON.stringify(v));
const session=()=>sessionStorage.getItem(SESSION)==='1'?{user:USER}:null;
const notify=()=>{for(const cb of listeners)cb('SESSION',session())};
const check=id=>{if(id!==USER.id||!session())throw Error('Conectare necesară.');};
const client={auth:{
 onAuthStateChange(cb){listeners.add(cb);return {data:{subscription:{unsubscribe:()=>listeners.delete(cb)}}}},
 async getSession(){return {data:{session:session()},error:null}},
 async signInWithPassword({username,password}){if(username!=='test'||password!=='test123')return {data:{session:null},error:Error('Date incorecte.')};sessionStorage.setItem(SESSION,'1');notify();return {data:{session:session()},error:null}},
 async signOut(){sessionStorage.removeItem(SESSION);notify();return {error:null}}
}};
export function accountClient(){return typeof window==='undefined'?null:client}
const meta=({id,created_at,summary,source_url})=>({id,created_at,summary,source_url});
const order=(a,b)=>b.created_at.localeCompare(a.created_at)||b.id.localeCompare(a.id);
export async function listReports(c,id,offset=0,size=40){check(id);return read().reports.sort(order).slice(offset,offset+size).map(meta)}
export async function listComparisons(c,id,offset=0,size=40){check(id);return read().comparisons.sort(order).slice(offset,offset+size)}
export async function fetchReport(c,id,reportId){check(id);const row=read().reports.find(r=>r.id===reportId);if(!row)throw Error('Raport inexistent.');return fromRow(row)}
export async function storeReport(c,id,entry){check(id);const db=read();const row={...toRow(id,entry),created_at:entry.createdAt||new Date().toISOString()};db.reports=[row,...db.reports.filter(r=>r.id!==row.id)];write(db);return meta(row)}
export async function storeComparison(c,id,entries){check(id);const db=read(),signature=comparisonSignature(entries);const prior=db.comparisons.find(r=>r.signature===signature);const row={id:prior?.id||globalThis.crypto.randomUUID(),created_at:prior?.created_at||new Date().toISOString(),signature,report_ids:entries.map(x=>x.id)};db.comparisons=[row,...db.comparisons.filter(r=>r.signature!==signature)];write(db);return row}
export async function deleteReport(c,id,reportId){check(id);const db=read();db.reports=db.reports.filter(r=>r.id!==reportId);db.comparisons=db.comparisons.filter(r=>!r.report_ids.includes(reportId));write(db)}
export async function deleteComparison(c,id,comparisonId){check(id);const db=read();db.comparisons=db.comparisons.filter(r=>r.id!==comparisonId);write(db)}
