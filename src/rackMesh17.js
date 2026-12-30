// One metal batch, one painted furniture batch, one emissive strip and one
// printed mounting board. The world transform is shared with aimRack().
import * as T from 'three'
import {buildStone} from './masonry.js'
import {rackPoint,pitch17,CS,SN} from './racks17.js'
import {cell} from './grid15.js'
import {weapons} from './arsenal17.js'
const black=0x151d21,blued=0x2a3840,edge=0x64727a,steel=0x959da0,
 trim=0xe8ae59,led=0x57e9ff,ivory=0xe6ead7
const lacquers=[0xb6a174,0x535e65,0x8e422b,0x0e7579,0x5a7241,0xc8a363,0xd8dbe0,0x645593,0xb28b42,0x954832,0xd09536,0x476279,0x274866,0x74743e,0xaf7446]
function board(a){
 const c=document.createElement('canvas')
 c.width=1536;c.height=832
 const g=c.getContext('2d'),S=640
 const x=u=>768+S*u,y=v=>416-S*v
 const base=g.createLinearGradient(0,0,0,832)
 base.addColorStop(0,'#346771');base.addColorStop(.22,'#193c48');base.addColorStop(1,'#13242d')
 g.fillStyle=base;g.fillRect(0,0,c.width,c.height)
 g.textBaseline='middle'
 for(const {key,u,v,width,height} of a.targets){
  const cx=x(u),cy=y(v),w=width*S,h=height*S
  g.fillStyle='#43616a';g.fillRect(cx-w/2-1,cy-h/2-1,w+2,h+2)
  g.fillStyle='#182d37';g.fillRect(cx-w/2,cy-h/2,w,h)
  for(let yy=cy-h/2+12;yy<cy+h/2-8;yy+=20)for(let xx=cx-w/2+12;xx<cx+w/2-7;xx+=20){
   g.fillStyle='#394c56';g.fillRect(xx-2,yy-1,5,7)
   g.fillStyle='#0a1c24';g.fillRect(xx-2,yy-2,5,7)
  }
  const label=weapons[key]?.name??(key===15?'手雷':'火箭弹')
  const cap=weapons[key]?.cap
  g.fillStyle='#081820';g.fillRect(cx-w/2+3,cy+h/2-35,w-6,32)
  g.fillStyle=key>=15?'#ffc774':'#a9f0ff'
  g.fillRect(cx-w/2+4,cy+h/2-34,8,32)
  g.textAlign='left';g.font='bold 24px sans-serif';g.fillText(label,cx-w/2+23,cy+h/2-18,w*.63)
  g.textAlign='right';g.font='bold 19px monospace';g.fillStyle='#cccbc0'
  g.fillText(cap?'MAG / '+cap:'SUPPLY',cx+w/2-19,cy+h/2-17)
 }
 g.textAlign='center';g.fillStyle='#a2f5ff';g.font='bold 26px monospace'
 g.fillText('F O R T R E S S   /   0'+(a.rack+1)+'      W E A P O N S     ·     武 器 补 给',768,800)
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
 return tex
}
export function rackDisplay(a,ceilingAt){
 const root=new T.Group(),p=cell(a.i),A=buildStone()
 root.name='武器架 '+(a.rack+1)
 root.position.set(a.x-p.x,a.y,a.z-p.z)
 root.rotation.set(pitch17,a.yaw,0,'YXZ')
 const B=(col,x,y,z,w,h,d,r=.004,rot=0,m='metal')=>A.slab(m,col,x,y,z,w,h,d,r,rot)
 const line=(col,x,y,z,u,v,w,r=.008,m='metal',s=10)=>A.sweep(m,col,1,t=>[x+(u-x)*t,y+(v-y)*t,z+(w-z)*t],r,s)
 const cyl=(col,x,y,z,len,r)=>line(col,x-len/2,y,z,x+len/2,y,z,r,'metal',14)
 const ring=(col,x,y,z,r,g=.0025)=>A.sweep('metal',col,20,t=>[x+r*Math.cos(6.283185*t),y+r*Math.sin(6.283185*t),z],g,6)
 const peg=(col,x,y,z,r=.006)=>line(col,x,y,z,x,y,z+.008,r,'metal',6)
 B(blued,0,0,-.049,2.40,1.30,.092,.018)
 for(const k of [-1,1]){
  const x=1.18*k
  B(edge,x,0,.008,.053,1.346,.17,.011)
  B(black,x,0,.096,.031,1.281,.011)
  for(let n=-3;n<=3;n++)peg(steel,x,n*.193,.103)
  B(blued,0,.648*k,.012,2.42,.056,.19,.011)
  B(led,0,.646*k,.11,1.821,.012,.01,.002,0,'glow')
  for(const j of [-1,1]){
   B(trim,j*1.128,.625*k,.111,.132,.04,.019)
   for(let n=-1;n<=1;n++)B(black,j*1.128+.035*n,.625*k,.124,.013,.039,.004,.001,.32)
  }
  // Paired independent turnbuckles, ceiling shoes and triangulated stays.
  const pivot=.908*k,q=rackPoint(a,pivot,.58,-.087),D=ceilingAt(q.x,q.z)-q.y+.045
  const rod=(color,start,end,r)=>line(color,pivot,.58+start*CS,-.087-start*SN,pivot,.58+end*CS,-.087-end*SN,r)
  rod(edge,0,D,.020);rod(black,.097,.282,.041);rod(trim,.281,.301,.044)
  rod(blued,D-.158,D,.059);rod(edge,D-.087,D,.113)
  for(let i=0;i<4;i++)rod(steel,.128+i*.031,.137+i*.031,.042)
  for(const j of [-1,1])line(edge,pivot,.58+CS*.428,-.087-SN*.428,pivot+.213*j,.648,-.019,.012)
  line(black,pivot,.58+CS*.352,-.087-SN*.352,pivot,-.47,-.096,.019)
  for(let n=-2;n<=2;n++)B(black,n*.46,.49*k,-.107,.427,.13,.035,.012,0,'paint')
 }
 for(const y of [-.183,.199])B(edge,0,y,.006,2.31,.014,.039)
 for(const t of a.targets){
  const key=t.key,color=lacquers[key],type=weapons[key]?.id
  const u=t.u+(type==='pistol'?.062:0),v=t.v+(type==='shotgun'?.003:type==='pistol'?.03:.019)
  const box=(c,x,y,w,h,d=.05,z=.08,rot=0,m='metal')=>B(c,u+x,v+y,z,w,h,d,Math.min(.006,h*.19),rot,m)
  const tube=(c,x,y,l,r,z=.077)=>cyl(c,u+x,v+y,z,l,r)
  const bolt=(x,y,z=.113,col=steel,r=.004)=>peg(col,u+x,v+y,z,r)
  const grip=(x,y,w,h,angle)=>{
   box(black,x,y,w,h,.044,.078,angle,'paint')
   for(let k=-2;k<=2;k++)box(edge,x-k*h*.145*Math.sin(angle),y+k*h*.145*Math.cos(angle),w*.78,.004,.006,.103,angle)
  }
  for(const side of [-1,1]){
   const X=u+side*(key===15?.096:type==='pistol'?.087:.246)
   const Y=v+(key===15||key===16?-.032:type==='pistol'?.003:-.012)
   B(edge,X,Y,.043,.016,.014,.09)
   B(trim,X,Y+.013,.115,.014,.034,.012)
   B(edge,X,Y,.1,.014,.009,.034)
   peg(black,X,Y+.021,.119,.004)
  }
  if(key===15){
   for(let j=-1;j<=1;j++){
    const x=u+j*.124,base=v-.076
    A.turn('paint',j===0?0x75804b:0x496155,x,base,.08,.048,.125,t=>.45+.55*Math.sin(Math.PI*t)**.5,12,20)
    for(let k=1;k<5;k++)A.turn('metal',black,x,base+k*.024,.08,.048,.004,t=>.45+.55*Math.sin(Math.PI*((k*.024+.004*t)/.125))**.5,1,16)
    B(edge,x,v+.064,.08,.044,.039,.047)
    B(trim,x+.019,v+.084,.083,.069,.011,.027)
    B(steel,x+.047,v+.047,.089,.011,.085,.014,.003,.21)
    ring(steel,x-.023,v+.073,.113,.019)
   }
   continue
  }
  if(key===16){
   for(const y of [-.053,.052]){
    tube(0x626d44,-.09,y,.53,.036)
    tube(black,-.384,y,.084,.024)
    for(const q of [-.31,-.27,.113,.166])tube(trim,q,y,.012,.039)
    A.sweep('paint',0x7e8856,17,t=>[u+.168+.218*t,v+y,.077],t=>.002+.043*Math.cos(Math.PI*.5*t),16)
    for(const k of [-1,1])box(edge,-.366,y+.035*k,.1,.026,.009,.08,-.174*k)
   }
   continue
  }
  if(type==='pistol'){
   const length=key===6?.271:key===7?.211:.232
   box(black,-.008,.028,.217,.049)
   box(color,.003,.062,length,.056,.048,.081)
   grip(-.077,-.04,.06,key===7?.155:.122,-.24)
   box(black,-.002,-.005,.067,.012,.029)
   box(steel,.025,.007,.009,.035,.02)
   box(edge,-.007,.008,.009,.022,.025,.085,.25)
   box(black,.037,.065,.058,.028,.009,.106)
   for(let j=0;j<6;j++)box(black,-.088+j*.006,.065,.003,.027,.003,.107,-.2)
   for(const x of [-.09,.085])box(black,x,.094,.018,.015,.019)
   if(key===6){tube(edge,.15,.062,.043,.023);for(let n=0;n<3;n++)tube(black,.135+n*.012,.062,.005,.024)}
   if(key===7)for(let j=0;j<3;j++)box(black,-.038+j*.019,.067,.009,.021,.004,.107,.14)
   continue
  }
  const heavy=key>=12,shot=type==='shotgun',short=type==='smg'
  const L=short?.358:key===8?.42:heavy?.522:.497
  // Distinct padded, folding and wooden stocks.
  if(short&&key!==10){
   for(const side of [-1,1])tube(edge,-.227,.013+side*.024,.184,.008)
   box(black,-.313,.005,.025,.092)
  }else{
   tube(black,-.227,.02,.156,.023)
   box(shot?color:black,-.298,.017,.223,.062,.049,.078,.09,'paint')
   box(shot?color:blued,-.367,-.005,.079,.073,.059,.076,-.099,'paint')
   box(black,-.417,-.008,.025,.099,.063,.076,-.099)
   if(!shot)for(let j=0;j<4;j++)box(edge,-.38+j*.016,.017,.006,.026,.007,.106,.19)
  }
  box(blued,-.014,.021,.303,.068,.06)
  box(heavy?color:edge,-.013,.049,.278,.038,.071)
  box(black,.016,.042,.091,.019,.008,.119)
  box(steel,.044,.04,.028,.014,.009,.123)
  grip(-.106,-.063,.049,.105,-.29)
  box(black,-.044,-.034,.077,.009,.024)
  box(edge,-.053,-.019,.008,.029,.022,.078,.24)
  for(const x of [-.137,-.075,.093,.113])bolt(x,.022,.115)
  tube(black,(.108+L)/2,.029,L-.108,.014)
  tube(edge,L-.037,.029,.057,.021)
  for(let n=0;n<3;n++)tube(black,L-.05+.013*n,.029,.005,.022)
  if(shot){
   tube(edge,.224,-.011,.312,.015)
   box(color,key===9?.266:.20,-.003,key===9?.169:.122,.049,.053,.079,0,'paint')
   for(let j=0;j<7;j++)box(black,(key===9?.222:.159)+j*.013,-.003,.005,.031,.005,.108)
   if(key===8)for(let j=0;j<9;j++)tube(color,.123+j*.021,.035,.013,.022)
   if(key===2)for(let j=0;j<6;j++){box(0x861f1a,-.36+j*.018,.014,.014,.054,.013,.111);box(trim,-.36+j*.018,-.006,.013,.01,.014,.115)}
   continue
  }
  if(heavy){
   box(color,.008,-.061,.137,.098,.085,.079,-.018,'paint')
   box(black,.008,-.024,.142,.013,.09)
   for(let n=0;n<6;n++)bolt(-.049+.022*n,-.062,.124,trim,.0042)
   if(key===12)tube(color,.244,.031,.24,.035)
   if(key===13)box(color,.242,.031,.236,.068,.065)
   if(key===14)for(let j=0;j<14;j++)tube(edge,.13+j*.014,.026,.008,.031)
   for(let j=0;j<10;j++)box(black,.144+.021*j,.042,.013,.016,.007,.112)
   for(const side of [-1,1])line(edge,u+.319,v+.012,.077,u+.319+.071*side,v-.104,.079,.007)
   line(black,u-.123,v+.06,.08,u-.088,v+.118,.08,.009)
   tube(edge,-.016,.116,.144,.008)
   line(black,u+.054,v+.116,.08,u+.082,v+.056,.08,.009)
  }else{
   if(key===10){ring(black,u+.008,v-.061,.082,.032,.031);ring(color,u+.008,v-.061,.109,.037,.011);bolt(.008,-.061,.13,steel,.014)}
   else{
    box(black,.014,-.045,.058,.079,.041,.078,.113)
    box(edge,key===4?.035:.021,-.088,.057,.052,.043,.079,key===4?.39:.173)
    for(let j=-1;j<2;j++)box(blued,.015+.013*j,-.052,.005,.073,.005,.104,.113)
   }
   box(color,short?.171:.221,.031,short?.13:.25,.075,.06,.08,0,'paint')
   for(let n=0;n<(short?5:10);n++)box(black,.123+n*.021,.039,.014,.016,.006,.113)
   if(key===3)grip(.168,-.049,.032,.088,.065)
   if(key===5)for(const k of [-1,1])line(edge,u+.29,v,.071,u+.29+.087*k,v-.083,.071,.007)
   box(black,-.014,.076,.225,.013,.037)
   for(let j=0;j<12;j++)box(edge,-.107+j*.017,.082,.011,.008,.041)
   if(key===5||key===0){
    const L=key===5?.221:.094
    tube(black,-.011,.113,L,.018)
    for(const k of [-1,1]){tube(edge,-.011+k*L*.41,.113,L*.19,.024);box(black,-.01+k*L*.25,.094,.014,.032,.027)}
   }else{
    box(black,-.04,.097,.071,.029,.044);box(0x397f81,-.04,.108,.044,.021,.048)
    box(edge,-.04,.127,.066,.01,.044)
   }
  }
 }
 const mats={metal:new T.MeshStandardMaterial({vertexColors:true,metalness:.5,roughness:.345}),
  paint:new T.MeshStandardMaterial({vertexColors:true,metalness:.183,roughness:.537}),
  glow:new T.MeshBasicMaterial({vertexColors:true,toneMapped:false})}
 // Cool light reflected by the integrated strip, even on unlit floors.
 for(const m of [mats.metal,mats.paint])m.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',
   '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb*vec3(.29,.37,.43);')
 }
 for(const [k,geo] of Object.entries(A.finish().data)){
  const m=new T.Mesh(geo,mats[k])
  m.castShadow=m.receiveShadow=k!=='glow';m.name='Armory '+k;root.add(m)
 }
 if(typeof document!=='undefined'){
  const m=new T.Mesh(new T.PlaneGeometry(2.4,1.3),new T.MeshBasicMaterial({map:board(a),toneMapped:false}))
  m.position.z=.001;m.name='武器铭牌';root.add(m)
 }
 return root
}
