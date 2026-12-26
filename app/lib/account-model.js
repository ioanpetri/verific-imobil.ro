export const MAX_COMPARE=3;
export const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export function newReportId(){return globalThis.crypto.randomUUID()}
export function emptyWorkspace(){return {records:[],selected:[]}}
export function putRecord(work,entry,{select=false,replaceId=null}={}){const records=[entry,...work.records.filter(r=>r.id!==entry.id)];let selected=work.selected.slice();if(replaceId&&selected.includes(replaceId))selected=selected.map(id=>id===replaceId?entry.id:id);else if(select&&!selected.includes(entry.id)&&selected.length<MAX_COMPARE)selected.push(entry.id);return {records,selected:[...new Set(selected)].slice(0,MAX_COMPARE)}}
export function selectRecord(work,id){return !work.records.some(r=>r.id===id)||work.selected.includes(id)||work.selected.length>=MAX_COMPARE?work:{...work,selected:[...work.selected,id]}}
export function removeSelection(work,id){return {...work,selected:work.selected.filter(x=>x!==id)}}
export function removeRecord(work,id){return {records:work.records.filter(r=>r.id!==id),selected:work.selected.filter(x=>x!==id)}}
export function selectComparison(work,entries){if(entries.length<2||entries.length>MAX_COMPARE)return work;let next=work;for(const entry of entries)next=putRecord(next,entry);return {...next,selected:entries.map(x=>x.id)}}
export function comparisonSignature(entries){const ids=entries.map(r=>r.id);if(ids.length<2||ids.length>MAX_COMPARE||new Set(ids).size!==ids.length||ids.some(x=>!UUID.test(x)))throw Error('Selectează două sau trei rapoarte distincte.');return [...ids].sort().join(',')}
export function toRow(userId,e){if(!(UUID.test(userId)||/^[A-Za-z0-9_-]{20,128}$/.test(userId))||!UUID.test(e.id)||!e.result||typeof e.result!=='object')throw Error('Raport invalid.');return {user_id:userId,id:e.id,...(e.createdAt&&!Number.isNaN(Date.parse(e.createdAt))?{created_at:new Date(e.createdAt).toISOString()}:{}),source_url:String(e.url||'').slice(0,2048),description:String(e.description||'').slice(0,20000),text_only:!!e.textOnly,summary:String(e.result.summary||'').slice(0,3000),result:e.result,checks:e.checks||{}}}
export function fromRow(row){return {id:row.id,result:row.result,url:row.source_url,description:row.description,textOnly:row.text_only,checks:row.checks||{},createdAt:row.created_at}}
