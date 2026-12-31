import {galleries} from './layout15.js'
import {room,cell} from './grid15.js'
// Only accept the campaign's persistent fields. Never construct HTML,
// actor state or navigation from an imported file.
import {fresh} from './session.js'
import {weapons} from './arsenal17.js'
const integer=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max
const four=a=>Array.isArray(a)&&a.length===4
export function notes(a){
 return Array.isArray(a)?[...new Set(a.filter(n=>integer(n,0,26)))]:[]
}
export function checkpointOf(s){
 if(!s||!integer(s.floor,1,10)||!integer(s.hp,1,100)||!integer(s.index,0,3))return null
 const g=fresh()
 for(const k of ['mag','reserve','unlocked'])if(!four(s[k]))return null
 if(s.unlocked.some(v=>typeof v!=='boolean')||!s.unlocked[0]||!s.unlocked[1]||!s.unlocked[s.index])return null
 if(s.loadout!==undefined){
  if(!four(s.loadout)||new Set(s.loadout).size!==4||!s.loadout.every(k=>integer(k,0,weapons.length-1)))return null
  g.loadout=s.loadout.slice()
 }
 if(s.stowed17!==undefined){
  if(!Array.isArray(s.stowed17)||s.stowed17.length!==weapons.length)return null
  for(let k=0;k<weapons.length;k++){
   const v=s.stowed17[k]
   if(v===null)continue
   if(g.loadout.includes(k)||!Array.isArray(v)||v.length!==2||!integer(v[0],0,weapons[k].cap)||!integer(v[1],0,100000))return null
   g.stowed17[k]=v.slice()
  }
 }
 if(s.mag.some((n,i)=>!integer(n,0,weapons[g.loadout[i]].cap))||s.reserve.some(n=>!integer(n,0,100000)))return null
 for(const k of ['kills','hits','shots'])if(!integer(s[k],0,1e9))return null
 if(s.hits>s.shots||!Number.isFinite(s.secs)||s.secs<0||s.secs>1e10)return null
 if(!Array.isArray(s.notes)||notes(s.notes).length!==s.notes.length)return null
 for(const k of Object.keys(g))if(!['ordnance','loadout','stowed17'].includes(k))g[k]=Array.isArray(s[k])?s[k].slice():s[k]
 if(s.ordnance!=null){
  if(!Array.isArray(s.ordnance)||s.ordnance.length!==3||!s.ordnance.every((v,i)=>integer(v,0,[4,2,3][i])))return null
  g.ordnance=s.ordnance.slice()
 }
 if(s.resume15!=null){
  const r=s.resume15,range=(a,n,hi)=>Array.isArray(a)&&a.length<=n&&a.every(x=>integer(x,0,hi))
  if(!r||typeof r!=='object'||r.floor!==g.floor||g.floor>9||!r.spot)return null
  // Earlier exports have a different room graph. Keep floor, equipment
  // and the notebook. Discard only the stale intra-floor coordinates.
  if(r.map16==null&&Array.isArray(r.health)&&r.health.length<40){delete g.resume15;return g}
  const {x,z,yaw,pitch}=r.spot,spots=galleries[g.floor-1].saves
  if(![x,z,yaw,pitch,r.clock].every(Number.isFinite)||Math.abs(yaw)>1e8||Math.abs(pitch)>1.6||r.clock<0||r.clock>1e10)return null
  if(!spots.includes(r.station)||room(x,z)!==r.station||Math.hypot(x-cell(r.station).x,z-cell(r.station).z)>.01)return null
  if(!range(r.beacons,3,139)||!r.beacons.includes(r.station)||!r.beacons.every(v=>spots.includes(v))||!range(r.entered,140,139)||!range(r.items,20,19))return null
  if(!integer(r.phase,0,1)||!Array.isArray(r.health)||!r.health.length||r.health.length>128||!r.health.every(v=>Number.isFinite(v)&&v>=0&&v<=5000))return null
  g.resume15={map16:140,spot:{x,z,yaw,pitch},floor:g.floor,station:r.station,phase:r.phase,clock:r.clock,beacons:[...new Set(r.beacons)],entered:r.entered.slice(),items:r.items.slice(),health:r.health.slice()}
 }
 return g
}
export function readProgress(data){
 if(!data||data.game!=='NinthNight'||data.format!==1||!integer(data.unlocked,1,9))throw Error('文件版本不符')
 const save=checkpointOf(data.save)
 if(data.save!==null&&!save)throw Error('无效的进层记录')
 const seen=notes(data.notes)
 if(!Array.isArray(data.notes)||seen.length!==data.notes.length)throw Error('档案编号无效')
 return {save,notes:seen,unlocked:Math.max(data.unlocked,Math.min(9,save?.floor||1))}
}
export function preferences(s,mobile){
 const out={meter:false,sens:1,fx:true,look:0,ev:0,glow:1,grain:.63,edition:19,music:.68,tier:2,res:2,diff:1,mute:false,guide:true,tint:0,scale:1}
 if(!s||typeof s!=='object')return out
 for(const key of ['meter','fx','guide','mute'])if(typeof s[key]==='boolean')out[key]=s[key]
 for(const [key,values] of Object.entries({look:[0,1,2],ev:[-1,-.5,0,.5,1],glow:[0,.55,1,1.6],grain:[0,.63,1],diff:[0,1,2],tint:[0,1,2,3,4]}))if(values.includes(s[key]))out[key]=s[key]
 // Retain controls, save slots and accessibility. R12's automatically
 // selected 84/100 percent is not a user choice of the R13 graphics tier.
 if([13,14,15,16,17,18,19].includes(s.edition)){
  if([0,1,2].includes(s.tier))out.tier=s.tier
  if([.65,.84,1,1.2,1.4,2,8].includes(s.res))out.res=s.res
 }
 for(const [key,min,max] of [['sens',.3,2.4],['scale',.7,1.6],['music',0,1]])if(Number.isFinite(s[key])&&s[key]>=min&&s[key]<=max)out[key]=s[key]
 return out
}
