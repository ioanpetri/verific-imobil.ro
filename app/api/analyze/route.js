import {NextResponse} from 'next/server';
import {analyzeLocal} from '../../lib/standalone-analysis.js';
import {extractListing} from '../../lib/listing-import.js';
export const runtime='nodejs';
const json=(data,status=200)=>NextResponse.json(data,{status});
const allowed = ['imobiliare.ro','storia.ro','olx.ro','homezz.ro','romimo.ro','publi24.ro','remax.ro','blitz.ro','napocaimobiliare.ro'];
function validateUrl(input) {
  if (!input) return null;
  try {
    const u = new URL(input);
    if (u.protocol !== 'https:' || u.username || u.password || u.port) return null;
    const host = u.hostname.toLowerCase();
    if (!allowed.some(d => host === d || host.endsWith('.'+d))) return null;
    return u.toString();
  } catch { return null; }
}
export async function POST(request){
 let body;try{body=await request.json();}catch{return json({error:'Cerere invalidă.'},400);}
 const raw=typeof body?.url==='string'?body.url.trim():'', url=validateUrl(raw);
 const description=typeof body?.description==='string'?body.description.trim().slice(0,20000):'';
 if(description.length>=30)return json(analyzeLocal(description));
 if(raw&&!url)return json({error:'Link neacceptat. Lipește descrierea.'},400);
 if(!url)return json({error:'Adaugă linkul sau descrierea.'},422);
 try{
 const res=await fetch(url,{redirect:'manual',signal:AbortSignal.timeout(8500),headers:{'User-Agent':'Mozilla/5.0 (compatible; VerificImobil/5.0)','Accept':'text/html'}});
 if(!res.ok||!(res.headers.get('content-type')||'').includes('text/html'))throw Error();
 const reader=res.body.getReader(), decoder=new TextDecoder();let html='',bytes=0;
 while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.length;if(bytes>1500000){await reader.cancel();throw Error();}html+=decoder.decode(value,{stream:true});}html+=decoder.decode();
 const extracted=extractListing(html);if(extracted.length<30)throw Error();
 return json(analyzeLocal(extracted));
 }catch{return json({error:'Nu am putut importa anunțul. Lipește descrierea.'},422);}
}
