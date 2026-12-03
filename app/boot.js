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
const running = Promise.all([get(corpusURL), get(themeURL)]).then(([html, theme]) => ({
  ...splitCorpus(html),
  theme,
}));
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
