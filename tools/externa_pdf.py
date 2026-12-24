"""Utdrag ur texter som bara finns som PDF hos EBA, till tools/externa.py.

Filerna hämtas från utgivarens adress och läses med pdftotext (poppler). Texten
återges ord för ord. Sidhuvud, sidnummer, fotnotstecken och radbrytningar tas bort.
De finns bara på engelska, utom EBA/GL/2026/05. För ECB:s två vägledningar återges bara rubriken, eftersom
originalet inte har kunnat läsas maskinellt.
"""
import collections,pathlib,re,subprocess,urllib.request

EBA='https://www.eba.europa.eu/sites/default/files/'
# Varje enhet anges med början och slut som reguljära uttryck för en hel rad.
def art(n,stop=None):return (rf'Article {n}',rf'(?:Article {stop or n+1}|SECTION \d+|CHAPTER \d+|Chapter \d+|Section \d+|ANNEX.*)')
PDF={
 'EBA-RTS-2016-07':{'title':'EBA/RTS/2016/07, final draft regulatory technical standards on the assessment methodology for the internal model approach and significant share','version':'EBA:s slutliga utkast 22 november 2016','url':'https://www.eba.europa.eu/documents/10180/1669525/f75ab291-838d-42fb-871e-3b2011728dfb/Final%20draft%20RTS%20on%20the%20IMA%20assessment%20methodology%20&%20significant%20shares%20(EBA-RTS-2016-07).pdf',
  'units':{**{str(n):art(n) for n in (1,7,22,34,38,43,49,65,70)},'13':art(13),'23':art(23),'40':art(40),'63':art(63),'h|sct_2':(r'SECTION 2',r'SECTION 3'),'s20':(r'\(20\) .*',r'\(21\) .*'),'2.3.2':(r'2\.3\.2 VaR and SVaR sections',r'2\.3\.3 .*')}},
 'EBA-RTS-2024-15':{'title':'EBA/RTS/2024/15, final draft regulatory technical standards on the conditions for assessing the materiality of extensions and changes to the use of alternative internal models','version':'EBA:s slutliga utkast 20 juni 2024','url':EBA+'2024-06/3592deeb-c277-48d6-85f9-ba40e1a42203/Final%20report%20draft%20RTS%20on%20model%20extensions%20and%20changes.pdf',
  'units':{'2':art(2),'3':art(3),'s2':(r'\(2\) The choice of the subset.*',r'\(3\) .*'),'bI':(r'ANNEX',r'(?:\d+\. )?Accompanying documents.*')}},
 'CEBS-GL10':{'title':'CEBS, Guidelines on the implementation, validation and assessment of Advanced Measurement (AMA) and Internal Ratings Based (IRB) Approaches (GL10)','version':'4 april 2006','url':'https://eba.europa.eu/sites/default/documents/files/documents/10180/585167/de6ea199-6f33-4228-9665-63e08dde767d/GL10.pdf',
  'units':{'3.3.2.1':(r'3\.3\.2\.1\. Definition of default',r'3\.3\.2\.2\. .*'),'3.4.4':(r'3\.4\.4\. Data sources and definition of default',r'3\.4\.5\. .*|3\.5\. .*')}},
 'EBA-RTS-2016-03':{'title':'EBA/RTS/2016/03, final draft regulatory technical standards on the specification of the assessment methodology for competent authorities regarding compliance of an institution with the requirements to use the IRB Approach','version':'EBA:s slutliga utkast 21 juli 2016. Standarden är antagen som förordning (EU) 2022/439','url':EBA+'documents/10180/1525916/e8373cbc-cc4b-4dd9-83b5-93c9657a39f0/Final%20Draft%20RTS%20on%20Assessment%20Methodology%20for%20IRB.pdf',
  'units':{'1':art(1)}},
 'EBA-RTS-2018-04':{'title':'EBA/RTS/2018/04, final draft regulatory technical standards on the specification of the nature, severity and duration of an economic downturn','version':'EBA:s slutliga utkast 16 november 2018. Standarden är antagen som förordning (EU) 2021/930','url':'https://www.eba.europa.eu/documents/10180/2459703/3136b895-0dfb-454f-8984-beddb888b8cc/EBA%20BS%202018%20xxx%20(Final%20draft%20RTS%20on%20economic%20downturn)_final%20(002).pdf',
  'units':{'1':art(1)}},
 'EBA-GL-2012-02':{'title':'EBA Guidelines on Stressed Value At Risk (Stressed VaR) (EBA/GL/2012/2)','version':'Riktlinjer 16 maj 2012','url':EBA+'documents/10180/104547/cce3fca5-67ca-4513-a540-67942204ef43/EBA-BS-2012-78--GL-on-Stressed-VaR-.pdf',
  'units':{'1':(r'1\. Subject matter',r'3\. Definitions'),'6':(r'6\. The approach for identifying the appropriate historical period',r'7\. .*'),'10':(r'10\. Consistency with VaR methodology',r'11\. .*')}},
 'EBA-GL-2012-03':{'title':'EBA Guidelines on the Incremental Default and Migration Risk Charge (IRC) (EBA/GL/2012/3)','version':'Riktlinjer 16 maj 2012','url':EBA+'documents/10180/104828/938f9f0d-ec75-4874-9835-870e7cfda648/EBA-BS-2012-79--GL-on-IRC-.pdf',
  'units':{'1':(r'1\. Subject matter',r'3\. Definitions'),'4':(r'4\. Positions subject to calculation of the IRC',r'5\. Positions not .*'),'7':(r'7\. Positions in the institution.s own debt',r'8\. Permanent .*'),'17':(r'17\. Migration matrices',r'18\. Constant .*'),
   '25':(r'25\. Validation',r'26\. Use .*'),'29':(r'29\. Frequency of calculation',r'30\. .*|Title III.*')}},
 'EBA-GL-2014-05':{'title':'EBA/GL/2014/05, Guidelines on significant credit risk transfer relating to Articles 243 and 244 of Regulation (EU) No 575/2013','version':'Riktlinjer 7 juli 2014','url':'https://www.eba.europa.eu/documents/10180/749215/5355e9d3-a565-4c58-bd93-0e888407306e/eba-gl-2014-05%20guidelines%20on%20significant%20risk%20transfer.pdf',
  'units':{'1':(r'1\. Scope of application',r'2\. General requirements.*|2\. (?!Originator).*')}},
 'EBA-GL-2017-06':{'title':'EBA/GL/2017/06, Guidelines on credit institutions’ credit risk management practices and accounting for expected credit losses','version':'Riktlinjer 20 september 2017','url':'https://www.eba.europa.eu/documents/10180/1965596/8a9a9df0-a0cc-406e-a781-7d4fb753495d/Guidelines%20on%20Accounting%20for%20ECL%20(EBA-GL-2017-06)_EN.pdf',
  'units':{'1':(r'Subject matter',r'Scope of application'),'29':(r'29\. .*',r'30\. .*')}},
 'EBA-GL-2019-02':{'title':'EBA/GL/2019/02, Guidelines on outsourcing arrangements','version':'Riktlinjer 25 februari 2019','url':EBA+'documents/10180/2551996/38c80601-f5d7-4855-8ba3-702423665479/EBA%20revised%20Guidelines%20on%20outsourcing%20arrangements.pdf',
  'units':{'1':(r'Subject matter',r'Addressees'),'28':(r'28\. As a .*',r'29\. .*'),'35':(r'35\. The outsourcing .*',r'36\. .*'),'h|sct_13':(r'13 Contractual phase',r'14 Oversight of .*')}},
 'EBA-GL-2022-03':{'title':'EBA/GL/2022/03, Guidelines on common procedures and methodologies for the supervisory review and evaluation process (SREP) and supervisory stress testing','version':'Riktlinjer 18 mars 2022','url':EBA+'document_library/Publications/Guidelines/2022/EBA-GL-2022-03%20Revised%20SREP%20Guidelines/1028500/Final%20Report%20on%20Guidelines%20on%20common%20procedures%20and%20methodologies%20for%20SREP%20and%20supervisory%20stress%20testing.pdf',
  'units':{'1':(r'1\.1\. Subject matter',r'1\.2\. Definitions'),'235':(r'235\. .*',r'236\. .*')}},
 'EBA-GL-2021-05':{'title':'EBA/GL/2021/05, Guidelines on internal governance under Directive 2013/36/EU','version':'Riktlinjer 2 juli 2021','url':'https://eba.europa.eu/sites/default/files/document_library/Publications/Guidelines/2021/1016721/Final%20report%20on%20Guidelines%20on%20internal%20governance%20under%20CRD.pdf',
  'units':{'1':(r'Subject matter',r'Addressees'),'19':(r'19 Internal control functions',r'20 Risk management function'),'155':(r'155\. .*',r'156\. .*')}},
 # Den svenska texten har ett stycke mer före ändringarna än den engelska. Nycklarna följer den svenska.
 'EBA-GL-2026-05':{'title':{'sv':'EBA/GL/2026/05, riktlinjer om ändring av riktlinjerna EBA/GL/2016/07 om tillämpningen av definitionen av fallissemang','en':'EBA/GL/2026/05, Guidelines amending Guidelines EBA/GL/2016/07 on the application of the definition of default'},
  'version':'Tillämplig från och med den 19 oktober 2026. Den engelska texten numrerar punkterna ett steg lägre','url':EBA+'2026-07/35b162ff-9373-4fdb-87f2-7b775e1c2cfd/Amending%20GL%20on%20Definition%20of%20Default%20%28EBA%20GL%202026%2005%29_SV.pdf',
  'units':{'1':(r'8\. Riktlinjerna EBA/GL/2016/07 .*',r'9\. ?Led d .*'),**{str(n):(rf'{n}\. ?(?:Led|Punkt|Rubriken) .*',rf'{n+1}\. ?(?:Led|Punkt|Rubriken) .*|(?!)') for n in range(9,25)}},
  'en':{'url':EBA+'2026-05/35b162ff-9373-4fdb-87f2-7b775e1c2cfd/Amending%20Guidelines%20on%20definition%20of%20default.pdf',
   'units':{'1':(r'7\. Guidelines EBA/GL/2016/07 .*',r'8\. ?Point .*'),**{str(n+1):(rf'{n}\. ?(?:Point|Paragraph|The title) .*',rf'{n+1}\. ?(?:Point|Paragraph|The title) .*|4\. Accompanying documents') for n in range(8,24)}}}},
 'EBA-GL-2017-11':{'title':'EBA/GL/2017/11, Guidelines on internal governance','version':'Riktlinjer 21 mars 2018','url':EBA+'documents/10180/2164689/531e7d72-d8ff-4a24-a69a-c7884fa3e476/Guidelines%20on%20Internal%20Governance%20%28EBA-GL-2017-11%29_EN.pdf',
  'units':{'1':(r'Subject matter',r'Addressees'),**{str(n):(rf'{n}\. .*',rf'{n+1}\. .*') for n in (201,202,204,205,206,207)},'22':(r'22 Internal audit function',r'(?:23 .*|Title VI.*)')}},
}
SEE=' Texten återges inte här. Öppna originalet hos ECB.'
HEADINGS={
 'ECB-OND-2022':{'title':'ECB Guide on options and discretions available in Union law','version':'ECB, mars 2022','url':'https://www.bankingsupervision.europa.eu/ecb/pub/pdf/ssm.supervisory_guides2022_ond.en.pdf',
  'units':{'II.3':[[-1,'Section II, Chapter 3: Capital requirements'],[-1,'8. IMPLEMENTATION OF THE INTERNAL MODEL METHOD'],[0,SEE.strip()]]}},
 'ECB-EGMA-2017':{'title':'ECB guide on materiality assessment (EGMA)','version':'ECB, september 2017','url':'https://www.bankingsupervision.europa.eu/ecb/pub/pdf/ssm.egma_guide_201709.en.pdf',
  'units':{'3.10':[[-1,'3.10 Classification examples'],[0,SEE.strip()]]}},
}
NOISE=re.compile(r'^(?:\d{1,3}|(?:\d+ )?OJ L .*)$')
LABEL=re.compile(r'^(?:\((?:[a-z]{1,4}|\d{1,2})\)(?! (?:and|to|or) \()|\d{1,3}\.|[-–•]|[a-z]\.|\d+\))\s')
# Brödtext som följer direkt efter rubriken utan tomrad.
OPENING=re.compile(r'Competent authorities shall apply the relevant|Where, in accordance with Article 363|These guidelines aim at')
DEEP=re.compile(r'^\((?:i{1,3}|iv|vi{0,3}|ix|x)\)\s')

