import {fields} from './form.js';
const today=()=>new Date().toLocaleDateString("sv-SE",{timeZone:"Europe/Bucharest"});
const norm=x=>String(x??"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/\s+/g," ").trim();
export function extract(text){
 const t=norm(text),o={date:today()};
 const pick=(k,re,fn=x=>x)=>{const a=[...new Set([...t.matchAll(re)].map(m=>fn(m[1])))];if(a.length===1)o[k]=a[0]};
 pick("price",/\b(\d{1,3}(?:[. ,]\d{3})+|\d{4,})(?:[,.]00)?\s*(?:eur(?:o)?\b|€)(?!\s*\/)/g,x=>x.replace(/\D/g,""));
 pick("area",/(?:suprafata utila(?: de)?\s*[:=]?\s*|(?=\d+(?:[.,]\d+)?\s*(?:mp|m²|m2)\s*util))(\d+(?:[.,]\d+)?)\s*(?:mp|m²|m2)/g,x=>x.replace(",","."));
 pick("kitchen",/\bbucatarie\s*(?:de|:)?\s*(\d+(?:[.,]\d+)?)\s*(?:mp|m²|m2)/g,x=>x.replace(",","."));
 pick("beds",/\b(\d+)\s*dormito(?:r|are)\b/g);
 pick("bath",/\b(\d+)\s*(?:bai|baie)\b/g);
 pick("rooms",/\b(\d+)\s*(?:camere|camera)\b/g);
 pick("year",/(?:bloc din|construit[ae]?(?: in)?|an(?:ul)? constructiei|an constructie)\s*:?\s*((?:19|20)\d{2})\b/g);
 pick("level",/\bet(?:aj(?:ul)?)?\.?\s*:?\s*(\d+)\b/g);
 pick("total",/\bet(?:aj(?:ul)?)?\.?\s*:?\s*\d+\s*(?:\/|din)\s*(\d+)/g);
 if(!o.level&&/\b(?:la parter|etaj\s*:?\s*parter)\b/.test(t))o.level="0";
 if(/\b(?:fisuri|infiltratii|igrasie|pereti demolati|risc seismic)\b/.test(t))o.risk="Mențiune de clarificat în descriere";
 const zones=["Gheorgheni","Grigorescu","Andrei Mureșanu","Zorilor","Mărăști","Plopilor","Mănăștur","Bună Ziua","Borhanci","Sopor","Iris","Someșeni","Bulgaria","Centru","Ultracentru"];
 const z=zones.filter(x=>new RegExp("\\b"+norm(x)+"\\b").test(t));if(z.length===1)o.zone=z[0];
 for(const k of ["layout","heat"]){let a=fields[k][1].filter(x=>new RegExp("\\b"+norm(x).replace("-","[ -]")+"\\b").test(t));if(a.length===1)o[k]=a[0]}
 if(/\btripan\b|triplu vitraj/.test(t))o.windows="Triplu";
 if(/fara balcon/.test(t))o.balcony="Nu";else if(/\bcu balcon\b/.test(t))o.balcony="Da";
 if(/fara parcare/.test(t))o.parking="Fără parcare";
 pick("energy",/clasa energetica\s*:?\s*(a\+|[a-g])(?=\s|[.,]|$)/g,x=>x.toUpperCase());
 pick("orientation",/orientare\s*:?\s*((?:nord|sud)(?:[ -](?:est|vest))?|est|vest)\b/g);

 if(/(?:^|\b(?:in|localitate|comuna|zona)\s+)(floresti|apahida|baciu|gilau|chinteni)\b/.test(t)||(!z.length&&/\b(floresti|apahida|baciu)\b/.test(t)))o.outside=true;
 if(!o.rooms&&/garsoniera|\bstudio\b/.test(t))o.rooms="1";
 if(/semi[- ]decomandat/.test(t))o.layout="Semidecomandat";
 if(!o.heat&&/centrala proprie/.test(t))o.heat="Centrală proprie";
 if(!o.windows&&/\btermopan|dublu vitraj/.test(t))o.windows="Dublu";
 if(!o.area&&!/construit[ai]?\s*(?:de|:)?\s*\d|\d\s*(?:mp|m²|m2)\s*(?:construit|total|cu balcon)|inclusiv balcon/.test(t)){
 const m=[...t.matchAll(/\b(\d{2,3}(?:[.,]\d+)?)\s*(?:mp|m²|m2)(?![a-z])/g)];
 if(m.length===1&&!/(?:balcon|terasa|gradina|parcare|boxa|living|bucatarie|camera)\s*(?:de|:)?\s*$/.test(t.slice(0,m[0].index))){o.area=m[0][1].replace(',','.');o.inferred=true}}
 if(!o.price)pick("price",/(?:pret(?: cerut)?\s*[:=]?\s*|€\s*)(\d{2,3}[. ]?\d{3})\s*(?:euro?|€)/g,x=>x.replace(/\D/g,''));
 if(/fara lift/.test(t))o.lift="Nu";else if(/cu lift|dispune de lift/.test(t))o.lift="Da";
 if(/balcon|terasa/.test(t)&&!o.balcony&&!/fara terasa/.test(t))o.balcony="Da";
 if(/parcare.{0,30}abonament|abonament.{0,20}parcare/.test(t))o.parking="Abonament";
 if(/parcare.{0,20}(?:cf propriu|in proprietate).{0,15}inclus/.test(t))o.parking="Proprietate inclusă";
 const snippet=(k,re)=>{let v=text.split(/,\s+|[;\n]|\.\s+/).find(s=>re.test(norm(s)));if(v)o[k]=v.trim().slice(0,160)};
 snippet('finish',/parchet|gresie|finisaje|renova|instalatii/);
 snippet('insulation',/izolatie|polistiren|vata (?:minerala|bazaltica)|termosistem/);
 snippet('noise',/cale ferata|spre curte|spre strada|trafic|zgomot/);
 snippet('access',/statie|transport public|magazin|supermarket/);
 snippet('parks',/\bparc\b|spatii verzi/);
 snippet('school',/scoala|gradinita/);
 snippet('storage',/debara|boxa|dressing/);
 snippet('equipment',/aer conditionat|climatizare/);
 snippet('structure',/beton armat|prefabricat|structura/);
 snippet('expert',/expertiza|\brs\s*[i123]+\b/);
 snippet('obstruction',/vedere|panoram|bloc in fata/);
 snippet('vat',/\btva\b/);
 if(!/\b(?:fisuri|infiltratii|igrasie|pereti demolati|risc seismic)\b/.test(t.replace(/(?:fara|nu exista|nu prezinta) (?:urme de )?(?:infiltratii|igrasie|fisuri|risc seismic)/g,'')))delete o.risk;

 return o;
}

const neighbourhoodBases = [
 [['centru','ultracentru','gheorgheni','andrei muresanu'],9],
 [['grigorescu','zorilor','marasti','plopilor'],8],
 [['manastur','buna ziua','borhanci','sopor'],6],
 [['iris','someseni','bulgaria'],4],
 [['floresti','baciu','apahida'],2]
];
function plain(text){return String(text||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9 ]/g,' ')}
export function areaBase(text){const t=plain(text);for(const [names,base] of neighbourhoodBases){if(names.some(name=>new RegExp('(^|\\s)'+name+'($|\\s)').test(t)))return base;}return null;}
