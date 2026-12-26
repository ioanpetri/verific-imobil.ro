// Presentation-only formatting. Stored reports and scoring data are never modified.
export function customerCriteria(criteria){
 if(!criteria||typeof criteria!=='object')return criteria;
 return Object.fromEntries(Object.entries(criteria).map(([key,item])=>{
  if(!item||typeof item!=='object')return [key,item];
  let basis=item.basis,reason=item.reason;
  if(typeof basis==='string'){
   basis=basis.replace(/^Algoritmul utilizatorului v\d+(?:\.\d+)+:\s*/i,'Indicatori evaluați: ').replace(/\bIC\s+(\d+(?:\.\d+)?)/,'Încredere estimată: $1');
   // Convert technical JSON notation to a readable list; retain each original value and interval.
   basis=basis.replace(/Evaluare determinista pe baza anuntului\. Subscoruri:\s*(\{[^}]*\})\./i,(all,json)=>{
    try{const fields=JSON.parse(json);return 'Evaluare orientativă pe baza anunțului. Subscoruri: '+Object.entries(fields).map(([label,value])=>`${label.replaceAll('_',' ')}: ${value==null?'nedeterminat':String(value)}`).join('; ')+'.';}catch{return all;}
   });
  }
  if(typeof reason==='string')reason=reason.replace(/^Screening structural /,'Evaluare structurală ').replace(/; clasa interna /,'; categorie orientativă ').replace(/Nu reprezinta expertiza tehnica\./,'Nu reprezintă o expertiză tehnică.');
  return [key,{...item,basis,reason}];
 }));
}
export function customerError(status){
 if(status===400)return 'Linkul nu este acceptat. Verifică adresa sau lipește descrierea anunțului.';
 if(status===422)return 'Nu am putut prelua suficiente informații. Adaugă descrierea anunțului (minimum 30 de caractere).';
 if(status===429)return 'Sunt prea multe solicitări în acest moment. Te rugăm să reîncerci mai târziu.';
 if(status===413)return 'Descrierea este prea lungă. Redu textul și încearcă din nou.';
 return 'Analiza nu este disponibilă momentan. Te rugăm să reîncerci mai târziu.';
}
