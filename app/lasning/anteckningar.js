/* En anteckning per bestämmelse och källutgåva. Frågedatumet är
   en uppgift om läsningen, inte en egen lydelse för varje dag. */
window.irkNoteStore=function(options){
 'use strict';
 const {asDoc,DOC,earlier}=options;
 const storage='rl.notes.v2',legacy='rl.notes',app='rattsaktslasare';
 const plain=o=>o&&typeof o==='object'&&!Array.isArray(o);
 const invalid=()=>{throw Error('Ogiltig säkerhetskopia. Inga anteckningar ändrades.')};
 const validDay=s=>/^\d{4}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
 const key=n=>n.id+'|'+n.edition;
 function context(id,version,day){
   const doc=asDoc(id),m=DOC[doc]||{};
   let v='',edition;
   if(/-s\d+$/.test(id))edition='eut:'+(m.celex||doc);
   else if(doc==='crr'){
     v=version||'';
     edition=v?'crr:'+v:'unknown'
   }else if(doc==='gdod')edition=earlier(day)?'gl:2016/07':'gl:2026/05';
   else edition='source:'+(m.cons||m.version||m.celex||doc);
   return {id,v,day:day||'',edition}
 }
 function decode(input){
   if(!plain(input))invalid();
   const wrapped=Object.hasOwn(input,'notes');
   const format=wrapped?(input.version??1):1;
   if(wrapped&&((input.app!==undefined&&input.app!==app)||![1,2].includes(format)))invalid();
   const data=wrapped?input.notes:input;
   if(format===2?!Array.isArray(data):!plain(data))invalid();
   const entries=format===2?data:Object.entries(data).map(([id,n])=>({...n,id}));
   const out={};
   for(const item of entries){
     if(!plain(item))invalid();
     const {id,t,ts,day='',v=''}=item;
     if(typeof id!=='string'||!asDoc(id)||!/^[\w.-]{1,159}$/.test(id)||
        typeof t!=='string'||!t.trim()||typeof ts!=='string'||!Number.isFinite(Date.parse(ts))||
        typeof day!=='string'||day&&!validDay(day)||typeof v!=='string'||v&&!/^\d{8}$/.test(v))invalid();
     const n={...context(id,v,day),t,ts};
     if(format===1){
       // Ett gammalt frågedatum räcker inte för att avgöra vilken CRR-ruta som användes.
       if(asDoc(id)==='gdod'&&!Object.hasOwn(item,'day'))n.edition='unknown'
     }else{
       const ed=item.edition;
       if(typeof ed!=='string'||!ed.length||ed.length>1000||/[\x00-\x1f]/.test(ed))invalid();
       if(ed!==n.edition&&!(ed==='unknown'&&!v)&&
          !(ed.startsWith('source:')&&n.edition.startsWith('source:'))&&
          !(ed.startsWith('eut:')&&n.edition.startsWith('eut:')))invalid();
       if(n.v!==v)invalid();
       n.edition=ed
     }
     if(Object.hasOwn(out,key(n)))invalid();
     out[key(n)]=n
   }
   return out
 }
 function pack(notes){return {app,version:2,saved:new Date().toISOString(),notes:Object.values(notes)}}
 function merge(local,incoming){
   const next={...local},conflicts=[];
   let added=0;
   for(const [k,n] of Object.entries(incoming)){
     const prev=local[k];
     if(!prev){next[k]=n;added++}
     else if(prev.t!==n.t||prev.day!==n.day)conflicts.push({key:k,local:prev,incoming:n})
   }
   return {next,added,conflicts}
 }
 let baseline,blocked='',raw=null;
 function load(){
   try{
     baseline=localStorage.getItem(storage);
     raw=baseline??localStorage.getItem(legacy);
     blocked='';
     if(raw===null)return {};
     return decode(JSON.parse(raw))
   }catch{
     blocked=raw===null?'Webbläsarens lagring är inte tillgänglig.':
       'Sparade anteckningar kunde inte läsas. Originalet ligger kvar. Hämta en kopia innan du går vidare.';
     return {}
   }
 }
 function save(notes){
   if(blocked)throw Error(blocked);
   const payload=pack(notes);
   decode(payload);
   const text=JSON.stringify(payload);
   try{
     if(localStorage.getItem(storage)!==baseline||baseline===null&&localStorage.getItem(legacy)!==raw)
       throw Error('changed');
     localStorage.setItem(storage,text);
     raw=baseline=text
   }catch(err){
     if(err.message==='changed')throw Error('En annan flik har ändrat anteckningarna. Kopiera din text och ladda om sidan.');
     throw Error('Ändringen sparades inte. Webbläsarens lagring kan vara full eller blockerad.')
   }
 }
 return {context,key,decode,pack,merge,load,save,storage,legacy,
   get blocked(){return blocked},get raw(){return raw}}
};
