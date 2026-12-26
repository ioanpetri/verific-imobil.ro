import {toRow,comparisonSignature,UUID} from './account-model.js';
const meta='id,created_at,summary,source_url';
const cmp='id,created_at,report_ids,signature';
export class AccountError extends Error{constructor(status,message){super(message);this.status=status}}
const bad=()=>new AccountError(400,'Date de istoric invalide.');
function reportId(id){if(typeof id!=='string'||!UUID.test(id))throw bad();return id}
function reportData(owner,entry){if(!entry||!entry.result||typeof entry.result!=='object'||Array.isArray(entry.result)||entry.checks&&(typeof entry.checks!=='object'||Array.isArray(entry.checks)))throw bad();let r;try{r=toRow(owner,entry)}catch{throw bad()}if(Buffer.byteLength(JSON.stringify(r.result))>262144||Buffer.byteLength(JSON.stringify(r.checks))>8192)throw bad();return r}
async function transaction(pool,owner,fn){const c=await pool.connect();try{await c.query('BEGIN');const u=await c.query('SELECT id FROM "user" WHERE id=$1 FOR UPDATE',[owner]);if(!u.rowCount)throw new AccountError(401,'Sesiune expirată.');const result=await fn(c);await c.query('COMMIT');return result}catch(e){await c.query('ROLLBACK');throw e}finally{c.release()}}
export async function accountRead(pool,owner,{kind,id,offset=0,size=40}){
 if(kind==='report'){const r=await pool.query('SELECT * FROM vi_reports WHERE user_id=$1 AND id=$2',[owner,reportId(id)]);if(!r.rowCount)throw new AccountError(404,'Raport indisponibil.');return r.rows[0]}
 if(!['reports','comparisons'].includes(kind))throw bad();
 const table=kind==='reports'?'vi_reports':'vi_comparisons',cols=kind==='reports'?meta:cmp;
 const n=Number(offset),lim=Number(size);if(!Number.isSafeInteger(n)||n<0||n>100000||!Number.isSafeInteger(lim)||lim<1||lim>40)throw bad();
 return (await pool.query('SELECT '+cols+' FROM '+table+' WHERE user_id=$1 ORDER BY created_at DESC,id DESC LIMIT $2 OFFSET $3',[owner,lim,n])).rows;
}
export async function accountWrite(pool,owner,body){
 if(!body||typeof body!=='object')throw bad();
 return transaction(pool,owner,async c=>{
  if(body.action==='saveReport'){
   const r=reportData(owner,body.entry);
   return (await c.query(`INSERT INTO vi_reports(user_id,id,created_at,source_url,description,text_only,summary,result,checks) VALUES($1,$2,COALESCE($3::timestamptz,now()),$4,$5,$6,$7,$8::jsonb,$9::jsonb) ON CONFLICT(user_id,id) DO UPDATE SET source_url=EXCLUDED.source_url,description=EXCLUDED.description,text_only=EXCLUDED.text_only,summary=EXCLUDED.summary,result=EXCLUDED.result,checks=EXCLUDED.checks RETURNING `+meta,[owner,r.id,r.created_at||null,r.source_url,r.description,r.text_only,r.summary,JSON.stringify(r.result),JSON.stringify(r.checks)])).rows[0];
  }
  if(body.action==='saveComparison'){
   const ids=body.ids;if(!Array.isArray(ids))throw bad();let signature;try{signature=comparisonSignature(ids.map(id=>({id})))}catch{throw bad()}
   const found=await c.query('SELECT id FROM vi_reports WHERE user_id=$1 AND id=ANY($2::uuid[])',[owner,ids]);if(found.rowCount!==ids.length)throw bad();
   return (await c.query('INSERT INTO vi_comparisons(user_id,signature,report_ids) VALUES($1,$2,$3::uuid[]) ON CONFLICT(user_id,signature) DO UPDATE SET report_ids=EXCLUDED.report_ids RETURNING '+cmp,[owner,signature,ids])).rows[0];
  }
  if(body.action==='deleteReport'){const id=reportId(body.id);await c.query('DELETE FROM vi_comparisons WHERE user_id=$1 AND $2::uuid=ANY(report_ids)',[owner,id]);await c.query('DELETE FROM vi_reports WHERE user_id=$1 AND id=$2',[owner,id]);return {ok:true}}
  if(body.action==='deleteComparison'){await c.query('DELETE FROM vi_comparisons WHERE user_id=$1 AND id=$2',[owner,reportId(body.id)]);return {ok:true}}
  throw bad();
 });
}
