// Execute production logic without GPU rendering. Each independent campaign
// receives its own Node process to catch any accidental global state leaks.
// Usage from project root: node tests/replay15.mjs
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {writeFileSync, readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
const fixture=name=>fileURLToPath(new URL('./'+name,import.meta.url))
const collected=process.argv[2]
const run=(module,env={},name=module)=>{
  if(collected)return JSON.parse(readFileSync(collected+'/'+name+'.json','utf8'))
  const result=execFileSync(process.execPath,['--max-old-space-size=144',fixture(module+'.mjs')],{env:{...process.env,HURT:'',TESTS:'',NN_TRACE:'',DIAG:'',...env},encoding:'utf8'})
  return JSON.parse(result)
}
const campaigns=[]
let exactReplays=0
for(let i=0;i<3;i++){
 const a=run('campaign15',{LEVEL:String(i)},'story'+i)
 assert.equal(a.difficulty,['easy','normal','hard'][i])
 assert(a.finished)
 assert.equal(a.totals.kills,174)
 assert.equal(a.totals.rooms,324)
 assert.equal(a.totals.kits,54)
 assert.equal(a.totals.notes,27)
 assert.equal(a.totals.bossKills,9)
 assert.equal(a.floors.length,10)
 const b=run('campaign15',{LEVEL:String(i)},'replay'+i)
 assert.deepEqual(a,b)
 exactReplays++
 campaigns.push(a)
}
const extra={...run('campaign15',{TESTS:'1'},'controls15'),doors:run('doors15'),explosives:run('gadgets15'),equipment:run('equipment15'),motion:run('motion14')}
assert.equal(extra.doors.fail,0)
assert.equal(extra.explosives.mine.tripped,1)
assert(extra.motion.hands>1000)
const result={seed:90217,hz:60,campaigns,...extra,exactReplays}
writeFileSync(fixture('run15.json'),JSON.stringify(result,null,2)+'\n')
console.log(JSON.stringify(campaigns.map(c=>[c.difficulty,c.totals.kills,c.totals.lowestHP,c.totals.steps])))
