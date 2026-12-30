// One elevation score per named room, in campaign order. Values govern
// cross section, vault, landing, cornice, ribs, lighting and ornament.
const scores=[
 '70 41 11 35 63 02 19 78 50 24 47 39 25 10 60 09 30 54 31 15 85 42 27 22 16 86 37 29 44 07 32 38 57 80 49 64',
 '01 28 18 48 53 45 07 11 13 26 23 25 30 67 64 14 19 41 50 72 47 29 20 44 86 78 76 05 16 35 27 22 69 56 31 43',
 '63 46 16 25 12 40 57 65 08 30 75 51 03 28 79 42 49 04 35 22 01 24 27 71 50 38 10 17 72 85 34 26 45 53 08 33',
 '18 03 72 34 36 12 09 38 67 79 39 15 60 13 25 17 30 41 08 23 48 50 59 71 19 28 43 21 57 64 16 55 56 29 77 35',
 '07 22 50 41 11 03 13 26 05 09 12 63 06 17 46 84 28 51 58 36 02 43 27 64 37 23 55 87 08 16 59 49 78 35 15 25',
 '31 05 16 22 12 79 33 32 23 18 11 38 39 52 28 19 46 04 26 09 51 64 48 29 17 57 71 80 62 35 50 56 14 34 86 45',
 '25 55 44 07 12 22 57 39 33 29 05 11 10 24 48 08 37 17 16 34 30 56 49 63 04 27 64 42 23 85 09 78 41 36 59 02',
 '77 22 42 51 23 15 64 25 29 85 32 38 05 72 19 16 47 50 69 10 11 35 39 28 31 78 71 43 86 36 20 27 48 57 79 09',
 '46 29 31 58 05 32 85 22 09 57 41 56 42 78 71 44 19 65 30 86 27 08 76 49 17 02 64 14 33 21 51 01 15 28 07 35'
].map(s=>s.split(' ').map(Number))
for(const [f,list] of scores.entries()){
  for(let i=36;i<140;i++)list.push((list[i%36]+(i*17+f*11)%83)%88)
}
export function cove(f,i,j){
 const n=(scores[f-1][i]*7+f*13+i*3+j*23)%37
 return .43+n*.034
}
export function archPlan(f,id,name){
 let seed=f*99341+id*3061
 for(const s of name)seed=(Math.imul(seed,31)+s.charCodeAt(0))>>>0
 let state=seed
 const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)
 const code=scores[f-1][id],axis=(code+f)%2,top=5.63+rand()*.58,spring=4.46+rand()*.65
 return {code,axis,top,spring,seed,rand}
}

export function ceiling(code,axis,top,spring){
 const {PI,pow,sqrt,max,min,abs,cos}=Math
 const kind=code%7
 const barrel=(x,z)=>{
  const u=max(0,1-x*x/33.64),v=max(0,1-z*z/33.64)
  const b=axis?u:v,k=axis?v:u
  switch(kind){
   case 0:return sqrt(b)*(.94+.06*k)
   case 1:return pow(u*v,.42)
   case 2:return sqrt(max(u,v))*.8+.2*min(u,v)
   case 3:return (1-abs(1-sqrt(b))**1.8)*(.66+.34*k)
   case 4:return min(1,3.2*min(u,v))*.94+.06*u*v
   case 5:return pow(min(u,v),.59)
   default:return sqrt(b)*(.79+.21*cos(PI*(1-k)*3))
  }
 }
 const roof=(x,z)=>spring+(top-spring)*barrel(x,z)
 return {kind,barrel,roof}
}

// Building phases. The island's original stonework survives behind a layer
// of timber panelling and later conversions to a theatre and power station.
export function period(f,code,entrance,boss){
 const type=[
  'norman','segment','bulkhead','stepped','lancet','proscenium','lintel','ogive','tudor'
 ][f-1]
 const w=(code*17%23)/23,grand=entrance||boss
 const rise=[.74+w*.29,.36+w*.34,.32,.41,.93+w*.17,.26+w*.28,.06,1.04,.52+w*.15][f-1]
 const base=[1.18,.94,.67,1.04,.62,1.1,.86,.88,1.22][f-1]+w*.16
 const crown=[4.26,4.04,4.31,4.16,4.24,4.22,4.12,4.25,4.08][f-1]
 // At every point we preserve the 2.90 m clear width at shooting height.
 function intrados(u){
  const x=Math.abs(2*u-1)
  if(type==='bulkhead')return 3.25-rise*Math.max(0,(x-.78)/.22)
  if(type==='stepped')return 3.25-rise*(.38*Math.min(1,Math.max(0,(x-.61)/.06))+.62*Math.min(1,Math.max(0,(x-.88)/.06)))
  if(type==='lintel')return 3.25
  if(type==='lancet'||type==='ogive')return 3.25-rise*(1-Math.sqrt(Math.max(0,1-x*(.53+.47*x))))
  if(type==='tudor')return 3.25-rise*(1-Math.sqrt(Math.max(0,1-x**3.4))) - .12*x*(1-x)
  return 3.25-rise*(1-Math.sqrt(Math.max(0,1-x*x)))
 }
 const fluted=f===2||f===8||(f===1&&!entrance&&code%3===0)
 return {type,base,crown,intrados,fluted,grand}
}
