import random,json
from pathlib import Path
tiles=[(x,z) for z in range(10) for x in range(20) if not (5<=x<15 and 2<=z<8)]
N=len(tiles)
def at(x,z):return idx.get((x,z),-1)
idx={p:i for i,p in enumerate(tiles)}
pairs=[(i,k) for i,(x,z) in enumerate(tiles) for k in [at(x+1,z),at(x,z+1)] if k>=0]
shapes=[[(0,0),(0,1),(1,1)],[(0,0),(0,1),(1,1),(2,1)],[(1,0),(0,1),(1,1),(2,1)],[(0,0),(1,0),(1,1),(2,1)],[(0,0),(1,0)],[(0,0),(1,0),(2,0)]]
def build(f,seed):
 r=random.Random(f*8192+seed)
 ax,az=[(1,1),(16,6),(1,6),(17,1),(0,4),(15,0),(2,4),(16,4),(1,0)][f-1]
 arena=[at(ax+i,az+j) for j in range(2) for i in range(3)]
 start=at([8,12,10,7,12,13,6,9,8][f-1],[9,0,0,9,9,9,0,9,9][f-1])
 boss=arena[r.choice([0,2,3,5])]
 zones=[arena];used=set(arena)
 for k in [2,3,1,0]*4+[4,5,4,4,0]*3:
  for trial in range(95):
   dx,dz=r.choice(tiles);sx,sz=r.choice([1,-1]),r.choice([1,-1]);flip=r.randint(0,1)
   v=[at(dx+sx*(j if flip else i),dz+sz*(i if flip else j)) for i,j in shapes[k]]
   if -1 not in v and not set(v)&used:
    used.update(v);zones.append(v);break
 zones+=[[i] for i in range(N) if i not in used]
 group={i:k for k,L in enumerate(zones) for i in L}
 wide=[[i,j] for i,j in pairs if group[i]==group[j]]
 links=[[] for _ in tiles]
 def add(i,j):links[i].append(j);links[j].append(i)
 for i,j in wide:add(i,j)
 parent=list(range(len(zones)))
 def root(a):
  while a!=parent[a]:a=parent[a]
  return a
 candidates=[p for p in pairs if group[p[0]]!=group[p[1]]];r.shuffle(candidates)
 rest=[]
 for i,j in candidates:
  a,b=root(group[i]),root(group[j])
  if a!=b:add(i,j);parent[a]=b
  else:rest.append((i,j))
 rest.sort(key=lambda p:len(links[p[0]])+len(links[p[1]])+r.random()*2)
 for i,j in rest[:21]:add(i,j)
 def path(start):
  paths={start:[start]};q=[start]
  for i in q:
   for j in links[i]:
    if j not in paths:paths[j]=paths[i]+[j];q.append(j)
  return paths
 p=path(start)
 route=p[boss]
 if not (35<=len(route)<=50) or len(p)!=N or len(links[start])<2:return None
 if len(route)-min(len(p[i]) for i in arena)>5:return None
 if sum(j not in arena for i in arena for j in links[i])<3:return None
 taken=set([start]+arena)
 def take(t):
  i=min((a for a in route[1:] if a not in taken),key=lambda a:abs(route.index(a)-t*(len(route)-1)))
  taken.add(i);return i
 saves=[take(t) for t in [.224,.488,.769]]
 kits=[take((k+.62)/10.9) for k in range(10)]
 notes=[take(t) for t in [.14,.512,.702]]
 distances={i:path(i) for i in range(N)}
 while len(kits)<20:
  k=max((i for i in range(N) if i not in taken),key=lambda i:min(len(distances[i][j]) for j in kits))
  taken.add(k);kits.append(k)
 return dict(start=start,boss=boss,arena=arena,route=route,links=links,wide=wide,kit=kits,notes=notes,saves=saves,salons=zones)
out=[]
for f in range(1,10):
 for seed in range(10000):
  v=build(f,seed)
  if v:break
 assert v
 print(f,len(v['route']),len(v['salons']),len(v['wide']),v['start'],v['boss'])
 out.append(v)
Path('src/layout15.js').write_text('// R16 · 20 × 10 outer grid with a 10 × 6 sunken court. See tools/castle16.py\nexport const galleries=[\n'+',\n'.join(json.dumps(v,separators=(',',':')) for v in out)+'\n]\n')
