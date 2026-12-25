"""Hämta utdrag ur EU-akter som IRK-läsaren hänvisar till men inte innehåller.

    python3 tools/externa.py behov.json --cache /tmp/eu

behov.json anger {CELEX: [nycklar]} och tas fram av tests/hanvisningslankar.py
--behov. Texten hämtas ord för ord från EU:s publikationsbyrå (CELLAR) på
svenska och engelska. Mål som inte kan återfinnas i källan skrivs ut och länkas
inte. Resultatet är data/externa/<CELEX>.json.gz och app/lasning/externa.js.
"""
import argparse, concurrent.futures, gzip, json, pathlib, re, urllib.request
from lxml import etree, html
import externa_pdf

ROOT=pathlib.Path(__file__).resolve().parents[1]
BASE='https://publications.europa.eu/resource/celex/'
# Vilken utgåva av akten som visas. Den är densamma som i läsarens förhandsvisning av
# citerade akter. Övriga akter visas i den publicerade lydelsen. Jämförelsetabellerna
# i CRR och CRD avser direktiven före upphävandet 2014.
SOURCE={
 '31962R0031':'01962R0031-20260101','31999D0468':'01999D0468-20060723',
 '31978L0660':'01978L0660-20130701','31982L0891':'01982L0891-20140702',
 '31983L0349':'01983L0349-20090716','31985L0611':'01985L0611-20080320',
 '31986L0635':'01986L0635-20060905','31990R3037':'01990R3037-20080101',
 '31994L0019':'01994L0019-20090316','31998L0026':'01998L0026-20240408',
 '32000L0012':'02000L0012-20060329','32001L0024':'02001L0024-20140702',
 '32001L0034':'02001L0034-20070120','32002L0065':'02002L0065-20180113',
 '32002L0087':'02002L0087-20240109','32002L0092':'02002L0092-20160223',
 '32002R1606':'02002R1606-20080410','32003L0041':'02003L0041-20130620',
 '32003R1745':'02003R1745-20161214','32004L0039':'02004L0039-20110104',
 '32004L0109':'02004L0109-20240109','32004R0139':'02004R0139-20040218',
 '32004R0883':'02004R0883-20190731','32006L0043':'02006L0043-20260318',
 '32006L0048':'02006L0048-20130701','32006L0049':'02006L0049-20110104',
 '32006L0070':'02006L0070-20060824','32006R1893':'02006R1893-20250101',
 '32007L0064':'02007L0064-20091207','32007R0834':'02007R0834-20130701',
 '32008L0048':'02008L0048-20231230','32009L0065':'02009L0065-20260416',
 '32009L0138':'02009L0138-20250117','32009R0987':'02009R0987-20180101',
 '32009R1060':'02009R1060-20250117','32010R1092':'02010R1092-20251110',
 '32010R1093':'02010R1093-20251231','32010R1094':'02010R1094-20251110',
 '32010R1095':'02010R1095-20251110','32011L0061':'02011L0061-20260416',
 '32012R0236':'02012R0236-20240116','32012R0648':'02012R0648-20250117',
 '32013L0034':'02013L0034-20260318','32014L0049':'02014L0049-20140702',
 '32014L0059':'02014L0059-20260511','32014L0065':'02014L0065-20260606',
 '32014R0600':'02014R0600-20251123','32014R0806':'02014R0806-20260611',
 '32014R0909':'02014R0909-20260117','32015L0849':'02015L0849-20210630',
 '32015L2366':'02015L2366-20250117','32015R0061':'02015R0061-20220708',
 '32015R0848':'02015R0848-20251106','32016L2341':'02016L2341-20250117',
 '32016R0679':'02016R0679-20160504','32017L1132':'02017L1132-20220812',
 '32017R2402':'02017R2402-20210409','32018R0848':'02018R0848-20250325',
 '32019L2034':'02019L2034-20241224','32019L2162':'02019L2162-20240109',
 '32019R1238':'02019R1238-20240109','32019R2033':'02019R2033-20240109',
 '32019R2088':'02019R2088-20260702','32021R0451':'02021R0451-20240901',
 '32021R0637':'02021R0637-20230108','32021R1119':'02021R1119-20260407',
 '32022R2059':'02022R2059-20250528','32022R2060':'02022R2060-20250528',
 '32023R1114':'02023R1114-20240109','32023R2859':'02023R2859-20260702',
 '32024R1620':'02024R1620-20251110',
}
# Bilaga V till 680/2014 fick den citerade numreringen genom förordning 2015/227.
ANNEX_SOURCE={('32014R0680','bV'):'32015R0227'}
def edition(code):
    # "32009L0065@20130620" är en äldre konsoliderad utgåva, "@EUT" den publicerade texten.
    if '@' in code:
        act,day=code.split('@');return act if day=='EUT' else '0'+act[1:]+'-'+day
    return SOURCE.get(code,code)
