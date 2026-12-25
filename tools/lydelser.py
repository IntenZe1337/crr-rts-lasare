"""Vilken lydelse av EU-akterna som skäl, riktlinjer och vägledningar avsåg när de antogs.

    python3 tests/hanvisningslankar.py --mal mal.json
    python3 tools/lydelser.py mal.json --cache /tmp/eu

En riktlinje från 2017 hänvisar till CRR som förordningen då löd. För varje hänvisning
jämförs bestämmelsen i utgåvan från den dagen med de lydelser som läsaren visar. Är
texten en annan hämtas den äldre utgåvan till data/externa av tools/externa.py.

Resultatet är tools/lydelser.json ({"AKT@DAG": [nycklar]}, underlag till externa.py) och
app/lasning/lydelser.js: dagen för varje dokument, utgåvan av varje akt den dagen och för
varje ändrad bestämmelse vilka av läsarens lydelser som ändå har samma text.
"""
import argparse, collections, concurrent.futures, json, pathlib, re, urllib.error, urllib.parse, urllib.request
import externa

ROOT=pathlib.Path(__file__).resolve().parents[1]
# Dagen då texten antogs. Skälen i CRR och CRD har egna rader.
DAY={'crr':'2013-06-26','dcrd':'2013-06-26','d183':'2013-12-20','d529':'2014-03-12','i100':'2015-10-16',
 'gdod':'2016-09-28','d171':'2017-10-19','gpd':'2017-11-20','gdt':'2019-03-06','gcrm':'2020-05-06',
 'd598':'2020-12-14','d930':'2021-03-01','d439':'2021-10-20','hval':'2023-08-10','ecb':'2026-06-01'}
# Enheter som har ändrats efter antagandet, eller som uttryckligen avser en annan lydelse.
# ECB:s kapitel "Market risk – CRR2" (PDF-sidorna 161–231) är oförändrat sedan februari 2024
# och avser CRR före ändringarna genom förordning (EU) 2024/1623.
DAY|={'ecb-crr2':'2024-02-01','gdod-2026':'2026-05-31','i100-2025':'2025-12-11','d183-2022':'2022-05-12','d529-2015':'2015-03-04'}
UNITS={**{f'ecb-p{n}':'ecb-crr2' for n in range(161,232)},
 **{f'i100-{n}':'i100-2025' for n in(1,3,4,5,6,7,13,14)},**{f'd183-{n}':'d183-2022' for n in(1,7)},
 **{f'd529-{n}':'d529-2015' for n in('1','2','3','7a','7b','8','9','bIII')}}
def source(unit):
    return 'gdod-2026' if unit.endswith('@2026') else UNITS.get(unit,unit.split('-')[0])
CRR,CRD='32013R0575','32013L0036'
SHOWN={CRR:['20240109','20240709','20250101','20250629','20260101','20260626','20270101'],CRD:['20260711','20270111']}
QUERY='''PREFIX cdm:<http://publications.europa.eu/ontology/cdm#>
SELECT DISTINCT ?c WHERE { ?w cdm:resource_legal_id_celex ?c . FILTER(STRSTARTS(STR(?c),"0%s-")) } ORDER BY ?c'''

def editions(code,cache):
    path=cache/f'{code}.utgavor.json'
    if not path.exists():
        url='https://publications.europa.eu/webapi/rdf/sparql?'+urllib.parse.urlencode({'query':QUERY%code[1:],'format':'application/sparql-results+json'})
        with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'curl/8.5'}),timeout=90) as reply:rows=json.load(reply)['results']['bindings']
        path.write_text(json.dumps(sorted({r['c']['value'][-8:] for r in rows})))
    return json.loads(path.read_text())

def part(body,key):
    """(rader, exakt) för punkten eller ledet, på samma sätt som externalPart i app/reader.js."""
    rows=body
    for x in [x for x in key.split('-')[1:] if not re.match(r'st\d',x)]:
        digit=x[0].isdigit();style=lambda t:(re.match(r'\(?\w+([.)])\s',t) or [0,None])[1]
        i=next((i for i,(_,t) in enumerate(rows) if re.match(rf'\(?{re.escape(x)}[.)]\s',t)),None)
        if i is None:return rows,False
        d0,t0=rows[i];j=i+1
        while j<len(rows):
            d,t=rows[j]
            if d<=d0 and (re.match(r'\(?\d+[a-z]?[.)]\s',t) and style(t)==style(t0) if digit else d<d0 or re.match(r'\(?\w{1,4}[.)]\s',t)):break
            j+=1
        rows=rows[i:j]
    return rows,True

flat=lambda rows:re.sub(r'\W','',' '.join(t for _,t in rows)).lower()

