// Distances are in the original hand rig's local frame. Negative Z points
// toward the muzzle. The support-hand, trigger, and magazine contact faces
// stay common within each animation family.
import {LatheGeometry,Vector2} from 'three'

const pi=Math.PI,both=[-1,1]
const iron=[0x3b4750,.79,.33,0],alloy=[0x8b9ba3,.8,.32,0],dark=[0x151c21,.41,.56,0]
const rubber=[0x24282b,.07,.81,0],brass=[0xc69c5c,.72,.34,0],white=[0xe2d6ba,.16,.41,.05]
const signal=[0xff6334,.15,.29,1.25],aqua=[0x70ffee,.14,.28,1.16],red=[0xff3423,.12,.29,2.2]
const walnut=[0x87472a,.093,.45,0,2]
const graphite=[0x3c4546,.32,.53,0,3]
// Color, front of handhold, muzzle plane, sight axis, style, sight station.
const forms=[
 null,null,null,null,
 [0x648058,-.698,-.833,.093,'hood',-.343],
 [0xbf9a60,-.714,-1.01,.098,'scope',-.342],
 [0xc0c8cb,-.584,-.642,.048,'post',-.381],
 [0x56608e,-.545,-.571,.044,'post',-.381],
 [0xbc8041,-.752,-.863,.075,'ring',-.345],
 [0x945437,-.781,-1.048,.057,'post',-.347],
 [0xe5ae40,-.609,-.759,.091,'round',-.333],
 [0x6089a2,-.579,-.652,.077,'open',-.36],
 [0x3d6688,-.708,-1.021,.101,'round',-.37],
 [0x7c8056,-.734,-1.099,.104,'hood',-.336],
 [0xba7941,-.719,-1.178,.111,'scope',-.394]
]
export function buildSpec17(serial){
 const shape=forms[serial]
 if(!shape)return null
 const [color,front,end,h,optics,z]=shape
 const post=optics==='post'
 return {serial,front,end,h,optics,z,post,sightZ:post?front+.022:z+.012,
   paint:serial===9?walnut:[color,serial===6?.74:.48,serial===6?.26:.42,0]}
}

