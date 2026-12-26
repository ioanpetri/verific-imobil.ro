import {emptyWorkspace,UUID,comparisonSignature} from './account-model.js';
export const GUEST_KEY='vi-guest-history-v51';
export const REMEMBER_KEY='vi-guest-remember-v51';
export const MAX_STORED=30;
export function safeListingLink(value){try{const u=new URL(value);return ['https:','http:'].includes(u.protocol)&&!u.username&&!u.password?u.href:null}catch{return null}}
export function saveGuestComparison(comparisons,entries,at=new Date().toISOString()){
 const signature=comparisonSignature(entries);
 if(comparisons.some(c=>c.signature===signature))return comparisons;
 return [{id:signature,signature,report_ids:entries.map(x=>x.id),created_at:at},...comparisons];
}
export function normalizeGuest(value){
 const records=(Array.isArray(value?.workspace?.records)?value.workspace.records:[]).filter(r=>r&&UUID.test(r.id)&&r.result&&typeof r.result==='object');
 const unique=[...new Map(records.map(r=>[r.id,r])).values()];
 const selected=[...new Set(Array.isArray(value?.workspace?.selected)?value.workspace.selected:[])].filter(id=>unique.some(r=>r.id===id)).slice(0,3);
 const comparisons=(Array.isArray(value?.comparisons)?value.comparisons:[]).filter(c=>c&&Array.isArray(c.report_ids)&&c.report_ids.length>=2&&c.report_ids.length<=3&&new Set(c.report_ids).size===c.report_ids.length&&c.report_ids.every(id=>unique.some(r=>r.id===id))).map(c=>({...c,signature:[...c.report_ids].sort().join(','),id:[...c.report_ids].sort().join(',')}));
 return {workspace:{records:unique,selected},comparisons:[...new Map(comparisons.map(c=>[c.signature,c])).values()]};
}
export function compactGuest(workspace,comparisons){
 const records=workspace.records.slice(0,MAX_STORED);
 let snapshot;
 do{snapshot=normalizeGuest({workspace:{...workspace,records},comparisons:comparisons.slice(0,60)});if(JSON.stringify(snapshot).length<=1800000||!records.length)break;records.pop()}while(true);
 return snapshot;
}
export function readGuestStorage(session,local){
 let remember=false;try{remember=local?.getItem(REMEMBER_KEY)==='yes'}catch{}
 for(const storage of [session,remember?local:null]){try{const raw=storage?.getItem(GUEST_KEY);if(raw)return {...normalizeGuest(JSON.parse(raw)),remember}}catch{}}
 return {workspace:emptyWorkspace(),comparisons:[],remember};
}
export function writeGuestStorage(session,local,workspace,comparisons,remember){
 const snapshot=compactGuest(workspace,comparisons),value=JSON.stringify(snapshot);
 let ok=true;try{if(!session)throw Error();session.setItem(GUEST_KEY,value)}catch{ok=false}
 try{if(remember){if(!local)throw Error();local.setItem(GUEST_KEY,value);local.setItem(REMEMBER_KEY,'yes')}else{local?.removeItem(REMEMBER_KEY);local?.removeItem(GUEST_KEY)}}catch{ok=false}
 return {ok,truncated:snapshot.workspace.records.length<workspace.records.length};
}
