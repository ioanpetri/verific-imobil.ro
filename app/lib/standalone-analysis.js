import { evaluateAcousticScreening } from './acoustic-v39.js';
import { evaluateThermalScreening } from './thermal-v38.js';
import { evaluateLayoutScreening } from './layout-v37.js';
import {evaluateStructuralScreening} from './structural-v36.js';
import {evaluateAlgorithmV34} from './algorithm-v34.js';
import { calibrateCriteria, guardMarketScores } from './hybrid-engine.js';
import marketData from '../data/market-cluj.json' with { type: 'json' };
import {marketPosition} from './market-calibration.js';
import {applyEvidenceRubric, scoreReliability, investmentScenario} from './scoring-v33.js';

const weights = {thermal:12,acoustic:10,visual:10,structural:15,materials:10,layout:15,liveability:10,neighbourhood:18};
const keys = Object.keys(weights);
const subcriteria = {
 structural:[['era','Anul și perioada construcției',20],['structure','Tipul structurii',25],['documents','Documentație tehnică',35],['condition','Stare și intervenții',20]],
 layout:[['area','Suprafață și camere',40],['distribution','Compartimentare',30],['bathrooms','Numărul băilor',15],['kitchen','Bucătărie și depozitare',15]],
 thermal:[['insulation','Izolație',25],['windows','Ferestre',20],['heating','Încălzire',25],['energy','Eficiență energetică',20],['ventilation','Ventilație',10]],
 acoustic:[['between','Izolare între apartamente',35],['outside','Zgomot exterior',30],['position','Poziția în clădire',20],['windows','Protecție fonică ferestre',15]],
 visual:[['orientation','Orientare',30],['windows','Suprafață vitrată',25],['obstructions','Etaj și obstacole',25],['view','Vedere și intimitate',20]],
 materials:[['quality','Calitatea materialelor',35],['workmanship','Calitatea execuției',30],['design','Aspect și design',25],['condition','Starea actuală',10]],
 liveability:[['ergonomics','Ergonomie',30],['privacy','Intimitate',25],['terrace','Balcon sau terasă',20],['storage','Depozitare și dotări',15],['access','Acces și facilități',10]],
 neighbourhood:[['base','Reper cartier',0],['quiet','Liniște și trafic',0],['transport','Transport și servicii',0],['walking','Acces pietonal',0],['parking','Parcare și acces',0]]
};
const neighbourhoodBases = [
 [['centru','ultracentru','gheorgheni','andrei muresanu'],9],
 [['grigorescu','zorilor','marasti','plopilor'],8],
 [['manastur','buna ziua','borhanci','sopor'],6],
 [['iris','someseni','bulgaria'],4],
 [['floresti','baciu','apahida'],2]
];
function plain(text){return String(text||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9 ]/g,' ')}
function areaBase(text){const t=plain(text);for(const [names,base] of neighbourhoodBases){if(names.some(name=>new RegExp('(^|\\s)'+name+'($|\\s)').test(t)))return base;}return null;}
const clampScore = n=>Math.max(1,Math.min(10,Math.round(n*10)/10));
// Explicatii deterministe per criteriu: nu transforma ipotezele in fapte.
const analysisGuides = {
 structural:{indicator:'anul constructiei, sistemul structural, interventiile si documentatia tehnica',verify:'Solicita cartea tehnica, autorizatia si, daca exista indicii de degradare, evaluarea unui inginer structurist.'},
 layout:{indicator:'suprafata utila, numarul si dimensiunile camerelor, circulatiile, baile si depozitarea',verify:'Compara releveul cadastral cu compartimentarea reala si masoara spatiile utile la vizionare.'},
 thermal:{indicator:'izolatia anvelopei, ferestrele, incalzirea, ventilatia si consumul energetic',verify:'Solicita certificatul energetic si facturi sezoniere; inspecteaza puntile termice si eventualele urme de condens.'},
 acoustic:{indicator:'expunerea la trafic, pozitia in cladire, peretii comuni si izolarea ferestrelor',verify:'Viziteaza locuinta la ore de varf si seara; testeaza zgomotul cu ferestrele inchise si deschise.'},
 visual:{indicator:'orientarea, dimensiunea ferestrelor, etajul, obstacolele si intimitatea',verify:'Verifica orientarea si lumina naturala la ore diferite, inclusiv eventualele constructii care obtureaza vederea.'},
 materials:{indicator:'tipul finisajelor, calitatea montajului, durabilitatea si uzura vizibila',verify:'Inspecteaza imbinarile, pardoselile, instalatiile si eventualele defecte ascunse sub finisaje.'},
 liveability:{indicator:'ergonomia, intimitatea, balconul, spatiile de depozitare si accesibilitatea',verify:'Testeaza circulatia, mobilarea reala, accesul si utilizarea zilnica a spatiilor la vizionare.'},
 neighbourhood:{indicator:'localizarea exacta, transportul, serviciile, traficul, parcarea si microzona',verify:'Confirma adresa, timpii reali de deplasare si situatia parcarii prin vizite la ore diferite si surse locale.'}
};
const weakText = v => !v || String(v).trim().length<45 || /^(date limitate|verifica informatiile relevante|confirmă datele relevante|date insuficiente)/i.test(String(v).trim());
function enrichAnalysis(key,v,sub,source){
 const g=analysisGuides[key];
 const detail=subcriteria[key].filter(([id])=>id!=='base').map(([id,name])=>`${name.toLowerCase()}: ${sub[id].score}/10`).join('; ');
 const limited='Notele subcriteriilor sunt estimari orientative, nu masuratori sau verificari documentare.';
 const basis=weakText(v.basis)?`Indicatori evaluati: ${detail}. ${limited} Repere de piata: Indicele Imobiliare.ro descrie preturi cerute la nivel de oras, nu confirma aceste caracteristici ale locuintei.`:String(v.basis);
 const toVerify=weakText(v.toVerify)?`Interpretarea scorului se bazeaza pe ${g.indicator}; fara dovezi directe, concluzia ramane provizorie. ${g.verify}`:String(v.toVerify);
 return {basis,toVerify};
}
function normalizeCriteria(obj,source) {
  const out = {};
  const base = areaBase(source);
  for (const key of keys) {
    const v = obj?.[key] || {};
    const incoming = v.subcriteria && typeof v.subcriteria==='object' ? v.subcriteria : {};
    const sub = {};
    for(const [id,name] of subcriteria[key]){
      const raw = incoming[id];const n=Number(typeof raw==='object'&&raw!==null?raw.score:raw);
      sub[id]={name,score:raw==null||!Number.isFinite(n)?5:clampScore(n)};
    }
    let score;
    let adjustment=null;
    if(key==='neighbourhood' && base!==null){
      const n=Number(v.microzoneAdjustment);
      adjustment=Number.isFinite(n)&&v.microzoneAdjustment!=null?Math.max(-2,Math.min(2,Math.round(n*2)/2)):0;
      score=clampScore(base+adjustment);
      sub.base.score=base;
    }else if(key==='neighbourhood'){
      const n=Number(v.score);score=v.score==null||!Number.isFinite(n)?5:clampScore(n);
    }else{
      score=clampScore(subcriteria[key].reduce((sum,[id,,w])=>sum+sub[id].score*w,0)/100);
    }
    const enriched=enrichAnalysis(key,v,sub,source);
    out[key]={score,subcriteria:sub,microzoneAdjustment:adjustment,neighbourhoodBase:key==='neighbourhood'?base:null,
      reason:String(v.reason||'Scor orientativ; sunt necesare mai multe informații pentru o evaluare precisă.'),
      basis:enriched.basis,toVerify:enriched.toVerify,
      confidence:['high','moderate','low'].includes(v.confidence)?v.confidence:'low',
      evidence:['declared','inferred','estimated','documented','unknown'].includes(v.evidence)?v.evidence:'estimated'};
  }
  return out;
}
// Repere publicate de Indicele Imobiliare.ro pentru apartamente in Cluj-Napoca.
// Sunt preturi SOLICITATE medii, nu tranzactii si nu istoric al locuintei analizate.
const CLUJ_INDEX = [
  {label:'Iul 2026',period:'2026-07',value:3306,kind:'istoric'},
  {label:'Sep 2026',period:'2026-09',value:3316,kind:'istoric'}
];
function estimatePrice(source, facts, askingPriceEur = null) {
  const numeric = n => Number.isFinite(Number(n)) && Number(n)>0 ? Number(n) : null;
  // Extragem numai valori prezente explicit; modelul nu are voie sa inventeze suprafete.
  const areaMatch = source.match(/(?:suprafata(?:\s+utila)?|suprafața(?:\s+utilă)?|utili|utila|utilă)\s*[:=]?\s*(\d{2,3}(?:[.,]\d+)?)\s*(?:mp|m²)/i)
    || source.match(/\b(\d{2,3}(?:[.,]\d+)?)\s*(?:mp|m²)\s*(?:utili|utila|utilă)?\b/i);
  const extractedArea = areaMatch ? Number(areaMatch[1].replace(',','.')) : null;
  const area = extractedArea>=18 && extractedArea<=300 ? extractedArea : null;
  const supplied = numeric(facts?.areaSqm);
  const safeArea = area || (supplied>=18 && supplied<=300 && new RegExp(String(Math.round(supplied))).test(source) ? supplied : null);
  const typical = !safeArea;
  const sqm = safeArea || 55; // suprafata EXEMPLU, NU media publicata de indice si NU caracteristica proprietatii
  const newest = CLUJ_INDEX.at(-1).value;
  const hasAskingPrice = Number.isFinite(askingPriceEur) && askingPriceEur >= 25000;
  const adjustment = hasAskingPrice ? (askingPriceEur >= 100000 ? 10000 : 5000) : 0;
  const baseline = hasAskingPrice ? askingPriceEur - adjustment : sqm*newest;
  // Doua observatii publice permit o linie istorica scurta, NU un trend anual robust.
  // Scenariul central este constant; intervalele +/-4% pe an sunt ipoteze ilustrative.
  const history = CLUJ_INDEX.map(x=>({label:x.label,period:x.period,value:Math.round(sqm*x.value),kind:'istoric',eurSqm:x.value}));
  const horizons=[3,6,12];
  const forecast=horizons.map(months=>({
    label:`+${months} luni`,months,kind:'prognoza',
    value:Math.round(baseline),
    low:Math.round(baseline*Math.pow(0.96,months/12)),
    high:Math.round(baseline*Math.pow(1.04,months/12))
  }));
  const margin=0.18;
  return {
    low:Math.round(baseline*(1-margin)),mid:Math.round(baseline),high:Math.round(baseline*(1+margin)),askingPriceEur:hasAskingPrice?askingPriceEur:null,history,forecast,
    typical,areaSqm:sqm,forecastAnnual:0,forecastConfidence:'scazuta',marketEurSqm:newest,marketPeriod:'2026-09',
    basis:hasAskingPrice
      ? `Reper central ilustrativ stabilit cu ${adjustment.toLocaleString('ro-RO')} € sub pretul solicitat de ${askingPriceEur.toLocaleString('ro-RO')} €. Intervalul este ±18% fata de reper. Aceasta regula este o ipoteza de prezentare, nu o evaluare independenta a pietei.`
      :typical
      ? 'Reper de piata pentru un apartament exemplificativ de 55 mp in Cluj-Napoca; suprafata locuintei analizate nu a fost confirmata.'
      : `Estimare orientativa: ${sqm} mp × ${newest.toLocaleString('ro-RO')} €/mp (indicele Cluj-Napoca, septembrie 2026). Nu reprezinta pret de tranzactionare.`,
    sourceUrl:'https://www.imobiliare.ro/indicele-imobiliare-ro/cluj-napoca',
    method:'Indicele Imobiliare.ro, iulie si septembrie 2026. Doua observatii istorice; prognoza este un scenariu constant +/-4% anual, nu predictie statistica validata.'
  };
}
function array(value) { return Array.isArray(value) ? value.filter(x=>typeof x==='string').slice(0,12) : []; }

