import {NextResponse} from 'next/server';
import {searchProgressively} from '../../lib/comparables-provider.js';
import {criteriaFromInput,selectProgressiveRows} from '../../lib/live-comparables.js';
export const runtime='nodejs';export const maxDuration=60;export const dynamic='force-dynamic';
const TTL=15*60*1000,cache=new Map(),pending=new Map();let active=0;
const reply=(body,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'no-store'}});
function config(){const provider=process.env.COMPARABLES_PROVIDER;const domains=(process.env.COMPARABLES_ALLOWED_DOMAINS||'').split(',').map(s=>s.trim().toLowerCase().replace(/^www\./,'')).filter(s=>/^[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(s)&&!s.endsWith('.invalid')&&!s.includes('market360'));if(!domains.length)return null;
 if(provider==='tavily'&&process.env.TAVILY_API_KEY&&domains.includes('imobiliare.ro'))return {provider,domains:['imobiliare.ro'],key:process.env.TAVILY_API_KEY};
 if(provider==='feed'&&process.env.COMPARABLES_FEED_URL&&process.env.COMPARABLES_FEED_TOKEN){try{const u=new URL(process.env.COMPARABLES_FEED_URL);if(u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&!/^(localhost|\d+\.\d+\.\d+\.\d+)$/.test(u.hostname)&&!u.hostname.includes(':')&&!u.hostname.endsWith('.local')&&!/market-?360/i.test(u.hostname))return {provider,domains,url:u.toString(),key:process.env.COMPARABLES_FEED_TOKEN}}catch{}}
 return null;}
export async function POST(req){let input;try{const raw=await req.text();if(raw.length>4096)return reply({status:'invalid'},400);input=JSON.parse(raw)}catch{return reply({status:'invalid'},400)}const c=criteriaFromInput(input);if(!c)return reply({status:'missingCriteria',rows:[]},422);const settings=config();if(!settings)return reply({status:'unavailable',rows:[]},503);
 const now=Date.now(),key=JSON.stringify([settings.provider,settings.domains,c,input.subjectUrl||'']);for(const [k,v] of cache)if(v.until<=now)cache.delete(k);let result=cache.get(key)?.result;
 try{if(!result){let p=pending.get(key);if(!p){if(active>=3)return reply({status:'busy',rows:[]},429);active++;p=searchProgressively(c,settings,input.subjectUrl);pending.set(key,p);p.then(r=>{if(cache.size>=100)cache.delete(cache.keys().next().value);cache.set(key,{result:r,until:Date.now()+TTL});},()=>{}).finally(()=>{pending.delete(key);active--});}result=await p;}
 const rows=selectProgressiveRows(result.rows,c,input.subjectUrl,settings.domains);return reply({status:rows.length?'ok':'empty',rows,searchedAt:result.searchedAt,scanned:result.scanned,provider:settings.provider,expanded:true,criteria:c});}catch{return reply({status:'unavailable',rows:[]},503);}}
