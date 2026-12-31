import {chase} from './chasing18.js'
// An edition includes a main subject and a setting. The floor number,
// footprint and edition are sufficient for workers and the catalogue.
import * as T from 'three'
import {equipment} from './mechanisms16.js'
import {coreTitle,castStudy} from './cabinet15.js'
import {workshop,WOOD as W,METAL as M,ENAMEL as E,CLOTH as TERRY,LIGHT as L} from './propsWorkshop.js'
import {bounds} from './bounds.js'
const {PI,cos,sin,max,min}=Math,tau=2*PI
const each=(n,fn)=>{for(let i=0;i<n;i++)fn(i,i*tau/n)}
const seq=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n))
const signs=[-1,1]
const copper=0xcd7745,bronze=0x985731,gold=0xd4a25f,steel=0x88989d,ink=0x141c26,cream=0xf8e8bd,
 bone=0xe6d8ba,wood=0x74472c,blackwood=0x301c17,red=0xb13632,jade=0x20655c,blue=0x254879,
 smoke=0x364654,greyBlue=0x263d4e,hot=0xff8c31,ice=0x70e6fe,plum=0x74253c,ochre=0xb97734
const programs=[
 ['bird mammal insect ship tower coral fish mask vessel fan bonsai flower','浮雕柱廊 鸟笼穹顶 星盘座 半月龛 花窗屏 石雕厅'],
 ['fruit bake plate tea kettle tray brew skewer oven cup mill flask','宴饮长桌 香料车 甜品柜 开放厨房 旋转餐台 凉亭茶案'],
 ['','机组台架 液压龙门 检修走台 冷却机柜'],
 ['playhouse wheel tower ship play globe robot mask signal tape horn fan','旧城剧场 商船码头 游艺转盘 灯泡拱廊 迷你乐园 露天舞台'],
 ['bookcase globe scroll tower book dial ink scope press ship lamp optic','藏书壁龛 抄经案 典籍阁 阅览桌 旋梯书亭 星图台'],
 ['string horn bell pipe drum harp tape signal power motor playhouse globe','弦乐沙龙 铜管包厢 乐池 鼓手练习室 诗班席 留声厅'],
 ['dialtype scope optic relay signal tape dial bookcase globe press scale power','电讯前台 摄影暗室 投影桌 数据站 测绘间 印务所'],
 ['gem mask vessel fan ship coral harp bell candle tower globe bonsai','莲花须弥座 黄金龛 琉璃塔 徽章廊 宝石长案 日轮祭台'],
 ['bonsai lamp fan flower kettle bookcase tray candle string flask bird tea','帷幔妆台 榻边几 藏衣橱 暖炉台 矮榻 木格妆镜']
].map(a=>a.map(b=>b.split(' ')))
// Fixed per-footprint permutations keep adjacent halls from showing
// the same programme. Each string is a permutation of 0–11 in base 12.
// Third-floor machine groups use the order in the collision plan.
const order=[
 ["729654083ba1", "4659017a83b2", "6ba397501824", "598b120476a3", "8a710394256b", "7892601b345a"],
 ["0127a683549b", "4937182a56b0", "3461b95a7208", "0142a968735b", "873264a0591b", "2081754ba963"],
 null,
 ["1305a624978b", "8923061475ab", "4a238567b190", "1376240ab859", "85b06719243a", "451b72a08693"],
 ["61243795ab80", "6310a258497b", "17498b03265a", "3456289b701a", "8a930421b675", "402935861ba7"],
 ["86b045a91372", "5187a43902b6", "1025b8469a37", "514372690ab8", "32780b54a169", "850a312b9647"],
 ["21034a97865b", "2a16b5047839", "7501239a864b", "35a47896b012", "0857a6b12943", "4759316208ab"],
 ["628035491a7b", "843b120a9567", "8567a0149b23", "5687201934ab", "9714b30526a8", "354201a687b9"],
 ["56b038249a71", "b2510a764983", "78012645b93a", "53b06841279a", "1295607b84a3", "7a26b0193458"]
]
const driveLabels=['皮带传动','液压驱动','电控','风冷']
export function concept(f,v,e){
 const index=e-4
 if(f===3){
  const [key,bodies]=equipment[v*3+Math.floor(index/4)]
  const body=index%4
  return {key,body,part:(index+v)%6,name:driveLabels[body]+bodies.split(' ')[body]}
 }
 const [keys,settings]=programs[f-1]
 const key=keys[parseInt(order[f-1][v][index],12)]
 return {key,body:v,part:(index+v*3)%6,name:settings[v]+' · '+coreTitle(key,v)}
}
// Use a single material and one indexed batch. A record can be erased
// independently, even after transfer. Its local bounds follow the same fit.
export function presentation(f,v,e,material){
 const A=chase(workshop(()=>.5),'cabinet',f,2,v+e),root=new T.Group(),[w,h,d]=bounds[f-1][v]
 const q=concept(f,v,e),theme=e-4,pre=(v+theme)%4
 const pigment=[jade,plum,blue,ochre,red,wood][(theme+v*3+f)%6]
 const satin=[plum,jade,0x16425d,0xb67031][pre]
 const metal=f===3||f===7||f===8||f===6&&(v===2||v===3)
 const frame=metal?M:W,trim=metal&&f!==8?steel:gold,caseColor=metal?f===8?bronze:smoke:pre===1?wood:blackwood
 const b=(c,x,y,z,W,H,D,k=frame,r=.014,a=0)=>A.box(c,k,x,y,z,W,H,D,r,a)
 const cyl=(c,x,y,z,r,H,R=r,k=M,n=16)=>A.cyl(c,k,x,y,z,r,H,R,n)
 const disk=(c,x,y,z,r,D,k=M,n=16)=>A.cyl(c,k,x,y,z,r,D,r,n,true)
 const bead=(c,x,y,z,r,t=r,a=r,k=E)=>A.orb(c,k,x,y,z,r,t,a,10)
 const tube=(c,r,p,k=M,n=7)=>A.wire(c,k,r,p,n)
 const piece=(name,kind,fn)=>A.record(name,0,fn,{kind})
 const fill=(key,body,part,x,y,z,W,H,D,angle=0)=>{
  const spec={key,body,part,f,id:v,slot:e}
  A.place(x,y,z,angle,1,()=>castStudy(A,spec,W,D,H))
 }
 const show=(key,x,y,z,W,H,D,kind,offset=0,angle=0)=>{
  const body=(q.body+offset+theme)%6
  piece(coreTitle(key,body),kind,()=>fill(key,body,(q.part+offset)%6,x,y,z,W,H,D,angle))
 }
 const shelf=(y,z,width,height,depth,c=caseColor)=>{
  b(c,0,y-height*.5,z,width,height,depth)
  for(const s of signs)b(trim,0,y-height*.376,z+s*depth*.496,width*.995,.011,.013,M,.002)
 }
 const plaque=(x,y,z,index)=>{
  b(trim,x,y,z,.216,.081,.009,M,.006)
  b(ink,x,y,z+.005,.204,.07,.007)
  A.digits(cream,0,x,y,z+.01,index,.045,true)
 }
 const angleArch=(R,baseY,H,z,metal=trim,r=.024)=>tube(metal,r,seq(26,t=>[R*cos(t*PI),baseY+H*sin(t*PI),z]))
 function carvedLeg(x,z,y){
  const r=min(.088,w*.062,d*.072)
  A.lathe(caseColor,frame,x,0,z,[[0,0],[0,r],[.077*y,r],[.117*y,r*.68],[.165*y,r*.9],[.24*y,r*.562],[.72*y,r*.78],[.817*y,r],[.87*y,.78*r],[.97*y,r],[y,r]],12)
  for(const t of [.136,.79])cyl(trim,x,y*t,z,r+.003,.027,r+.003,M,12)
 }
 function woodenTable(top,width=w,depth=d,z=0){
  shelf(top,z,width,.116,depth)
  for(const s of signs){
   for(const r of signs)carvedLeg(s*(width*.5-.124),z+r*(depth*.5-.112),top-.092)
   b(caseColor,0,top-.166,z+s*(depth*.5-.128),width-.243,.149,.088)
   b(trim,0,top-.197,z+s*(depth*.5-.171),width-.233,.013,.012,M)
  }
 }
 function brassStand(top,color,pillars=12){
  const r=w*.5,R=d/w
  A.lathe(color,frame,0,0,0,[[0,0],[0,r],[.06*top,r],[.112*top,r*.87],[.208*top,r*.82],[.238*top,r*.58],[.822*top,r*.617],[.855*top,r*.83],[.914*top,r*.84],[.931*top,r*.979],[top,r*.979],[top,0]],32,1,R)
  for(const y of [.108,.234,.847,.95])A.lathe(trim,M,0,y*top,0,[[0,.86*r],[.023,.882*r],[.042,.852*r]],32,1,R)
  each(pillars,(i,a)=>{
   const x=.68*r*sin(a),z=.68*r*R*cos(a)
   cyl(i%2?trim:color,x,top*.534,z,.038,top*.627,.068)
   bead(trim,x,top*.84,z,.051)
  })
 }
 function checker(x,y,z,W,H){
  const m=max(4,Math.round(W/.152))
  each(m,i=>b(i%2?trim:ink,x+(i+.5-m*.5)*W/m,y,z,W/m,H,.013,M,.002))
 }
 function machinery(){
  const service=q.body,top=[.279,.248,.346,.416][service]*h
  const rail=w*.456
  const tankColor=[0x235366,0x806341,0x2a6053,0x803527][service]
  shelf(top,0,w,.104,d,smoke)
  b(ink,0,.067,0,w*.976,.134,d*.96)
  for(const s of signs)for(const a of signs){
   const x=s*rail,z=a*d*.398
   b(tankColor,x,top*.482,z,.13,top*.746,.171)
   cyl(steel,x,top+.015,z,.044,.03,.044,M,6)
  }
  if(service===0){
   const r=top*.286
   b(ink,0,top*.494,-d*.271,w*.833,top*.694,d*.289)
   for(const s of signs){
    const x=w*.286*s,y=top*.515,z=d*.242
    disk(s>0?copper:steel,x,y,z,r,.396)
    disk(smoke,x,y,z+.207,r*.786,.051)
    each(9,(_,a)=>tube(gold,.017,[[x,y,z+.243],[x+r*.804*sin(a),y+r*.804*cos(a),z+.243]]))
    disk(trim,x,y,z+.253,r*.238,.071)
    b(ink,0,y+s*r,z,.59*w,.034,.202)
   }
  }else if(service===1){
   b(greyBlue,0,.217,0,w*.534,.258,d*.683)
   for(const s of signs){
    const X=s*w*.397,Y=h*.743
    cyl(steel,X,Y*.5,-d*.334,.071,Y)
    cyl(red,X,Y*.417,-d*.334,.123,Y*.546)
    cyl(ink,X,Y*.69,-d*.334,.13,.049)
    tube(copper,.033,[[X,Y,-d*.334],[X,Y+.083,-d*.29],[X*.492,Y+.324,-d*.346],[0,Y+.328,-d*.311]])
    tube(gold,.028,[[X,.46,-d*.35],[X,.293,d*.258],[.232*s,.172,d*.27]])
   }
  }else if(service===2){
   const x0=w*.419
   for(const s of signs){
    const x=x0*s
    b(tankColor,x,.347,0,.239,.482,d*.671)
    for(const a of signs)cyl(trim,x,top+.129,a*d*.339,.032,.37)
    tube(ochre,.029,[[x,top+.248,.356*d],[x,top+.306,.344*d],[x,top+.306,-.344*d],[x,top+.239,-d*.356]])
    checker(x,.34,d*.342,.212,.386)
   }
   const panelHeight=top-.253
   b(ink,0,.136+panelHeight*.5,0,w*.649,panelHeight,d*.812)
   each(7,(i,a)=>{
    const x=(i-3)*w*.073
    b(steel,x,top*.471,d*.412,.034,.287,.048)
    b(i%2?ice:hot,x,top*.476+.07*cos(a),d*.44,.051,.043,.062,L)
   })
  }else{
   b(greyBlue,0,.462*top,0,w*.859,.724*top,d*.775)
   for(const s of signs){
    const x=w*.234*s,y=.469*top,z=.404*d
    disk(ink,x,y,z,.285,.061,M,32)
    each(8,(i,a)=>{
     A.patch(steel,M,4,7,(u,t)=>{
      const r=.049+.189*t,k=a+.53*u+.59*t
      return [x+r*sin(k),y+r*cos(k),z+.05+.046*sin(t*PI)*u]
     })
    })
    disk(copper,x,y,z+.072,.065,.065)
    A.hoop(trim,M,x,y,z+.089,.266,.013,true)
    each(7,i=>b(blackwood,x,y+(i-3)*.056,z+.104,2*Math.sqrt(.068-(i-3)**2*.0032),.012,.012))
   }
  }
  // A separate cross-feed carriage above the lathe, with a depth stop,
  // tool light and an armoured feed cable down to the end of the bed.
  if(q.key==='lathe'){
   const Y=h-.063,back=-d*.421
   for(const s of signs){
    const X=.395*w*s
    b(tankColor,X,(Y+top)*.5,back,.075,Y-top,.08)
    b(trim,X,Y-.081,back,.128,.151,.146)
   }
   b(smoke,0,Y,back,.83*w,.125,.132)
   each(24,i=>b(trim,(i-11.5)*w*.031,Y,back+.071,.012,i%4?.037:.077,.012,M))
   const x=w*(q.body-1.5)*.073
   b(red,x,Y-.065,back,.198,.203,.181)
   tube(ink,.028,[[x,Y,back],[x,Y-.079,-.089],[x,Y-.214,.071]])
   cyl(gold,x,Y-.249,.071,.102,.115,.051)
   cyl(cream,x,Y-.312,.071,.095,.012,.095,L)
  }
  // The working body remains attached to the structural base. Hardware
  // mounted on its front service panel is hit and removed independently.
  fill(q.key,q.body,q.part,0,top,-.031,w*.896,h-top-(q.key==='lathe'?.296:0),d*.924)
  b(smoke,0,top-.142,d*.447,w*.88,.181,.094)
  for(const s of signs)b(steel,s*w*.388,top-.131,d*.369,.067,.194,.159)
  each(6,i=>b(ink,(i-2.5)*.049,top-.166,d*.49,.027,.102,.017))
  piece('金属工况控制台','metal',()=>{
   const x=w*.276,y=top-.152,z=d*.44
   b(tankColor,x,y,z,.439,.213,.16)
   b(ink,x-.066,y,z+.08,.253,.172,.021)
   each(7,i=>b(i<5?ice:hot,x-.171+i*.036,y,z+.096,.016,.085+.023*sin(i*3.84+v),.018,L))
   for(const s of signs)disk(s>0?red:jade,x+.133,y+.041*s,z+.098,.038,.048)
   tube(copper,.019,[[x+.122,y-.049,z],[x+.204,y-.147,z],[x+.05,y-.216,z-.029]])
  })
  piece('金属转速计','metal',()=>{
   const x=-w*.284,y=top-.152,z=d*.428
   disk(smoke,x,y,z,.123,.197);disk(gold,x,y,z+.103,.119,.027);disk(cream,x,y,z+.117,.096,.012,E)
   each(11,i=>{const a=(i-5)*.409;A.line(ink,0,x+.069*sin(a),y+.069*cos(a),z+.127,.017*sin(a),.017*cos(a),.005,true)})
   A.line(red,0,x,y,z+.13,.067*sin(theme),.067*cos(theme),.009,true)
   disk(blackwood,x,y,z+.131,.014,.017)
  })
  checker(0,top-.067,d*.5,w*.302,.053)
 }
 function banquet(){
  const top=.82,r=w*.304
  if(v===1){
   shelf(top,0,w,.108,d)
   shelf(.397,0,w*.968,.079,d*.89)
   for(const s of signs)for(const a of signs){
    const x=s*w*.394,z=a*d*.421
    cyl(gold,x,.585,z,.042,.529)
    disk(ink,x,.204,z,.204,.113,M,20)
    disk(gold,x,.204,z+.062,.131,.028)
    disk(bronze,x,.204,z+.087,.043,.042)
   }
   tube(gold,.038,[[w*.462,top,.196],[w*.491,1.137,.267],[w*.491,1.137,-.267],[w*.462,top,-.196]])
   show('tray',-.515,.41,0,.775,.326,.893,'glass')
  }else if(v===2||v===3){
   shelf(top,0,w,.127,d)
   b(caseColor,0,.36,0,w*.912,.72,d*.819)
   for(const s of signs){
    const x=s*w*.225
    b(pigment,x,.384,d*.416,w*.43,.506,.054)
    b(caseColor,x,.384,d*.437,w*.371,.396,.031)
    b(gold,x,.553,d*.464,w*.129,.036,.068)
   }
   checker(0,.071,d*.419,w*.869,.096)
  }else if(v===4)brassStand(top,plum,16)
  else woodenTable(top)
  if(pre===1){
   A.lathe(satin,TERRY,0,top+.005,0,[[0,0],[0,d*.44]],32,1.874,1)
   A.hoop(gold,TERRY,0,top+.009,0,d*.397,.005,false,32)
  }else if(pre===2){
   for(const s of signs)b(satin,s*r,top+.004,0,.832,.008,d*.913,TERRY)
  }else A.patch(satin,TERRY,10,26,(a,t)=>{
   const fringe=2*Math.abs(t-.5)
   return [(a-.5)*.826,top+.006-max(0,fringe-.737)*1.74+max(0,fringe-.737)*.071*sin(7*PI*a),Math.sign(t-.5)*min(fringe/.737,1)*(d*.5+.023)]
  })
  if(v===5){
   for(const s of signs)for(const a of signs)cyl(wood,s*(w*.5-.094),(h+top)*.5-.029,a*d*.407,.037,h-top-.058)
   A.patch(satin,TERRY,22,6,(a,t)=>[(a-.5)*w,h-.126+.103*sin(a*PI)+.026*cos(6*t*PI),(t-.5)*d])
  }
  const H=h-top-(v===5?.222:.014)
  fill(q.key,q.body,q.part,0,top+.009,0,.816,H,d*.843)
  for(const s of signs){
   const x=r*s
   const dishes=['plate','skewer','fruit','bake','tray','cup']
   const drinks=['tea','kettle','flask','cup']
   let key=dishes[(theme+v*3+(s>0?3:0))%6]
   if(key===q.key)key=dishes[(dishes.indexOf(key)+1)%6]
   show(key,x,top+.009,.11,.73,min(H-.01,.41),d*.537,'glass',s+2)
   show(drinks[(theme+v+s+2)%4],x,top+.009,-d*.336,.296,H*.714,.267,'glass',s+2)
   for(const t of signs){
    const a=x+.379*t
    tube(steel,.013,[[a,top+.029,.349],[a,top+.029,.016]])
    if(t>0)bead(steel,a,top+.029,-.059,.032,.016,.079,M)
    else b(steel,a,top+.026,-.051,.028,.015,.159)
   }
  }
 }
 function shrine(){
  const tall=h>w,top=h*(v===1?.29:v===4?.37:.31)
  if(v===4)woodenTable(top)
  else if(v===1||v===3){
   shelf(top,0,w,.095,d)
   b(caseColor,0,.458*top,0,.883*w,.884*top,.881*d)
   each(5,i=>b(trim,(i-2)*w*.191,.441*top,.449*d,.042,.703*top,.036))
   checker(0,.094,d*.451,w*.826,.095)
  }else brassStand(top,f===1?ink:bronze,8+v*2)
  const back=-.383*d
  for(const s of signs){
   const x=w*.421*s
   if(v===1||v===3||v===4){
    cyl(caseColor,x,(top+h*.813)*.5,back,.057,h*.813-top,.057,frame)
    cyl(gold,x,h*.81,back,.086,.075)
    if(v===4)for(const a of signs){
     b(caseColor,x,(top+h*.718)*.5,a*d*.371,.043,h*.718-top,.053)
     b(trim,x,h*.719,0,.106,.046,d*.832)
    }
   }
   if(v===2||v===3||v===5){
    piece('灯','glass',()=>{
     const X=s*w*.354
     cyl(caseColor,X,top+.111,.189*d,.044,.222)
     bead(f===1?cream:0xffbe61,X,top+.246,.189*d,.054,.086,.054,L)
     cyl(trim,X,top+.164,.189*d,.083,.041)
    })
   }
  }
  if(v===1||v===3){
   angleArch(w*.421,h*.81,h*.174,back,trim,.036)
   if(v===1)for(const z of [-.213,.03,.264]){
    const r=cos(z*PI)
    A.patch(bronze,M,1,24,(u,t)=>[(.419*w+.023*u)*r*cos(t*PI),top+(h-top)*.966*sin(t*PI),z*d])
   }
   else for(let i=-5;i<=5;i++){
    const x=w*.069*i
    tube(gold,.016,[[x,top,back],[x,h*.811+h*.168*Math.sqrt(1-(i/6)**2),back]])
   }
  }else if(v===2||v===5){
   const H=(h-top)*.483,X=.426*w
   for(let r=0;r<2;r++)tube(trim,.021,seq(42,t=>[(X-r*.061)*cos(tau*t),top+H+(H-r*.059)*sin(tau*t),back]))
   each(16,(_,a)=>bead(cream,(X-.03)*cos(a),top+H+(H-.028)*sin(a),back,.026))
  }else if(v===4){
   shelf(.724*h,0,w*.973,.057,d*.817,trim)
   show('gem',0,.725*h,0,w*.588,.263*h,d*.62,'stone')
  }
  fill(q.key,q.body,q.part,0,top,.041*d,(v===2||v===5?.626:.797)*w,(v===4?.695*h:h)-top,(tall?.729:.784)*d)
  if(v===0){
   for(const s of signs){
    const x=w*.423*s,z=-.254*d
    cyl(trim,x,(top+.776*h)*.5,z,.034,.776*h-top)
    bead(copper,x,.775*h,z,.076,.115,.067)
   }
   angleArch(w*.424,h*.776,h*.204,-.254*d,trim,.019)
  }
  if(f===8){
   each(16,(i,a)=>{
    const R=(v===1||v===3||v===4?.342:.431)
    const x=R*w*sin(a),z=R*d*cos(a)
    A.patch(i%2?gold:pigment,E,4,8,(u,t)=>{
     const b=a+.21*(2*u-1)*sin(t*PI),r=R+.043*sin(t*PI)+.031*t
     return [w*r*sin(b),top+.169*t+.027*sin(PI*u),d*r*cos(b)]
    })
    bead(i%2?cream:red,x,top+.023,z,.023)
   })
  }
  if(v===0||v===4||v===1)piece('宝石铭牌','stone',()=>plaque(0,.442*top,v===0?.355*d:.469*d,f*100+v*16+e))
 }
 function theater(){
  const top=h*(v===2?.239:.195)
  if(v===2||v===5)brassStand(top,caseColor)
  else{
   shelf(top,0,w,.096,d)
   b(satin,0,.425*top,0,w*.974,.812*top,d*.931,TERRY)
   each(13,i=>b(gold,(i-6)*w*.072,.431*top,d*.472,.018,.644*top,.027))
  }
  const Z=-d*.402
  if(v===0||v===1||v===4){
   const hood=v===4?.149*h:.076*h
   for(const s of signs){
    const X=s*w*.412
    A.patch(satin,TERRY,22,16,(u,t)=>{
     const gathered=1-.43*sin(t*PI)
     return [X+s*w*(u-.5)*.169*gathered,top+t*(h-top-hood),Z+.094*sin(7*PI*u)*gathered-.077*(1-gathered)]
    })
    b(wood,X,(top+h-hood)*.5,Z-.072,.069,h-top-hood,.069)
    b(trim,X,top+(h-top-hood)*.58,Z,.126*w,.056,.216)
   }
   shelf(h,Z+.041,w,hood,.287)
   each(9,i=>bead(i%2?cream:0xffb943,(i-4)*.104*w,h-hood*.524,Z+.193,.026,.031,.023,L))
   if(v===4)for(const s of signs)show(f===6?'pipe':'tower',s*w*.302,top,0,w*.182,h*.458,d*.423,'wood',s+2)
  }else if(v===3){
   angleArch(w*.451,top,h-top-.035,Z,smoke,.064)
   each(21,i=>{
    const a=i*PI/20
    bead(i%2?ice:0xffac33,.451*w*cos(a),top+(h-top-.035)*sin(a),Z+.066,.042,.042,.031,L)
   })
  }else if(v===2){
   for(const s of signs){
    const X=s*.36*w
    b(ink,X,top+.242,.158,.224,.457,.226)
    for(const y of [.149,.344]){
     disk(smoke,X,top+y,.281,.093,.021)
     disk(trim,X,top+y,.297,.053,.019)
    }
   }
  }
  const music=f===6
  // Fairground stages carry a lit fascia or a fan-shaped light array.
  // Each music booth has a separate backline of pipes or sound baffles.
  if(v===2||v===5||music){
   const n=music?9+theme%5:7
   each(n,i=>{
    const a=i/(n-1),x=(a-.5)*.745*w,y=top+(h-top)*(.72+.279*cos((a-.5)*PI*2+PI*(theme%2)))
    if(music){
     const R=.231*w/n
     cyl(i%3?trim:bronze,x,(top+y)*.5,Z,R,y-top,R,M,12)
     cyl(steel,x,y-.036,Z,R*1.203,.048,R*1.203,M,12)
     cyl(ink,x,y+.001,Z,R*.712,.006,R*.712,M,12)
     b(ink,x,y-.089,Z+R,R,.057,.011)
    }else{
     tube(trim,.015,[[x*.648,top,Z],[x,y,Z]])
     bead(i%2?cream:ice,x,y,Z,.046,.046,.04,L)
    }
   })
  }else{
   const height=v===3?.615:h-.091
   for(const s of signs){
    const x=s*w*.417
    tube(wood,.019,[[x,top,.362*d],[x,height,.362*d]])
    each(5,i=>bead(i%2?gold:cream,x,top+(height-top)*i/4,.365*d,.032,.032,.028,L))
   }
  }
  fill(q.key,q.body,q.part,0,top,.056*d,(v===4?.483:v===2?.59:.748)*w,h-top-([0,1,4].includes(v)?.169*h:.048),.731*d)
  if(f===6||v===5)piece('金属麦克风','metal',()=>{
   const x=-.36*w,z=.314*d
   cyl(smoke,x,top+.024,z,.128,.048)
   cyl(steel,x,top+.387,z,.016,.731)
   tube(blackwood,.019,[[x,top+.739,z],[x+.124,top+.762,z],[x+.204,top+.782,z]])
   bead(ink,x+.213,top+.782,z,.064,.039,.043,TERRY)
  })
  else piece('布帷前缘','cloth',()=>checker(0,top-.052,d*.507,w*.474,.079))
 }
 function cabinet(){
  const library=f===5,room=f===9
  const tall=h>1.8,top=tall?.763:h*.557
  const span=.886*w,back=d*.419
  if(v===1||v===3||f===7&&v===4){
   woodenTable(top)
   if(v===3){
    for(const s of signs){
     b(satin,.337*w*s,.512*top,-.179*d,.241*w,.777*top,.492*d,TERRY)
     for(const a of signs)bead(trim,.337*w*s+a*.054*w,.527*top,.066*d,.014)
    }
   }
  }else{
   shelf(top,0,w,.078,d)
   b(caseColor,0,.459*top,0,w*.921,top*.874,d*.906)
   for(const s of signs){
    const x=.22*w*s
    each(v%3+1,i=>{
     const y=(i+.5)*(top-.084)/(v%3+1)
     b(pigment,x,y,.455*d,.421*w,(top-.129)/(v%3+1),.043)
     b(cream,x,y,.455*d+.025,.168,.052,.017,E)
     bead(trim,x,y-.048,.455*d+.034,.022)
    })
   }
  }
  if(room&&(v===1||v===4)){
   b(satin,0,top+.058,0,w*.958,.116,d*.976,TERRY,.052)
   for(const s of signs){
    b(cream,w*.36*s,top+.183,-.038*d,.179*w,.17,.776*d,TERRY,.063,s*.137)
    b(gold,w*.36*s,top+.271,-.038*d,.017,.007,.764*d,TERRY,.002,s*.137)
   }
   b(wood,0,top+.137,0,.419*w,.041,.661*d,W)
   for(const s of signs){
    const x=w*.4*s
    b(wood,x,top+.31,-.437*d,.379,.592,.096,W,.024)
    bead(gold,x,top+.623,-.437*d,.069)
   }
   b(wood,0,top+.353,-.437*d,w*.73,.339,.077,W)
   each(12,i=>b(gold,(i-5.5)*w*.047,top+.352,-d*.411,.018,.264,.02))
   A.patch(satin,TERRY,26,14,(u,t)=>{
    const x=.437*w*(u-.5)
    return [x,top+.117-.341*max(0,t-.645)*2.807+.023*sin(18*u)*t,d*(.257+.187*min(1,t/.645))+.029*sin(12*PI*u)*t]
   })
   fill(q.key,q.body,q.part,0,top+.157,0,.397*w,h-top-.159,.608*d)
   piece('丝绒布','cloth',()=>b(pigment,-w*.303,top+.117,.313*d,w*.182,.023,.356*d,TERRY))
   return
  }
  if(f===7){
   // Recessed patch bays and braided lamp looms behind office instruments.
   const count=3+theme%5,y=top+.219
   b(ink,0,top+.085,-.384*d,w*.821,.184,.238)
   each(count,i=>{
    const x=(i-(count-1)*.5)*w*.738/count
    const h=.117+.082*cos(i*2.46)
    b(smoke,x,y,-d*.367,.642*w/count,h+.04,.196)
    each(2,k=>b(k?0x89e9be:ice,x,y+(k?-.023:.023),-d*.367+.107,.318*w/count,.018,.024,L))
   })
   for(const s of signs){
    const X=s*w*.389
    tube(trim,.019,[[X,top,-d*.358],[X,top+.214,-d*.314],[X,top+.284,-d*.223],[X,top+.248,-d*.076]])
    disk(ink,X,top+.248,-d*.074,.073,.107)
    disk(cream,X,top+.248,-d*.012,.051,.016,L)
    tube(satin,.012,[[X,top+.024,-d*.39],[X*.829,top+.012,-d*.179],[X*.87,top+.011,-d*.025]],TERRY)
   }
  }
  let width=w*.643,Z=d*.117,D=d*.683,H=h-top-.036,Y=top
  if(tall){
   if(room&&(v===0||v===5)){
    const H=h-top
    A.patch(satin,TERRY,41,19,(a,t)=>[(a-.5)*.913*w,top+(H-.079)*t,-back+.051*cos(a*18*PI)+.039*sin(t*PI)])
    for(const s of signs){
     cyl(caseColor,.434*w*s,top+.488*H,-back,.064,H-.052,.063,W,14)
     if(v===0)cyl(caseColor,.434*w*s,top+.488*H,back,.064,H-.052,.063,W,14)
    }
    shelf(h,v===0?0:-.379*d,w,.128,v===0?d:.228)
    if(v===5){
     const y=top+.537*H
     A.lathe(steel,E,0,y,-d*.312,[[0,0],[0,.306],[.031,.306],[.031,0]],36,w,1.32*H,true)
     tube(gold,.025,seq(36,t=>[.31*w*sin(tau*t),y+.417*H*cos(tau*t),-d*.312+.029]))
    }
   }else if(room&&v===3){
    b(blackwood,0,(top+h)*.5,-.316*d,.871*w,h-top,.269*d,W)
    b(satin,0,top+.436*(h-top),-.173*d,w*.62,.689*(h-top),.096,TERRY)
    shelf(h,0,w,.156,d)
   }else{
    const A1=library?wood:room?0x643430:smoke
    b(A1,0,(top+h)*.5,-back,w*.938,h-top,.087)
    for(const s of signs)b(caseColor,w*.44*s,(top+h)*.5,0,w*.061,h-top,d*.869)
    shelf(h,0,w,.105,d)
    const G=library?2:1
    for(let j=0;j<G;j++){
     const y=h-.448-j*.331
     shelf(y,-.014*d,w*.873,.038,d*.854)
     if(library||room){
      const n=7+theme%6
      each(n,i=>{
       const width=.817*w/n,x=(i-(n-1)*.5)*width,ht=.226+.052*cos(i*3.68)
       b([satin,0x184c39,wood,plum][i%4],x,y+ht*.5,-d*.092,width*.934,ht,d*.42,W)
       b(gold,x,y+.158,d*.124,width*.723,.026,.013)
      })
     }else{
      b(smoke,0,y+.143,0,.713*w,.268,.681*d)
      each(12,i=>b(i%3?steel:ice,(i-5.5)*w*.052,y+.14,.349*d,.029,.133,.026,i%3?M:L))
     }
     H=y-top-.059
    }
   }
   Z=.039*d;D=.651*d
  }
  if(library&&v===4){
   for(const s of signs)tube(trim,.023,[[w*.168*s,.034,d*.544],[w*.168*s,h*.711,.367*d],[w*.168*s,h*.639,.239*d],[w*.168*s,top,.239*d]])
   each(7,i=>b(wood,0,.109+i*.105*h,d*(.534-.027*i),.361*w,.039,.061))
   Z=-.076*d
  }
  if(room&&(v===5||v===0))H*=.667
  if(library&&v!==4){
   const R=theme%2?.067:.055
   for(const s of signs){
    const X=s*w*.441
    if(v===0||v===2||v===5){
     each(3,i=>cyl(gold,X,h*(.413+.223*i),.439*d,R,.027,R))
     cyl(wood,X,(h+top)*.5,.439*d,R*.743,h-top,.057,W)
    }
    if(!tall||v===1){
     for(let i=0;i<3;i++){
      const r=.096+.013*i
      b([plum,wood,jade][i],X*.716,top+.032+i*.05,-d*.282,.38,.043,.214,W,.005,.171*i)
      b(cream,X*.716,top+.032+i*.05,-d*.282,.392,.027,.209,TERRY,.005,.171*i)
     }
    }
   }
  }
  fill(q.key,q.body,q.part,0,Y,Z,width,H,D)
  if(w>1.241){
   show(library?'scroll':room?'flask':'dial',w*.383,top,d*.174,.13*w,(h-top)*.391,d*.32,library?'cloth':room?'glass':'metal')
   show(library?'ink':room?'cup':'lamp',-w*.383,top,d*.174,.127*w,(h-top)*.419,d*.318,library?'wood':'glass')
  }else piece('印刷纸签','cloth',()=>plaque(0,top-.038,d*.506,f*100+v*16+e))
 }
 if(f===3)machinery()
 else if(f===1||f===8)shrine()
 else if(f===2)banquet()
 else if(f===4||f===6)theater()
 else cabinet()
 const mesh=A.finish(),g=mesh.geometry
 mesh.material.dispose();mesh.material=material
 mesh.castShadow=mesh.receiveShadow=true
 const center=g.boundingBox.getCenter(new T.Vector3()),size=g.boundingBox.getSize(new T.Vector3())
 const scale=[w/size.x,h/size.y,d/size.z],shift=[center.x,g.boundingBox.min.y,center.z]
 const parts=g.userData.pieces.map(p=>({name:p.name,kind:p.kind,spans:[[p.i0,p.i1]],
  box:p.box.map((t,k)=>(t-shift[k%3])*scale[k%3])}))
 delete g.userData.pieces
 g.translate(-shift[0],-shift[1],-shift[2]);g.scale(...scale)
 for(const k of ['normal','color']){
  const a=g.attributes[k],signed=k==='normal',out=signed?new Int16Array(a.array.length):new Uint16Array(a.array.length)
  for(let i=0;i<out.length;i++)out[i]=Math.round(max(signed?-1:0,min(1,a.array[i]))*(signed?32767:65535))
  g.setAttribute(k,new T.BufferAttribute(out,3,true))
 }
 root.name=q.name
 root.userData={floor:f,variant:v,edition:e,pieces:parts,scale,subject:q.key,kind:metal?'metal':f===1?'stone':'wood'}
 root.add(mesh)
 return root
}
