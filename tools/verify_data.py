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
