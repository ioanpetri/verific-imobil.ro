import {createClient} from '@supabase/supabase-js';
import {toRow,fromRow,comparisonSignature} from './account-model.js';
const url=process.env.NEXT_PUBLIC_SUPABASE_URL||'';
const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY||'';
export const accountConfigured=(()=>{try{const u=new URL(url);return u.protocol==='https:'&&u.hostname.endsWith('.supabase.co')&&key.startsWith('sb_publishable_')}catch{return false}})();
let singleton;
export function accountClient(){if(!accountConfigured||typeof window==='undefined')return null;return singleton??=createClient(url,key,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}})}
const unpack=({data,error})=>{if(error)throw error;return data};
// Metadata only, paginated. Full JSON is fetched only to display a selected report.
export async function listReports(client,userId,offset=0,size=40){return unpack(await client.from('vi_reports').select('id,created_at,summary,source_url').eq('user_id',userId).order('created_at',{ascending:false}).order('id',{ascending:false}).range(offset,offset+size-1))}
export async function listComparisons(client,userId,offset=0,size=40){return unpack(await client.from('vi_comparisons').select('id,created_at,report_ids,signature').eq('user_id',userId).order('created_at',{ascending:false}).order('id',{ascending:false}).range(offset,offset+size-1))}
export async function fetchReport(client,userId,id){return fromRow(unpack(await client.from('vi_reports').select('*').eq('user_id',userId).eq('id',id).single()))}
export async function storeReport(client,userId,entry){return unpack(await client.from('vi_reports').upsert(toRow(userId,entry),{onConflict:'user_id,id'}).select('id,created_at,summary,source_url').single())}
export async function storeComparison(client,userId,entries){const signature=comparisonSignature(entries);return unpack(await client.from('vi_comparisons').upsert({user_id:userId,signature,report_ids:entries.map(x=>x.id)},{onConflict:'user_id,signature'}).select('id,created_at,report_ids,signature').single())}
export async function deleteReport(client,userId,id){unpack(await client.from('vi_reports').delete().eq('user_id',userId).eq('id',id))}
export async function deleteComparison(client,userId,id){unpack(await client.from('vi_comparisons').delete().eq('user_id',userId).eq('id',id))}
