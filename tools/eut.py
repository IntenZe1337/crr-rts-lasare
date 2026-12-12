"""Bygg EUT-tillägget ur Publikationsbyråns ursprungliga HTML i SV/EN."""
from pathlib import Path
import base64,gzip,hashlib,html,json,re,sys,urllib.request
import lxml.html as lh
cache=Path(sys.argv[1] if len(sys.argv)>1 else '../eut-cache');cache.mkdir(exist_ok=True)
data={'date':'2026-12-12','sources':{},'units':{'SV':{},'EN':{}}}
def flat(el):return re.sub(r'[ \t\n\r]+',' ',el.text_content()).strip()
def para(el,links=False,parent=''):
    raw=html.escape(flat(el))
    if links:
        def link(m):
            t=m[0];n=m[2];id=('crr-' if int(n)>=100 else 'd171-')+n if m[1]=='artikel' else parent+'-'+n
            if m[3]:id+='-'+m[3]
            if m[4]:id+='-'+m[4]
            return f'<a class="x" href="#{id}">{t}</a>'
        raw=re.sub(r'\b(artikel|punkt)\s+(\d+)(?:\.(\d+))?(?:\s+([ab])\b(?!\s+och))?',link,raw)
    return '<p>'+raw+'</p>'
for k,c,expect in [('crr','32013R0575',136),('dcrd','32013L0036',107),('d529','32014R0529',11),('d171','32018R0171',13)]:
 for l in ['SV','EN']:
    url=f'https://eur-lex.europa.eu/legal-content/{l}/TXT/HTML/?uri=CELEX:{c}'
    path=cache/f'{c}-{l}.html'
    if not path.exists():path.write_bytes(urllib.request.urlopen(url,timeout=60).read())
    b=path.read_bytes();doc=lh.fromstring(b)
    data['sources'][k+l]=dict(url=url,sha256=hashlib.sha256(b).hexdigest(),celex=c,lang=l)
    units=data['units'][l]
    pre='en_' if l=='EN' else ''
    def put(id,txt):units[id]=txt
    def unit(id,text,title,num,rec=False):
        if rec:return f'<section class="rct" data-doc="{k}" id="{pre}{id}" data-u="skäl {num}"><div class="pt"><span class="pl">({num})</span><div class="pc">{text}</div></div></section>'
        return f'<article class="art" id="{pre}{id}" data-doc="{k}" data-n="{num}"><h3 class="at"><a class="an" href="#{id}">{"Artikel" if l=="SV" else "Article"} {num}</a><span class="ast">{html.escape(title)}</span></h3>{text}</article>'
    rc=doc.xpath('//*[@id="pbl_1"]/*[starts-with(@id,"rct_")]')
    assert len(rc)==expect
    notes={}
    for i,rec in enumerate(rc,1):
        a,b=rec.xpath('.//td');assert flat(a)==f'({i})'
        id=k+'-s'+str(i);t=para(b)
        for link in b.xpath('.//a[starts-with(@href,"#ntr")]'):
            ref=link.get('href')[1:];el=doc.get_element_by_id(ref).getparent()
            n=flat(link);notes[n]=flat(el)
            t=t.replace(html.escape(n),f'<a class="fnr" title="{html.escape(notes[n])}" href="#{k}-fn-oj{i}-{n[1:-1]}">{n}</a>',1)
        if l=='SV' and k=='d529':
            t=re.sub(r'\bartikel\s+(143|144|312|363)(?:\.(\d+))?',lambda m:f'<a class="x" href="#crr-{m[1]}'+('-'+m[2] if m[2] else '')+'">'+m[0]+'</a>',t)
        if l=='SV' and k=='d171':t=re.sub(r'artikel\s+178\b',r'<a class="x" href="#crr-178">\g<0></a>',t)
        put(id,unit(id,t,'',i,True))
        assert flat(lh.fromstring(units[id]).xpath('.//p')[0])==flat(b)
    put(k+'-ojnotes',notes)
    if k!='d171':continue
    put('d171-title',flat(doc.get_element_by_id('tit_1')))
    intro=doc.get_element_by_id('pbl_1')
    put('d171-intro',''.join(para(x) for x in intro[:4]));put('d171-enact',para(intro[-1]))
    for i in range(1,8):
        node=doc.get_element_by_id('art_'+str(i));id='d171-'+str(i);t=''
        for el in node[2:]:
            if el.tag=='p':t+=para(el,l=='SV',id)
            else:
                n=int(el.get('id').split('.')[-1])
                t+=f'<div class="np" data-ps="1" data-p="{n}" id="{pre}{id}-{n}"><div class="pb">'+''.join(para(y,l=='SV',id) for y in el)+'</div></div>'
        put(id,unit(id,t,flat(node[1]),i))
        assert re.sub(r'\s','',flat(lh.fromstring(units[id])))==re.sub(r'\s','',flat(node))
    put('d171-end',para(doc.get_element_by_id('fnp_1'))+''.join(para(x) for x in doc.xpath('//p[@class="oj-note"]')))
assert data['units']['SV'].keys()==data['units']['EN'].keys()
out=Path('data/eut-2026-12-12.json')
out.write_text(json.dumps({'sources':data['sources'],'body':base64.b64encode(gzip.compress(json.dumps(data['units'],ensure_ascii=False).encode(),mtime=0)).decode()},indent=2),newline='\n')
print(out.stat().st_size,len(data['units']['SV']))
