"""Utdrag ur texter som bara finns som PDF hos EBA, till tools/externa.py.

Filerna hämtas från utgivarens adress och läses med pdftotext (poppler). Texten
återges ord för ord. Sidhuvud, sidnummer och radbrytningar tas bort. De finns
bara på engelska. För ECB:s två vägledningar återges bara rubriken, eftersom
originalet inte har kunnat läsas maskinellt.
"""
import collections,pathlib,re,subprocess,urllib.request

EBA='https://www.eba.europa.eu/sites/default/files/'
# Varje enhet anges med början och slut som reguljära uttryck för en hel rad.
def art(n,stop=None):return (rf'Article {n}',rf'(?:Article {stop or n+1}|SECTION \d+|CHAPTER \d+|Chapter \d+|Section \d+|ANNEX.*)')
PDF={
 'EBA-RTS-2016-07':{'title':'EBA/RTS/2016/07, final draft regulatory technical standards on the assessment methodology for the internal model approach and significant share','version':'EBA:s slutliga utkast 22 november 2016','url':'https://www.eba.europa.eu/documents/10180/1669525/f75ab291-838d-42fb-871e-3b2011728dfb/Final%20draft%20RTS%20on%20the%20IMA%20assessment%20methodology%20&%20significant%20shares%20(EBA-RTS-2016-07).pdf',
  'units':{'13':art(13),'23':art(23),'40':art(40),'63':art(63),'s20':(r'\(20\) .*',r'\(21\) .*'),'2.3.2':(r'2\.3\.2 VaR and SVaR sections',r'2\.3\.3 .*')}},
 'EBA-RTS-2024-15':{'title':'EBA/RTS/2024/15, final draft regulatory technical standards on the conditions for assessing the materiality of extensions and changes to the use of alternative internal models','version':'EBA:s slutliga utkast 20 juni 2024','url':EBA+'2024-06/3592deeb-c277-48d6-85f9-ba40e1a42203/Final%20report%20draft%20RTS%20on%20model%20extensions%20and%20changes.pdf',
  'units':{'2':art(2),'3':art(3),'s2':(r'\(2\) The choice of the subset.*',r'\(3\) .*'),'bI':(r'ANNEX',r'(?:\d+\. )?Accompanying documents.*')}},
 'CEBS-GL10':{'title':'CEBS, Guidelines on the implementation, validation and assessment of Advanced Measurement (AMA) and Internal Ratings Based (IRB) Approaches (GL10)','version':'4 april 2006','url':'https://eba.europa.eu/sites/default/documents/files/documents/10180/585167/de6ea199-6f33-4228-9665-63e08dde767d/GL10.pdf',
  'units':{'3.3.2.1':(r'3\.3\.2\.1\. Definition of default',r'3\.3\.2\.2\. .*'),'3.4.4':(r'3\.4\.4\. Data sources and definition of default',r'3\.4\.5\. .*|3\.5\. .*')}},
 'EBA-GL-2017-11':{'title':'EBA/GL/2017/11, Guidelines on internal governance','version':'Riktlinjer 21 mars 2018','url':EBA+'documents/10180/2164689/531e7d72-d8ff-4a24-a69a-c7884fa3e476/Guidelines%20on%20Internal%20Governance%20%28EBA-GL-2017-11%29_EN.pdf',
  'units':{'22':(r'22 Internal audit function',r'(?:23 .*|Title VI.*)')}},
}
SEE=' Texten återges inte här. Öppna originalet hos ECB.'
HEADINGS={
 'ECB-OND-2022':{'title':'ECB Guide on options and discretions available in Union law','version':'ECB, mars 2022','url':'https://www.bankingsupervision.europa.eu/ecb/pub/pdf/ssm.supervisory_guides2022_ond.en.pdf',
  'units':{'II.3':[[-1,'Section II, Chapter 3: Capital requirements'],[-1,'8. IMPLEMENTATION OF THE INTERNAL MODEL METHOD'],[0,SEE.strip()]]}},
 'ECB-EGMA-2017':{'title':'ECB guide on materiality assessment (EGMA)','version':'ECB, september 2017','url':'https://www.bankingsupervision.europa.eu/ecb/pub/pdf/ssm.egma_guide_201709.en.pdf',
  'units':{'3.10':[[-1,'3.10 Classification examples'],[0,SEE.strip()]]}},
}
NOISE=re.compile(r'^(?:\d{1,3}|(?:\d+ )?OJ L .*)$')
LABEL=re.compile(r'^(?:\((?:[a-z]{1,4}|\d{1,2})\)|\d{1,3}\.|[-–•]|[a-z]\.|\d+\))\s')
DEEP=re.compile(r'^\((?:i{1,3}|iv|vi{0,3}|ix|x)\)\s')

