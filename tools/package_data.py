"""Skapa fristående läsdata från den arkiverade versionen, utan äldre programkod."""
import json,re,hashlib,gzip,sys
from pathlib import Path
src=Path('data/kalltexter-2026-12-03.txt')
date=sys.argv[1] if len(sys.argv)>1 else '2026-12-12'
out=Path('data')/date
out.mkdir(exist_ok=True)
def digest(b):return hashlib.sha256(b).hexdigest()
raw=src.read_bytes()
old=raw.decode('utf-8')
def between(a,b):
    i=old.index(a)+len(a)
    return old[i:old.index(b,i)]
def js(o):return json.dumps(o,ensure_ascii=False,separators=(',',':'))
manifest=dict(format=1,date=date,archive=src.name,origin=digest(raw),units=[])
def save(kind,key,text):
    content=text.encode()
    path=key+'.gz'
    packed=gzip.compress(content,compresslevel=7,mtime=0)
    if gzip.decompress(packed)!=content:raise ValueError(key)
    files=[]
    for i in range(0,len(packed),340000):
        file=path if len(packed)<=340000 else path+'.%02d'%(i//340000)
        (out/file).write_bytes(packed[i:i+340000])
        files.append(file)
    manifest['units'].append(dict(type=kind,key=key,files=files,sha256=digest(packed),bytes=len(packed)))
    print(key,len(packed))
head='<div class="doc" id="doc-crr"'
docs=head+between(head,'</main>')
parts=re.split(r'(?=<div class="doc" id="doc-[a-z0-9]+")',docs)[1:]
assert ''.join(parts)==docs and len(parts)==9
for part in parts:
    k=part.split('id="doc-')[1].split('"')[0]
    if k=='hval':
        part,ext=part.split('<div class="doc extdoc"',1)
        save('doc','hval',part)
        save('doc','cross','<div class="doc extdoc"'+ext)
    else:save('doc',k,part)
save('toc','toc',between('<div id="tocs">','</div>\n    <div id="results"'))
meta={k:json.loads(between('\nconst '+k+'=',';\n')) for k in ('META','EXTM','CRRV','VARS')}
save('meta','versions',js(meta.pop('VARS')))
save('meta','sources',js(meta))
packs=re.findall(r'<script type="text/plain" class="enpack" data-k="([\w-]+)">([A-Za-z\d+/=]+)</script>',old)
assert len(packs)==47
# Läs språken ur det publicerade arkivet utan att duplicera dem.
blocks=list(re.finditer(rb'<script type="text/plain" class="enpack" data-k="([\w-]+)">([A-Za-z\d+/=]+)</script>',raw))
assert len(blocks)==len(packs)
start=blocks[0].start()
end=blocks[-1].end()
manifest['english']={'start':start,'end':end,'sha256':digest(raw[start:end]),'keys':[k for k,_ in packs]}
for k in ('eut','fordjupning','datum'):
    file=Path('data')/(k+'-'+date+'.json')
    if k=='fordjupning' and date=='2026-12-12':file=Path('data/fordjupning-5.4-2026-12-12.json')
    manifest[k]=dict(path='../'+file.name,sha256=digest(file.read_bytes()))
(out/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8',newline='\n')
print(sum(u['bytes'] for u in manifest['units']),'bytes')

