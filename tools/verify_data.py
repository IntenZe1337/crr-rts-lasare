"""Kontrollera alla delar i paketet och jämför med arkivet utan att exekvera det."""
from pathlib import Path
import gzip,hashlib,json,re
root=Path(__file__).resolve().parents[1]
folder=root/'data'/'2026-12-12'
manifest=json.loads((folder/'manifest.json').read_text(encoding='utf-8'))
def read(file,h):
    b=file.read_bytes()
    assert hashlib.sha256(b).hexdigest()==h,file
    return b
archive=read(folder.parent/manifest['archive'],manifest['origin']).decode()
for item in ('datum','eut','fordjupning'):
    e=manifest[item]
    json.loads(read(folder/e['path'],e['sha256']))
docs=[];packs={}
for entry in manifest['units']:
    b=b''.join((folder/f).read_bytes() for f in entry['files'])
    assert len(b)==entry['bytes'] and hashlib.sha256(b).hexdigest()==entry['sha256'],entry['key']
    value=gzip.decompress(b).decode()
    if entry['type']=='doc':docs.append(value)
    elif entry['type']=='toc':assert value in archive
    else:
        items=json.loads(value)
        if entry['key']=='versions':items={'VARS':items}
        for k,v in items.items():assert v==json.loads(archive.split('\nconst '+k+'=')[1].split(';\n')[0])
assert ''.join(docs)==archive[archive.index('<div class="doc" id="doc-crr"'):].split('</main>')[0]
en=manifest['english']
raw=archive.encode()[en['start']:en['end']]
assert hashlib.sha256(raw).hexdigest()==en['sha256']
packs=dict(re.findall(r'<script type="text/plain" class="enpack" data-k="([\w-]+)">([A-Za-z\d+/=]+)</script>',raw.decode()))
assert list(packs)==en['keys']
assert packs==dict(re.findall(r'<script type="text/plain" class="enpack" data-k="([\w-]+)">([A-Za-z\d+/=]+)</script>',archive))
print('Alla källkomponenter stämmer med arkivet. Kontrollerade språkpaket',len(packs))

# Det daterade tillägget ersätter PD/LGD i båda språken när läsaren startar.
import base64
boot=(root/'app'/'boot.js').read_text(encoding='utf-8')
name,checksum=re.search(r"const pd=\{path:'([^']+)',sha256:'([a-f0-9]{64})'",boot).groups()
pd=json.loads(read(folder/name,checksum))
assert pd['document']=='EBA/GL/2017/16' and pd['edition']=='2018-04-23'
def decode_pd(lang):
    return gzip.decompress(base64.b64decode(pd[lang],validate=True)).decode()
sv=decode_pd('sv')
en=json.loads(decode_pd('en'))
assert all(src['url'] in sv for src in pd['sources'].values())
assert set(en)=={f'gpd-{n}' for n in range(1,222)}
def parts(text):
    return re.findall(r' id="(?:en_)?(gpd-\d+(?:-[a-z0-9]+)*)"',text)
assert parts(sv)==parts(''.join(en.values()))
assert len(set(parts(sv)))==len(parts(sv))==460
for anchor in re.findall(r'href="#(gpd-[^"]+)"',''.join(en.values())):
    assert f'id="{anchor}"' in sv,anchor
print('EBA/GL/2017/16 • 221 punkter och 239 underindelningar på båda språken')
