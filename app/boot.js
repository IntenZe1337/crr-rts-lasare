/*
 * The original public release is pinned in data/ as an immutable text snapshot.
 * Only legal markup and JSON are imported from it, never its executable script.
 */
const locate = name => new URL(name, import.meta.url);
const version = locate(import.meta.url).searchParams.get("v");
const asset = name => {
  const url = locate(name);
  if (version) url.searchParams.set("v", version);
  return url;
};
let savedTheme = "ringen";
try { savedTheme = localStorage.getItem("rl.theme") ?? savedTheme; } catch {}
const initialTheme = new URLSearchParams(location.search).get("tema") === "ringen" ? "ringen" : savedTheme;
if (initialTheme) document.documentElement.dataset.theme = initialTheme;
const corpusURL = locate("../data/kalltexter-2026-12-03.txt");
const themeURL = asset("temakartor.html");
const get = async url => {
  const response = await fetch(url);
  if (!response.ok) throw new Error(response.status + " " + url.pathname);
  return response.text();
};
const between = (html, before, after, offset = 0) => {
  const begin = html.indexOf(before, offset);
  const end = html.indexOf(after, begin + before.length);
  if (begin < 0 || end < 0) throw new Error("Rättskällepaketet har oväntat format");
  return html.slice(begin + before.length, end);
};
function splitCorpus(html) {
  const firstDoc = '<div class="doc" id="doc-crr"';
  const docs = firstDoc + between(html, firstDoc, "</main>");
  const toc = between(html, '<div id="tocs">', '</div>\n    <div id="results"');
  const packs = html.match(/<script type="text\/plain" class="enpack" data-k="[\w-]+">[A-Za-z\d+/=]+<\/script>/g) ?? [];
  if (!docs.includes('id="doc-d529"') || !toc.includes('id="toc-crr"') || packs.length < 1) {
    throw new Error("Rättskällepaketets dokument eller språkdata saknas");
  }
  const metadataOffset = html.lastIndexOf("\nconst META=");
  if (metadataOffset < 0) throw new Error("Rättskällepaketets metadata saknas");
  const metadata = Object.fromEntries(["META", "EXTM", "CRRV", "VARS"].map(key => {
    const value = between(html, "\nconst "+key+"=", ";\n", metadataOffset);
    return [key, JSON.parse(value)];
  }));
  return { docs, toc, packs, metadata };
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

const running = Promise.all([get(corpusURL),get(themeURL),get(locate('../data/eut-2026-12-12.json')),get(locate('../data/fordjupning-2026-12-12.json'))])
  .then(([html,theme,journal,research])=>{
    const data=splitCorpus(html);
    data.metadata.RESEARCH=JSON.parse(research);
    return addJournal({...data,theme},JSON.parse(journal))
  });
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
downloader.addEventListener("click", async () => {
  downloader.disabled = true;
  try {
    const [data, shell, themeCSS, readerCSS, art, js] = await Promise.all([
      running,get(asset("../index.html")),get(asset("theme.css")),get(asset("reader.css")),
      fetch(locate("ring.webp")).then(r=>{if(!r.ok)throw new Error("Illustrationen saknas");return r.blob()}),get(asset("reader.js"))
    ]);
    await downloadOffline(data, shell, themeCSS, readerCSS, art, js);
  } catch (error) {
    console.error(error);
    const msg = document.getElementById("toast");
    msg.textContent = "Offlinefilen kunde inte hämtas. Ladda om sidan och försök igen.";
    msg.hidden=false;setTimeout(()=>msg.hidden=true,4000);
  } finally {downloader.disabled = false}
});
try {
  const { docs, toc, packs, metadata, theme } = await running;
  appendMarkup(document.getElementById("content"), theme + docs);
  appendMarkup(document.getElementById("tocs"), toc);
  appendMarkup(document.getElementById("enstage"), packs.join("\n"));
  window.__readerBootData = metadata;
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