ROMAN=['','I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV','XV']
WORD={'ETT':'I','EN':'I','FÖRSTA':'I','ONE':'I','TVÅ':'II','ANDRA':'II','TWO':'II','TRE':'III','THREE':'III','FYRA':'IV','FOUR':'IV',
 'FEM':'V','FIVE':'V','SEX':'VI','SIX':'VI','SJU':'VII','SEVEN':'VII','ÅTTA':'VIII','EIGHT':'VIII','NIO':'IX','NINE':'IX','TIO':'X','TEN':'X'}
LEVELS=['prt','tis','cpt','sct','sbs']
HEAD=re.compile(r'^(DEL|PART|AVDELNING|TITLE|KAPITEL|CHAPTER|AVSNITT|SECTION|UNDERAVSNITT|SUB-?SECTION)\s+([IVX]+[A-Z]?|\d+[A-Z]?|[A-ZÅÄÖ]+)\b\.?\s*(.*)$',re.I)
KIND={'DEL':'prt','PART':'prt','AVDELNING':'tis','TITLE':'tis','KAPITEL':'cpt','CHAPTER':'cpt','AVSNITT':'sct','SECTION':'sct','UNDERAVSNITT':'sbs','SUBSECTION':'sbs','SUB-SECTION':'sbs'}
MAX=400000

def fetch(celex,lang,cache):
    path=cache/f'{celex}.{lang}.html'
    if not path.exists():
        req=urllib.request.Request(BASE+celex,headers={'Accept':'application/xhtml+xml, text/html;q=0.8','Accept-Language':lang,'User-Agent':'curl/8.5'})
        with urllib.request.urlopen(req,timeout=50) as r:path.write_bytes(r.read())
    return path

def clean(node):
    text=''.join(node.itertext())
    text=re.sub(r'[►▼◄][A-Z]?\d*','',text)
    return re.sub(r'\s+',' ',text.replace('\u00a0',' ')).strip()