def main():
    cli=argparse.ArgumentParser();cli.add_argument('mal');cli.add_argument('--cache',default='/tmp/eu');opt=cli.parse_args()
    cache=pathlib.Path(opt.cache);cache.mkdir(parents=True,exist_ok=True)
    want=collections.defaultdict(set);words={}
    for lang,unit,act,key,text in json.load(open(opt.mal,encoding='utf-8')):
        if not re.fullmatch(r'3\d{4}[A-Z]\d{4}',act) or act in externa.SPECIAL or key.startswith('s'):continue
        doc=source(unit)
        if key=='top':key=''
        want[doc,act].add(key);words[doc,act,key]=(unit,text)
    acts=sorted({act for _,act in want})
    with concurrent.futures.ThreadPoolExecutor(4) as pool:known=dict(zip(acts,pool.map(lambda a:editions(a,cache),acts)))
    def readable(act,day):
        # Den första konsolideringen är ofta den publicerade texten och finns då inte som egen fil.
        try:return all(externa.segment(externa.lines(externa.fetch(externa.edition(f'{act}@{day}'),lang,cache)))[1] for lang in('swe','eng'))
        except urllib.error.HTTPError as e:
            if e.code!=404:raise
        except ValueError:pass
        return False
    day,jobs={},set()
    for doc,act in want:
        limit=DAY[doc].replace('-','')
        fit=[x for x in known[act] if x<=limit]
        while fit and not readable(act,fit[-1]):fit.pop()
        # Den första konsolideringen av CRR innehåller rättelserna av den publicerade texten.
        name=fit[-1] if fit else '20130628' if act==CRR else 'EUT'
        day[doc,act]=name;jobs.add(f'{act}@{name}')
    shown={act:[f'{act}@{x}' for x in SHOWN[act]] if act in SHOWN else [act] for act in acts}
    jobs|={x for rows in shown.values() for x in rows}
    def load(job):
        code,lang=job
        for _ in range(5):
            try:return job,externa.segment(externa.lines(externa.fetch(externa.edition(code),lang,cache)))
            except Exception as e:error=e
        return job,error
    with concurrent.futures.ThreadPoolExecutor(6) as pool:got=dict(pool.map(load,[(j,l) for j in sorted(jobs) for l in('swe','eng')]))
    def body(code,lang,key):
        text=got[code,lang]
        if isinstance(text,Exception):return None
        title,units,titles,heads=text
        if key.startswith('h|'):
            rows=externa.heading(key,titles,heads,units,'Artikel' if lang=='swe' else 'Article');return rows and (rows,True)
        if key.startswith('b'):
            rows=units.get(re.split(r'[-|]',key)[0]);return rows and (rows,True)
        if '..' in key:
            first,last=key.split('..');names=[k for k in units if k[0].isdigit()]
            if first not in names or last not in names:return None
            return [row for k in names[names.index(first):names.index(last)+1] for row in [[-1,k],*units[k]]],True
        rows=units.get(key.split('-')[0]);return rows and part(rows,key)
    need,same,other,report,count=collections.defaultdict(set),{},{},[],collections.Counter()
    for (doc,act),keys in sorted(want.items()):
        base=f'{act}@{day[doc,act]}'
        if isinstance(got[base,'swe'],Exception):report.append(f'KAN INTE LÄSAS {base}: {got[base,"swe"]}');continue
        for key in sorted(keys):
            if not key:continue
            count['jämförda']+=1;old,rows=base,body(base,'swe',key)
            if not rows or not rows[1]:
                # Källan har kvar en äldre beteckning. Den sista lydelsen med den bestämmelsen visas.
                for name in [x for x in reversed(known[act]) if x<day[doc,act]]:
                    for lang in('swe','eng'):
                        if (f'{act}@{name}',lang) not in got:got.update([load((f'{act}@{name}',lang))])
                    found=body(f'{act}@{name}','swe',key)
                    if found and found[1]:
                        old,rows=f'{act}@{name}',found;other.setdefault(doc,{}).setdefault(act,{})[key]=name
                        count['äldre beteckning']+=1;break
            if not rows:report.append(f'FANNS INTE {doc} {old} {key} {words[doc,act,key]}');continue
            if not rows[1]:report.append(f'NIVÅN SAKNADES {doc} {old} {key} {words[doc,act,key]}')
            marks=''
            for now in shown[act]:
                equal=[]
                for lang in('swe','eng'):
                    a,b=body(old,lang,key),body(now,lang,key)
                    equal.append(bool(a and b and a[1]==b[1] and flat(a[0])==flat(b[0])))
                marks+='1' if all(equal) else '0'
            if '0' in marks:
                count['olika']+=1;count['olika '+doc]+=1
                need[old].add(key);same.setdefault(old,{})[key]=marks
    data={'dag':DAY,'utgava':{},'visas':SHOWN[CRR],'lika':same,'enheter':UNITS,'andra':other}
    for (doc,act),name in sorted(day.items()):data['utgava'].setdefault(doc,{})[act]=name
    (ROOT/'tools'/'lydelser.json').write_text(json.dumps({k:sorted(v) for k,v in sorted(need.items())},ensure_ascii=False,indent=1)+'\n',encoding='utf-8')
    (ROOT/'app'/'lasning'/'lydelser.js').write_text('/* Skapad av tools/lydelser.py. */\nwindow.irkLydelser='+json.dumps(data,ensure_ascii=False,separators=(',',':'),sort_keys=True)+';\n',encoding='utf-8')
    print(dict(count),len(need),'utgåvor');print('\n'.join(report))

if __name__=='__main__':main()
