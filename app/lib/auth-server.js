import {betterAuth} from 'better-auth';
import pg from 'pg';
import {AsyncLocalStorage} from 'node:async_hooks';
const {Pool}=pg;
const resetContext=new AsyncLocalStorage();
export function isAccountConfigured(env=process.env){
 try{const u=new URL(env.BETTER_AUTH_URL);return !!env.DATABASE_URL&&env.BETTER_AUTH_SECRET?.length>=32&&(u.protocol==='https:'||(u.protocol==='http:'&&['localhost','127.0.0.1'].includes(u.hostname)))&&u.pathname==='/'&&!u.search&&!u.hash}catch{return false}
}
let pool,recoveryPool,auth;
function makePool(max){if(!process.env.DATABASE_URL)throw Error('Missing database configuration');const p=new Pool({connectionString:process.env.DATABASE_URL,max,idleTimeoutMillis:10000,connectionTimeoutMillis:8000});p.on('error',()=>console.error('Database pool connection error'));return p}
export function getPool(){return pool??=makePool(3)}
// Separate pool: recovery serializes a recovery row while the auth library uses its own connections.
export function getRecoveryPool(){return recoveryPool??=makePool(2)}
export function authOptions(database,env=process.env){
 return {appName:'Verific Imobil',baseURL:env.BETTER_AUTH_URL,secret:env.BETTER_AUTH_SECRET,database,
  emailAndPassword:{enabled:true,requireEmailVerification:false,minPasswordLength:12,maxPasswordLength:128,autoSignIn:true,revokeSessionsOnPasswordReset:true,resetPasswordTokenExpiresIn:120,
   // Better Auth creates/consumes its own reset token. It is captured only in the
   // server-side recovery request after verifying the recovery code; never emailed or returned.
   sendResetPassword:async({user,token})=>{const state=resetContext.getStore();if(!state||state.userId!==user.id)throw Error('Managed recovery only');state.token=token}},
  user:{deleteUser:{enabled:true}},
  ...(env.VERCEL==='1'?{advanced:{ipAddress:{ipAddressHeaders:['x-vercel-forwarded-for']}}}:{}),
  session:{expiresIn:60*60*24*7,updateAge:60*60*24,cookieCache:{enabled:false}},
  rateLimit:{enabled:true,storage:'database',window:60,max:100,customRules:{'/sign-in/email':{window:60,max:5},'/sign-up/email':{window:60,max:4}}},
 };
}
export function getAuth(){if(!isAccountConfigured())return null;if(!auth)auth=betterAuth(authOptions(getPool()));return auth}
export async function resetWithBetterAuth(auth,user,newPassword){
 const context={userId:user.id,token:null};
 await resetContext.run(context,()=>auth.api.requestPasswordReset({body:{email:user.email}}));
 if(!context.token)throw Error('Reset token unavailable');
 const result=await auth.api.resetPassword({body:{token:context.token,newPassword}});
 if(!result?.status)throw Error('Reset failed');
}
