from pathlib import Path
import json,sys
R=Path(sys.argv[1])
def data(name):return json.loads((R/name).read_text())
g=json.loads(Path('src/layout15.js').read_text().split('export const galleries=')[1].strip().rstrip(';'))
c=json.load(open('tests/run16.json'))
a={'version':'NinthNight R16','base':'NinthNight R15','outerMeters':[240,120],'courtMeters':[120,72],'sectorsPerFloor':140,'salonsPerFloor':[len(f['salons']) for f in g],'enemiesWithReinforcements':[e['kills'] for e in c['campaigns'][0]['floors'][:9]],'campaign':'tests/run16.json','campaignHz':60,'contactAndWeather':data('stock16.log'),'adjacent':data('adjacent16.json'),'collection':data('collection-audit16.json'),'roomsOnlyCpu':json.loads((R/'turn3.log').read_text().strip().splitlines()[-1]),'limits':['CPU timing excludes GPU submission and rendering','No sustained 60 FPS certification','No interactive 8K hardware test','Garden and shore are observation sites, outside the combat map']}
Path('audit16.json').write_text(json.dumps(a,ensure_ascii=False,indent=2))