// No external model. Unknown subcriteria remain neutral under the original v5.0 convention.
function extractLocal(source) {
 const t=plain(source), criteria={};
 const markers={
 structural:/\b(?:constructie|construit|bloc din|beton armat|caramida|structura|cadastru|expertiza|fisuri)\b/,
 layout:/\b(?:camere|camera|mp|decomandat|semidecomandat|bucatarie|bai)\b/,
 thermal:/\b(?:izolatie|izolat|termopan|tripan|centrala|incalzire|certificat energetic)\b/,
 acoustic:/\b(?:zgomot|trafic|calea ferata|izolare fonica|tripan)\b/,
 visual:/\b(?:orientare|luminos|luminoasa|ferestre|vedere|priveliște|etaj|parter)\b/,
 materials:/\b(?:finisaje|renovat|gresie|parchet|igrasie|mucegai)\b/,
 liveability:/\b(?:balcon|terasa|logie|debara|lift|depozitare)\b/,
 neighbourhood:/\b(?:cartier|parcare|transport|statie|scoala|magazine|zona)\b/
 };
 for(const k of keys){
  const found=markers[k].test(t)||(k==='neighbourhood'&&areaBase(source)!==null);
  criteria[k]={subcriteria:{},evidence:found?'declared':'estimated',confidence:found?'moderate':'low',
    reason:found?'Există indicii declarate în anunț; scorul este orientativ și aplică regulile interne.':'Informații insuficiente; subcriteriile necunoscute sunt notate neutru (5/10).'};
 }
 const screenings=[
 ['structural',evaluateStructuralScreening({text:source}),{era:'A',structure:'B',documents:'C',condition:'D'},true],
 ['layout',evaluateLayoutScreening({text:source}),{area:'A',distribution:'B',bathrooms:'C',kitchen:'D'}],
 ['thermal',evaluateThermalScreening({text:source}),{insulation:'izolatie',windows:'ferestre',heating:'incalzire',energy:'eficienta',ventilation:'ventilatie'}],
 ['acoustic',evaluateAcousticScreening({text:source}),{between:'izolare',outside:'exterior',position:'pozitie',windows:'ferestre'}]];
 for(const [key,result,mapping,hundred] of screenings){
  if(result.confidence<.4)continue;
  for(const [id,sub] of Object.entries(mapping)){const value=result.subscores?.[sub];if(Number.isFinite(value))criteria[key].subcriteria[id]=hundred?1+9*value/100:value;}
 }
 // Indicators beyond the four original screening engines: only direct positive statements.
 const rules=[
 ['visual','orientation',/\borientare (?:spre )?(?:sud|sud est|sud vest)\b/,7],
 ['visual','windows',/\b(?:ferestre mari|suprafata vitrata generoasa)\b/,7],
 ['visual','view',/\b(?:vedere libera|priveliște libera|priveliste libera)\b/,7],
 ['materials','condition',/\b(?:renovat complet|recent renovat|renovare completa)\b/,7],
 ['liveability','terrace',/\b(?:cu balcon|cu terasa|balcon deschis|balcon inchis)\b/,7],
 ['liveability','storage',/\b(?:cu debara|spatiu de depozitare)\b/,7],
 ['liveability','access',/\b(?:cu lift|bloc cu lift)\b/,7],
 ['neighbourhood','parking',/\b(?:loc de parcare inclus|garaj inclus)\b/,7]];
 for(const [key,id,re,score] of rules)if(re.test(t)&&!/(?:\bfara\b|\bnu are\b|\bnu dispune\b)/.test(t))criteria[key].subcriteria[id]=score;
 const rooms=t.match(/\b(\d{1,2})\s*(?:camere|camera)\b/);
 const facts=marketPosition(source.replace(/(\d)\s*€/g,'$1 EUR'));
 const zone=neighbourhoodBases.flatMap(([names])=>names).find(n=>new RegExp('(^|\\s)'+n+'($|\\s)').test(t));
 const details=[rooms?rooms[1]+' camere':null,facts.areaSqm?facts.areaSqm+' m²':null,zone?zone:null,facts.askingPriceEur?facts.askingPriceEur.toLocaleString('ro-RO')+' €':null].filter(Boolean);
 const missing=[!facts.askingPriceEur?'Prețul cerut nu a fost identificat univoc.':null,!facts.areaSqm?'Suprafața utilă nu a fost identificată.':null,!rooms?'Numărul camerelor nu a fost identificat.':null,!zone?'Cartierul nu a fost identificat.':null].filter(Boolean);
 return {criteria,propertyFacts:{areaSqm:facts.areaSqm},summary:details.length?'Apartament · '+details.join(' · '):'Analiză pe baza descrierii furnizate',confidence:'Estimare locală, bazată pe informațiile declarate; verificarea independentă rămâne necesară.',layout:/\bsemidecomandat\b/.test(t)?'Semidecomandat':/\bnedecomandat\b/.test(t)?'Nedecomandat':/\bdecomandat\b/.test(t)?'Decomandat':'Compartimentarea trebuie confirmată.',missing,warnings:[],questions:['Confirmă datele anunțului la vizionare.'],checklist:['Verifică extrasul de carte funciară, releveul și certificatul energetic.']};
}
export function analyzeLocal(source) {
 source=String(source||'').trim();
 if(source.length<30)throw Error('Descriere insuficientă.');
 const parsed=extractLocal(source);
  const criteria = normalizeCriteria(parsed.criteria,source);
  const structuralScreening = evaluateStructuralScreening({text:source});
  if (structuralScreening.score10 != null && structuralScreening.confidence >= 0.40) {
    criteria.structural.score = structuralScreening.score10;
    criteria.structural.reason = `Screening structural ${structuralScreening.score100}/100; clasa interna ${structuralScreening.class}. Nu reprezinta expertiza tehnica.`;
    criteria.structural.basis = `Evaluare determinista pe baza anuntului. Subscoruri: ${JSON.stringify(structuralScreening.subscores)}. Interval: ${structuralScreening.interval.join("-")}/100.`;
    criteria.structural.toVerify = structuralScreening.questions.join(" ");
  }
  const calibrationNotes = calibrateCriteria(criteria,source);
  const rubricChanges = applyEvidenceRubric(criteria,source);
  const layoutScreening = evaluateLayoutScreening({text:source});
  if (layoutScreening.score != null && layoutScreening.confidence >= 0.40) {
    criteria.layout.score = layoutScreening.score;
    criteria.layout.reason = `Compartimentare si functionalitate: ${layoutScreening.score}/10 (${layoutScreening.class}). Scor determinist orientativ, bazat pe datele disponibile.`;
    criteria.layout.basis = `Subcriterii: suprafata si camere ${layoutScreening.subscores.A}, compartimentare ${layoutScreening.subscores.B}, bai ${layoutScreening.subscores.C}, bucatarie si depozitare ${layoutScreening.subscores.D}. Interval estimativ ${layoutScreening.interval.join('–')}/10.`;
    criteria.layout.toVerify = layoutScreening.questions.join(' ') || 'Verificati planimetria si dimensiunile efective.';
  }

  const thermalScreening = evaluateThermalScreening({text:source});
  if (thermalScreening.confidence >= 0.40) {
    criteria.thermal.score = thermalScreening.score;
    criteria.thermal.reason = `Confort termic ${thermalScreening.score}/10 (${thermalScreening.class}), estimat din anunt.`;
    criteria.thermal.basis = `Algoritmul utilizatorului v3.8: izolatie ${thermalScreening.subscores.izolatie}, ferestre ${thermalScreening.subscores.ferestre}, incalzire ${thermalScreening.subscores.incalzire}, eficienta ${thermalScreening.subscores.eficienta}, ventilatie ${thermalScreening.subscores.ventilatie}. IC ${thermalScreening.confidence}.`;
    criteria.thermal.toVerify = 'Solicitati certificatul energetic, facturile sezoniere si detalii despre izolatie, ferestre si ventilatie. Valorile lipsa sunt estimate, nu verificate.';
  }
  const acousticScreening = evaluateAcousticScreening({text:source});
  if (acousticScreening.confidence >= 0.40) {
    criteria.acoustic.score = acousticScreening.score;
    criteria.acoustic.reason = `Confort acustic ${acousticScreening.score}/10 (${acousticScreening.class}), estimare din anunt, nu masuratoare fonica.`;
    criteria.acoustic.basis = `Algoritmul utilizatorului v3.9: izolare intre apartamente ${acousticScreening.subscores.izolare ?? 'neaplicabil'}, zgomot exterior ${acousticScreening.subscores.exterior}, pozitie ${acousticScreening.subscores.pozitie}, ferestre ${acousticScreening.subscores.ferestre}. Incredere ${acousticScreening.confidence}.`;
    criteria.acoustic.toVerify = 'Verificati zgomotul la ore de varf si noaptea, izolarea intre apartamente si specificatiile acustice ale ferestrelor. Estimarile in dB nu sunt masuratori.';
  }
  // Acoperirea este raportata numai cand exista provenienta pozitiva identificata.
  // Zero etichete pozitive nu dovedeste zero informatii in anunt.
  const coveredWeight = keys.reduce((s,k)=>s+(["documented","declared","inferred"].includes(criteria[k].evidence)?weights[k]:0),0);
  // Completitudinea este calculata numai din date explicit prezente in textul sursa,
  // nu din etichetele criteriilor generate de model.
  const explicitFields = [
    ['price',/(?:\bpret\b|\bpreț\b|\bprice\b|\b€\b|\bEUR\b|\beuro\b)/i],
    ['area',/\b\d{2,3}(?:[.,]\d+)?\s*(?:mp|m²|metri patrați)\b/i],
    ['rooms',/\b\d+\s*(?:camere|camera|dormitoare)\b/i],
    ['floor',/\b(?:etaj(?:ul)?|parter|mansardă|mansarda)\b/i],
    ['year',/\b(?:19|20)\d{2}\b/],
    ['neighbourhood',/\b(?:Gheorgheni|Mărăști|Marasti|Mănăștur|Manastur|Zorilor|Grigorescu|Centru|Bună Ziua|Buna Ziua|Borhanci|Florești|Floresti|Iris|Someșeni|Someseni|Plopilor|Sopor|Baciu|Apahida|Bulgaria|Andrei Mureșanu)\b/i],
    ['structure',/\b(?:beton armat|cadre|structur[ăa]|cărămidă|caramida|prefabricat)\b/i],
    ['insulation',/\b(?:izolat|izolație|izolatie|termoizolație|termoizolatie|polistiren|vată minerală)\b/i],
    ['heating',/\b(?:central[ăa]|încălzire|incalzire|calorifer|pardoseală|pardoseala)\b/i],
    ['windows',/\b(?:termopan|tripan|geamuri|ferestre|tâmplărie|tamplarie)\b/i],
    ['energy',/\b(?:certificat energetic|clas[ăa] energetic[ăa])\b/i],
    ['layout',/\b(?:decomandat|semidecomandat|nedecomandat|open.space|bucătărie|bucatarie)\b/i],
    ['orientation',/\b(?:orientare|nord|sud|est|vest|luminozitate)\b/i],
    ['balcony',/\b(?:balcon|teras[ăa]|logie)\b/i],
    ['parking',/\b(?:parcare|garaj|loc de parcare)\b/i],
    ['condition',/\b(?:renovat|finisaj|finisaje|stare bună|stare buna|infiltrații|infiltratii)\b/i]
  ];
  const available = explicitFields.filter(([,regex])=>regex.test(source)).length;
  const completeness = {percent:Math.round(available/explicitFields.length*100),available,total:explicitFields.length,derived:0};
  const coverage = coveredWeight > 0 ? coveredWeight : null;
  const weighted = keys.reduce((s,k)=>s+(criteria[k].score==null?0:criteria[k].score*weights[k]),0);
  const quality = Math.round((weighted/100)*10)/10;
  const normalizedPart = (raw, definitions) => {
    const subscores = {};
    for (const [key] of definitions) {
      const input = raw?.subscores?.[key];
      const n = Number(input);
      subscores[key] = input == null || !Number.isFinite(n) || n < 1 || n > 10 ? 5 : clampScore(n);
    }
    const score = clampScore(definitions.reduce((sum,[key,weight]) => sum + subscores[key]*weight,0)/100);
    return {score,subscores};
  };
  const acquisition = {
    ...normalizedPart(parsed.acquisition,[['priceValue',40],['buyerDemand',25],['compromises',20],['resale',15]]),
    reason:String(parsed.acquisition?.reason || 'Estimare orientativă; comparațiile de preț și cererea segmentului necesită verificare.')
  };
  const investment = {
    ...normalizedPart(parsed.investment,[['netYield',25],['appreciation',25],['liquidity',25],['entryRisk',25]]),
    reason:String(parsed.investment?.reason || 'Estimare orientativă. Fără date verificabile despre chiria netă, piață și costuri, componentele necunoscute sunt neutre (5/10).')
  };
  const marketNotes = guardMarketScores(acquisition,investment,source);
  const general = clampScore(quality*0.7 + acquisition.score*0.3);
  const marketCalibration = marketPosition(source.replace(/(\d)\s*€/g, "$1 EUR"));
  const local = /cluj[ -]napoca|\bcluj\b|gheorgheni|manastur|marasti|zorilor|grigorescu|borhanci|plopilor|someseni|sopor|buna ziua|floresti|baciu|apahida/.test(plain(source));
  if(!local){marketCalibration.cityAskingBenchmarkEurSqm=null;marketCalibration.deviationFromCityAskingPercent=null;marketCalibration.countyRentScenarioEurMonth=null;marketCalibration.hypotheticalGrossYieldPercent=null;}
  const priceEstimate = local && marketCalibration.areaSqm ? estimatePrice(source,parsed.propertyFacts,marketCalibration.askingPriceEur) : {askingPriceEur:marketCalibration.askingPriceEur,areaSqm:marketCalibration.areaSqm,history:[],forecast:[],basis:'Reper indisponibil: sunt necesare suprafața utilă și localizarea relevantă pentru indice.'};
  const reliability = scoreReliability(criteria,marketCalibration,rubricChanges);
  const rentalScenario = local && marketCalibration.askingPriceEur && marketCalibration.areaSqm ? investmentScenario({price:marketCalibration.askingPriceEur,area:marketCalibration.areaSqm,rentPerSqm:marketData.benchmarks.find(b=>b.source==='Castela'&&b.metric==='rent_asking_eur_sqm_month')?.value??NaN,occupancy:0.92}) : null;
  const algorithmV34 = evaluateAlgorithmV34({profile:'home'}); // Awaiting verified indicators; legacy scores remain visible.
  return {sourceText:source,structuralScreening,layoutScreening,thermalScreening,acousticScreening,algorithmV34,engine:{version:'3.3.0',method:'Extragere locală din anunț + reguli deterministe auditate',calibrationCases:3,calibrationNotes,rubricChanges,marketNotes,marketData:'agregate numerice ANEVAR 2019-2020, Castela si Imobiliare.ro 2026; fara comparabile individuale'},priceEstimate,marketCalibration,reliability,rentalScenario,marketEvidence:{benchmark:marketData.benchmarks,sourceRegistry:marketData.sources,limitations:marketData.limitations,updated:marketData.version},summary:String(parsed.summary||''),criteria,quality,acquisition,general,coverage,completeness,investment,confidence:String(parsed.confidence||''),layout:String(parsed.layout||''),warnings:array(parsed.warnings),missing:array(parsed.missing),questions:array(parsed.questions),checklist:array(parsed.checklist)};
}
