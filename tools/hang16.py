import json,sys,pathlib
f=pathlib.Path('src/hanging11.js')
works=json.loads(f.read_text().split('export const hanging=')[1].rstrip().rstrip(';'))
queue=iter(sum(sum(works,[]),[]))
slots=json.load(open(sys.argv[1]))
assert len(slots)==280
picks=[[] for a in slots]
for floor in [0,140]:
 ranking=[]
 for i in range(floor,floor+140):
  choices=sorted([(w*h,j) for j,(w,h) in enumerate(slots[i])],reverse=True)
  for rank,(a,j) in enumerate(choices):ranking.append((a/(rank+1)**1.75+100*(rank==0),i,j))
 for _,i,j in sorted(ranking,reverse=True)[:300]:picks[i].append(j)
rows=[[next(queue) for j in p] for p in picks]
assert len(set(sum(rows,[])))==600
f.write_text('// Measured bays, then museum inventory in display order.\nexport const paired='+json.dumps(picks)+'\nexport const hanging='+json.dumps([rows[:140],rows[140:]])+'\n')
