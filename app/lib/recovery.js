import {randomBytes,createHash,createHmac,timingSafeEqual} from 'node:crypto';
import {resetWithBetterAuth} from './auth-server.js';
export class RecoveryError extends Error{constructor(status,message){super(message);this.status=status}}
const invalid=()=>new RecoveryError(400,'Datele de recuperare nu sunt valide sau codul a fost utilizat.');
export function validPassword(password){return typeof password==='string'&&password.length>=12&&password.length<=128}
export function normalizeCode(code){if(typeof code!=='string'||code.length>80)return null;const normalized=code.replace(/[\s-]/g,'').toLowerCase();return /^[a-f0-9]{48}$/.test(normalized)?normalized:null}
export const hashCode=code=>createHash('sha256').update(code).digest('hex');
export function generateCode(){const raw=randomBytes(24).toString('hex');return {code:raw.match(/.{8}/g).join('-').toUpperCase(),hash:hashCode(raw)}}
function matchCode(hash,code){if(!/^[a-f0-9]{64}$/.test(hash||'')||!code)return false;return timingSafeEqual(Buffer.from(hash,'hex'),Buffer.from(hashCode(code),'hex'))}
export function recoveryIdentity(email){return typeof email==='string'&&email.length<=254&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())?email.trim().toLowerCase():null}
export async function limitRecovery(pool,secret,ip,identity,now=Date.now()){
 const windowId=Math.floor(now/900000);
 const expiry=new Date((windowId+2)*900000);
 const buckets=[[ip,30],['account:'+ip+':'+identity,6]];
 for(const [key,max] of buckets){const bucket=createHmac('sha256',secret).update(key).digest('hex');const r=await pool.query('INSERT INTO vi_recovery_rate(bucket,window_id,count,expires_at) VALUES($1,$2,1,$3) ON CONFLICT(bucket,window_id) DO UPDATE SET count=vi_recovery_rate.count+1 RETURNING count',[bucket,windowId,expiry]);if(Number(r.rows[0].count)>max)throw new RecoveryError(429,'Prea multe încercări. Reîncearcă mai târziu.')}
 await pool.query('DELETE FROM vi_recovery_rate WHERE expires_at<now()');
}
async function transaction(pool,fn){const c=await pool.connect();try{await c.query('BEGIN');const value=await fn(c);await c.query('COMMIT');return value}catch(e){try{await c.query('ROLLBACK')}catch{}throw e}finally{c.release()}}
export async function issueRecovery(pool,auth,headers,owner,password){
 if(!validPassword(password))throw invalid();
 return transaction(pool,async c=>{
  // Serialize with reset operations; use an initial empty sentinel only inside transaction.
  // FK ensures a deleted user cannot receive a code.
  await c.query('INSERT INTO vi_recovery(user_id,code_hash) VALUES($1,$2) ON CONFLICT(user_id) DO NOTHING',[owner,'0'.repeat(64)]);
  await c.query('SELECT user_id FROM vi_recovery WHERE user_id=$1 FOR UPDATE',[owner]);
  const session=await auth.api.getSession({headers,query:{disableCookieCache:true}});
  if(session?.user?.id!==owner)throw new RecoveryError(401,'Sesiune expirată.');
  try{const verified=await auth.api.verifyPassword({headers,body:{password}});if(!verified?.status)throw Error()}catch{throw new RecoveryError(400,'Parolă incorectă sau sesiune expirată.')}
  const next=generateCode();
  await c.query('UPDATE vi_recovery SET code_hash=$2,created_at=now() WHERE user_id=$1',[owner,next.hash]);
  return {code:next.code};
 });
}
export async function recoverPassword(pool,auth,email,code,newPassword){
 const identity=recoveryIdentity(email),normalized=normalizeCode(code);
 if(!identity||!normalized||!validPassword(newPassword))throw invalid();
 return transaction(pool,async c=>{
  const r=await c.query('SELECT u.id,u.email,r.code_hash FROM "user" u JOIN vi_recovery r ON r.user_id=u.id WHERE u.email=$1 FOR UPDATE OF r',[identity]);
  const user=r.rows[0];
  if(!matchCode(user?.code_hash||'0'.repeat(64),normalized)||!user)throw invalid();
  // Only after possession of the code is proven. Better Auth hashes the password
  // and invalidates prior sessions; the old code is serialized and replaced.
  await resetWithBetterAuth(auth,user,newPassword);
  const next=generateCode();
  await c.query('UPDATE vi_recovery SET code_hash=$2,created_at=now() WHERE user_id=$1',[user.id,next.hash]);
  return {code:next.code};
 });
}