// Keep the optical path open. Build actual inner walls instead of a capped
// cylinder with a dark disk. A single mesh contains all the moving parts.
function turning(b,x,y,z,profile,c,n=48){
 const rows=profile.map(([r,d])=>new Vector2(r,d))
 rows.push(rows[0].clone())
 b.put(new LatheGeometry(rows.reverse(),n).rotateX(pi/2),x,y,z,c)
}
function collar(b,y,z,r,wall,depth,c){
 const h=depth/2,k=Math.min(.0015,h*.45,wall*.3)
 turning(b,0,y,z,[[r-wall,-h],[r-wall,h],[r-k,h],[r,h-k],[r,-h+k],[r-k,-h]],c)
}
function flutes(b,y,z,r,n,d,c){
 for(let i=0;i<n;i++){
   const a=i*2*pi/n
   b.box(r*Math.cos(a),y+r*Math.sin(a),z,.0024,.0026,d,c,0,0,0,a)
 }
}
function bolt(b,x,y,z,r=.004){
 const s=Math.sign(x)
 b.tube([x,y,z],[x+s*.0024,y,z],r,alloy,r*.87,12)
 b.tube([x+s*.0024,y,z],[x+s*.0026,y,z],r*.51,dark,r*.51,6)
}
function dial(b,x,y,z,r){
 const axis=x===0?1:0,s=Math.sign(x)||1
 const p=(d,k=0,t=0)=>[x+(axis?k:d*s),y+(axis?d:k),z+t]
 b.tube(p(-.008),p(.009),r,iron,r,28)
 b.tube(p(.007),p(.012),r*1.08,dark,r*1.08,32)
 b.tube(p(.012),p(.013),r*.93,alloy,r*.9,28)
 for(let i=0;i<20;i++){
   const a=i*pi/10
   b.tube(p(.001,r*Math.cos(a),r*Math.sin(a)),p(.011,r*Math.cos(a),r*Math.sin(a)),.001,i===0?brass:iron,.001,6)
 }
 b.box(...p(.013),axis?r*.28:.0009,axis?.0009:r*.28,r*1.43,dark)
}
function optic(b,o){
 const {h,z,paint,optics:type,serial:id}=o
 if(o.post)return
 const scope=type==='scope',round=type==='round',ring=type==='ring',heavy=id>=12
 const low=ring?.055:h-(scope?.038:.035)
 const dz=scope?.116:.079
 b.box(0,.043,z,.058,.014,dz,dark,.002)
 b.box(0,(low+.046)/2,z,.038,low-.036,dz-.02,iron,.003)
 for(const s of both){
   b.box(.03*s,.042,z,.008,.018,dz-.008,paint,.002)
   for(const k of both)bolt(b,.034*s,.042,z+dz*.305*k)
 }
 if(scope||round||ring){
   const R=scope?.042:ring?.023:id===10?.039:.044
   if(scope){
     const d=id===5?.121:.093
     turning(b,0,h,z,[[.030,-d],[.030,.08],[.033,.084],[.042,.084],[.043,.078],[.043,.047],[.036,.037],[.036,-d+.047],[.046,-d+.022],[.046,-d],[.041,-d-.004],[.032,-d-.004]],graphite,64)
     for(const s of both){
       collar(b,h,z+s*.035,.041,.006,.013,paint)
       for(const side of both){
         b.box(side*.039,h-.003,z+s*.035,.012,.011,.016,iron,.002)
         bolt(b,side*.045,h-.003,z+s*.035,.0036)
       }
     }
     flutes(b,h,z+.064,.043,48,.021,iron)
     collar(b,h,z+.083,.043,.0037,.003,paint)
     collar(b,h,z-d,.0467,.005,.005,paint)
     for(const k of [-1,1])dial(b,k*.041,h,z,.013)
     dial(b,0,h+.042,z,.014)
     for(let k=0;k<5;k++)collar(b,h,z+.07-k*.018,.031,.0019,.0021,dark)
     for(const s of both){
       b.box(.018*s,h,z+.012,.019,.0006,.0007,dark)
       b.box(0,h+.018*s,z+.012,.0006,.019,.0007,dark)
       for(let k=0;k<4;k++)b.box(s*(.009+k*.004),h,z+.012,.00055,.003,.0007,dark)
     }
   }else{
     const depth=ring?.018:id===10?.041:.064
     collar(b,h,z,R,ring?.005:.007,depth,dark)
     collar(b,h,z+depth*.42,R+.002,.003,.009,paint)
     collar(b,h,z-depth*.44,R+.001,.004,.007,iron)
     flutes(b,h,z,R,ring?16:32,depth*.47,iron)
     if(!ring)dial(b,-R,h,z,.012)
     if(heavy)dial(b,0,h+R,z,.013)
     if(ring){
       b.box(0,.044,o.front+.014,.021,.013,.023,paint,.002)
       b.box(0,h-.015,o.front+.014,.006,.031,.016,iron,.001)
       b.ball(0,h,o.front+.022,.0024,.002,.0018,aqua)
     }
   }
 }else{
   const wide=heavy?.043:id===4?.037:.03
   const foot=h-.027
   b.box(0,foot,z,wide*2+.014,.011,.039,iron,.002)
   b.box(0,foot-.004,z+.019,wide*1.54,.009,.003,paint,.001)
   for(let i=-2;i<=2;i++)b.box(.007*i,foot-.004,z+.021,.003,.004,.001,i===0?aqua:dark)
   for(const s of both){
     b.box(s*.023,(.048+foot)*.5,z,.01,Math.max(.01,foot-.042),.033,graphite,.001)
     b.box(s*wide,h-.002,z,.008,.059,.036,graphite,.003,0,0,.092*s)
     b.box(s*(wide+.004),h-.02,z,.011,.025,.04,paint,.003)
     bolt(b,s*(wide+.01),h-.016,z,.005)
     b.box(s*(wide-.002),h+.024,z,.008,.013,.036,paint,.002,0,0,.53*s)
     if(type!=='open')b.box(s*(wide-.004),h+.029,z,.01,.014,.038,iron,.002,0,0,.82*s)
   }
   if(type!=='open'){
     b.box(0,h+.033,z,wide*2-.008,.007,.04,paint,.002)
     for(let j=0;j<6;j++)b.box((j-2.5)*.006,h+.037,z,.003,.001,.032,iron)
   }
   if(heavy)dial(b,-wide-.008,h+.001,z,.011)
 }
 const glow=id===4||id===10||id===12?aqua:red
 b.ball(0,h,z+.012,.00116,.00116,.0007,glow,12)
 if(!scope&&!ring){
   for(const s of both)b.box(.008*s,h,z+.012,.005,.00074,.0006,glow)
   if(id===10||id===13)b.ring(0,h,z+.012,.012,.00054,glow,0,0,pi*1.58,pi*.71,28)
   else b.box(0,h-.008,z+.012,.00069,.004,.00065,glow)
 }
}