def lines(path):
    """[(djup, klass, text)] i läsordning. En tabellrad med nummer och text blir en rad."""
    raw=path.read_bytes()
    old=not b'xhtml' in raw[:600].lower()
    root=html.fromstring(raw.decode('utf-8')) if old else etree.fromstring(raw,etree.XMLParser(recover=True,huge_tree=True,load_dtd=False,no_network=True))
    out=[]
    def flow(cell,depth,prefix):
        # En cell kan blanda löpande text med stycken och tabeller.
        run=(cell.text or '')
        def flush(prefix,run):
            t=re.sub(r'\s+',' ',re.sub(r'[►▼◄][A-Z]?\d*','',run).replace('\u00a0',' ')).strip()
            if t:out.append((depth,'',(prefix+t).strip()));return ''
            return prefix
        for c in cell:
            if isinstance(c.tag,str):
                if etree.QName(c).localname in('p','div','table','ul','ol'):
                    prefix=flush(prefix,run);run='';prefix=walk(c,depth,prefix)
                else:run+=''.join(c.itertext())
            run+=(c.tail or '')
        return flush(prefix,run)
    def walk(el,depth,prefix):
        if not isinstance(el.tag,str):return prefix
        tag=etree.QName(el).localname;cls=el.get('class') or ''
        if tag in('head','script','style','hr','img') or 'modref' in cls or 'arrow' in cls or 'disclaimer' in cls or 'reference' in cls:return prefix
        if tag=='span' and 'no-parag' in cls:return prefix+clean(el)+' '
        if tag=='tr':
            cells=[c for c in el if isinstance(c.tag,str) and etree.QName(c).localname in('td','th')]
            while len(cells)>2 and not clean(cells[0]):cells=cells[1:]
            if len(cells)==2 and len(clean(cells[0]))<=9:
                lead=clean(cells[0]);flow(cells[1],depth+1,prefix+(lead+' ' if lead else ''))
                return ''
            row=' | '.join(t for t in map(clean,cells) if t)
            if len(cells)>1:
                if row:out.append((depth+1,'row',prefix+row))
                return ''
        if tag in('p','h1','h2','h3','h4','li'):
            text=clean(el)
            if text:out.append((depth,cls,(prefix+text).strip()));return ''
            return prefix
        deeper=depth+(1 if tag=='div' and 'margin-left' in (el.get('style') or '') or 'grid-container' in cls else 0)
        if 'grid-list-column-1' in cls:return prefix+clean(el)+' '
        block=[c for c in el if isinstance(c.tag,str)]
        inline=(el.text or '').strip() or any((c.tail or '').strip() for c in block)
        if tag=='div' and inline:
            text=clean(el)
            if text:out.append((deeper,cls,(prefix+text).strip()));return ''
        for c in block:prefix=walk(c,deeper,prefix)
        return prefix
    if old:
        for p in root.iter('p'):
            if clean(p):out.append((0,'',clean(p)))
        return out
    walk(root,0,'')
    return out

def finrep(path,first=163,last=174):
    """Punkterna om anstånd i bilaga V till förordning 680/2014 (del 2, mall 19)."""
    root=etree.fromstring(path.read_bytes(),etree.XMLParser(recover=True,huge_tree=True,load_dtd=False,no_network=True))
    body=[];on=False
    for tr in root.iter('{*}tr'):
        cells=[clean(c) for c in tr if isinstance(c.tag,str)]
        cells=[c for c in cells if c]
        if not cells or not re.fullmatch(r'\d+\.',cells[0]):continue
        n=int(cells[0][:-1])
        if n==first:body=[];on=True
        if on and first<=n<=last:body.append([0,' '.join(cells)])
        if on and n>last:
            if len(body)==last-first+1:return body
            on=False
    return None

def segment(rows):
    # Äldre akter saknar klasser i publikationsbyråns HTML.
    if not any('ti-art' in c or 'title-article' in c for _,c,_ in rows):
        plain=rows;rows=[]
        for d,c,t in plain:
            m=re.fullmatch(r'((?:Artikel|Article)\s+\d+\s?[a-z]?)\.?(?:\s+([A-ZÅÄÖ][^.;:]{2,110}))?',t)
            if m:
                rows.append((d,'ti-art',m[1]))
                if m[2]:rows.append((d,'sti-art',m[2]))
            else:rows.append((d,'doc-ti' if re.fullmatch(r'(?:BILAGA|ANNEX)(?:\s+[IVX]+)?',t) else c,t))
    """Dela akten i titel, skäl, artiklar, bilagor och rubriker."""
    units={};titles=[];path={};heads=[];cur=None;title=[];annex=False
    for depth,cls,text in rows:
        art=re.fullmatch(r'(?:Artikel|Article)\s+(\d+\s?[a-z]{0,2})',text)
        if art and ('ti-art' in cls or 'title-article' in cls):
            cur=art[1].replace(' ','')
            if annex or cur in units:cur=None;continue
            units[cur]=[];heads.append((dict(path),cur));continue
        ann=re.fullmatch(r'(?:BILAGA|ANNEX)(?:[.\s]+([IVX]+|\d+))?',text,re.I)
        if ann and re.search(r'doc-ti|title-annex|title-doc|ti-annex',cls):
            nr=ann[1] or '0';cur='b'+(ROMAN[int(nr)] if nr.isdigit() and 0<int(nr)<len(ROMAN) else nr);annex=True
            if cur in units:cur=None;continue
            units[cur]=[];continue
        h=HEAD.match(text)
        if h and not annex and re.search(r'ti-section|title-division|ti-grseq|title-gr',cls):
            key=h[1].upper().replace('SUB SECTION','SUB-SECTION');k=KIND[key];n=h[2].upper();n=WORD.get(n,n)
            for lower in LEVELS[LEVELS.index(k):]:path.pop(lower,None)
            path[k]=n;titles.append((dict(path),[text]));cur=None;continue
        if cur is None:
            if titles and not annex and re.search(r'ti-section|title-division|ti-grseq|title-gr',cls):titles[-1][1].append(text)
            elif all(k[0]=='s' for k in units):
                if re.search(r'doc-ti|title-doc',cls):title.append(text)
                s=re.match(r'\((\d+)\)\s*(.+)',text)
                if s:units.setdefault('s'+s[1],[]).append([0,text])
            continue
        units[cur].append([-1 if re.search(r'sti-art|stitle|title-gr|ti-grseq|ti-section',cls) else depth,text])
    title=list(dict.fromkeys(title))
    return ' '.join(title),units,titles,heads

