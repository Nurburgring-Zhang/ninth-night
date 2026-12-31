// Run from the project root: node tests/replay19.mjs
// Two separate processes per difficulty, fixed 60 Hz production simulation.
// A supplied directory may contain the same raw JSON outputs from CI.
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {writeFileSync,readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
const fixture=name=>fileURLToPath(new URL('./'+name,import.meta.url))
const collected=process.argv[2]
const run=(module,env={},name=module)=>{
 if(collected)return JSON.parse(readFileSync(collected+'/'+name+'.json','utf8'))
 const result=execFileSync(process.execPath,['--max-old-space-size=180',fixture(module+'.mjs')],{
   env:{...process.env,HURT:'',TESTS:'',NN_TRACE:'',DIAG:'',HZ:'60',...env},encoding:'utf8'})
 return JSON.parse(result)
}
const campaigns=[]
let exactReplays=0
for(let i=0;i<3;i++){
 const a=run('campaign16',{LEVEL:String(i)},'live'+i)
 assert.equal(a.difficulty,['easy','normal','hard'][i])
 assert(a.finished);assert.equal(a.hz,60)
 assert.equal(a.totals.kills,684)
 assert.equal(a.totals.rooms,1260)
 assert.equal(a.totals.kits,180)
 assert.equal(a.totals.notes,27)
 assert.equal(a.totals.bossKills,9)
 assert.equal(a.floors.length,10)
 for(let n=0;n<9;n++){
  const f=a.floors[n]
  assert.equal(f.kills,60+4*n)
  assert.equal(f.rooms,140)
  assert.equal(f.kits,20)
  assert.equal(f.bossKills,1)
 }
 const b=run('campaign16',{LEVEL:String(i)},'check'+i)
 assert.deepEqual(a,b)
 exactReplays++
 campaigns.push(a)
}
const result={seed:90217,hz:60,campaigns,exactReplays}
writeFileSync(fixture('run19.json'),JSON.stringify(result,null,2)+'\n')
console.log(JSON.stringify(campaigns.map(c=>[c.difficulty,c.totals.kills,c.totals.lowestHP,c.totals.steps])))