function nose(b,o){
 const {serial:id,end,front,paint}=o
 const pistol=id===6||id===7,pump=id===8||id===9
 const radius=[0,0,0,0,.024,.028,.022,.016,.031,.025,.032,.019,.034,.035,.04][id]
 const n=id===14?6:id===9?2:4
 const depth=Math.min(front-end-.003,id===7?.018:id===14?.119:.074)
 const barrel=(z1,z2,r,c,r2=r)=>b.tube([0,0,z1],[0,0,z2],r,c,r2,32)
 barrel(end+depth,end+.002,radius*.87,dark,radius)
 for(let i=0;i<n;i++){
   const z=end+(i+.47)*depth/n
   collar(b,0,z,radius*1.028,radius*.18,depth*.39/n,i===n-1?paint:iron)
 }
 if(id===14||id===6){
   b.box(0,0,end+depth*.53,radius*2.23,radius*1.89,depth*.92,paint,.006)
   for(const s of both)for(let k=0;k<3;k++)
     b.box(s*radius*1.119,0,end+depth*(.2+.29*k),.002,radius*1.23,.17*depth,dark,.0015,-.17)
 }
 const bore=pump?.012:pistol?.0065:id===14?.01:.007
 collar(b,0,end+.002,radius,.97*(radius-bore),.004,iron)
 barrel(end+.004,end+.0018,bore,dark)
 b.ring(0,0,end,bore,.00075,alloy)
 if(id===5||id===9)for(let i=0;i<5;i++)collar(b,0,end+.082+i*.006,id===9?.023:.015,.002,.002,iron)
}
function handguns(b,o){
 const {serial:id,paint,front}=o,big=id===6
 b.action=3
 // The rear notch, guide stripes, and lightening cuts reciprocate with
 // the slide. The barrel and compensator keep their own reference frame.
 for(const s of both){
   b.box(s*.029,.021,-.495,.007,.018,big?.133:.094,paint,.003)
   for(let i=0;i<(big?4:6);i++){
     const z=front+.018+i*(big?.017:.012)
     b.box(s*.033,.023,z,.0016,.009,big?.01:.006,dark,.0007,big?.19:-.32)
     b.box(s*.018,.033,z,.01,.003,big?.007:.005,big?iron:dark,.001)
   }
   b.box(.023*s,.018,-.351,.007,.013,.008,iron,.0012)
   b.box(.023*s,.018,-.346,.003,.005,.002,big?signal:aqua)
 }
 b.box(0,.014,-.346,.031,.015,.003,big?paint:graphite,.001)
 for(let i=0;i<5;i++)b.box((i-2)*.005,.014,-.344,.0016,.009,.002,iron)
 if(big){
   b.box(0,.034,-.409,.05,.008,.071,iron,.002)
   for(const s of both)b.box(s*.021,.041,-.392,.007,.015,.048,paint,.002)
   b.box(0,.025,-.358,.056,.012,.016,paint,.002)
   for(let i=-3;i<=3;i++)b.box(.006*i,.025,-.349,.002,.005,.0015,dark)
   for(const s of both){
     b.box(s*.025,.019,-.47,.01,.019,.144,paint,.002)
     b.box(s*.024,.024,-.354,.006,.021,.019,paint,.001)
     b.ball(s*.024,.024,-.344,.0025,.0025,.001,signal)
   }
 }else{
   for(const s of both)b.box(s*.025,.022,-.452,.007,.021,.153,paint,.002)
   for(let i=0;i<5;i++)b.box(0,.034,-.402-i*.007,.03,.003,.003,paint,.0007)
   b.action=2
   b.box(0,-.178,-.386,.036,.029,.048,graphite,.004,-.19)
   b.box(0,-.193,-.384,.044,.007,.056,paint,.002,-.19)
 }
 b.action=0
 b.box(0,-.042,front+.032,.04,.01,.058,iron,.002)
 for(let i=0;i<5;i++)b.box(0,-.048,front+.012+.009*i,.036,.005,.005,dark,.0007)
 if(big){
   b.box(0,-.032,-.593,.038,.028,.064,iron,.006)
   b.tube([0,-.033,-.618],[0,-.033,-.63],.01,dark)
 }
}
function shells(b,o){
 const {serial:id,front,end,paint}=o
 const short=id===8
 b.action=3
 // Pump furniture belongs to the same translational joint as the palm.
 for(let j=0;j<(short?8:12);j++){
   const z=-.553-j*(short?.024:.017)
   b.tube([0,-.045,z],[0,-.045,z-.008],.0384,short?graphite:walnut,.0383,28)
 }
 b.action=0
 if(short){
   // Open barrel cage. The slots between the ribs have actual parallax.
   const mid=(front+end)/2
   for(let i=0;i<7;i++){
     const a=pi*(.5+i)/7
     b.box(.032*Math.cos(a),.032*Math.sin(a),mid,.004,.008,.122,iron,.0008,0,0,a)
   }
   for(let z=front-.004;z>end+.012;z-=.029)collar(b,0,z,.035,.013,.008,paint)
   for(const s of both){
     b.box(s*.026,.022,-.609,.012,.016,.177,paint,.003)
     for(let i=0;i<8;i++)b.box(s*.032,.024,-.532-.021*i,.0017,.007,.012,dark,.0006,-.33)
   }
 }else{
   b.tube([0,-.044,end+.05],[0,-.044,end+.008],.02,walnut,.021,28)
   for(let j=0;j<4;j++)collar(b,-.044,end+.015+j*.007,.022,.003,.004,brass)
   b.box(0,.032,(front+end)/2,.015,.006,front-end-.022,iron,.001)
   for(let z=front;z>end+.039;z-=.034)b.box(0,.024,z,.013,.018,.013,walnut,.002)
   for(const s of both)b.box(.029*s,.013,-.26,.011,.02,.089,walnut,.004)
 }
}
function stand(b,o){
 const {serial:id,front,end,paint}=o
 const start=front-.013,stop=end+(id===14?.145:.089),center=(start+stop)/2,len=start-stop
 const heavy=id>=12,R=id===14?.036:.031
 for(const s of both){
   // Legs packed alongside the shroud. End points, retaining collars
   // and feet are independent shapes, not decals on the fore-end.
   const at=t=>[s*((heavy?.043:.032)+.009*t),-.018-.037*t,start-t*len]
   const hinge=at(0)
   b.box(...hinge,.026,.035,.034,paint,.005)
   bolt(b,hinge[0]+s*.013,hinge[1],hinge[2],.008)
   b.tube(at(.03),at(.93),.009,iron,.0078,14)
   b.tube(at(.3),at(.86),.006,alloy,.006,12)
   for(const t of [.17,.25,.6,.78])b.tube(at(t),at(t+.044),.0104,dark,.011,14)
   b.box(...at(.935),.035,.015,.023,rubber,.003,.27,0,.13*s)
 }
 if(!heavy)return
 if(id===13){
   // Plate-built square cage with separate edges and perforated sides.
   for(const s of both){
     b.box(0,s*.029,center,.068,.008,len,paint,.002)
     for(const k of both)b.box(s*.033,k*.025,center,.009,.012,len,iron,.002)
     for(let i=0;i<10;i++)b.box(s*.033,0,start-(i+.5)*len/10,.006,.044,.01,paint,.001,.23)
   }
 }else if(id===12){
   for(let i=0;i<10;i++){
     const a=i*pi/5
     b.box(R*Math.cos(a),R*Math.sin(a),center,.005,.009,len,paint,.001,0,0,a)
   }
   for(let k=0;k<7;k++)collar(b,0,start-.006-k*(len-.012)/6,R+.002,.019,.007,iron)
 }else{
   b.tube([0,0,start],[0,0,stop],.025,iron,.021,32)
   for(let k=0;k<17;k++)collar(b,0,start-.009-k*(len-.018)/16,R-.004*k/16,.015,.006,k%4?dark:paint)
 }
}
function heavy(b,o){
 const {serial:id,paint}=o
 const deck=id===13?.067:id===12?.056:.061
 b.box(0,.026,-.351,deck*2,.022,.274,iron,.006)
 b.box(0,.035,-.245,deck*1.72,.013,.117,graphite,.003)
 b.box(0,.043,-.243,.068,.005,.111,paint,.002)
 for(let k=0;k<7;k++){
   const z=-.199-k*.014
   b.box(0,.046,z,.053,.002,.007,iron,.0006)
   for(const s of both)b.box(s*.018,.0472,z,.013,.001,.003,dark)
 }
 for(const s of both){
   b.box(s*.032,.046,-.246,.004,.004,.101,alloy,.0006)
   for(let k=0;k<2;k++)b.box(s*.031,.049,-.203-k*.085,.009,.002,.005,k?dark:brass)
 }
 b.box(0,.033,-.51,.087,.019,.078,paint,.004)
 // The receiver is wider than a carbine. Bring the charging handle
 // out to the matching wrist path instead of burying it in the jacket.
 b.action=4
 b.tube([-.049,-.006,-.39],[-.101,-.006,-.39],.005,iron,.007,18)
 b.box(-.101,-.006,-.39,.011,.014,.027,graphite,.003)
 for(let k=0;k<4;k++)b.box(-.107,-.006,-.399+.006*k,.001,.011,.002,alloy)
 b.action=0
 for(const s of both){
   const x=deck*s
   b.box(x*.86,.021,-.352,.021,.043,.271,paint,.004)
   b.box(x*.81,.044,-.352,.016,.006,.268,graphite,.001)
   b.box(x*.85,.007,-.274,.026,.043,.108,iron,.004)
   b.box(x*.87,.029,-.265,.015,.013,.118,dark,.003)
   for(let k=0;k<7;k++){
     const z=-.227-k*.039
     bolt(b,s*(deck*.86+.0105),.025,z,.0047)
     b.tube([x*.83,.045,z],[x*.83,.048,z],.0038,alloy,.0035,12)
     b.tube([x*.83,.048,z],[x*.83,.0484,z],.002,dark,.002,6)
   }
   // Lateral hinge pins are visible from behind the breech.
   b.tube([s*.024,.024,-.225],[x,.024,-.225],.014,iron,.014,24)
   for(let k=0;k<3;k++)b.tube([s*(.025+.01*k),.024,-.225],[s*(.029+.01*k),.024,-.225],.015,paint,.015,20)
   b.box(s*.034,.023,-.167,.012,.022,.114,paint,.003)
   for(let k=0;k<5;k++)b.box(s*.034,.035,-.127-.014*k,.012,.002,.006,iron)
 }
 // A raised bridge to the right of the sight line and its locking fork.
 const X=deck+.024
 b.cord([[X-.02,.027,-.432],[X,.06,-.432],[X,.07,-.464],[X,.07,-.579],[X,.036,-.59],[.03,.019,-.59]],.006,iron,22,10)
 b.tube([X,.07,-.464],[X,.07,-.561],.013,graphite,.013,24)
 for(let j=0;j<10;j++){
   const z=-.471-j*.009
   b.tube([X,.07,z],[X,.07,z-.003],.014,j===0?paint:dark,.014,16)
 }
 if(id===13){
   // Articulated-looking feed window with alternating links.
   b.box(.082,-.008,-.45,.052,.035,.079,iron,.004)
   for(let i=0;i<5;i++){
     const x=.048+.012*i
     b.tube([x,.011,-.415],[x,.011,-.466],.0055,brass,.0055,14)
     b.tube([x,.011,-.466],[x,.011,-.478],.005,[0xaa7047,.67,.4,0],.001,14)
     b.box(x,.016,-.438,.009,.003,.015,graphite,.001)
   }
 }
}
function magazines(b,o){
 const {serial:id,paint}=o
 b.action=2
 if(id===4){
   b.box(0,-.204,-.474,.048,.052,.071,iron,.004,.37)
   for(let j=0;j<4;j++)b.box(0,-.187-j*.011,-.466-.004*j,.05,.003,.071,paint,.001,.37)
   b.box(0,-.229,-.484,.053,.011,.076,rubber,.002,.37)
 }else if(id===10){
   // Drum ends below the registered magazine grip. The offset keeps
   // the feed neck available to the support hand throughout extraction.
   const x=-.011,y=-.268,z=-.479
   b.box(0,-.2,-.467,.03,.048,.038,iron,.003,.2)
   b.tube([x,y,z+.036],[x,y,z-.036],.059,dark,.059,40)
   for(const k of both){
     b.tube([x,y,z+k*.035],[x,y,z+k*.039],.058,paint,.058,40)
     b.tube([x,y,z+k*.039],[x,y,z+k*.041],.042,iron,.042,40)
     b.tube([x,y,z+k*.041],[x,y,z+k*.043],.019,paint,.019,24)
     b.ring(x,y,z+k*.041,.029,.0021,dark)
     for(let j=0;j<14;j++){
       const a=j*pi/7
       b.box(x+.036*Math.cos(a),y+.036*Math.sin(a),z+k*.042,.012,.004,.003,alloy,0,0,0,a)
     }
   }
 }else if(id>=12){
   // Right-side box magazine attached to a standard extraction neck.
   // The actual pinch surface (on the left) remains unobstructed.
   const width=id===13?.129:id===14?.096:.106
   const height=id===13?.136:id===12?.118:.123
   const x=.048+width*.5,y=-.12,z=-.464
   b.box(.035,-.101,-.451,.03,.028,.05,iron,.003,.2)
   b.box(x,y,z,width,height,.101,paint,.009)
   b.box(x,y-height*.5,z,width+.003,.009,.104,iron,.002)
   b.box(x,y+height*.5,z,width+.002,.012,.103,graphite,.003)
   for(let i=0;i<5;i++){
     const u=x+width*(i-2)/6
     b.box(u,y,z+.05,.008,height*.8,.006,iron,.002)
     b.box(u,y,z-.05,.008,height*.8,.006,iron,.002)
   }
   for(const k of both){
     b.box(x+width*.35*k,y,z,.014,height+.018,.112,dark,.002)
     b.box(x+width*.35*k,y+.017,z+.057,.019,.024,.004,alloy,.002)
     b.box(x+width*.35*k,y+.017,z+.059,.011,.016,.002,rubber,.001)
   }
   b.box(x+width*.5,y,z,.004,.052,.052,iron,.001)
   for(let k=0;k<6;k++)b.box(x+width*.5+.002,y+.019-k*.007,z,.001,.002,.036,k===1?signal:white)
 }
 b.action=0
}
function rails(b,o){
 const {serial:id,front,paint}=o
 for(const s of both){
   const z=(front-.498)/2,len=-.498-front
   b.box(s*.033,.016,z,.009,.027,len-.009,paint,.003)
   const n=Math.max(3,Math.round(len/.023))
   for(let i=0;i<n;i++){
     const z=front+(i+.5)*len/n
     b.box(s*.0376,.018,z,.0016,.013,.011,dark,.0007,id===11?.49:-.24)
     b.box(s*.0382,.015,z,.0012,.003,.009,iron)
   }
 }
 if(id===11){
   b.tube([0,-.005,front-.002],[0,-.005,front-.034],.031,paint,.026,32)
   for(let i=0;i<5;i++)b.box(0,.035,-.261-i*.012,.062,.008,.006,paint,.001)
 }else if(id===10){
   b.box(0,.029,-.253,.07,.022,.084,paint,.007)
   for(let k=0;k<5;k++)b.box(0,.041,-.219-.014*k,.049,.003,.007,iron,.001)
 }else if(id===4){
   b.box(0,.027,-.282,.069,.019,.12,paint,.005)
   for(const s of both){
     b.box(s*.031,.04,-.279,.007,.008,.096,dark,.001)
     for(let k=0;k<7;k++)b.box(s*.031,.045,-.24-.013*k,.009,.004,.005,alloy,.001)
   }
 }
}
export function detail17(b,o){
 b.action=0
 nose(b,o)
 if(o.serial===6||o.serial===7)handguns(b,o)
 else{
   if(o.serial===8||o.serial===9)shells(b,o)
   else{
     rails(b,o)
     magazines(b,o)
     if(o.serial===5||o.serial>=12)stand(b,o)
     if(o.serial>=12)heavy(b,o)
   }
   optic(b,o)
 }
 b.action=0
}
// The existing brushed steel and stitched glove shaders stay in effect.
// Add anisotropic end grain and a woven resin layup from the same two
// sampled relief fields, without allocating extra textures or samplers.
export function finish17(material){
 const compile=material.onBeforeCompile
 material.customProgramCacheKey=()=> 'equipment:glove17/8/31'
 material.onBeforeCompile=s=>{
   compile(s)
   s.fragmentShader=s.fragmentShader.replace('float wear=vFinish.w*','float wear=min(1.,vFinish.w)*')
    .replace('float reliefHeight=mix(',`float timber17=1.-step(.2,abs(vFinish.w-2.));
      float resin17=1.-step(.2,abs(vFinish.w-3.));
      vec3 p17=vObjectP*vec3(340.,419.,41.);
      float rings17=length(p17.xy+vec2(23.*grease+2.*sin(p17.z),5.*grain));
      float curl17=sin(rings17)*(1.-smoothstep(.7,3.,fwidth(rings17)));
      float fibre17=sin((p17.x+p17.y)*2.)*sin(2.*(p17.x-p17.y))*(1.-smoothstep(.4,1.8,fwidth(p17.x+p17.y)));
      diffuseColor.rgb*=1.+timber17*(.28*curl17+.43*pores)+resin17*.18*fibre17;
      roughnessFactor=clamp(roughnessFactor-.064*timber17*curl17+.05*resin17*fibre17,.11,.95);
      float reliefHeight=mix(`)
    .replace('normal=emboss(normal,reliefHeight+', 'normal=emboss(normal,reliefHeight+.000035*timber17*curl17+.000021*resin17*fibre17+')
 }
 return material
}
