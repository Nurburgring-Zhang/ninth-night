import * as T from 'three'
import {Stonework,stoneShader,TAU,axes,xyz,shade,trim,ink,brass,granite,METAL,LAMP,TILE,GLASS} from './heritage15.js'
import {guardian} from './castellum15.js'
const {sin,cos,max,min,PI}=Math
const clamp=k=>max(0,min(1,k)),ease=k=>{const t=clamp(k);return t*t*(3-2*t)}
const travel=(s,a,b)=>ease((s-a)/(b-a))
const blue=0x283c45,gun=0x394452,warm=0xffc983,black=0x121925,buff=0xebe3c9
function lettering(parent,text,width,height,x,y,z,angle=0,bg='#111a1f',fg='#e4dcc9'){
 const canvas=document.createElement('canvas')
 canvas.width=768;canvas.height=128
 const c=canvas.getContext('2d')
 if(!c?.fillText)return
 c.fillStyle=bg;c.fillRect(0,0,768,128)
 c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle'
 c.font='bold 92px sans-serif';c.fillText(text,384,70,726)
 c.strokeStyle=fg;c.lineWidth=3;c.strokeRect(5,6,758,116)
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
 const m=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map}))
 m.position.set(x,y,z);m.rotation.y=angle;parent.add(m)
}
function polishDeck(parent,u){
 const group=new T.Group()
 parent.add(group)
 const B=new Stonework(group,stoneShader(u),18432)
 for(let k=0;k<4;k++){
  const P=axes(0,0,k*PI*.5)
  for(let j=-5;j<=5;j++){
   if(k===0&&Math.abs(j)<2)continue
   for(const s of [-1,1])B.block(P,j*2+.37*s,.656,13.66,.078,.611,.115,blue,METAL)
   B.block(P,j*2,.66,13.656,.075,.8,.139,trim,METAL)
   for(let q=0;q<5;q++){
    const a=(q-2)*.376
    B.block(P,j*2+a,.151,13.351,.356,.248,.088,q===2?trim:shade(granite,.88+.03*q),METAL)
   }
   if(j===3||j===-3){
    B.block(P,j*2,.64,13.53,.64,1.29,.73,granite)
    B.block(P,j*2,1.3,13.53,.78,.124,.84,trim)
    guardian(B,P,j*2,1.37,13.53,1.24)
   }
  }
  for(const h of [-1,1]){
   if(k%2===1)continue
   const dz=k===0?3.36:4.23
   const x=11.97*h,z=k===0?11.97:-11.97
   for(let a=0;a<12;a++){
    const A=axes(x,z,(a+.5)*PI/6)
    for(let r=0;r<8;r++){
     const y=.095+r*.162
     B.block(A,0,y,1.527-.017*r,.77,.148,.088,shade(0x968579,.78+.06*((a+r)%6)))
    }
    for(const s of [-1,1])B.block(A,s*.153,dz-1.027,1.514,.047,1.122,.079,brass,METAL)
    for(const y of [-.433,-.154,.084,.401])B.block(A,0,dz-1+y,1.524,.29,.031,.06,blue,METAL)
    B.block(A,0,dz-1,1.547,.023,.94,.014,gun,METAL)
    // Real overlapping row seams on the nearest four tower roofs.
    for(let r=0;r<15;r++){
     const h=.14+.229*r,d=1.851-.1083*r,top=d-.11
     const tile=(s,t)=>A(s*(t?top:d)*.262,dz+h+t*.24,(t?top:d)*.979)
     B.quad(tile(-1,0),tile(1,0),tile(1,1),tile(-1,1),shade(0x34606d,.81+.037*((r+a)%7)),TILE)
    }
   }
  }
 }
 for(const s of [-1,1]){
  // Tooth-bonded brick returns around the access doors and dialled fan grille.
  for(let row=0;row<17;row++)for(let j=0;j<3;j++){
   const x=1.747+j*.465+.123*(row%2)
   B.block(xyz,s*x,.104+.186*row,11.727,.458,.175,.091,shade(0x996e5c,.82+.051*((j+row*3)%6)))
  }
  for(let j=0;j<5;j++)B.block(xyz,s*.748,1.729+.102*j,11.461,.703,.02,.052,ink,METAL)
  for(let j=-1;j<=1;j++)B.block(xyz,s*.748+j*.18,1.923,11.456,.025,.517,.036,gun,METAL)
 }
 B.flush()
 if(typeof document!=='undefined')lettering(group,'RF  /  IX',1.65,.259,0,2.589,11.378,PI)
}
function aircraft(parent,u){
 const g=new T.Group();g.name='R9 双发救援机 · 起落架液压、门框、检修舱、绞车、航灯'
 const B=new Stonework(g,stoneShader(u),3072)
 for(const s of [-1,1]){
  const A=axes(0,0,PI*.5*s)
  // Access seams and countersunk rivets have their own raised collars.
  for(let j=0;j<18;j++){
   const p=-1.04+j*.108
   for(const y of [.713,1.259,2.016])B.block(A,p*s,y,1.097,.016,.016,.017,trim,METAL)
  }
  for(const a of [-1,1]){
   for(let j=0;j<4;j++){
    B.block(xyz,s*1.138,.08,a*1.21+j*.042,.225,.175,.025,brass,METAL)
    B.block(xyz,s*1.07,1.079+j*.176,a*.89-.116,.023,.067,.039,gun,METAL)
   }
  }
  B.block(xyz,s*1.197,.342,-.18,.37,.046,1.72,black,METAL)
  for(let j=-7;j<=7;j++)B.block(xyz,s*1.216,.371,j*.112-.18,.34,.019,.049,trim,METAL)
  for(let j=0;j<16;j++){
   const y=1.003+.035*j
   B.block(xyz,s*.703,y,-2.04,.078,.016,.4,gun,METAL)
  }
  if(typeof document!=='undefined')lettering(g,'RESCUE   09',.761,.127,s*1.095,.896,.047,s*PI*.5,'#d35822','#ffefd8')
  for(let j=0;j<11;j++){
   const u=j/10
   const x=.937*s*(1-u*.084)
   B.block(xyz,x,2.278-.27*u,-.423-1.251*u,.064,.063,.067,brass,METAL)
  }
  B.block(xyz,s*1.063,1.287,1.26,.055,.098,.228,s<0?0xf62519:0x38ffb1,LAMP)
  B.block(xyz,s*.38,1.461,2.586,.102,.128,.041,warm,LAMP)
  for(let j=0;j<3;j++){
   const D=axes(0,0,j*PI/3)
   B.block(D,0,2.849,0,.044,.031,.874,trim,METAL)
  }
 }
 B.flush();parent.add(g)
}
function passenger(parent,u){
 const c=new T.Group(),B=new Stonework(c,stoneShader(u),3072)
 c.name='撤离客舱 · 双层舷窗'
 const tints=[black,0x212d38,0x60707a,0x171d23,0x403a31,0x57636a]
 // Head 66 cm from inner lining. The rounded window rebate is made of
 // extruded 3-D sections; no screen overlay or baked landscape is used.
 const corner=(rx,ry,z,i)=>{
  const u=TAU*i/96,sm=v=>Math.sign(v)*Math.pow(Math.abs(v),.36)
  return [rx*sm(cos(u)),ry*sm(sin(u)),z]
 }
 const contour=(x,y,z)=>Array.from({length:97},(_,i)=>corner(x,y,z,i))
 let prev
 for(const [j,[x,y,z]] of [[1.8,1.32,-.64],[.776,.48,-.633],[.731,.441,-.597],[.701,.414,-.611],[.684,.398,-.63],[.681,.39,-.68],[.694,.399,-.762],[.748,.437,-.786]].entries()){
  const line=contour(x,y,z)
  if(prev)B.strip(prev,line,tints[(j-1)%6],METAL,tints[j%6])
  prev=line
 }
 for(let j=0;j<60;j++){
  const a=corner(.746,.447,-.618,j*96/60)
  B.block(xyz,...a,.011,.011,.019,brass,METAL)
 }
 for(const s of [-1,1]){
  B.block(xyz,s*.815,0,-.599,.047,1.22,.08,black,METAL)
  B.block(xyz,s*.809,0,-.551,.012,1.14,.013,trim,METAL)
  B.block(xyz,s*.458,-.429,-.567,.137,.056,.064,blue,METAL)
  B.block(xyz,s*.458,-.414,-.523,.099,.032,.05,0xd55024,METAL)
  for(let j=0;j<4;j++)B.block(xyz,s*.458-.039+j*.022,-.409,-.496,.003,.022,.003,buff,METAL)
 }
 B.flush()
 if(typeof document!=='undefined'){
  lettering(c,'EXIT    /    PULL',.22,.034,0,-.425,-.581,0,'#b34422','#ffe4c0')
  lettering(c,'R 09     +     SAR',.238,.038,-.292,.419,-.559,0,'#17232c','#ecdab7')
 }
 const pane=new T.Mesh(new T.PlaneGeometry(1.53,.87),new T.ShaderMaterial({
  uniforms:u,transparent:true,depthWrite:false,
  vertexShader:'varying vec2 U;void main(){U=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`uniform sampler2D atlas;uniform float clock;varying vec2 U;
  void main(){
   vec2 p=U-.5;
   float film=texture2D(atlas,p*vec2(.65,.077)+vec2(.0,.17)).b;
   float scratch=texture2D(atlas,p*vec2(.65,1.7)).b;
   float dust=smoothstep(.82,.97,scratch)*.047;
   float reflection=exp(-23.*abs(p.y-.158-.27*p.x-.015*sin(clock)))*.061;
   gl_FragColor=vec4(vec3(.51,.71,.89)*(.9+.19*film),.029+dust+reflection+.08*dot(p,p));
   #include <colorspace_fragment>
  }`
 }))
 pane.position.z=-.71;pane.renderOrder=77;c.add(pane)
 parent.add(c);c.visible=false
 return c
}

export function liftoff(scene,root,heli,environment){
 const u=environment.uniforms
 polishDeck(root,u);aircraft(heli,u)
 const cabin=passenger(scene,u)
 // Brief darkening when the operator steps past the sliding door jamb.
 const shutter=new T.Mesh(new T.PlaneGeometry(4,3),new T.MeshBasicMaterial({color:0x070c0e,transparent:true,depthWrite:false,depthTest:false,fog:false}))
 shutter.visible=false;shutter.frustumCulled=false;shutter.renderOrder=181
 scene.add(shutter)
 const view=new T.Vector3(),first=new T.Vector3(),orientation=new T.Quaternion(),next=new T.Quaternion()
 let stepping=false
 return (time,t,camera)=>{
  const board=t>0,inside=t>=1.56,climb=travel(t,2.11,10.87),arc=travel(t,10.2,27.9)*PI
  const pitch=travel(t,2,4.65),out=travel(t,6.2,10.8)
  const radius=50+190*climb+9*travel(t,16,27)+27*sin(arc)
  const x=radius*sin(arc),z=radius*cos(arc)-54
  const y=.007+climb*115.2+2.66*sin(arc*2)+.047*sin(time*3.18)*pitch
  heli.position.set(x,y,z)
  heli.rotation.set(-.074*pitch,PI*.5+arc,-.097*sin(arc))
  heli.visible=!inside;cabin.visible=inside
  shutter.visible=t>1.21&&t<1.98
  if(!camera||!board){stepping=false;return}
  if(!inside){
   if(!stepping){first.copy(camera.position);orientation.copy(camera.quaternion);stepping=true}
   const step=travel(t,0,1.54)
   camera.position.set(-.18,1.72,-2.56).lerp(first,1-step)
   camera.position.y+=.047*sin(2*PI*step)
   camera.lookAt(-.18,1.61+.094*step,-4)
   next.copy(camera.quaternion)
   camera.quaternion.copy(orientation).slerp(next,travel(t,0,.63))
  }else{
   const turn=.23*(1-travel(t,1.83,4.24))-.074*sin(2*arc)
   const targetDrop=(1-climb)*(.121+.363*travel(t,2.23,6.33)) + climb*(.524+.07*sin(arc))
   camera.position.set(x,y+1.72,z)
   view.set(-sin(arc+turn),-targetDrop,-cos(arc+turn))
   camera.lookAt(view.add(camera.position))
   camera.rotateZ(.014*sin(t*1.55)+.026*sin(arc*2))
   camera.fov=71-9*out+2.66*sin(arc);camera.updateProjectionMatrix()
   cabin.position.copy(camera.position)
   cabin.quaternion.copy(camera.quaternion)
   cabin.rotateY(turn*.19+.012*sin(t*1.0))
   cabin.rotateX(.009*cos(1.7*t)-.014)
   cabin.rotateZ(-.013*sin(1.15*t))
   cabin.translateX(.006*sin(8*t)+.012*sin(1.45*t))
   cabin.translateY(.003*cos(12*t))
  }
  if(shutter.visible){
   shutter.quaternion.copy(camera.quaternion)
   shutter.position.copy(camera.position)
   shutter.translateZ(-.14)
   shutter.material.opacity=travel(t,1.21,1.49)*(1-travel(t,1.62,1.98))
  }
  camera.updateMatrixWorld(true)
 }
}
