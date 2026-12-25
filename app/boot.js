/* Daterade läsdata och fristående offlinefil. */
const locate = name => new URL(name, import.meta.url);
const version = locate(import.meta.url).searchParams.get("v");
const asset = name => {
  const url = locate(name);
  if (version) url.searchParams.set("v", version);
  return url;
};
const params = new URLSearchParams(location.search);
const bankratt = params.get("portal") === "bankratt";
// Bara ingångarna i portalens katalog har Bankrätts läsvy.
const portalActs = {
  crr: ["Tillsynsförordningen", "CRR"],
  dcrd: ["Kapitaltäckningsdirektivet", "CRD"],
  d529: ["Ändringar av interna metoder", "529/2014"],
  d439: ["Bedömning av IRK-metoden", "2022/439"],
  gdod: ["Definition av fallissemang", "EBA/GL/2016/07"],
  gpd: ["Skattning av PD och LGD", "EBA/GL/2017/16"],
  hval: ["Validering av riskklassificeringssystem", "EBA/REP/2023/29"],
  d930: ["Identifiering av ekonomisk nedgång", "2021/930"],
  d171: ["Väsentlighetströskel vid fallissemang", "2018/171"],
  gdt: ["Skattning av LGD vid ekonomisk nedgång", "EBA/GL/2019/03"],
  d598: ["Riskvikter vid specialutlåning", "2021/598"],
  d183: ["Beräkning av kreditriskjusteringar", "183/2014"],
  i100: ["Gemensamma beslut om modelltillstånd", "2016/100"],
  gcrm: ["Kreditriskreducering vid egna LGD-skattningar", "EBA/GL/2020/05"],
  ecb: ["Interna modeller", "ECB · juni 2026"]
};
if (bankratt) {
  // Portalen och läsaren ligger bredvid varandra på GitHub Pages.
  const font = document.createElement("link");
  font.rel = "stylesheet";
  font.href = locate("../../bankrattsportalen/manrope.css").href;
  document.head.append(font);
}
if (bankratt && Object.hasOwn(portalActs, location.hash.slice(1).split("-")[0])) {
  document.documentElement.toggleAttribute("data-bankratt", true);
  let dark = false;
  try { dark = localStorage.getItem("fmr:v1:theme") === "dark"; } catch {}
  document.documentElement.dataset.theme = dark ? "dark" : "light";
} else {
  let savedTheme = "ringen";
  try { savedTheme = localStorage.getItem("rl.theme") ?? savedTheme; } catch {}
  const requestedTheme = params.get("tema");
  const initialTheme = ["ringen","jul"].includes(requestedTheme) ? requestedTheme : savedTheme;
  if (initialTheme) document.documentElement.dataset.theme = initialTheme;
}
const themeURL = asset("temakartor.html");
// Försök en gång till om ett anrop avbryts under själva överföringen.
// En felaktig kontrollsumma eller källa ska fortfarande stoppa laddningen.
async function transfer(url,options){
  try{
    const r=await fetch(url,options);
    if(![502,503,504].includes(r.status))return r;
  }catch(error){
    if(!(error instanceof TypeError))throw error
  }
  return fetch(url,options)
}
const get = async url => {
  const response = await transfer(url);
  if (!response.ok) throw new Error(response.status + " " + url.pathname);
  return response.text();
};
/* Varje komponent är daterad och verifieras innan texten monteras. */
const manifestURL=asset('../data/2026-12-12/manifest.json');
const readBytes=async url=>{
 const r=await transfer(url);
 if(!r.ok)throw Error(r.status+' '+url.pathname);
 return new Uint8Array(await r.arrayBuffer())
};
const digest=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
async function checked(bytes,meta){
 if(meta.sha256!==await digest(bytes))throw Error('Fel kontrollsumma för '+(meta.key||meta.path));
 return bytes
}
async function englishPacks(manifest){
 const m=manifest.english,url=locate('../data/'+manifest.archive);
 const response=await transfer(url,{headers:{Range:'bytes='+m.start+'-'+(m.end-1)}});
 if(!response.ok)throw Error('Engelska språkpaket saknas');
 const bytes=new Uint8Array(await response.arrayBuffer());
 const block=response.status===206?bytes:bytes.slice(m.start,m.end);
 await checked(block,m);
 // Endast välformade språkdata läses in. Ingen gammal programkod monteras.
 const groups=[...new TextDecoder().decode(block).matchAll(/<script type="text\/plain" class="enpack" data-k="([\w-]+)">([A-Za-z\d+/=]+)<\/script>/g)];
 if(groups.map(g=>g[1]).join()!==m.keys.join())throw Error('Språkförteckningen stämmer inte');
 return groups.map(g=>g[0])
}
async function packages(){
 const manifest=JSON.parse(await get(manifestURL));
 if(manifest.format!==1)throw Error('Okänt paketformat');
 const local=p=>new URL(p,manifestURL);
 const pd={path:'../gpd-2026-12-12.json',sha256:'153c82903dbcd7902ff98be43d59a13a52d3accc64d0afb4a41616214ceb7ce9'};
 const ext=async m=>JSON.parse(new TextDecoder().decode(await checked(await readBytes(local(m.path)),m)));
 const unit=async m=>{
   const chunks=await Promise.all(m.files.map(f=>readBytes(local(f))));
   const bytes=new Uint8Array(m.bytes);
   let pos=0;for(const b of chunks){bytes.set(b,pos);pos+=b.length}
   if(pos!==bytes.length)throw Error('Ofullständig del '+m.key);
   await checked(bytes,m);
   const payload=new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')));
   return [m,m.type==='doc'||m.type==='toc'?await payload.text():await payload.json()]
 };
 const [units,theme,journal,research,dates,packs,gpd,extra,CRD27,pages,supplement]=await Promise.all([Promise.all(manifest.units.map(unit)),get(themeURL),ext(manifest.eut),ext(manifest.fordjupning),ext(manifest.datum),englishPacks(manifest),ext(pd),
   ext({path:'../kontroll-5.3-2026-12-12.json',sha256:'fe6fff9baf246877577394371b75bb0c6a5f300a7172b32e012a809ba1d9a299'}),
   ext({path:'../crd-2027-01-11.json?v=c82b9e28',sha256:'c82b9e28d61a55f1102ba3c4eadb33830d36726468aeb1e8cb91c0bb5485ecd6'}),
   ext({path:'../eba-sidor.json?v=5ba14545',sha256:'5ba1454512b3604b835884ace48719767797e0882b7ad0a6ce4163ef871804fd'}),
   irkSupplement()]);
 const layer=Uint8Array.from(atob(pages.body),c=>c.charCodeAt(0));
 const EBAPDF=await new Response(new Blob([layer]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
 const payload=Uint8Array.from(atob(extra.body),c=>c.charCodeAt(0));
 const CHECKED=await new Response(new Blob([payload]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
 // Båda språkversionerna kommer från EBA:s separata utgåva från april 2018.
 const slot=packs.findIndex(s=>s.includes('data-k="gpd"'));
 if(slot<0||gpd.document!=='EBA/GL/2017/16'||!gpd.sv||!gpd.en)throw Error('Ofullständigt språkpaket för PD/LGD');
 packs[slot]='<script type="text/plain" class="enpack" data-k="gpd">'+gpd.en+'</script>';
 const bytes=Uint8Array.from(atob(gpd.sv),c=>c.charCodeAt(0));
 const pdText=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
 const data={docs:'',toc:'',packs,theme,metadata:{CHECKED,CRD27,EBAPDF,RESEARCH:research,DATES:dates,BUILD:manifest.date}};
 for(const [m,value] of units){
  switch(m.type){
   case 'doc':data.docs+=m.key==='gpd'?pdText:value;break;
   case 'toc':data.toc+=value;break;
   case 'meta':if(m.key==='versions')data.metadata.VARS=value;else Object.assign(data.metadata,value);break;
   default:throw Error('Okänd komponent '+m.type)
  }
 }
 if(!data.docs.includes('id="doc-crr"')||!data.toc.includes('id="toc-crr"')||data.packs.length!==47||!data.metadata.VARS)throw Error('Ofullständiga läsdata');
 await addJournal(data,journal);
 for(const {meta,doc,toc,en} of supplement){
   data.metadata.META.push(meta);
   dates.info[meta.key]=meta.period;
   data.docs+=doc;
   data.toc+=toc;
   if(en)data.packs.push('<script type="text/plain" class="enpack" data-k="'+meta.key+'">'+en+'</script>');
 }
 return data
}

async function irkSupplement(){
 const meta={key:'IRK 2026-12-20',sha256:'1c8db5c316a6f8d3239528d1a2258be5f5b2c30e527d74c852343118ab424112'};
 const url=asset('../data/irk-2026-12-20/fulltext.gz');
 const bytes=await checked(await readBytes(url),meta);
 const docs=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
 if(docs.map(x=>x.meta.key).join()!=='d598,d183,i100,gcrm,ecb')throw Error('Ofullständigt IRK-paket');
 return docs;
}

function appendMarkup(node, markup) {
  const template = document.createElement("template");
  template.innerHTML = markup;
  // Import text-only language packs, but don't activate runnable scripts.
  for (const script of template.content.querySelectorAll("script")) {
    if (script.type !== "text/plain" || !script.classList.contains("enpack")) script.remove();
  }
  node.append(template.content);
}
async function addJournal(data,extra){
  const payload=Uint8Array.from(atob(extra.body),c=>c.charCodeAt(0));
  const {SV,EN}=await new Response(new Blob([payload]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
  const encode=async value=>{
    const bytes=new Uint8Array(await new Response(new Blob([JSON.stringify(value)]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
    let bin='';for(let i=0;i<bytes.length;i+=16000)bin+=String.fromCharCode(...bytes.slice(i,i+16000));return btoa(bin);
  };
  const full=SV['d171-title'],url=extra.sources.d171SV.url;
  const meta={key:'d171',short:'2018/171',tab:'RTS 2018/171',full,version:'EUT L 32, 6.2.2018. Tillämpas från 7.5.2018 enligt artikel 7.',alias:['171','2018/171'],celex:'32018R0171',unit:'Art.',card:'RTS 2018/171',lang:'sv'};
  data.metadata.META.splice(5,0,meta);
  const esc=t=>t.replace(/&/g,'&amp;').replace(/</g,'&lt;');
  for(const key of ['crr','dcrd','d529','d171']){
    const ids=Object.keys(SV).filter(id=>id.startsWith(key+'-s'));
    const src=extra.sources[key+'SV'];
    const notes=SV[key+'-ojnotes'];
    const tagged=ids.map(id=>SV[id].replace(/<a class="fnr" title="[^"]+" href="#([^"]+)">([^<]+)<\/a>/g,(_,ref,n)=>'<a class="fnr" href="#'+ref+'">'+n+'</a>')).join('');
    const foot=ids.map(id=>[...SV[id].matchAll(/href="#([^"]+-fn-oj[^"]+)">([^<]+)<\/a>/g)].map(([,ref,n])=>'<p id="'+ref+'">'+esc(notes[n]||n)+'</p>').join('')).join('');
    const intro='<h2 class="hd l1" id="'+key+'-pre">Skäl i grundakten</h2><p class="note">Ursprunglig text i <a href="'+src.url+'" target="_blank" rel="noopener">EUT · '+src.celex+'</a>. Hänvisningar kan avse äldre bestämmelser. <a href="'+extra.sources[key+'EN'].url+'" target="_blank" rel="noopener">English</a></p>';
    const toc='<li class="tg lv1"><a href="#'+key+'-pre"><b>Skäl i grundakten</b></a><ul>'+ids.map((id,i)=>'<li class="ta lv2"><a href="#'+id+'">Skäl '+(i+1)+'</a></li>').join('')+'</ul></li>';
    if(key==='d171'){
      const arts=Array.from({length:7},(_,i)=>'d171-'+(i+1));
      const extraDoc='<div class="doc" id="doc-d171" data-doc="d171" hidden><div class="dochead" id="d171-top"><b>'+esc(full)+'</b><p>'+meta.version+' <a target="_blank" rel="noopener" href="'+url+'">EUR-Lex</a></p></div>'+intro+SV['d171-intro']+tagged+SV['d171-enact']+arts.map(id=>SV[id]).join('')+SV['d171-end']+foot+'</div>';
      data.docs=data.docs.replace('<div class="doc" id="doc-gpd"',()=>extraDoc+'<div class="doc" id="doc-gpd"').replaceAll('href="#x32018R0171-top"','href="#d171-top"');
      data.toc+='<nav class="toc" id="toc-d171" data-doc="d171" hidden><ul>'+toc+arts.map((id,i)=>'<li class="ta lv1"><a href="#'+id+'"><b>Art. '+(i+1)+'</b> '+SV[id].match(/class="ast">([^<]+)/)[1]+'</a></li>').join('')+'</ul></nav>';
    }else{
      const head='<nav class="toc" id="toc-'+key+'" data-doc="'+key+'" hidden><ul>';
      if(!data.toc.includes(head))throw Error('Saknar innehåll '+key);
      data.toc=data.toc.replace(head,()=>head+toc);
      const start=data.docs.indexOf('id="doc-'+key+'"');
      const ix=data.docs.indexOf('</header>',start)+'</header>'.length;
      if(start<0||ix<9||ix<start)throw Error('Saknar ingress '+key);
      data.docs=data.docs.slice(0,ix)+intro+tagged+foot+data.docs.slice(ix)
    }
  }
  const dict=Object.fromEntries(Object.entries(EN).filter(([id])=>/-s\d+$|^d171-\d+$/.test(id)));
  data.packs.push('<script type="text/plain" class="enpack" data-k="journal">'+await encode(dict)+'</script>');
  return data;
}

const running=packages();
const downloader = document.getElementById("boffline");
function downloadOffline({docs, toc, packs, metadata, theme}, shell, themeCSS, readerCSS, art, js) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onerror = reject;
    fr.onload = () => {
      const file = shell
        .replace(/<link rel="stylesheet" href="app\/reader\.css(?:\?[^"]*)?">/, () => '<style>'+readerCSS+'</style>')
        .replace(/<link rel="stylesheet" href="app\/theme\.css(?:\?[^"]*)?">/, () => '<style>'+themeCSS.replace('url("ring.webp")','url("'+fr.result+'")')+'</style>')
        .replace('<div id="tocs"></div>', () => '<div id="tocs">'+toc+'</div>')
        .replace('</main>', () => theme + docs + '</main>')
        .replace(/<script type="module" src="app\/boot\.js(?:\?[^"]*)?"><\/script>/, () =>
          packs.join("\n") + '<script>window.__readerBootData=' +
          JSON.stringify(metadata).replace(/</g,"\\u003c") + ';<\/script>\n<script>' + js + '<\/script>');
      if (!file.includes('id="toc-crr"') || !file.includes('id="doc-crr"') || !file.includes('window.__readerBootData=')){
        reject(new Error("Kunde inte bygga offlinefilen"));return;
      }
      const url = URL.createObjectURL(new Blob([file], {type:"text/html;charset=utf-8"}));
      const link = Object.assign(document.createElement("a"), {href:url, download:"CRR-RTS-lasare-offline.html"});
      document.body.append(link);link.click();link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      resolve();
    };
    fr.readAsDataURL(art);
  });
}
// Illustration och typsnitt hämtas först när de används eller en offlinefil byggs.
async function offlinePart([, css, script]) {
  const url = locate('../' + (css || script));
  let part = await get(url);
  if (!css?.startsWith('app/jul/')) return part;
  const assets = [...part.matchAll(/url\("([\w.-]+\.(?:webp|woff))"\)/g)];
  const embedded = await Promise.all(assets.map(async ([, name]) => {
    const response = await transfer(new URL(name, url));
    if (!response.ok) throw new Error('Resurs saknas i jultemat: ' + name);
    const blob = await response.blob();
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(reader.error);
      reader.onload = () => resolve(reader.result);
      reader.readAsDataURL(blob);
    });
  }));
  assets.forEach(([tag], i) => { part = part.replace(tag, () => 'url("' + embedded[i] + '")'); });
  return part;
}
downloader.addEventListener("click", async () => {
  downloader.disabled = true;
  try {
    const [data, shell, themeCSS, readerCSS, art, js] = await Promise.all([
      running,get(asset("../index.html")),get(asset("theme.css")),get(asset("reader.css")),
      transfer(locate("ring.webp")).then(r=>{if(!r.ok)throw new Error("Illustrationen saknas");return r.blob()}),get(asset("reader.js"))
    ]);
    // Läs samma moduler som i webbversionen.
    const moduleTags = [...shell.matchAll(/<link rel="stylesheet" href="(app\/(?:larobok|rattsfragor|lasning|jul)\/[\w.-]+\.css[^"]*)">|<script defer src="(app\/(?:larobok|rattsfragor|lasning|jul)\/[\w.-]+\.js[^"]*)"><\/script>/g)];
    const parts = await Promise.all(moduleTags.map(offlinePart));
    let offlineShell = shell;
    moduleTags.forEach(([tag,css],i)=>{
      offlineShell = offlineShell.replace(tag,()=>css?'<style>'+parts[i]+'</style>':'<script>'+parts[i]+'<\/script>');
    });
    // Originalet är stort. Ta med sidlayouten i offlinefilen utan att belasta webbstarten.
    const path='data/irk-2026-12-20/ssm.supervisory_guide_egim_202606.en.pdf';
    const hash='e2df64d9ceac698131e9c77f8914217b2b6853bb73c8a9f60695ae0a5fc5a3b5';
    const pdf=await checked(await readBytes(locate('../'+path)),{path,sha256:hash});
    const pdfURL=await new Promise((resolve,reject)=>{
      const reader=new FileReader();
      reader.onload=()=>resolve(reader.result);
      reader.onerror=()=>reject(reader.error);
      reader.readAsDataURL(new Blob([pdf],{type:'application/pdf'}));
    });
    // Utdragen ur externa akter ligger i egna filer och bäddas in här.
    const external={};
    await Promise.all(Object.keys(window.irkExternal.acts).map(async code=>{
      const bytes=new Uint8Array(await readBytes(locate('../data/externa/'+code+'.json.gz')));
      let text='';for(let i=0;i<bytes.length;i+=32768)text+=String.fromCharCode(...bytes.subarray(i,i+32768));
      external[code]=btoa(text)
    }));
    offlineShell=offlineShell.replace('</head>',()=>'<script>window.irkExternalPacks='+JSON.stringify(external)+'<\/script></head>');
    const docs=data.docs.replace('href="'+path+'" download',()=> 'href="'+pdfURL+'" download="ECB-guide-2026.pdf"');
    await downloadOffline({...data,docs}, offlineShell, themeCSS, readerCSS, art, js);
  } catch (error) {
    console.error(error);
    const msg = document.getElementById("toast");
    msg.textContent = "Offlinefilen kunde inte hämtas. Ladda om sidan och försök igen.";
    msg.hidden=false;setTimeout(()=>msg.hidden=true,4000);
  } finally {downloader.disabled = false}
});
try {
  const { docs, toc, packs, metadata, theme } = await running;
  // Avbruten hämtning av ett defer-skript får inte leda till en halvstartad
  // läsare. Läs in saknade moduler i beroendeordning en gång.
  for (const [path, ready] of [
    ["lasning/ecb-styrning",()=>Array.isArray(window.irkCreditA)],
    ["lasning/ecb-andringar",()=>Array.isArray(window.irkCreditB)],
    ["lasning/ecb-pd",()=>Array.isArray(window.irkCreditC)],
    ["lasning/ecb-lgd",()=>Array.isArray(window.irkCreditD)],
    ["lasning/ecb-principer-a",()=>!!window.irkPrinciplesA],
    ["lasning/ecb-principer-b",()=>!!window.irkPrinciplesB],
    ["lasning/ecb-granskning",()=>!!window.irkReview],
    ["lasning/ecb-matris",()=>!!window.irkMatrix],
    ["lasning/ecb",()=>typeof window.irkEcbMap==="function"],
    ["lasning/externa",()=>!!window.irkExternal],
    ["lasning/lydelser",()=>!!window.irkLydelser],
    ["lasning/granskade-hanvisningar",()=>!!window.irkReviewedReferences],
    ["lasning/hanvisningar",()=>typeof window.irkReferences==="function"],
    ["lasning/anteckningar",()=>typeof window.irkNoteStore==="function"],
    ["lasning/verktyg",()=>typeof window.irkReading==="function"],
    ["larobok/bok",()=>typeof window.irkBook?.sections==="function"],
    ["larobok/modell",()=>window.irkBook.sections().length>0],
    ["rattsfragor/guide",()=>typeof window.irkGuides?.mount==="function"]
  ]) {
    if (!ready()) {
      await import(asset(path + ".js").href);
      if (!ready()) throw Error("Saknar " + path);
    }
  }
  appendMarkup(document.getElementById("content"), theme + docs);
  appendMarkup(document.getElementById("tocs"), toc);
  appendMarkup(document.getElementById("enstage"), packs.join("\n"));
  window.__readerBootData = {...metadata, portalActs};
  await import(asset("reader.js").href);
  downloader.hidden = false;
} catch (error) {
  console.error(error);
  const status = document.getElementById("loading");
  if (status) {
    status.textContent = location.protocol === "file:"
      ? "Öppna webbversionen för att ladda ned en fristående offlinefil."
      : "Rättsakterna kunde inte laddas. Ladda om sidan och försök igen.";
  }
}
