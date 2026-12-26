import React from 'react';
import {createRoot} from 'react-dom/client';
import Page from '../app/page.jsx';
import {analyzeLocal} from '../app/lib/standalone-analysis.js';
// The single-file build cannot access arbitrary property portals (browser CORS).
// The same complete local engine handles the description in the browser.
const original=globalThis.fetch.bind(globalThis);
globalThis.fetch=async (input,options={})=>{
 if(input==='/api/analyze'){
  const {description}=JSON.parse(options.body||'{}');
  if(typeof description!=='string'||description.trim().length<30)return Response.json({error:'În versiunea HTML offline, lipește descrierea anunțului (minimum 30 de caractere). Linkul este păstrat ca referință.'},{status:422});
  return Response.json(analyzeLocal(description.trim().slice(0,20000)));
 }
 if(input==='/api/comparables')return Response.json({status:'unavailable',rows:[]},{status:503});
 return original(input,options);
};
createRoot(document.getElementById('app')).render(<Page/>);
