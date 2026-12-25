import {evaluateLayoutScreening} from './layout-v37.js'
import {evaluateThermalScreening} from './thermal-v38.js'
import {evaluateAcousticScreening} from './acoustic-v39.js'
import {evaluateStructuralScreening} from './structural-v36.js'
import {areaBase,extract} from './extract.js'
import {criteria} from './form.js'
import {applyEvidenceRubric} from './scoring-v33.js'
import market from '../data/market-cluj.json' with {type:'json'}
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
const rounded=x=>Math.round(x*10)/10
const median=values=>{const a=values.slice().sort((x,y)=>x-y);return (a[Math.floor((a.length-1)/2)]+a[Math.floor(a.length/2)])/2}
const cleanId=x=>norm(x).replace(/^https?:\/\/(www\.)?/,'').split(/[?#]/)[0].replace(/\/$/,'').trim()
const signature=text=>norm(text).replace(/\b\d[\d. ,]*\s*(?:eur(?:o)?\b|€)/g,' ').replace(/[^a-z0-9]+/g,' ').trim()
export function savedListing(url,rows){
 const u=new URL(url)
 if(u.protocol!=='https:'||u.port||u.username||u.password||u.pathname==='/')return null
 return rows.find(x=>x?.licensed===true&&x.source&&x.propertyId&&x.description&&cleanId(x.url)===cleanId(url))
}
export function selectOffers(f,url,rows,text=''){
 const seen=new Set(),used=[],excluded=[]
 if(!f.area||!f.rooms||!f.micro||!f.year||(!url&&!signature(text)))return {used,excluded}
 const key=signature(text)
 const same=x=>(url&&cleanId(x?.url)===cleanId(url))||(key&&key===signature(x?.description))
 const subject=new Set(rows.filter(same).map(x=>x.propertyId))
 for(const x of rows){
 const id=cleanId(x?.url),age=(Date.parse(f.date)-Date.parse(x?.published))/86400000
 const reason=!id||!x.source||x.licensed!==true||!x.propertyId||(!url&&!signature(x.description))?'source':subject.has(x.propertyId)||same(x)||seen.has(id)||seen.has('text:'+signature(x.description))||seen.has(x.propertyId)?'duplicate':!Number.isFinite(age)||age<0||age>180?'date':norm(x.city)!=='cluj-napoca'||norm(x.micro)!==norm(f.micro)||+x.rooms!==+f.rooms||!(Math.abs(x.area/f.area-1)<=.150000001)||!Number.isFinite(x.price)||x.price<=0||x.period!==period(+f.year)?'segment':null
 if(reason){excluded.push({id,reason});continue}
 if(signature(x.description))seen.add("text:"+signature(x.description));seen.add(x.propertyId);seen.add(id);used.push({price:x.price,area:+x.area,source:String(x.source),date:x.published})
 }
 used.sort((a,b)=>Math.abs(a.area-f.area)-Math.abs(b.area-f.area))
 return {used:used.slice(0,10),excluded}
}
const period=y=>y<1978?'pre1978':y<1992?'1978-1991':y<2006?'1992-2005':y<2013?'2006-2012':'2013+'
export function analyze(text,url='',rows=[],extra={}){
 const f=extract(text),t=norm(text),has=re=>re.test(t)
 if(f.outside||/\b(?:floresti|baciu|apahida)\b/.test(norm(f.zone))||(!f.zone&&!/cluj[ -]napoca/.test(t)))throw Error('Indică în descriere cartierul sau municipiul Cluj-Napoca. Localitățile limitrofe nu sunt acoperite.')
 if(!f.area||+f.area<18||+f.area>300||!f.rooms||+f.rooms<1)throw Error('Nu am identificat suprafața utilă și numărul de camere fără ambiguități. Adaugă-le în descriere, de exemplu „2 camere, 53 m² utili”.')
 if(+f.level>+f.total||+f.year>Number(f.date.slice(0,4)))throw Error('Verifică etajul, regimul de înălțime și anul finalizării.')
 for(const k of ['micro','finish','equipment','storage','parks','traffic','access','noise','obstruction','school','structure','insulation','orientation','furniture'])if(!f[k]&&typeof extra[k]==='string'&&extra[k].trim().length>=3&&text.includes(extra[k]))f[k]=extra[k].slice(0,160)
 if(!f.micro)f.micro=text.match(/(?:microzon[aă]|zona)\s+([^,.;\n]{3,48})/i)?.[1]?.trim()
 f.source=url||'Text introdus'
 const st=evaluateStructuralScreening({text}),lay=evaluateLayoutScreening({text,facts:{usableArea:+f.area,rooms:+f.rooms,distribution:norm(f.layout),kitchenArea:f.kitchen}}),th=evaluateThermalScreening({text}),ac=evaluateAcousticScreening({text})
 const ts=th.subscores,as=ac.subscores,a=ac.facts,h=th.facts
 const known=(condition,value)=>condition&&Number.isFinite(value)?rounded(value):null
 const positive=(re,negative)=>negative&&has(negative)?5:has(re)?7:null
 const level=f.level!=null&&f.total!=null
 const quiet=has(/spre curte|strada pietonala|strada rezidentiala/),busy=has(/artera principala|trafic intens|bulevard aglomerat|langa calea ferata/)
 const sub={
 layout:[lay.subscores.A,known(f.layout,lay.subscores.B),known(f.kitchen,lay.details.D1),known(f.bath,lay.subscores.C),known(has(/\b(?:debara|dressing)\b/)&&!has(/fara (?:debara|dressing)/),lay.details.D2)],
 thermal:[known(h.izolatie_cm||h.izolatie_tip==='fara',ts.izolatie),known(h.ferestre_geam,ts.ferestre),known(h.incalzire_tip,ts.incalzire),known(h.clasa_energetica||h.consum_kwh_mp_an,ts.eficienta),level?(+f.level===0||+f.level===+f.total?5:7):null],
 acoustic:[known(a.strada_tip||a.lden_cunoscut_db||a.cale_ferata_m||a.tramvai_m,as.exterior),a.fatada_dormitor==='curte'?7:a.fatada_dormitor==='strada'?5:null,known(a.geam,as.ferestre),known(level||a.pereti_comuni||a.lift_adiacent,as.pozitie)],
 light:[f.orientation?(/nord/.test(norm(f.orientation))?5:7):null,positive(/vedere libera|fara obstacole|vedere panoramica/,/bloc in fata|vedere spre (?:alt )?bloc/),level?(+f.level===0?5:7):null,positive(/ferestre mari|geamuri mari|ferestre panoramice|suprafata vitrata generoasa/,/ferestre mici/)],
 materials:[positive(/instalati.{1,24}(?:noi|inlocuit|schimbat|refacut)/,/instalatii vechi/),positive(/renovat (?:complet|integral|in \d{4})/,/necesita renovare|de renovat/),positive(/fara urme de uzura|stare foarte buna|stare buna|fara defecte/,/finisaje uzate|finisaje vechi/),positive(/parchet masiv|gresie portelanata|parchet stratificat|piatra naturala/)],
 amenities:[f.parking==='Proprietate inclusă'?7:f.parking?5:null,positive(/\b(?:boxa|debara|dressing)\b/,/fara (?:boxa|debara|dressing)/),f.balcony==='Da'?7:f.balcony==='Nu'?5:null,f.lift==='Da'?7:f.lift==='Nu'?5:null,positive(/aer conditionat|climatizare/,/fara (?:aer conditionat|climatizare)/)],
 zone:[positive(/stati[ae] (?:de )?(?:autobuz|tramvai)|transport public/),positive(/supermarket|magazine|farmaci[ei]/),positive(/scoala|gradinita/),positive(/\bparc\b|spatii verzi/),busy?5:quiet?7:null,has(/santier activ/)?5:null]}
 const mapping={layout:['area','distribution'],materials:[null,null,null,'quality'],acoustic:['outside'],visual:['orientation','obstructions']}
 const labels={layout:'layout',materials:'materials',acoustic:'acoustic',visual:'light'}
 const rubric={}
 for(const [k,names] of Object.entries(mapping)){rubric[k]={subcriteria:{}};names.forEach((name,i)=>{const v=sub[labels[k]][i];if(name&&v!=null)rubric[k].subcriteria[name]={score:v}})}
 if(sub.materials[2]!=null)rubric.materials.subcriteria.condition={score:sub.materials[2]}
 applyEvidenceRubric(rubric,text)
 if(rubric.materials.subcriteria.condition)sub.materials[2]=rubric.materials.subcriteria.condition.score
 if(rubric.acoustic.subcriteria.outside)sub.acoustic[0]=rubric.acoustic.subcriteria.outside.score
 const base=areaBase(f.zone||'')
 const scores={}
 for(const c of criteria){
 const nums=sub[c.id].map(n=>Number.isFinite(n)?n:null)
 const coverage=nums.reduce((s,n,i)=>n==null?s:s+c.subs[i][1],0)
 const avg=nums.reduce((s,n,i)=>s+(n??0)*c.subs[i][1],0)/(coverage||1)
 let score=coverage>=60?rounded(avg):null,method='Media ponderată a indicatorilor identificați'
 const model={layout:lay,thermal:th,acoustic:ac}[c.id]
 if(model)method+=' · subscoruri din grila de analiză și reguli de poziție'
 if(c.id==='zone'&&base!=null)method+=' · reper separat al cartierului în grila locală '+base+'/10'
 scores[c.id]={score,coverage,nums,method}
 }
 const valid=criteria.filter(c=>scores[c.id].score!=null),coverage=valid.reduce((s,c)=>s+c.w,0)
 const quality={coverage,score:coverage>=70?rounded(valid.reduce((s,c)=>s+c.w*scores[c.id].score,0)/coverage):null}
 const {used,excluded}=selectOffers(f,url,rows,text)
 const vals=used.map(x=>x.price*f.area/x.area)
 const ref=market.benchmarks.find(x=>x.metric==='asking_eur_sqm'&&x.segment==='all')
 const valuation=vals.length>=5?{kind:'offers',e:Math.round(median(vals)),low:Math.round(Math.min(...vals)),high:Math.round(Math.max(...vals)),used}:{kind:'index',e:null,scenario:Math.round(+f.area*ref.value),rate:ref.value,period:ref.period,source:ref.source,used:[]}
 return {f,valuation,scores,quality,excluded:excluded.length,structural:{status:st.veto.length?'Semnal de verificat':'De verificat',codes:st.veto.map(v=>v.code),structure:st.structure}}
}
