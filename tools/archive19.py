"""Run at the project root before node build.mjs to embed reproducible project sources."""
import subprocess,zipfile,hashlib,json
from pathlib import Path
def digest(path):return hashlib.sha256(Path(path).read_bytes()).hexdigest()
streams=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import {planPack} from './packing.mjs';console.log(JSON.stringify(planPack()))"]))
for e in streams:e['sha256']=digest(e['path'])
art=json.loads(Path('assets/art.json').read_bytes())+json.loads(Path('assets/galleryR11.json').read_bytes())
media=['assets/fortress.png']+['assets/'+str(a['objectID'])+'.jpg' for a in art]
music=[{'path':str(p),'sha256':digest(p)} for p in sorted(Path('music').glob('suite*.mp3'))]
assert len(music)==10
index={'music':music,'streams':streams,'media':[{'path':p,'sha256':digest(p)} for p in media]}
Path('tools/index19.json').write_text(json.dumps(index,separators=(',',':')))
items=[]
for pat in ['src/*','assets/**/*.json','collection/manifest.json','textures/sources.json','tests/atlas16.js','tests/*.mjs','tests/*.py','tests/run16.sh','tests/constants.json','tests/run13.json','tests/run16.json','tests/fracture12.json','tools/*19.py','tests/run19.sh','audit19.json','tests/run18.sh','tools/index19.json','tests/*.json','tests/run17.sh','docs/*.md','docs/*.txt','tools/assets11.json','tests/*.md','build.mjs','report19.mjs','packing.mjs','package*.json']:
    items.extend([p for p in Path('.').glob(pat) if p.is_file() and ".tmp." not in p.name])
with zipfile.ZipFile('source19.zip','w',compression=zipfile.ZIP_DEFLATED,compresslevel=7) as out:
    for p in sorted(set(items)):out.write(p)
    assert 'src/game.js' in out.namelist() and 'assets/extra/manifest.json' in out.namelist()
print('Source entries',len(items),'streams',len(streams),'media',len(media))
