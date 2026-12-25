(()=>{
"use strict";
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const icons={
home:'<path d="m3 10 9-7 9 7v10H3z"/><path d="M9 20v-6h6v6"/>',
logo:'<path d="m3 11 9-8 9 8v9H3z"/><path d="m8 13 3 3 5-6"/>',
price:'<path d="M20 5H9a7 7 0 0 0 0 14h11M3 9h12M3 15h12"/>',
layout:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 3v9H3m6 0h12m-6 0v9"/>',
thermal:'<path d="M14 14.5V6a3 3 0 0 0-6 0v8.5a5 5 0 1 0 6 0ZM11 10v8"/>',
acoustic:'<path d="M11 5 6 9H3v6h3l5 4V5ZM15 9a5 5 0 0 1 0 6m3-9a9 9 0 0 1 0 12"/>',
light:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>',
materials:'<path d="m14 4 6 6-10 10-6-6L14 4Zm-2 2 6 6M3 21h7"/>',
amenities:'<path d="M4 11V8a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v3M3 12a2 2 0 0 1 2 2v4h14v-4a2 2 0 0 1 2-2v8H3v-8Z"/>',
zone:'<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
shield:'<path d="m12 2 8 4v6c0 5-3.5 8-8 10-4.5-2-8-5-8-10V6z"/><path d="M12 8v5m0 4h.01"/>',
info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>',
check:'<path d="m5 12 4 4L19 6"/>',
alert:'<path d="M12 3 2 20h20L12 3Zm0 6v5m0 3h.01"/>',
list:'<path d="M9 6h12M9 12h12M9 18h12M3 6l1 1 2-2M3 12l1 1 2-2M3 18l1 1 2-2"/>',
chev:'<path d="m6 9 6 6 6-6"/>',
print:'<path d="M6 9V3h12v6M6 18H3V9h18v9h-3M6 14h12v7H6z"/>'
};
const svg=(name)=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(icons[name]||icons.info)+'</svg>';
$("#logo").innerHTML=svg("logo");

const euro=n=>n==null?"—":Math.round(n).toLocaleString("ro-RO")+" €";
const num=n=>n==null?"—":n.toLocaleString("ro-RO",{maximumFractionDigits:1,minimumFractionDigits:1});
const esc=s=>String(s??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");
function median(values){
 const sorted=[...values].sort((a,b)=>a-b),n=sorted.length;
 return n?(sorted[Math.floor((n-1)/2)]+sorted[Math.floor(n/2)])/2:null;
}
const tabInfo=[["price","Preț","price"],["home","Locuință","home"],["zone","Zonă","zone"],["risks","Riscuri și acte","shield"],["metoda","Metodologie","info"]];


function label(score){if(score!=null)score=Math.round(score*10)/10;return score==null?"Date insuficiente":score<5?"Slab":score<7?"Mediu":score<8.5?"Bun":"Foarte bun"}
function state(score){if(score!=null)score=Math.round(score*10)/10;return score==null?"amber":score<5?"red":score<7?"amber":"green"}
function bar(score){return '<div class="scorebar"><i class="'+(score<5?"low":score<7?"medium":"")+'" style="width:'+(score==null?0:score*10)+'%"></i></div>'}
function metric(label,value,sub,feature=false){return '<div class="metric '+(feature?'feature':'')+'"><div class="mlabel">'+label+'</div><div class="money">'+value+'</div><small>'+sub+'</small></div>'}
const docItems=[["Extras de carte funciară","Confirmă identificarea imobilului, titularii, sarcinile și servituțile."],["Proprietari și drept de vânzare","Confirmă acordul tuturor titularilor."],["Sarcini și ipoteci","Verifică dacă sunt radieri necesare."],["Suprafața din acte","Compară releveul și suprafața utilă declarată."],["Certificat energetic","Cere clasa și consumul specific."],["Datorii la asociație și utilități","Solicită adeverințe și situația plăților."],["Parcare și boxă","Distinge proprietatea de abonament sau folosință."],["Antecontract","Verifică termenul, avansul și condițiile de restituire cu un specialist."],["Credit","Confirmă eligibilitatea imobilului și condițiile finanțatorului."]];
const checks=["Compară suprafața și planul cu releveul.","Verifică fisuri, infiltrații și umezeală.","Testează presiunea apei și instalația electrică.","Cere facturile la energie și revizia centralei.","Ascultă zgomotul cu ferestre închise și deschise.","Verifică lumina, intimitatea și clădirile apropiate.","Confirmă dreptul asupra parcării și boxei.","Solicită documentele de proprietate și sarcinile."];
const zoneChecks=["Parcurge drumul către stația de transport.","Testează traficul la orele de vârf.","Verifică locurile de parcare și accesul pietonal.","Observă activitatea comercială și zgomotul seara."];
const criteria=[{"id": "layout", "name": "Compartimentare și funcționalitate", "icon": "layout", "visit": "Măsoară camerele, holurile și deschiderea ușilor.", "ask": "Există releveu cotat? Ce dimensiuni au dormitoarele și bucătăria?", "w": 20, "subs": [["Utilizarea suprafeței", 30], ["Tip de compartimentare", 25], ["Camere și bucătărie", 25], ["Baie", 10], ["Depozitare în locuință", 10]]}, {"id": "thermal", "name": "Confort termic", "icon": "thermal", "visit": "Verifică pereții exteriori, condensul și garniturile ferestrelor.", "ask": "Poți vedea certificatul energetic, revizia centralei și facturile pe 12 luni?", "w": 15, "subs": [["Izolația blocului", 30], ["Ferestre", 20], ["Încălzire", 20], ["Certificat energetic", 20], ["Poziție în clădire", 10]]}, {"id": "acoustic", "name": "Confort acustic", "icon": "acoustic", "visit": "Ascultă cu geamurile deschise și închise, dimineața și seara.", "ask": "Se aud vecinii, liftul sau instalațiile? Au fost făcute măsurători?", "w": 10, "subs": [["Zgomot exterior", 40], ["Orientare stradă / curte", 25], ["Ferestre", 20], ["Vecinătăți interioare", 15]]}, {"id": "light", "name": "Lumină naturală", "icon": "light", "visit": "Vizitează după-amiaza și verifică umbra clădirilor vecine.", "ask": "Care este orientarea fiecărei camere? Există fotografii în lumină naturală?", "w": 10, "subs": [["Orientare", 35], ["Obstrucții", 25], ["Etaj", 20], ["Ferestre", 20]]}, {"id": "materials", "name": "Materiale și finisaje", "icon": "materials", "visit": "Verifică prizele, tabloul electric, instalația sanitară și umiditatea.", "ask": "Ce s-a renovat, când și cu ce facturi sau garanții?", "w": 10, "subs": [["Instalații", 35], ["Lucrări și vechime", 25], ["Stare vizibilă", 25], ["Materiale identificate", 15]]}, {"id": "amenities", "name": "Confortul locuirii și dotări", "icon": "amenities", "visit": "Verifică accesul până la apartament și utilitatea balconului.", "ask": "Ce intră în preț? Care este titularul dreptului asupra parcării?", "w": 10, "subs": [["Parcare", 30], ["Depozitare și boxă", 20], ["Balcon", 20], ["Lift și acces", 15], ["Climatizare și echipamente", 15]]}, {"id": "zone", "name": "Cartier și amplasament", "icon": "zone", "visit": "Testează traseele către serviciu, transport, școală și cumpărături.", "ask": "Care este adresa exactă și situația juridică a parcării?", "w": 25, "subs": [["Transport", 25], ["Servicii zilnice", 20], ["Școli și grădinițe", 15], ["Spații verzi", 15], ["Trafic și parcare", 15], ["Proiecte și riscuri urbane", 10]]}];
const norm=x=>String(x??"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/\s+/g," ").trim();
const fields={
zone:["Cartier"],micro:["Subzonă / reper local"],price:["Preț cerut (€)",1],area:["Suprafață utilă (m²)",0.01],rooms:["Camere",1],year:["An construcție",1],level:["Etaj (0 pentru parter)",-10],total:["Total etaje",0],layout:["Compartimentare",["Decomandat","Semidecomandat","Comandat","Circular","Open-space","Studio"]],parking:["Parcare",["Proprietate inclusă","Proprietate contra cost","Abonament","Închiriată","Fără parcare"]],source:["Referință sau link anunț"],date:["Data consultării","date"],
heat:["Încălzire",["Centrală pe gaz","Centrală în condensare","Termoficare","Pompă de căldură","Electrică"]],windows:["Vitraj",["Simplu","Dublu","Triplu"]],energy:["Clasă energetică",["A+","A","B","C","D","E","F","G"]],insulation:["Izolația blocului"],orientation:["Orientare"],noise:["Surse de zgomot / orientare stradă sau curte"],obstruction:["Obstacole în fața ferestrelor"],finish:["Finisaje și instalații"],furniture:["Mobilier inclus"],beds:["Dormitoare",1],bath:["Băi complete",1],kitchen:["Suprafață bucătărie (m²)",0.01],storage:["Spații de depozitare / boxă"],balcony:["Balcon",["Da","Nu"]],lift:["Lift",["Da","Nu"]],equipment:["Climatizare și echipamente"],structure:["Tip structură"],expert:["Expertiză / încadrare declarată"],risk:["Fisuri, infiltrații sau modificări de pereți"],access:["Transport și servicii zilnice"],school:["Școli și grădinițe"],parks:["Spații verzi"],traffic:["Trafic și șantiere"],vat:["TVA / costuri suplimentare"]};
function page(id){
 $$(".page").forEach(x=>x.classList.toggle("active",x.id===id));$$("[data-page]").forEach(b=>b.classList.toggle("active",b.dataset.page===id));window.scrollTo(0,0)
}
const related={layout:["area","rooms","layout","beds","bath","kitchen","storage"],thermal:["insulation","windows","heat","energy","level","total"],acoustic:["noise","windows","level"],light:["orientation","obstruction","level","total"],materials:["finish","furniture"],amenities:["parking","storage","balcony","lift","equipment"],zone:["zone","micro","access","school","parks","traffic"],structural:["year","structure","expert","risk","total"]};
function facts(k){return related[k].filter(id=>f[id]!==""&&f[id]!=null).map(id=>fields[id][0]+" · "+esc(f[id])).join(" · ")||"Nicio informație declarată pentru acest criteriu."}
function insights(){
 const ground=f.level==="0",top=Number(f.total)>0&&+f.level===+f.total;
 return {layout:"Media de "+num(f.area/f.rooms)+" m² utili pe cameră include bucătăria și circulațiile. "+(f.layout==="Decomandat"?"Accesul separat la camere ajută la păstrarea intimității.":f.layout==="Semidecomandat"?"Verifică dacă trebuie să traversezi livingul pentru a ajunge în dormitor.":"Verifică traseul dintre camere pe releveu."),
 thermal:(ground?"La parter, verifică izolația planșeului deasupra subsolului. ":top?"La ultimul etaj, verifică termoizolația și hidroizolația acoperișului. ":"")+(f.energy?"Compară clasa declarată cu certificatul și consumul facturat pe 12 luni.":"Cere certificatul energetic și facturile pe 12 luni înainte de a estima costurile."),
 acoustic:(f.noise?"Verifică sursele semnalate la ore de trafic intens. ":"Nu sunt confirmate nivelurile de zgomot. ")+(f.windows?"Vitrajul declarat nu indică izolarea dintre apartamente.":"Testează zgomotul cu ferestrele deschise și închise."),
 light:(/vest/.test(norm(f.orientation))?"Verifică lumina de după-amiază și protecția solară. ":/est/.test(norm(f.orientation))?"Verifică lumina de dimineață. ":"Confirmă orientarea fiecărei camere. ")+(ground?"La parter verifică și intimitatea față de trotuar.":"Clădirile apropiate pot limita lumina."),
 materials:f.finish?"Separă lucrările cosmetice de intervențiile la instalații și cere facturile.":"Vechimea instalațiilor și lucrările necesare nu sunt documentate.",
 amenities:(f.parking==="Abonament"?"Abonamentul nu dovedește proprietatea parcării. ":f.parking==="Proprietate contra cost"?"Adaugă separat costul parcării în buget. ":"Confirmă dreptul asupra parcării și costul inclus. ")+(f.lift==="Nu"&&+f.level>0?"Parcurge scările până la apartament.":"Verifică accesul și depozitarea."),
 zone:"Pentru "+esc(f.micro||f.zone||"Cluj-Napoca")+", verifică traseul pe jos către stație și magazine la orele folosite zilnic. "+(!f.micro?"Cartierul singur nu permite calcularea distanțelor.":"Timpii de deplasare trebuie măsurați din adresa exactă."),
 structural:"Anul și renovările nu confirmă rezistența clădirii. Dacă observi fisuri sau intervenții neclare, solicită opinia unui expert tehnic atestat."}
}


const structure={id:"structural",icon:"shield",name:"Siguranță structurală",visit:"Verifică pereții, subsolul, acoperișul și urmele de infiltrații.",ask:"Ce pereți au fost modificați? Există autorizații, recepție și expertiză tehnică?"};
function riskFlag(){return report.structural.codes.length>0||/\brs\s*(?:i{1,3}|[123])\b/.test(norm(f.expert))||!!(f.risk&&f.risk!=="Mențiune de clarificat în descriere"&&!/^(nu|fara|nici|absent)/.test(norm(f.risk)))}
function result(c){if(c===structure)return riskFlag()?"Risc semnalat":"De verificat";const r=calc(c);return r.score==null?"Date insuficiente":num(r.score)+"/10 · "+label(r.score)}
const fold=(title,body,cl="")=>'<details class="details '+cl+'"><summary>'+title+'<span class="ico chev">'+svg("chev")+'</span></summary><div class="details-body">'+body+'</div></details>';
function criterion(c,mode){
 const k=c.id,r=c===structure?null:calc(c),score=result(c),headline='<div class="detail-title"><span class="criterion-icon ico">'+svg(c.icon)+'</span><div><h3>'+c.name+'</h3>'+(r?'<small>Acoperire '+r.coverage+'% · pondere '+c.w+'%</small>':'')+'</div></div><strong class="compact">'+score+'</strong>';
 const rows=r?available(c).map(([name,w,n])=>'<div class="subrow"><span>'+name+' · '+w+'%</span>'+bar(n)+'<span>'+num(n)+'</span></div>').join(""):'<p>'+facts(k)+'</p>';
 const info=(r?'<p class="small">'+r.method+'</p>':'')+'<p><b>Indicatori relevanți</b><br>'+facts(k)+'</p><p><b>Interpretare și verificare</b><br>'+insights()[k]+' '+c.visit+'</p><p><b>Întreabă vânzătorul</b><br>'+c.ask+'</p>';
 if(mode==="advanced")return '<article><div class="row">'+headline+'</div>'+info+'</article>';
 if(mode==="bars")return fold('<div style="width:100%"><div class="row" style="justify-content:space-between">'+headline+'</div>'+(r?bar(r.score):"")+'</div>',rows);
 return fold(headline,(r?rows:"")+'<div class="notice">'+info+'</div>')
}
const P=()=>f.price?Number(f.price):null;
function financial(){
 const {e,low,high}=market(),p=P(),cap=p&&e?Math.min(p,e):null,target=cap?Math.round(.95*cap):null,tr=e?Math.round(e*(1-discount/100)):null;
 const m=[];
 if(p)m.push(metric("Preț cerut",euro(p),euro(p/f.area)+" / m² util"));
 if(!e)m.push(metric("Scenariu la indicele orașului",euro(report.valuation.scenario),euro(report.valuation.rate)+" / m² · "+report.valuation.period,true));
 if(e)m.push(metric("Reper central",euro(e),euro(e/f.area)+" / m² util",true));
 if(tr)m.push(metric(tr===target?"Tranzacție estimată și țintă de ofertă":"Tranzacție estimată",euro(tr),"Marjă simulată "+discount+"%"));
 if(target&&tr!==target)m.push(metric("Țintă de ofertă",euro(target),"95% din minimul dintre reper și preț"));
 $("#hero").className="unified-values count-"+m.length;$("#hero").innerHTML=m.join("");
 const pin=val=>high===low?50:Math.min(100,Math.max(0,100*(val-low)/(high-low)));
 const chart=e?'<div class="valuation-meter-track" role="img" aria-label="Reperul în intervalul celor '+refs.length+' comparabile"><div class="valuation-meter-core" style="left:'+pin(e)+'%"></div>'+(p&&p>=low&&p<=high&&p!==e?'<div class="valuation-meter-core" style="background:#b45309;left:'+pin(p)+'%"></div>':'')+'</div><div class="rangeval"><span>'+euro(low)+'</span><span>'+euro(high)+'</span></div><p class="small">Marcaj bleumarin · reper central'+(p&&p>=low&&p<=high&&p!==e?' &nbsp; <span style="color:#92400e">Marcaj portocaliu · preț cerut</span>':'')+'</p>':"";
 $("#marketinfo").innerHTML=(e?'<p class="notice">Intervalul ofertelor raportate la suprafața apartamentului</p>'+chart+(p?'<span class="chip '+(p>high||p<.9*e?'amber':'green')+'">'+(p>high?"Preț peste interval":p<low?"Preț sub interval":"Preț în interval")+'</span> ':'')+'<small>'+refs.length+' oferte declarate · interval descriptiv, fără calibrare statistică</small>'+(p&&p<.9*e?'<p class="callout">Prețul este cu peste 10% sub reper. Verifică motivul diferenței, actele și lucrările necesare.</p>':''):'<p class="notice">Reper istoric pentru Cluj-Napoca. Suprafața '+(f.inferred?'dedusă':'declarată')+' de '+esc(f.area)+' m² a fost înmulțită cu indicele din arhivă. Fără comparabile suficiente pentru o evaluare individuală sau o ofertă.</p>')+'<button class="btn text" data-tab="metoda">Cum a fost calculat?</button>';
 $("#deal").innerHTML=cap?'<div class="card full"><h2>Cât să oferi</h2><div class="amount-row">Țintă orientativă <strong>'+euro(target)+'</strong></div><div class="amount-row">Plafon orientativ <strong>'+euro(cap)+'</strong></div>'+(p>high?'<p>Prețul cerut depășește intervalul observat. O deschidere la 90% din plafon ar însemna '+euro(cap*.9)+'.</p>':'')+'<label class="field">Buget maxim (€)<input id="budget" type="number" min="1" value="'+esc(budget)+'"></label><label class="field">Mesaj de negociere editabil<textarea id="message"></textarea></label><button class="btn no-print" id="copy">Selectează mesajul pentru copiere</button></div>':"";
 if(cap){function message(){const v=Math.min(target,+budget>0?+budget:Infinity);$("#message").value="Bună ziua! Sunt interesat de apartamentul din "+(f.zone||"Cluj-Napoca")+". După vizionare și verificarea documentelor, aș dori să discutăm o ofertă de "+euro(v)+". Îmi puteți confirma ce este inclus în preț? Mulțumesc!"}message();$("#budget").oninput=x=>{saved[active].budget=budget=x.target.value;message()};$("#copy").onclick=()=>$("#message").select()}
 if(e)$("#scenario").textContent=euro(tr)+" · reducere simulată de "+discount+"%"+(discount>=10?" · necesită justificare la negociere":"")
}
function checkGroup(items,k){return '<div class="checklist">'+items.map((x,i)=>'<label><input type="checkbox" data-check="'+k+i+'" '+(checksDone[k+i]?'checked':'')+'><span>'+x+'</span></label>').join("")+'</div>'}
function summary(){
 const good=[],warn=[],act=[];
 if(f.layout==="Decomandat")good.push("Acces separat la camere, conform descrierii.");
 if(f.balcony==="Da")good.push("Balcon declarat.");
 if(f.parking==="Proprietate inclusă")good.push("Parcare declarată inclusă în preț.");
 if(f.lift==="Da")good.push("Lift declarat.");
 if(!good.length)good.push(esc(f.area)+" m² utili · "+esc(f.rooms)+" camere. Verifică distribuția pe releveu.");
 if(riskFlag())warn.push("Semnal structural declarat. Solicită documentația tehnică.");
 if(+f.total>0&&+f.level===+f.total)warn.push("Ultimul etaj. Verifică acoperișul.");
 if(f.level==="0")warn.push("Parter. Verifică umiditatea și intimitatea.");
 if(f.parking==="Abonament")warn.push("Parcare prin abonament, fără proprietate confirmată.");
 if(f.risk==="Mențiune de clarificat în descriere")warn.push("Verifică în descriere mențiunile despre starea clădirii.");if(!f.energy)warn.push("Lipsește clasa energetică.");
 if(!f.expert)warn.push("Expertiza tehnică nu a fost indicată.");
 if(!warn.length)warn.push("Informațiile declarate necesită confirmare prin documente.");
 act.push("Compară cei "+esc(f.area)+" m² cu releveul.",f.noise?"Testează zgomotul cu geamul deschis și închis.":"Vizitează zona la ore de vârf.",f.parking?"Clarifică dreptul asupra parcării.":"Solicită facturile pe 12 luni.");
 return [["pos","check","Caracteristici declarate",good],["risk","alert","De verificat",warn],["act","list","Următorii pași",act]].map(([cl,ic,h,items])=>'<article class="card summary-card '+cl+'"><div class="summary-title"><span class="ico">'+svg(ic)+'</span>'+h+'</div><ul>'+items.slice(0,3).map(x=>'<li>'+x+'</li>').join("")+'</ul></article>').join("")
}


function switchTab(id){tab=id;$$(".panel").forEach(x=>x.classList.toggle("active",x.id===id));$$(".tab").forEach(t=>{t.classList.toggle("active",t.dataset.tab===id);t.setAttribute("aria-selected",t.dataset.tab===id)})}
function render(){
 const all=[structure,...criteria],q=quality(),zone=criteria.at(-1);
 $("#report").innerHTML='<div class="property-head"><div><div class="eyebrow">Analiza apartamentului · '+esc(f.date)+'</div><h1 id="property-title">'+esc(f.rooms)+(Number(f.rooms)===1?" cameră":" camere")+' în '+esc(f.zone||"Cluj-Napoca")+'</h1><div class="prop-meta">'+["Cluj-Napoca",f.micro,f.area+" m² utili",f.level!=null&&f.level!==""?"Etaj "+f.level+(f.total?"/"+f.total:""):"",f.year?"Construit în "+f.year:""].filter(Boolean).map(x=>"<span>"+esc(x)+"</span>").join("")+'</div></div><div class="row"><button id="edit" class="btn">Reanalizează</button><button id="pdf" class="btn primary">'+svg("print")+" Export PDF</button></div></div>"+
 '<section class="price-estimate-card unified"><div class="price-estimate-top"><span class="eyebrow">Evaluare de piață</span><h2>Valoarea orientativă a proprietății</h2></div><div id="hero"></div><div id="marketinfo"></div></section><section class="overview"><div class="section-title"><h2>Pe scurt</h2></div><div class="three">'+summary()+'</div></section>'+
 '<nav class="tabs" id="tabs" aria-label="Secțiunile raportului">'+tabInfo.map(([id,n,ic])=>'<button class="tab" data-tab="'+id+'">'+svg(ic)+n+'</button>').join("")+'</nav>'+
 '<section class="panel" id="price">'+pricePanel()+'</section>'+
 '<section class="panel" id="home"><div class="card"><h2>Calitatea locuinței</h2><p>'+ (q.score==null?"Acoperire insuficientă pentru nota locuinței.":num(q.score)+"/10")+' Criteriile cu note acoperă '+q.coverage+'% din ponderi. Pragul este 70%.</p><p>Notele parțiale folosesc datele declarate. Celelalte criterii includ observații și întrebări pentru vizionare.</p></div>'+criteria.slice(0,-1).map(c=>criterion(c)).join("")+'</section>'+
 '<section class="panel" id="zone"><div class="card"><h2>'+esc(f.zone?f.zone+" · Cluj-Napoca":"Cluj-Napoca")+'</h2><p>'+insights().zone+'</p></div>'+criterion(zone)+'<div class="card full"><h2>Verifică zona la vizionare</h2>'+checkGroup(zoneChecks,"zone")+'</div></section>'+
 '<section class="panel" id="risks"><div class="card"><h2>Siguranță structurală</h2><span class="chip '+(riskFlag()?"red":"amber")+'">'+result(structure)+'</span><p>'+facts("structural")+'</p><p>'+insights().structural+' '+structure.ask+'</p></div><div class="card full"><h2>Documente de verificat</h2><p>Bifează verificările efectuate personal. Bifarea nu validează documentele.</p>'+checkGroup(docItems.map(([n,d])=>'<b>'+n+'</b><br>'+d),"doc")+'</div><div class="card full"><h2>La vizionare</h2>'+checkGroup(checks,"view")+'</div></section>'+
 '<section class="panel" id="metoda"><div class="card"><h2>Metodologie și limite</h2><h3>Datele proprietății</h3><p>'+esc(f.source||"Introducere de către utilizator")+' · '+esc(f.date)+' · Date declarate, fără verificare independentă. Câmpurile goale rămân necunoscute. Identificarea combină reguli locale și, dacă este configurată, extragere asistată de AI. Verifică informațiile înainte de a le folosi.</p><hr class="divider"><h3>Preț</h3><p>Prețul cerut pe m² se calculează folosind suprafața utilă. Se caută oferte distincte din aceeași subzonă, cu același număr de camere și perioadă de construcție, suprafață ±15% și cel mult 180 de zile. Reperul necesită minimum cinci oferte și reprezintă mediana prețurilor pe m² înmulțită cu suprafața analizată. Intervalul este minimul și maximul eșantionului, fără calibrare statistică. Nu se aplică ajustări pentru stare, TVA sau parcare.</p><p>Dacă lipsesc oferte suficiente, scenariul municipal folosește indicele istoric de prețuri cerute din arhiva aplicației. Nu este o estimare actualizată pentru apartament. Nu se formulează o recomandare de negociere pe baza sa.</p><p>Marja se aplică doar reperului din oferte. Ținta reprezintă 95% din minimul dintre reper și prețul cerut.</p><hr class="divider"><h3>Scoruri</h3><p>Grila internă preia subscoruri din modelele specializate pentru compartimentare, termic și acustic. Aceste modele pot utiliza ipoteze despre caracteristici neobservate și corecții. Nota este media ponderată a subcriteriilor cunoscute. Pentru semnale calitative se folosesc pragurile interne 7 (favorabil) și 5 (compromis declarat), cu corecții pentru defecte. Aceste convenții nu au validare statistică.</p><p>Prag de acoperire 60% pe criteriu, 70% pentru locuință. Pentru zonă se afișează separat reperul grilei de cartiere chiar dacă nu avem detalii de microzonă. Siguranța structurală se verifică separat, fără notă.</p>'+criteria.map(c=>'<div class="amount-row">'+c.name+'<b>'+c.w+'%</b></div>').join("")+'</div></section>'+
 fold("Analiza comparativă",all.map(c=>criterion(c,"bars")).join(""),"fold")+fold("Analiza avansată",'<div class="legacy-grid">'+all.map(c=>criterion(c,"advanced")).join("")+'</div>',"fold");
 switchTab(tab);financial();
 $("#edit").onclick=()=>{startForm(saved[active])};
 $("#pdf").onclick=()=>{const closed=$$("#report details:not([open])");closed.forEach(d=>d.open=true);window.addEventListener("afterprint",()=>closed.forEach(d=>d.open=false),{once:true});window.print()};
 if($("#discount"))$("#discount").oninput=event=>{const message=$("#message")?.value;saved[active].discount=discount=+event.target.value;financial();if(message!=null)$("#message").value=message}
}
function compare(){
 page("compare");$("#compare").innerHTML='<h1>Compară apartamente</h1><p class="notice">Poți păstra până la trei rapoarte în această pagină. Salvează PDF-urile înainte de reîncărcare.</p><div class="compare-grid">'+saved.map(({f:x},i)=>'<div class="card"><h2>'+esc(x.zone||'Cluj-Napoca')+'</h2><p>'+esc(x.area)+' m² · '+esc(x.rooms)+' camere</p><div class="compare-value">'+(x.price?euro(+x.price):"Preț necunoscut")+'</div><p>'+(x.price?euro(x.price/x.area)+" / m²":"")+'</p><div class="row full"><button class="btn" data-open="'+i+'">Deschide</button><button class="btn" data-remove="'+i+'">Elimină</button></div></div>').join("")+'</div>'+(saved.length<3?'<button class="btn primary full" data-page="form">Adaugă apartament</button>':'')+(saved.length>=2?'<div class="card full tablewrap"><table><thead><tr><th>Caracteristică</th>'+saved.map(x=>'<th>'+esc(x.f.zone)+'</th>').join("")+'</tr></thead><tbody>'+[...criteria,{id:'quality',name:'Calitatea locuinței'}].map(c=>'<tr><td>'+c.name+'</td>'+saved.map(x=>{const n=(c.id==='quality'?x.quality:x.scores[c.id]).score;return '<td>'+(n==null?'—':num(n)+'/10')+'</td>'}).join('')+'</tr>').join('')+Object.keys(fields).filter(k=>saved.some(x=>x.f[k])).map(k=>'<tr><td>'+fields[k][0]+'</td>'+saved.map(x=>'<td>'+esc(x.f[k]||"—")+'</td>').join("")+'</tr>').join("")+'</tbody></table></div>':'<p class="notice">Generează cel puțin două rapoarte pentru comparația detaliată.</p>')
}
document.addEventListener("click",event=>{
 const b=event.target.closest("button");if(!b)return;const d=b.dataset;if(d.page==="form"){active=-1;startForm()}
 if(d.tab){switchTab(d.tab);$("#tabs").scrollIntoView()}
 if(d.page==="compare")compare();
 if(d.page==="report"&&saved.length)openReport(active<0?saved.length-1:active);
 if(d.open!=null)openReport(+d.open);
 if(d.remove!=null&&confirm("Elimini acest raport și verificările sale?")){saved.splice(+d.remove,1);active=-1;$("#report").innerHTML="";$('[data-page="report"]').disabled=!saved.length;$('[data-page="report"]').hidden=!saved.length;refresh();compare()}
});
document.addEventListener("change",e=>{if(e.target.dataset.check)checksDone[e.target.dataset.check]=e.target.checked});
let f={},saved=[],report,active=-1,tab="price",refs=[],discount=5,budget="",checksDone={},busy=false;

const calc=c=>report.scores[c.id],quality=()=>report.quality,market=()=>report.valuation;
const available=c=>c.subs.map(([name,w],i)=>[name,w,calc(c).nums[i]]);
function refresh(){$("#saved").textContent="Compară"+(saved.length?" ("+saved.length+")":"")}
function openReport(i){
 active=i;report=saved[i];f=report.f;refs=report.valuation.used;checksDone=report.checks;discount=report.discount;budget=report.budget;tab="price";
 render();page("report");$('[data-page="report"]').hidden=false;refresh()
}
function pricePanel(){
 const v=market(),p=P();
 return '<div class="card"><h2>Prețul pe metru pătrat</h2><p>'+(p?euro(p)+" pentru "+esc(f.area)+" m² · "+euro(p/f.area)+" / m² util.":"Prețul cerut lipsește sau este ambiguu.")+'</p>'+
 (v.e?'<div class="tablewrap"><table><thead><tr><th>Sursă</th><th>Publicat</th><th>m²</th><th>Preț</th><th>Echivalent</th></tr></thead><tbody>'+refs.map(x=>'<tr><td>'+esc(x.source)+'</td><td>'+esc(x.date)+'</td><td>'+x.area+'</td><td>'+euro(x.price)+'</td><td>'+euro(x.price/x.area*f.area)+'</td></tr>').join("")+'</tbody></table></div><h3>Scenariu de negociere</h3><label id="scenario" for="discount"></label><input id="discount" type="range" min="0" max="15" value="'+discount+'">':'<div class="callout neutral"><b>'+esc(v.source)+' · '+esc(v.period)+'</b><p>Prețuri cerute, medie municipală din arhivă. Valoarea nu reflectă separat etajul, renovarea sau microzona.</p><p>'+esc(f.area)+' m² × '+euro(v.rate)+' / m² = '+euro(v.scenario)+'</p></div>')+
 '<p class="notice">'+(f.vat?esc(f.vat):"Clarifică TVA, comisionul, parcarea și mobilierul inclus în preț.")+'</p></div><div id="deal"></div>'
}
const link=$("#listingUrl"),description=$("#listing"),panel=$("#descriptionPanel"),toggle=$("#textMode"),notice=$("#importNotice"),error=$("#error"),submit=$("#submit");
$("#pin").innerHTML=svg("zone");
function setText(open,message=""){
 panel.hidden=!open;
 toggle.setAttribute("aria-expanded",String(open));
 toggle.textContent=open?"Revino la analiza din link":"Lipește direct descrierea";
 submit.textContent=open?"Analizează descrierea":"Analizează apartamentul";
 notice.textContent=message;
 error.textContent="";
}
function startForm(entry){
 page("form");
 link.value=entry?.link||(entry?.mode==="url"?entry.input:"");
 description.value=entry?.mode==="text"?entry.input:"";
 setText(entry?.mode==="text");
 (panel.hidden?link:description).focus();
}
toggle.onclick=()=>{setText(panel.hidden);(panel.hidden?link:description).focus()};
link.oninput=()=>{error.textContent="";notice.textContent="";if(!description.value.trim())setText(false)};
description.oninput=()=>{error.textContent=""};
$("#analyze").onsubmit=async ev=>{
 ev.preventDefault();if(busy)return;
 const url=panel.hidden,input=(url?link:description).value.trim();
 if(active<0&&saved.length>=3){error.textContent="Ai deja trei rapoarte. Elimină unul din Compară.";return}
 if(url){
  if(!input){error.textContent="Adaugă linkul anunțului sau alege descrierea.";link.focus();return}
  try{const u=new URL(input);if(u.protocol!=="https:"||!u.hostname||u.username||u.password)throw Error()}
  catch{setText(true,"Verifică linkul HTTPS sau lipește descrierea mai jos.");description.focus();return}
 }else if(input.length<15||/^https?:\/\/\S+$/i.test(input)){error.textContent="Lipește descrierea completă a apartamentului.";description.focus();return}
 busy=true;error.textContent="";const index=active;
 const controls=$$("button:not(:disabled),#listing,#listingUrl");
 controls.forEach(x=>x.disabled=true);
 submit.textContent=url?"Citim anunțul…":"Analizăm descrierea…";
 try{
 const res=await fetch("/api/analyze",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(url?{url:input}:{description:input}),signal:AbortSignal.timeout(42000)});
 const data=await res.json();
 if(!res.ok){
  if(url&&res.status!==429)setText(true,data.paste?data.error:"Nu am putut prelua anunțul. Lipește mai jos descrierea și prețul.");
  else error.textContent=data.error||"Reîncearcă analiza.";
  return
 }
 const i=index<0?saved.length:index;
 saved[i]={...data,mode:url?"url":"text",input,link:link.value.trim(),discount:5,budget:"",checks:{}};
 link.value="";description.value="";setText(false);openReport(i)
 }catch{
 if(url)setText(true,"Nu am putut citi linkul. Lipește descrierea mai jos și verifică conexiunea.");
 else error.textContent="Analiza nu a putut fi finalizată. Verifică conexiunea și încearcă din nou."
 }finally{
 busy=false;controls.forEach(x=>x.disabled=false);
 submit.textContent=panel.hidden?"Analizează apartamentul":"Analizează descrierea";
 if(!panel.hidden&&url)description.focus()
 }
}
function modal(title,text){$("#content").innerHTML="<h2>"+title+"</h2>"+text;$("#dialog").showModal()}
$("#close").onclick=()=>$("#dialog").close();
$("#help").onclick=()=>modal("Cum funcționează?",'<p>1. Copiază descrierea sau introdu un link de pe un portal autorizat.</p><p>2. Verifică datele extrase și scorurile susținute de anunț. Când nu există suficiente comparabile, vezi doar un calcul pe baza indicelui istoric.</p><p>3. Pregătește vizionarea, compară până la trei rapoarte sau salvează rezultatul în PDF.</p>');
$("#privacy").onclick=()=>modal("Despre date",'<p>La analiză, datele sunt trimise serverului Verific Imobil. Dacă extragerea AI este activată, descrierea poate fi procesată de OpenAI. Folosește doar informații pe care ai dreptul să le transmiți. Elimină datele de contact.</p><p>Rapoartele rămân în memoria filei până la închidere, reîncărcare sau ștergere. Furnizorii de infrastructură pot păstra jurnale tehnice. Fișierele PDF sunt gestionate de tine.</p>');
$("#erase").onclick=()=>{if(confirm("Ștergi toate rapoartele și textul din această filă?")){link.value=description.value="";location.reload()}}
})();