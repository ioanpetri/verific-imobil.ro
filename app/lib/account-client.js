import {createAuthClient} from 'better-auth/client';
import {fromRow} from './account-model.js';
const client=createAuthClient();
export function accountClient(){return client}
export async function accountStatus(){try{const r=await fetch('/api/account?kind=status',{cache:'no-store'});return r.ok&&(await r.json()).configured===true}catch{return false}}
export function accountChanged(){if(typeof window==='undefined')return;window.dispatchEvent(new Event('vi-account-changed'));try{localStorage.setItem('vi-auth-change',crypto.randomUUID())}catch{}}
async function request(owner,query,body){
 const r=await fetch('/api/account'+(query?'?'+new URLSearchParams(query):''),{method:body?'POST':'GET',credentials:'same-origin',cache:'no-store',headers:{'X-VI-Account':owner,...(body?{'Content-Type':'application/json'}:{})},...(body?{body:JSON.stringify(body)}:{})});
 if(!r.ok)throw Error('Istoric indisponibil.');return r.json();
}
export const listReports=(_,owner,offset=0,size=40)=>request(owner,{kind:'reports',offset,size});
export const listComparisons=(_,owner,offset=0,size=40)=>request(owner,{kind:'comparisons',offset,size});
export const fetchReport=async(_,owner,id)=>fromRow(await request(owner,{kind:'report',id}));
export const storeReport=(_,owner,entry)=>request(owner,null,{action:'saveReport',entry});
export const storeComparison=(_,owner,entries)=>request(owner,null,{action:'saveComparison',ids:entries.map(x=>x.id)});
export const deleteReport=(_,owner,id)=>request(owner,null,{action:'deleteReport',id});
export const deleteComparison=(_,owner,id)=>request(owner,null,{action:'deleteComparison',id});
export async function recoveryAction(body,owner){
 const r=await fetch('/api/recovery',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json',...(owner?{'X-VI-Account':owner}:{})},body:JSON.stringify(body)});
 const data=await r.json().catch(()=>({}));if(!r.ok)throw Error(data.message||'Operațiunea nu a putut fi finalizată.');return data;
}