def standard(rows,key,ias):
    """En punkt i IFRS 9 eller IAS 39, med underled, fram till nästa punkt."""
    start=0
    if ias:start=max((i for i,x in enumerate(rows) if re.fullmatch(r'(?:INTERNATIONELL REDOVISNINGSSTANDARD|INTERNATIONAL ACCOUNTING STANDARD) 39',x[2],re.I)),default=None)
    if start is None:return None
    nxt=re.compile(r'^\d+[A-Z]*\.?\s' if ias else r'^(?:B|C|D)?\d+(?:\.\d+)+[A-Z]*\.?\s')
    for i in range(start,len(rows)):
        if re.match(re.escape(key)+r'\.?\s',rows[i][2]) and len(rows[i][2])>len(key)+20:
            body=[[0,rows[i][2]]]
            for d,c,t in rows[i+1:]:
                if nxt.match(t) or 'ti' in c:break
                body.append([max(1,d-rows[i][0]),t])
            return body

def treaty(rows,title,short):
    texts=[t for _,_,t in rows];start=max(i for i,t in enumerate(texts) if t.startswith('1. '));body=[[1 if re.match(r'[a-h]\)|\([a-h]\)',t) else 0,t] for t in texts[start:]]
    return ('Fördraget om upprättandet av Europeiska gemenskapen (1992 års lydelse)' if short=='sv' else 'Treaty establishing the European Community (1992 version)'),{'54':body}

def enterprises(rows,title,short):
    """Rekommendation 2003/361/EG: artiklarna 1, 2 och 3 i bilagan, inte i rekommendationen."""
    texts=[t for _,_,t in rows];start=max(i for i,t in enumerate(texts) if re.fullmatch(r'(?:BILAGA|ANNEX)',t));units={};cur=None
    for t in texts[start+1:]:
        m=re.fullmatch(r'(?:Artikel|Article) (\d+)',t)
        if m:cur=m[1];units[cur]=[];continue
        if cur:units[cur].append([-1 if not units[cur] else 0,t])
    return ('Bilagan till kommissionens rekommendation 2003/361/EG om definitionen av mikroföretag samt små och medelstora företag' if short=='sv' else 'Annex to Commission Recommendation 2003/361/EC concerning the definition of micro, small and medium-sized enterprises'),units

def inserted(nr):
    """En artikel som en ändringsakt för in i en annan akt."""
    def pick(rows,title,short):
        head=re.compile(r'[”’‘“"\s]*(?:Artikel|Article)\s+(\d+[a-z]?)')
        start=next(i for i,(_,_,t) in enumerate(rows) if (m:=head.fullmatch(t)) and m[1]==nr);body=[]
        for _,_,t in rows[start+1:]:
            if head.fullmatch(t) or re.match(r'\(\*|\(?\d+[.)]\s+(?:I artikel|Artikel|Article|in Article|the following|följande)',t,re.I):break
            body.append([-1 if not body else 0 if re.match(r'\d+\.',t) else 1,t])
        return title,{nr:body}
    return pick

