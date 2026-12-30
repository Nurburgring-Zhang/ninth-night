import {cell,exits,opening,near,at} from './grid15.js'
const px=x=>36+(x+6)*8,pz=z=>36+(z+6)*8
const pos=i=>{const p=cell(i);return [px(p.x),pz(p.z)]}
function stroke(c,x,y,u,v){c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()}
function base(c,s,large,hover=-1){
 const {g,entered,items}=s,{cur,roomPath}=s.status
 c.fillStyle='#061116e8';c.beginPath();c.roundRect(2,2,1988,1028,large?18:52);c.fill()
 c.strokeStyle='#e2cc8d6e';c.lineWidth=large?2:6;c.stroke()
 c.fillStyle='#153129';c.fillRect(516,228,960,576)
 c.save();c.translate(996,516)
 c.lineWidth=2;c.strokeStyle='#719d8266'
 for(let i=0;i<3;i++)c.strokeRect(-454+13*i,-263+13*i,908-26*i,526-26*i)
 for(const k of [-1,1])for(const j of [-1,1]){
  c.save();c.scale(k,j)
  for(const dist of [0,52,104]){
   c.beginPath();c.moveTo(391-dist,208);c.lineTo(391-dist,177);c.quadraticCurveTo(302,162,278,208);c.stroke()
  }
  for(const r of [32,46,54]){c.beginPath();c.arc(340,0,r,0,Math.PI*2);c.stroke()}
  for(let n=0;n<9;n++){
   const a=Math.PI*n/16
   c.beginPath();c.arc(340+86*Math.cos(a),86*Math.sin(a),10,0,2*Math.PI);c.stroke()
  }
  c.restore()
 }
 c.restore()
 c.fillStyle='#87b3a6';c.textAlign='center';c.textBaseline='middle'
 c.font='bold 30px sans-serif';c.fillText('N',996,18)
 if(large){
  c.font='bold 30px sans-serif';c.fillStyle='#d4e5d8';c.fillText(hover<0?'内  庭  花  园':String(hover+1).padStart(3,'0')+'   '+s.chapter.rooms[hover],996,422)
  c.font='19px monospace';c.fillStyle='#99bcb0'
  const salon=g.salons.find(a=>a.includes(hover))
  c.fillText(!salon?'C O U R T    /    1 2 0  ×  7 2  m':(entered.has(hover)?'已探索':'未探索')+'   ·   '+(salon.length>1?salon.length+' 区连厅':'独立房间')+'   ·   '+g.links[hover].length+' 处通路',996,462)
  c.fillStyle='#729687';c.fillRect(894,488,204,2)
  c.font='22px sans-serif';c.fillStyle='#b2cdc7';c.fillText('两个青色方角之间是连通大拱门',996,535)
  c.fillStyle='#83e8d8';c.fillText('本层已记录  '+(s.beacons15?.size??0)+' / 3',996,578)
  c.fillStyle='#8da89f';c.font='19px sans-serif';c.fillText('点击分区查看房间名和通路数量',996,632)
 }
 const colors=new Array(140)
 for(const [k,a] of g.salons.entries())for(const i of a)colors[i]=['#203540','#29434b','#263d49','#344852'][k%4]
 for(let i=0;i<140;i++){
  const [x,y]=pos(i),boss=g.arena.includes(i)
  c.fillStyle=i===hover?'#486d65':i===cur?'#a16c39':boss?(entered.has(i)?'#783e39':'#492e31'):entered.has(i)?'#4d7988':colors[i]
  c.fillRect(x-46,y-46,92,92)
 }
 for(let i=0;i<140;i++){
  const [x,y]=pos(i)
  for(const {n,x:u,z:v,wide,dx,dz} of exits(g,i))if(i<n){
   const rx=px(u),ry=pz(v)
   c.fillStyle=wide?(g.arena.includes(i)?'#784e45':entered.has(i)||entered.has(n)?'#436578':'#263f47'):'#cedecc'
   const a=wide?32:large?12:15
   c.fillRect(rx-(dx?5:a),ry-(dz?5:a),dx?10:2*a,dz?10:2*a)
   if(wide){
    c.fillStyle=g.arena.includes(i)?'#c58973':'#77a5ad'
    for(const side of [-1,1])c.fillRect(rx+(dx?0:side*a)-4,ry+(dz?0:side*a)-4,8,8)
   }
  }
  if(large){
   for(let j=0;j<4;j++)if(near(i,j)<0){
    c.strokeStyle='#97c9dd';c.lineWidth=2
    const a=x+[0,43,0,-43][j],b=y+[-43,0,43,0][j]
    stroke(c,a-(j%2?0:13),b-(j%2?13:0),a+(j%2?0:13),b+(j%2?13:0))
   }
   c.font='16px monospace';c.fillStyle='#a7bec5';c.fillText(String(i+1).padStart(3,'0'),x-25,y-27)
   if(entered.has(i)||i===cur)for(const o of s.world.buckets[i]){
    if(!['showcase','prop','barrier','riser','workbench'].includes(o.type)||o.a<=cell(i).x-6||o.b>=cell(i).x+6||o.c<=cell(i).z-6||o.d>=cell(i).z+6)continue
    c.fillStyle='#0c2229a3';c.fillRect(px(o.a),pz(o.c),(o.b-o.a)*8,(o.d-o.c)*8)
   }
  }
 }
 if(roomPath.length>1){
  c.lineWidth=large?4:13;c.strokeStyle='#ffd084';c.lineJoin='round'
  c.beginPath();c.moveTo(...pos(cur))
  for(let n=1;n<(large?roomPath.length:2);n++){
   const q=opening(g,roomPath[n-1],roomPath[n])
   c.lineTo(px(q.x),pz(q.z));c.lineTo(...pos(roomPath[n]))
  }
  if(large)c.setLineDash([8,6]);c.stroke();c.setLineDash([])
 }
 c.font='bold '+(large?29:47)+'px sans-serif'
 c.lineWidth=large?4:8;c.strokeStyle='#0b2127';c.lineJoin='round'
 function glyph(txt,i,color){const [x,y]=pos(i);c.fillStyle=color;c.strokeText(txt,x,y+1);c.fillText(txt,x,y+1)}
 for(let i of g.saves)glyph(s.beacons15?.has(i)?'✓':'◎',i,'#58fff1')
 for(const o of items){
  if(o.gone||!['kit','note','exit'].includes(o.type))continue
  glyph({kit:'✚',note:'▤',exit:'◆'}[o.type],o.i,{kit:'#94efbe',note:'#ffcb65',exit:s.status.done?'#8af5ff':'#ff785f'}[o.type])
 }
 for(const a of s.world.racks??[]){
  const [x,y]=pos(a.i),size=large?1:1.16
  const inset=d=>Math.max(-26,Math.min(26,d))
  c.save();c.translate(x+inset(px(a.x)-x),y+inset(pz(a.z)-y));c.scale(size,size)
  c.fillStyle='#07486d';c.strokeStyle='#62e7ff';c.lineWidth=3
  c.beginPath();c.roundRect(-20,-14,40,30,5);c.fill();c.stroke()
  c.fillStyle='#e1fbff';c.font='bold 23px monospace';c.fillText(a.rack+1,0,2)
  c.restore()
 }
}
function cursor(c,s,large){
 c.save();c.translate(px(s.p.x),pz(s.p.z));c.rotate(-s.p.yaw)
 const q=large?1:1.35;c.scale(q,q)
 c.fillStyle='#dffeff3d';c.beginPath();c.moveTo(0,0);c.arc(0,0,57,-2.27,-.87);c.fill()
 c.fillStyle='#fff';c.strokeStyle='#06262c';c.lineWidth=4;c.lineJoin='round'
 c.beginPath();c.moveTo(0,-19);c.lineTo(13,13);c.lineTo(0,7);c.lineTo(-13,13);c.closePath();c.stroke();c.fill();c.restore()
}
export function chart15(canvas,s){
 canvas.width=1992;canvas.height=1032
 const c=canvas.getContext('2d')
 function paint(i){
  c.clearRect(0,0,1992,1032);base(c,s,true,i);cursor(c,s,true)
  if(i>=0){
   const [x,y]=pos(i)
   c.strokeStyle='#c8ffe9';c.lineWidth=4;c.strokeRect(x-43,y-43,86,86)
  }
 }
 paint(-1)
 canvas.onpointerdown=e=>{
  const a=canvas.getBoundingClientRect(),x=(e.clientX-a.left)*1992/a.width,y=(e.clientY-a.top)*1032/a.height
  paint(at(Math.floor((x-36)/96),Math.floor((y-36)/96)))
 }
}
export function radar(canvas){
 const plate=document.createElement('canvas')
 plate.width=996;plate.height=516
 const W=352,H=184
 canvas.width=W;canvas.height=H
 const c=canvas.getContext('2d'),g=plate.getContext('2d')
 g.scale(.5,.5)
 let session,key,stamp=-1
 return (s,force=false)=>{
  if(!s.g||s.f===10){canvas.hidden=true;return}
  canvas.hidden=false
  if(session!==s){session=s;key='';stamp=-1}
  const a=s.status
  if(!force&&a.t<stamp)return
  stamp=a.t+1/30
  const sig=[a.cur,s.entered.size,a.done,s.beacons15?.size,s.items.reduce((q,o)=>q+Number(!!o.gone),0)].join('-')
  if(sig!==key){key=sig;g.clearRect(0,0,1992,1032);base(g,s,false)}
  const left=Math.round(Math.min(996-W,Math.max(0,px(s.p.x)*.5-W*.5)))
  const top=Math.round(Math.min(516-H,Math.max(0,pz(s.p.z)*.5-H*.5)))
  c.clearRect(0,0,W,H);c.save();c.beginPath();c.roundRect(2,2,W-4,H-4,14);c.clip()
  c.drawImage(plate,left,top,W,H,0,0,W,H)
  c.translate(-left,-top);c.scale(.5,.5);cursor(c,s,false);c.restore()
  c.lineWidth=2;c.strokeStyle='#b0d4d188';c.stroke()
 }
}