def text(url,path):
    if not path.exists():
        with urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'Mozilla/5.0'}),timeout=90) as r:path.write_bytes(r.read())
    return subprocess.run(['pdftotext','-layout',str(path),'-'],check=True,capture_output=True,text=True).stdout

def rows(lines,head,running=(),words=frozenset()):
    """Slå ihop raderna till stycken. Ett nytt stycke börjar vid beteckning, tomrad eller punktlista."""
    out=[];gap=False
    for raw in lines:
        line=re.sub(r'\s+',' ',raw.replace('\u00ad','-').replace('ﬀ','ff')).strip()
        if not line:gap=True;continue
        if NOISE.match(line) or line in running:continue
        # Ett stycke som bryts av sidslut fortsätter på nästa sida.
        fresh=LABEL.match(line) or head and len(out)==1 and OPENING.match(line) or gap and (not out or re.search(r'[.:;]$',out[-1][1]) or head and len(out)==1 and not re.fullmatch(r'Article \d+',out[0][1])) or re.match(r'PART [IVX]+\b',line)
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
        else:out[-1][1]+=('' if re.search(r'\d–$',out[-1][1]) else ' ')+line
        gap=False
    if head:out[0][0]=-1
    return out

# Fotnotstecken som pdftotext fogar ihop med ordet före, kontrollerade mot sidan.
GLUED=[('2013/36/EU20,','2013/36/EU,'),('2015/2366 21 ,','2015/2366,'),('2009/110/EC 22 by','2009/110/EC by'),('2013/36/EU5,','2013/36/EU,'),('2013/36/EU 2 to','2013/36/EU to')]
def plain(body):
    for row in body:
        for a,b in GLUED:row[1]=row[1].replace(a,b)
    return body