def remuneration(rows,title,short):
    """Rekommendation 2009/384/EG är indelad i numrerade punkter, inte i artiklar."""
    texts=[t for _,_,t in rows];start=next(i for i,t in enumerate(texts) if t in('1. Tillämpningsområde','1. Scope'));stop=next(i for i in range(start,len(texts)) if texts[i].startswith('2. '))
    return title,{'1':[[-1 if i==0 else 0,t] for i,t in enumerate(texts[start:stop])]}

SPECIAL_VERSION={'11992E054':'Lydelse enligt Maastrichtfördraget. Artikel 54.3 g motsvaras i dag av artikel 50.2 g i EUF-fördraget.'}
SPECIAL={'32009H0384':remuneration,'11992E054':treaty,'32003H0361':enterprises,'32026L0806':inserted('84b')}

def number(v):
    m=re.fullmatch(r'([IVX]+|\d+)([A-Z]?)',str(v).upper())
    if not m:return str(v).upper()
    return (ROMAN[int(m[1])] if m[1].isdigit() and int(m[1])<len(ROMAN) else m[1])+m[2]

def heading(key,titles,heads,units,word):
    want={k:number(v) for k,v in (x.split('_',1) for x in key[2:].split('.'))}
    fit=[(p,t) for p,t in titles if all(number(p.get(k,''))==v for k,v in want.items()) and not any(k in p for k in LEVELS[max(LEVELS.index(k) for k in want)+1:])]
    if len(fit)!=1:return None
    p,t=fit[0];body=[[0,'. '.join(t)]]
    for q,art in heads:
        if all(q.get(k)==v for k,v in p.items()):
            first=units.get(art) or [[0,'']]
            body.append([1,word+' '+art+(' · '+first[0][1] if first[0][0]==-1 else '')])
    return body

