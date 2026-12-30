import {build} from 'esbuild'
import fs from 'node:fs'
const inner=`
import {session,fresh} from './src/session.js'
import {rackHud} from './src/armoryHud17.js'
import {PerspectiveCamera} from 'three'
const mobile=navigator.maxTouchPoints>0
document.body.classList.toggle('mobile',mobile)
const g=session(fresh(),1,()=>{})
window.check=g
const h=rackHud(()=>g,mobile),camera=new PerspectiveCamera(71,innerWidth/innerHeight,.045,880)
window.aimRackTest=key=>{
 const a=g.status,p=g.p,target=g.world.racks[0].targets.find(x=>x.key===key),x=a.eyeX,y=a.eyeY,z=a.eyeZ;
 p.yaw=Math.atan2(x-target.x,z-target.z);p.pitch=Math.atan2(target.y-y,Math.hypot(x-target.x,z-target.z));
 camera.position.set(x,y,z);camera.rotation.set(p.pitch,p.yaw,0,'YXZ');camera.updateMatrixWorld()
 h.render(g,g.status,camera);
 return [rackCard.hidden, rackCard.textContent,rackFocus.firstChild.getAttribute('d')]
}
document.getElementById('home').hidden=true;document.getElementById('hud').hidden=false;
`
let r=await build({stdin:{contents:inner,resolveDir:process.cwd()},bundle:true,minify:true,format:'iife',write:false})
const page=fs.readFileSync('src/index.html','utf8').replace('/*STYLE*/',['style','mobile','gallery','photo'].map(k=>fs.readFileSync('src/'+k+'.css','utf8')).join('\n')).replace('HERO_SRC','data:,').replace('/*PROGRAM*/',()=>r.outputFiles[0].text)
fs.writeFileSync(process.argv[2],page)