def packs(cache):
    result={}
    for code,d in PDF.items():
        result[code]={**{k:d[k] for k in('title','version','url')},'units':read(code,d,cache)}
        if 'en' in d:result[code].update(sv=result[code]['units'],units=read(code+'.en',d['en'],cache))
    result.update(HEADINGS)
    return result

def read(code,d,cache):
        lines=text(d['url'],cache/(code+'.pdf')).replace('\f','\n').split('\n')
        flat=[re.sub(r'\s+',' ',x.replace('\u00ad','-')).strip() for x in lines];units={}
        # Sidhuvudet återkommer på många sidor.
        count=collections.Counter(flat);running={x for x in flat if x.isupper() and len(x)>12 and count[x]>4};words=frozenset(re.findall(r'\w+',' '.join(flat).lower()))
        for key,(a,b) in d['units'].items():
            # Innehållsförteckningen kommer först. Den sista förekomsten är texten.
            start=[i for i,x in enumerate(flat) if re.fullmatch(a,x)][-1]
            stop=next((i for i in range(start+1,len(flat)) if re.fullmatch(b,flat[i])),len(flat))
            units[key]=plain(rows(lines[start:stop],not re.match(r'\\\(|\d+\\\. ',a) or a.endswith('matter') or a.endswith('application'),running,words))
        return units

if __name__=='__main__':
    import sys
    for code,d in packs(pathlib.Path(sys.argv[1])).items():
        for key,body in d['units'].items():
            print('==',code,key,len(body),sum(len(t) for _,t in body))
            for depth,t in body[:3]+[[9,'…']]+body[-2:]:print('  ',depth,t[:150])