def main():
    a=argparse.ArgumentParser();a.add_argument('need');a.add_argument('--cache',default='/tmp/eu');opt=a.parse_args()
    cache=pathlib.Path(opt.cache);cache.mkdir(parents=True,exist_ok=True)
    need={};missing=[]
    wanted=json.load(open(opt.need,encoding='utf-8'))
    # Äldre utgåvor som skäl, riktlinjer och vägledningar avsåg, se tools/lydelser.py.
    older=ROOT/'tools'/'lydelser.json'
    for code,keys in (json.loads(older.read_text('utf-8')) if older.is_file() else {}).items():wanted[code]=[*wanted.get(code,[]),*keys]
    for code,keys in wanted.items():
        treaty=re.fullmatch(r'12016([EM])(\d{3})?',code)
        for k in keys:need.setdefault('12016'+treaty[1] if treaty else code,set()).add(k)
        need.setdefault('12016'+treaty[1] if treaty else code,set())
    jobs=set();pdf=externa_pdf.packs(cache)
    for code,keys in need.items():
        if code.startswith('12016'):jobs|={code+re.match(r'\d+',k)[0].zfill(3) for k in keys if re.match(r'\d',k)}
        elif code not in pdf:jobs.add(edition(code))
    def load(job):
        try:
            path=fetch(*job,cache);rows=lines(path);title,*rest=segment(rows)
            if not title:
                meta=re.search(r'<meta name="DC.description" content="([^"]*)',path.read_text('utf-8','replace'))
                title=html.fromstring('<p>'+meta[1]+'</p>').text_content().strip() if meta else ''
            return job,(title,*rest,rows)
        except Exception as e:return job,e
    with concurrent.futures.ThreadPoolExecutor(8) as pool:got=dict(pool.map(load,[(j,l) for j in sorted(jobs) for l in('swe','eng')]))
    out=ROOT/'data'/'externa';out.mkdir(parents=True,exist_ok=True);acts={}
    for code,keys in sorted(need.items()):
        if code in pdf:
            # De flesta av källorna finns bara på engelska.
            d=pdf[code];miss=[k for k in keys if (k.split('|')[0] if k.startswith('b') else k.split('-')[0]) not in d['units']];missing+=[f'{code} {k}' for k in miss]
            title=d['title'] if isinstance(d['title'],dict) else {'sv':d['title'],'en':d['title']}
            raw=json.dumps({'source':code,'title':title,'en':d['units'],**({'sv':d['sv']} if 'sv' in d else {})},ensure_ascii=False,separators=(',',':'),sort_keys=True).encode()
            (out/f'{code}.json.gz').write_bytes(gzip.compress(raw,9,mtime=0))
            acts[code]={'source':code,'title':title,'units':sorted(d['units']),'url':d['url'],'version':d['version']};continue
        data={'source':edition(code),'sv':{},'en':{},'title':{}};names=set()
        for lang,short in(('swe','sv'),('eng','en')):
            wanted={k if k.startswith('h|') else k.split('|')[0] if k.startswith('b') else k if '.' in k or code in('32008R1126','32016R2067') else k.split('-')[0] for k in keys}
            spans=[k for k in wanted if '..' in k];wanted-=set(spans)
            if code.startswith('12016'):
                for k in wanted:
                    r=got.get((code+k.zfill(3),lang))
                    if isinstance(r,tuple):
                        body=next(iter(r[1].values()),None)
                        if body:data[short][k]=body
                data['title'][short]={'E':{'sv':'Fördraget om Europeiska unionens funktionssätt','en':'Treaty on the Functioning of the European Union'},'M':{'sv':'Fördraget om Europeiska unionen','en':'Treaty on European Union'}}[code[-1]][short]
                continue
            r=got.get((edition(code),lang))
            if not isinstance(r,tuple):missing.append(f'{code} {lang}: {r}');continue
            title,units,titles,heads,rows=r
            if code in SPECIAL:title,units=SPECIAL[code](rows,title,short)
            data['title'][short]=title
            for k in spans:
                # "28..30": artiklarna 28–30 som de fanns i utgåvan.
                first,last=k.split('..');names=[x for x in units if x[0].isdigit()]
                if first in names and last in names:data[short][k]=[row for x in names[names.index(first):names.index(last)+1] for row in [[-1,('Artikel ' if short=='sv' else 'Article ')+x],*units[x]]]
            for k in wanted:
                if code in('32008R1126','32016R2067'):body=standard(rows,k,code=='32008R1126')
                elif (code,k) in ANNEX_SOURCE:
                    body=finrep(fetch(ANNEX_SOURCE[code,k],lang,cache))
                elif k.startswith('h|'):body=heading(k,titles,heads,units,'Artikel' if short=='sv' else 'Article')
                else:body=units.get(k) or (units.get('b0') if k.startswith('b') else None)
                if body:data[short][k]=body
            if units.get('1'):data[short].setdefault('1',units['1'])
        for short in('sv','en'):
            for k,body in list(data[short].items()):
                size=0
                for i,(d,t) in enumerate(body):
                    size+=len(t)
                    if size>MAX and not(code,k) in ANNEX_SOURCE:data[short][k]=body[:i]+[[0,'…']];break
        names=set(data['sv'])&set(data['en'])
        for k in keys:
            unit=k if k.startswith('h|') else k.split('|')[0] if k.startswith('b') else k if '.' in k else k.split('-')[0]
            if unit not in names:missing.append(f'{code} {k}')
        if not data['title'].get('sv'):continue
        for short in('sv','en'):data[short]={k:v for k,v in data[short].items() if k in names}
        raw=json.dumps(data,ensure_ascii=False,separators=(',',':'),sort_keys=True).encode()
        (out/f'{code}.json.gz').write_bytes(gzip.compress(raw,9,mtime=0))
        acts[code]={'source':data['source'],'title':data['title'],'units':sorted(names)}
        if code in SPECIAL_VERSION:acts[code]['version']=SPECIAL_VERSION[code]
    js='/* Skapad av tools/externa.py. Utdragen ligger i data/externa. */\nwindow.irkExternal='+json.dumps({'version':'20261225a','acts':acts},ensure_ascii=False,separators=(',',':'),sort_keys=True)+';\n'
    (ROOT/'app'/'lasning'/'externa.js').write_text(js,encoding='utf-8')
    print(len(acts),'akter',sum(len(a['units']) for a in acts.values()),'utdrag',sum(p.stat().st_size for p in out.glob('*.gz'))//1024,'kB')
    print('Saknas i källan:',len(missing));print('\n'.join(missing))

if __name__=='__main__':main()