def text(url,path):
    if not path.exists():
        with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0'}),timeout=90) as r:path.write_bytes(r.read())
    return subprocess.run(['pdftotext','-layout',str(path),'-'],check=True,capture_output=True,text=True).stdout

def rows(lines,head,running=(),words=frozenset()):
    """Slå ihop raderna till stycken. Ett nytt stycke börjar vid beteckning, tomrad eller punktlista."""
    out=[];gap=False
    for raw in lines:
        line=re.sub(r'\s+',' ',raw.replace('\u00ad','-')).strip()
        if not line:gap=True;continue
        if NOISE.match(line) or line in running:continue
        # Ett stycke som bryts av sidslut fortsätter på nästa sida.
        fresh=LABEL.match(line) or gap and (not out or re.search(r'[.:;]$',out[-1][1]) or head and len(out)==1 and not re.fullmatch(r'Article \d+',out[0][1])) or re.match(r'PART [IVX]+\b',line)
        if fresh or not out:
            depth=0 if not LABEL.match(line) or re.match(r'\d+\.',line) or line.startswith('(') and line[1].isdigit() else 2 if DEEP.match(line) else 1
            # Formler och text mitt i en uppräkning hör till ledet närmast före.
            if depth==0 and out and out[-1][0]>0 and out[-1][1].endswith(':') and not LABEL.match(line):depth=3
            out.append([depth,line])
        elif out[-1][1].endswith('-') and line[:1].islower():
            # Avstavning tas bort bara om ordet också står odelat i dokumentet.
            left=re.search(r'\w+(?=-$)',out[-1][1]);right=re.match(r'\w+',line)
            whole=left and right and (left[0]+right[0]).lower() in words
            out[-1][1]=(out[-1][1][:-1] if whole else out[-1][1])+line
        else:out[-1][1]+=' '+line
        gap=False
    if head:out[0][0]=-1
    return out

def packs(cache):
    result={}
    for code,d in PDF.items():
        lines=text(d['url'],cache/(code+'.pdf')).replace('\f','\n').split('\n')
        flat=[re.sub(r'\s+',' ',x.replace('\u00ad','-')).strip() for x in lines];units={}
        # Sidhuvudet återkommer på många sidor.
        count=collections.Counter(flat);running={x for x in flat if x.isupper() and len(x)>12 and count[x]>4};words=frozenset(re.findall(r'\w+',' '.join(flat).lower()))
        for key,(a,b) in d['units'].items():
            # Innehållsförteckningen kommer först. Den sista förekomsten är texten.
            start=[i for i,x in enumerate(flat) if re.fullmatch(a,x)][-1]
            stop=next(i for i in range(start+1,len(flat)) if re.fullmatch(b,flat[i]))
            units[key]=rows(lines[start:stop],not a.startswith(r'\('),running,words)
        result[code]={**{k:d[k] for k in('title','version','url')},'units':units}
    result.update(HEADINGS)
    return result

if __name__=='__main__':
    import sys
    for code,d in packs(pathlib.Path(sys.argv[1])).items():
        for key,body in d['units'].items():
            print('==',code,key,len(body),sum(len(t) for _,t in body))
            for depth,t in body[:3]+[[9,'…']]+body[-2:]:print('  ',depth,t[:150])
