import {chase} from './chasing18.js'
import {bouquet} from './florist18.js'
import {equipment,installShops} from './mechanisms16.js'
import {installAnnex} from './arts16.js'
// One accession is one physical, loose object. The pair selects the body
// and working assembly. Colour, station and floor are not part of its ID.
import {workshop,WOOD as W,METAL as M,ENAMEL as E,CLOTH as T,LIGHT as L,FOOD as F} from './propsWorkshop.js'
const {PI,sin,cos,pow,min,max,abs,sqrt}=Math,tau=2*PI
const ivory=0xf2e4be,night=0x12191e,iron=0x394553,brass=0xd6a751,silver=0xacbdbe,copper=0xb7683a,walnut=0x55331e,honey=0xaf6639,linen=0xf3e9cb,sage=0x527e52,leaf=0x244d32,red=0xb83e31,azure=0x3fc2de,ruby=0x912b32
const pigments=[0x146c68,0x98362b,0x254875,0x774375,0xd7712a,0x3a6247,0x842549,0x82613a,0x193445]
const sides=[-1,1],range=(n,fn)=>{for(let i=0;i<n;i++)fn(i,i*tau/n)},seq=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n,i))
const recipes=new Map()
function kind(key,cores,parts,make){
 const body=cores.split(' '),attachment=parts.split(' ')
 if(body.length!==6||attachment.length!==6||recipes.has(key))throw Error('Invalid fabrication schedule '+key)
 recipes.set(key,{body,attachment,make})
}
// The same craft (e.g. casting) may appear in several departments. Each
// room rotates type as well as profile so neighbouring halls share no pair.
export const departments=[
 'bird mammal insect flower vessel tower dial globe mask harp ship gem',
 'fruit bake plate tea vessel flask mill brew oven flower cup candle',
 'mill motor boiler robot scope dial turbine power optic pump signal globe',
 'ship bird mammal robot tower play wheel drum horn optic tape signal',
 'globe dial tower ship book scroll optic candle flower insect ink scope',
 'harp string drum horn bell pipe tape signal power motor wheel ink',
 'scope optic ink book scroll signal tape motor power dial lamp pump',
 'gem vessel mask ship tower bird insect harp bell dial flask candle',
 'lamp flask cup candle book tea flower mammal scroll vessel gem string'
].map(a=>a.split(' '))
// Supplement each wing with a second set of twelve crafts. The two lists
// for any floor are disjoint, including the body and equipment variants.
export const annex=[
 'coral fish fan bonsai candle flask ink book lamp scroll scope optic',
 'skewer fish bonsai tray kettle book scroll lamp bell ink scale motor',
 'lathe shear loom elevator forge crane drill belt saw press engine scale',
 'fan fish banner string pipe bell harp globe mask insect lamp playhouse',
 'lamp gem mask mammal vessel flask bird fan bonsai banner dialtype press',
 'book scroll lamp playhouse fan bird vessel globe dial scope mask banner',
 'dialtype press scale mill relay flywheel belt lathe bookcase kettle brew globe',
 'bonsai coral fish fan banner globe mammal string cup book scroll lamp',
 'fan bonsai tray ink mask tower bird bell drum banner playhouse harp'
].map(a=>a.split(' '))
// Cabinet historians paired complementary trades for the inner arcades.
// Neither part combinations nor an entire craft repeat across districts.
const companions=[
 [5,8,9,4,6,2,7,3],[9,1,8,5,4,6,3,7],[7,4,6,5,2,1,8,9],
 [6,7,1,5,3,8,9,2],[7,1,8,9,6,3,4,2],[4,7,1,8,5,3,2,9],
 [3,5,6,4,1,9,2,8],[1,9,6,5,4,2,7,3],[2,8,1,5,6,4,7,3]
]
const trades=departments.map((first,f)=>{
 const list=new Set([...first,...annex[f]])
 if(f===2)for(const [name] of equipment)list.add(name)
 for(const other of companions[f])for(const name of [...annex[other-1],...departments[other-1]])list.add(name)
 const result=Array.from(list).slice(0,48)
 if(result.length!==48)throw Error('Insufficient crafts on floor '+(f+1))
 return result
})
export const studyTitle=(key,body,part)=>recipes.get(key).attachment[part]+' · '+recipes.get(key).body[body]
export const coreTitle=(key,body)=>recipes.get(key).body[body]
export function accession(f,id,slot){
 // Rotate small collections between focused, paired and mixed exhibits.
 // For a fixed slot, shifting by id*5 permutes the 12 departments.
 const band=Math.floor(id/12)%3,bundle=[3,2,1][band]
 const k=(Math.floor(slot/bundle)*7+id*5+f*3)%12,key=trades[f-1][k+12*Math.floor(id/36)],type=recipes.get(key)
 const index=12*band+slot
 const body=(index+2*k+f)%6,part=(Math.floor(index/6)+index*5+k+f)%6
 const name=type.attachment[part]+' · '+type.body[body]
 return {f,id,slot,key,body,part,name}
}
export function entries(f,areas=140){
 return Array.from({length:12*areas},(_,n)=>accession(f,Math.floor(n/12),n%12))
}
export function jig(A,q){
 const {f,id,slot,key,body:u,part:v}=q
 const dye=pigments[(u*3+f+slot)%9],trim=[brass,silver,copper,brass][(u+v+f)%4]
 const {box,place,patch,wire,lathe,digits}=A
 const b=(c,x,y,z,w,h,d,k=M,r=.025,a=0)=>box(c,k,x,y,z,w,h,d,r,a)
 const o=(c,x,y,z,w,h=w,d=w,k=E,n=10)=>A.orb(c,k,x,y,z,w,h,d,n)
 const cyl=(c,x,y,z,r,h,R=r,k=M,n=12)=>A.cyl(c,k,x,y,z,r,h,R,n)
 const disc=(c,x,y,z,r,h,k=M,n=16)=>A.cyl(c,k,x,y,z,r,h,r,n,true)
 const rod=(c,r,p,k=M,n=6)=>wire(c,k,r,p,n)
 const hoop=(c,x,y,z,r,d,front=false,n=16)=>rod(c,d,seq(n,t=>[x+r*sin(t*tau),y+(front?r*cos(t*tau):0),z+(front?0:r*cos(t*tau))]))
 const foot=(r=.72,h=.13)=>lathe(walnut,W,0,0,0,[[0,0],[0,r],[.27*h,r],[.43*h,r*.96],[.53*h,r*.95],[.89*h,r*.93],[h,r*.89],[h,0]],16)
 const plate=(x,y,z,r=.7,h=.15,c=ivory)=>lathe(c,E,x,y,z,[[0,0],[0,r*.5],[h*.25,r*.6],[h,r],[h+.015,r*.91],[h*.39,r*.65],[h*.35,0]],16)
 const led=(x,y,z,col=azure,r=.035)=>disc(col,x,y,z,r,.02,L,8)
 function meter(x,y,z,r,a=v){
  disc(trim,x,y,z,r,.07);disc(ivory,x,y,z+.041,r*.84,.024,E)
  range(9,i=>{const t=(i-4)*.45;A.line(night,0,x+r*.67*sin(t),y+r*.67*cos(t),z+.058,r*.135*sin(t),r*.135*cos(t),r*.05,true)})
  A.line(red,0,x,y,z+.059,r*.64*sin((a-2.5)*.5),r*.64*cos((a-2.5)*.5),r*.061,true)
  disc(iron,x,y,z+.06,r*.11,.03,M,8)
  if(A.large18){
   // Calibrated arc and inset alarm window under the needle.
   range(32,i=>{
    const t=(i-16)*.1125
    if(i%4)A.line(i>26?red:night,0,x+r*.733*sin(t),y+r*.733*cos(t),z+.054,r*.07*sin(t),r*.07*cos(t),r*.018,true)
   })
   patch(trim,M,44,3,(u,v)=>{
    const t=tau*u,R=r*(.826+.113*v)
    return [x+R*sin(t),y+R*cos(t),z+.05+r*.046*sin(PI*v),.7+.41*v]
   })
   digits(night,0,x,y-.29*r,z+.055,100+a*24,.18*r,true)
  }
 }
 // Curled blade with a raised shaft, forked tips and directional vanes.
 function blade(c,x,y,z,w,H,D,s=0,k=T,barbs=0){
  patch(c,k,4,8,(a,t,i,j)=>{
   const m=(2*a-1),bend=sin(t*PI),width=w*pow(max(0,bend),.62)*(1.-.2*t)
   return [x+s*t+m*width,y+H*t+w*.19*abs(m)*bend,z+D*t+w*bend*(1.-abs(m)*.65),.67+.19*t+.19*(1-abs(m))+.075*cos(4*j)]
  })
  if(barbs)range(barbs,i=>{
   const t=(i+1)/(barbs+1)*.67+.11
   for(const dir of sides)patch(ivory,k,1,1,(a,b)=>{
    const r=t+.09*a+b*.013,d=sin(r*PI)
    return [x+s*r+a*dir*w*pow(d,.62)*(.9-.2*r),y+H*r+w*.17*a*d,z+D*r+w*d*(1.031-a*.61),.54]
   })
  })
 }
 function mount(x,y,z,k=v){
  // Independent temperature bulb, spindle, transverse lens, coil, slide
  // or fork probe. Guides and cable run to the same threaded collar.
  cyl(iron,x,y+.065,z,.126,.13,.132)
  if(A.large18){
   lathe(trim,M,x,y,z,[[.003,.134],[.011,.145],[.024,.144],[.034,.129]],30)
   range(3,j=>lathe(silver,M,x,y+.048+j*.019,z,[[0,.127],[.005,.134],[.011,.127]],24))
   for(const s of sides)disc(iron,x+s*.091,y+.076,z+.1,.018,.027,M,6)
  }
  if(!k){
   cyl(trim,x,y+.32,z,.046,.42);o(ruby,x,y+.56,z,.109,.16,.109)
  }else if(k===1){
   cyl(silver,x,y+.32,z,.08,.47,.029)
   for(const t of [.18,.32,.46])cyl(trim,x,y+t,z,.133,.056,.135)
  }else if(k===2){
   cyl(trim,x,y+.24,z,.06,.27);disc(iron,x,y+.48,z,.202,.26);disc(azure,x,y+.48,z+.14,.159,.046,L)
  }else if(k===3){
   cyl(silver,x,y+.32,z,.093,.45);rod(copper,.024,seq(32,t=>[x+sin(25*t)*.12,y+.124+.4*t,z+cos(25*t)*.12]))
  }else if(k===4){
   b(iron,x,y+.324,z,.23,.39,.17)
   b(azure,x,y+.33,z+.09,.102,.31,.02,L)
   b(trim,x,y+.41,z+.124,.271,.05,.093)
  }else{
   rod(silver,.042,[[x-.14,y+.56,z],[x-.14,y+.2,z],[x,y+.12,z],[x+.14,y+.2,z],[x+.14,y+.56,z]])
   for(const s of sides)cyl(red,x+s*.14,y+.57,z,.065,.09,.045,E)
  }
 }
 function crown(x,y,z,r=.5,k=v){
  if(k===0)lathe(trim,M,x,y,z,[[0,r],[.14,r*.79],[.24,r*.54],[.32,0]],16)
  if(k===1)for(const s of sides)rod(trim,.04,[[x+s*.123,y,z],[x+s*r,y+.23,z],[x+s*r*.55,y+.39,z]])
  if(k===2)range(5,(i,a)=>cyl(i%2?trim:dye,x+r*.56*sin(a),y+.12,z+r*.56*cos(a),r*.18,.24,.01,M,7))
  if(k===3){cyl(dye,x,y+.09,z,r*.34,.18);o(ivory,x,y+.24,z,.114)}
  if(k===4){cyl(trim,x,y+.042,z,r*.9,.084);hoop(trim,x,y+.23,z,.18,.023,true)}
  if(k===5)for(let i=0;i<3;i++)cyl(i===1?trim:dye,x,y+.058+i*.107,z,r*(.92-.2*i),.112,r*(.82-.24*i),E)
 }
 const seed=(f*359+id*107+slot*31)
 return {large:A.large18,u,v,f,dye,trim,seed,b,o,cyl,disc,rod,hoop,foot,plate,led,meter,blade,mount,crown,place,patch,lathe,digits}
}
const probeNames='热敏头 主轴 光电眼 电感线圈 滑动尺 叉形探头'
const caps='弧盖 角饰 尖塔 珠顶 环钮 叠檐'
kind('bird','雪鸮 翡翠鸟 红鹮 冠鹤 金刚鹦鹉 风尾雀','栖木抬翅 收翅回眸 展翼 伏枝 扬尾 俯冲',
 ({u,v,dye,trim,b,o,cyl,rod,patch,blade,place,foot})=>{
 const c=[0xe0d7bf,0x157c86,0xca4932,0xcccfbf,0x29658c,0x266149][u]
 const H=[.68,.64,.53,.91,.78,.73][v],spread=[.2,.06,.51,.055,.13,.49][v]
 const y=.38+H,L=[.2,.53,.48,.47,.28,.28][u],crest=u===3||u===5
 foot(.58)
 rod(walnut,.095,[[-.73,.37,-.05],[-.38,.34,0],[.1,.4,0],[.63,.45,-.09]],W)
 rod(walnut,.115,[[-.21,.1,0],[-.17,.38,0]],W)
 for(const s of sides)rod(trim,.035,[[s*.18,.393,.058],[s*.155,y-.29,0]])
 o(c,0,y,0,.382,.465,.49,T,14)
 for(const s of sides){
  range(3,(j,a)=>rod(trim,.016,[[s*.18,.46,.027],[s*.18+.045*(j-1),.455,.082],[s*.18+.081*(j-1),.396,.086]]))
  range(7,i=>blade(i%2?c:dye,s*(.301+.047*sin(i*.53)),y+.23-i*.045,.163-.043*i,.086,-.57+.22*spread,-.348-.035*i,s*(.076+spread*(1-i*.071)),T,i%2?0:4))
 }
 range(5,i=>blade(i%2?c:dye,(i-2)*.085,y-.04,-.295,.12,v===4?.52:-.42,-.47-.11*u,(i-2)*.107,T,3))
 const neck=[.29,.3,.58,.83,.33,.33][u]
 rod(c,.165,[[0,y+.21,.186],[0,y+.29,.26],[0,y+neck,.29]],T,11)
 place(0,y+neck,.29,v===1?-1.59:v===3?.27:-.17,1,()=>{
  o(c,0,0,0,u===0?.38:.284,.294,.273,T,13)
  for(const s of sides){
   o(ivory,s*.133,.024,.189,u===0?.147:.083,.089,.077)
   o(night,s*.129,.027,.246,.05,.055,.045)
   o(linen,s*.118,.042,.284,.013)
  }
  rod(u===1?iron:honey,t=>.09*(1-.97*t),[[0,-.03,.194],[0,-.057,.302],[0,-.071,.29+L*.74],[0,u===4?-.23:-.096,.29+L]],M,9)
  if(crest)range(5,i=>blade(u===3?red:c,(i-2)*.038,.19,-.106,.084,.231,-.23,.052*(i-2)))
 })
})
kind('mammal','赤狐 雪兔 岩羊 灰狼 山猫 幼鹿','蹲姿翘尾 横望 平步 回首 低嗅 抬足',
 ({u,v,dye,trim,o,rod,patch,foot,place,blade,seed})=>{
 const c=[0xb45221,0xf4efdc,0x8b7964,0x6f6f6a,0xba8150,0xa9683b][u],h=v===0?.51:.69
 foot(.86)
 o(c,0,h,0,.624,.343,.327,T,14)
 // Tuft roots follow the ellipsoid, divided into back and belly tracts.
 range(84,i=>{
  const a=i*2.3999,t=(i+.5)/42-1,w=sqrt(1-t*t)
  const x=t*.617,y=sin(a)*w*.339,z=cos(a)*w*.323
  patch(i%4?c:i%8===0?ivory:honey,T,2,1,(p,r)=>[
   x+.018*(p-.5)-r*.082,h+y+.059*(p-.5)*cos(a)+r*y*.143,z-.059*(p-.5)*sin(a)+r*z*.153,.76+r*.41])
 })
 for(const s of sides)for(const a of sides){
  const lift=v===5&&s>0&&a>0?.22:0,x=s*.365,z=a*.172
  rod(c,t=>.127-.081*t,[[x,h,z],[x+s*.081,h*.63,z],[x-v*.021,.178+lift,z]],T,9)
  o(u===5?iron:c,x+.061-v*.021,.169+lift,z,.123,.061,.071,T)
 }
 // Canine silhouette. Wolf has broader shoulders with guard hairs.
 if(u===3){
  o(c,.317,h+.156,0,.337,.408,.351,T,12)
  range(22,(i,a)=>{
   const y=h+.156+.346*sin(a),z=.306*cos(a)
   blade(i%3?c:0x413934,.451,y,z,.057,.102*sin(a)-.062,.133*cos(a),-.278,T)
  })
 }
 const hy=h+(v===4?-.119:.357)
 rod(c,.19,[[.324,h+.02,0],[.593,hy,0]],T,11)
 place(.625,hy,0,v===3?-2.32:v===1?-1.32:-.42,1,()=>{
  o(c,0,0,0,.261,.254,.268,T,12)
  o(ivory,.217,-.083,0,u===4?.111:u===3?.216:.176,.114,u===3?.162:.131,T)
  o(night,u===4?.325:.377,-.062,0,.043)
  for(const s of sides){
   o(iron,.174,.043,.17*s,.053,.061,.046)
   o(linen,.187,.06,.208*s,.017)
   const len=u===1?.58:u===0?.341:u===3?.194:.23
   rod(c,t=>.119*(1-t*.92),[[-.061,.164,s*.151],[-.134,.18+len*.53,s*.194],[-.117,.174+len,s*.24]],T,9)
   if(u===2||u===5){
    rod(u===2?honey:walnut,t=>.066*(1-.9*t),[[.04,.15,.091*s],[0,.436,.146*s],[-.134,.561,.247*s],[-.25,.53,.371*s]],W)
    if(u===5)rod(walnut,.022,[[0,.412,.15*s],[.092,.61,.261*s]],W)
   }
  }
 })
 if(u===0)rod(ivory,t=>.123*(1-.95*t),[[-1.098,h+(v===0?.461:-.088),.137],[-1.233,h+(v===0?.469:-.055),.166],[-1.431,h+(v===0?.554:.092),.191]],T,10)
 if(u===1)o(linen,-.633,h+.088,0,.137,.137,.136,T)
 else rod(c,t=>(.094+.071*sin(t*PI))*(1-.53*t),[[-.451,h+.124,0],[-.791,h+.107,.01],[-.969,h+(v===0?.438:-.125),.11],[-1.19,h+(v===0?.47:-.06),.158]],T,11)
})
kind('insect','凤尾蝶 青蜻蜓 金龟甲 夜蛾 幻彩蝉 尖翅蜂','蔷薇叶 星形叶 蕨叶 心形叶 团叶 双穗',
 ({u,v,trim,dye,o,cyl,foot,rod,blade,patch})=>{
 foot(.55);rod(leaf,.037,[[0,.13,0],[.09,.57,0],[0,.81,0]],W)
 range(3+v,(i,a)=>blade(i%2?sage:leaf,0,.26,.02,.139,.273,.46*cos(a),.44*sin(a)))
 const wing=[.73,.92,.32,.588,.48,.531][u]
 range(5,i=>o(i%2?trim:night,0,.67+i*.086,0,.073+.009*i,.104,.082))
 for(const s of sides){
  for(let i=0;i<2;i++){
   const k=i===0?.72:1
   patch(i===0?dye:trim,E,9,5,(a,t)=>{
    const w=pow(max(0,sin(a*PI)),.52)*(.105+(u===1?.034:.175)*k)
    return [s*(.042+k*wing*a),.778+i*.144+(t-.5)*w*2+a*(i?.28:-.29),.043+.204*a+.072*sin(t*PI),.69+.19*cos(46*a+4*t)+.2*t]
   })
   rod(night,.009,[[s*.072,.778+i*.144,0],[s*(.042+k*wing),.778+i*.144+(i?.28:-.29),.245]])
  }
  rod(night,.012,[[0,1.03,0],[.084*s,1.201,.081],[s*.24,1.281,.081]])
 }
})
kind('flower','百合花钵 羽冠花瓶 玫瑰花觚 铃兰花盆 星莲花缸 翠玉花筒','细梗 并蒂 三蕊 风簇 丛生 多梗',bouquet)
kind('vessel','玉壶春瓶 梅瓶 贯耳陶壶 凤尾尊 绶带葫芦瓶 青瓷水盂',caps,
 ({u,v,dye,trim,lathe,crown,rod,hoop,o})=>{
 const forms=[
 [[0,.31],[.05,.36],[.26,.57],[.51,.68],[.76,.59],[1.19,.28],[1.32,.194],[1.51,.217],[1.71,.371]],
 [[0,.25],[.09,.31],[.203,.296],[.96,.56],[1.27,.61],[1.48,.49],[1.56,.196],[1.68,.229]],
 [[0,.49],[.16,.383],[.381,.515],[.81,.642],[1.24,.483],[1.28,.348],[1.69,.354]],
 [[0,.42],[.241,.227],[.74,.489],[1.02,.321],[1.19,.22],[1.49,.448],[1.81,.72]],
 [[0,.34],[.16,.49],[.41,.597],[.67,.522],[.89,.258],[.97,.201],[1.171,.378],[1.424,.433],[1.61,.207],[1.82,.19]],
 [[0,.489],[.079,.48],[.272,.764],[.454,.803],[.53,.744],[.61,.643],[.72,.753]]
 ][u]
 const [y,r]=forms.at(-1)
 lathe(dye,E,0,0,0,[[0,0],...forms,[y,r-.036],[y-.071,0]],26)
 for(const i of [1,forms.length-2])hoop(trim,0,forms[i][0],0,forms[i][1],.028)
 if(u===2||u===4)for(const s of sides)rod(trim,.042,[[s*.32,y-.071,0],[s*.67,y-.23,0],[s*.701,y-.439,0],[s*.451,y-.613,0]])
 crown(0,y-.02,0,r,v)
})
kind('tower','山城门楼 望海塔 钟塔 庭园亭楼 丘陵古堡 玻璃灯塔',caps,
 ({u,v,dye,trim,b,o,rod,lathe,cyl,crown,meter})=>{
 const H=[.9,1.56,1.31,.958,1.019,1.732][u]
 b(iron,0,.046,0,1.48,.092,1.12)
 if(u===1||u===5){
  cyl(ivory,0,H*.5+.09,0,.492,H,.31,E,16)
  for(const y of [.19,.68,1])cyl(dye,0,H*y+.09,0,.52-.16*y,.068)
  cyl(azure,0,H+.216,0,.315,.23,.315,L)
 }else{
  b(ivory,0,H*.5+.09,0,.72,H,.69,E)
  for(const s of sides)for(const t of sides){
   const x=s*(u===4?.54:.41)
   cyl(dye,x,H*.49+.09,t*.39,.136,H,.124,M,8)
   cyl(trim,x,H+.18,t*.39,.189,.24,.006,M,8)
  }
  for(const s of sides)for(let i=0;i<(u===2?1:2+u);i++)b(night,s*.197,.33+i*.125,.351,.086,.104,.024)
  for(const s of sides)for(let i=0;i<(u===2?1:2+u);i++){
   const y=.33+i*.125
   b(trim,s*.197,y,.365,.008,.103,.009)
   b(trim,s*.197,y+.014,.365,.087,.009,.009)
  }
  if(u===2)meter(0,1.064,.398,.253)
  if(u===3)b(dye,0,H+.1,0,1.46,.117,1.14,W)
  b(dye,0,H+.19,0,.842,.252,.812,W)
 }
 crown(0,H+.307,0,.497)
})
kind('globe','浑天仪 星云仪 太阳系盘 极光天球 地心仪 子午仪','日规 月相盘 三星轨 双子环 六分弧 北斗表',
 ({u,v,dye,trim,foot,cyl,o,hoop,rod,b,place})=>{
 foot(.641);cyl(trim,0,.271,0,.21,.292,.081)
 for(const s of sides)rod(trim,.041,[[0,.31,0],[s*.46,.468,0],[s*.648,1.082,0]])
 o(dye,0,1.087,0,.207+.039*u,.207+.039*u,.207+.039*u,E,14)
 range(1+u,(i,a)=>place(0,1.09,0,a*.47,1,()=>hoop(i%2?trim:silver,0,0,0,.609-.028*i,.027,true)))
 const r=.72
 rod(brass,.02,[[0,1.086,0],[0,1.086,r]]);hoop(trim,0,1.09,0,r,.028,false,22)
 const R=.209+.039*u
 for(const t of [-.54,0,.54])hoop(trim,0,1.087+t*R,0,R*sqrt(1-t*t),.006,false,22)
 range(v+1,(i,a)=>o(i%2?copper:ivory,r*cos(a),1.09,r*sin(a),.081+(i%2)*.027))
})
kind('mask','狮面木雕 猫面木雕 羽神木雕 金乌木雕 鬼神木雕 太阳木雕',caps,
 ({u,v,dye,trim,foot,cyl,o,rod,blade,patch,crown})=>{
 foot(.589)
 cyl(walnut,0,.519,0,.111,.814,.11,W)
 patch(u%2?dye:honey,W,18,14,(a,t)=>{
  const z=sin(PI*t),d=(2*a-1)
  return [d*(.46+.041*u)*pow(max(0,z),.456),.417+t*1.49,.466*z*(1-d*d),.65+.17*sin(a*19)+.37*t]
 })
 for(const s of sides){
  o(ivory,s*.185,1.291,.401,.143,.084,.071)
  o(night,s*.177,1.291,.451,.062,.069,.042)
  rod(trim,.045,[[s*.046,1.32,.445],[s*.292,1.477,.32],[s*.467,1.37,.19]])
  range(2+u,(i,a)=>blade(i%2?trim:dye,s*.338,1.21,.126,.113,.748*cos(a*.53),-.117,s*(.523+.291*sin(a*.53)),M))
 }
 o(trim,0,1.064,.45,.142,.226,.139)
 rod(ruby,.047,[[-.221,.816,.248],[0,.762,.354],[.221,.816,.248]],E)
 crown(0,1.88,0,.354)
})
kind('ship','探险帆船 海驿双桅船 东洋商船 捕鲸船 礼仪舰 游艇木雕','方帆 斜帆 双层帆 三角帆 阵列帆 扇形帆',
 ({u,v,dye,trim,foot,b,rod,patch,blade,place})=>{
 foot(.667);b(walnut,0,.231,0,1.168,.202,.327,W)
 const count=u===1?2:u===0?1:u===2?3:u===3?1:u===4?3:2
 for(const s of sides)patch(honey,W,15,3,(a,t)=>{
   const w=sin(a*PI)
   return [(a-.5)*(1.4+.647*t),.261+.324*t+.22*(1-w),s*w*(.11+.253*t),.65+.18*t+.1*cos(22*t)]
 })
 b(walnut,0,.53,0,1.67,.093,.402,W)
 b(dye,-.613,.678,0,.392,.168+u*.057,.366,W)
 range(count,i=>{
  const x=(i-(count-1)*.5)*.55,h=1.84+.24*sin(4.1*i+.52*u)
  rod(walnut,.029,[[x,.566,0],[x,h,0]],W)
  const sails=1+v%3
  range(sails,j=>{
   const y=.771+j*(h-.84)/sails
   const w=count===1?.966:.508
   patch(i%2?dye:linen,T,6,6,(a,t)=>[x+(a-.5)*w*(v>=3?(1.-t*.92):1)+.03*t*v,y+t*(h-.911)/sails,.137*sin(a*PI)*sin(t*PI),.9+.1*sin(19*a)])
   rod(walnut,.014,[[x-w*.5,y,0],[x+w*.5,y,0]],W)
  })
  rod(ivory,.007,[[x-.267,.59,.16],[x,h,0],[x+.271,.59,-.16]],T)
 })
 range(3+u,(i)=>b(trim,(i-(2+u)/2)*.125,.498,.321,.063,.061,.024))
})
kind('gem','三角宝石 冰蓝方晶 玫瑰切割晶 祖母绿戒托 水滴晶簇 星芒宝冠',caps,
 ({u,v,dye,trim,crown,foot,lathe,cyl,o,rod})=>{
 foot(.66);cyl(trim,0,.31,0,.48,.36,.231)
 const n=[3,4,8,6,11,9][u],h=[.93,1.26,.79,.663,1.48,1.04][u]
 lathe(dye,E,0,.462,0,[[0,0],[h*.37,.531],[h*.42,.557],[h*.491,.52],[h*.79,.364],[h,.196],[h,0]],n)
 range(n,(i,a)=>rod(trim,.019,[[0,.398,0],[.55*sin(a),.49+h*.414,.55*cos(a)],[.497*sin(a),.474+h*.568,.497*cos(a)]]))
 crown(0,h+.441,0,.202)
})
kind('candle','祭坛烛座 双枝烛架 三叉烛台 四臂提灯 五芒烛轮 六角烛塔','矮蜡 长明蜡 蕾瓣灯杯 笼罩灯罩 镶环灯 瓷烛套',
 ({u,v,trim,dye,foot,rod,cyl,hoop,o,blade})=>{
 foot(.62)
 cyl(trim,0,.431,0,.187,.669,.08)
 const r=u?.391:0
 range(1+u,(i,a)=>{
  const x=r*cos(a),z=r*sin(a),h=.891+.119*cos(i+u)
  rod(trim,.041,[[0,.562,0],[x*.81,.641,z*.81],[x,h,z]])
  cyl(trim,x,h,z,.096,.08,.163)
  const tall=[.21,.48,.29,.281,.33,.36][v]
  cyl(v===5?dye:ivory,x,h+tall/2,z,.074,tall,.065,E)
  if(v===2)range(5,(j,t)=>blade(dye,x,h,z,.065,.232,.173*cos(t),.173*sin(t),M))
  if(v===3||v===4)hoop(trim,x,h+.271,z,.22,.022,true)
  if(v===3)hoop(trim,x,h+.28,z,.219,.015)
  o(0xffad41,x,h+tall+.073,z,.043,.11,.046,L)
 })
})
// Kitchen equipment and food. Vessel profiles remain hollow at the mouth.
kind('cup','釉面直口杯 高足盏 郁金杯 折腹茶杯 宽沿碗 玉色深钵','粉釉圈 耳把 鎏金双耳 三足座 竹柄勺 调羹',
 ({u,v,trim,dye,cyl,lathe,hoop,rod,o,plate})=>{
 plate(0,0,0,.73,.096,ivory)
 const r=[.45,.279,.33,.371,.609,.53][u],H=[.82,.47,.64,.511,.317,.61][u],t=u===1?.48:u===2?.31:.082
 cyl(trim,0,.089+t*.5,0,.201,t,.068)
 lathe(dye,E,0,t+.058,0,[[0,0],[0,r*.53],[H*.46,r*(u===3?.86:.751)],[H*.82,r*(u===2?1.13:.94)],[H,r],[H,r-.043],[H*.681,r*.69],[.057,r*.437],[.057,0]],18)
 const Y=t+.058+H
 if(!v)hoop(trim,0,Y,0,r,.018)
 if(v===1||v===2)for(const s of v===1?[1]:sides)hoop(trim,s*.855*r,Y-.36*H,0,H*.279,.031,true)
 if(v===3)range(3,(i,a)=>cyl(trim,r*.41*cos(a),t*.47+.096,r*.41*sin(a),.078,t+.032,.061))
 if(v===4||v===5){
  rod(v===4?honey:silver,.024,[[0,t+.142,0],[r*.72,Y,0],[r*1.51,Y+.27,.09]],v===4?W:M)
  if(v===5)o(silver,r*1.48,Y+.27,.09,.154,.089,.048,M)
 }
})
kind('tea','梨形瓷壶 提梁扁壶 南瓜陶壶 高肩银壶 折腰茶壶 莲瓣茶壶',caps,
 ({u,v,dye,trim,lathe,cyl,rod,crown})=>{
 const h=[.88,.51,.752,1.269,.896,.973][u],r=[.59,.68,.704,.481,.636,.547][u]
 lathe(dye,E,0,0,0,[[0,0],[0,r*.69],[.13,r*.81],[h*.36,r],[h*.61,r*(u===4?.62:.94)],[h*.84,r*.79],[h,r*.54],[h,0]],u===5?10:18)
 rod(trim,t=>.131-.071*t,[[r*.69,h*.31,0],[r*1.31,h*.623,0],[r*1.44,h*.95,0],[r*1.818,h*1.17,0]],E,10)
 if(u===1)rod(honey,.047,[[-r*.771,h*.82,0],[-r,h*1.61,0],[0,h*2.18,0],[r*.926,h*1.541,0],[r*.72,h*.711,0]],W)
 else rod(trim,.058,[[-r*.72,h*.81,0],[-r*1.28,h,0],[-r*1.53,h*.59,0],[-r*.938,h*.25,0]])
 crown(0,h,0,r*.61)
})
kind('flask','细颈香瓶 旅行水壶 双层酒瓶 锥形精油瓶 水滴琉璃瓶 球形香水瓶',caps,
 ({u,v,dye,trim,lathe,hoop,crown,rod,cyl})=>{
 const w=[.348,.53,.416,.5,.481,.638][u],y=[1.671,1.307,1.492,1.361,1.612,1.275][u],r=.155
 lathe(dye,E,0,0,0,[[0,0],[0,w*.74],[.12,w*.82],[y*.46,w],[y*.74,u===3?.21:w*.762],[y*.811,r],[y,r],[y,0]],u===1?8:18,1,u===1?.57:1)
 hoop(trim,0,y-.17,0,r,.041)
 if(u===1)rod(honey,.046,[[-.42,.934,0],[-.548,1.303,0],[0,1.71,0],[.548,1.303,0],[.42,.934,0]],W)
 if(u===2)cyl(trim,0,.522,0,.404,.175,.419)
 crown(0,y,0,.227)
})
const garnishes='薄荷叶 野莓挞心 杏仁片 焦糖条 双樱桃 奶油花'
function garnish(k,x,y,z,v){
 const {o,place,b,blade,cyl,rod}=k
 if(v===0)for(const s of sides)blade(sage,x,y,z,.121,.133,.116,.273*s,F)
 if(v===1)range(5,(i,a)=>o(i%2?ruby:0x313459,x+.117*cos(a),y+.068,z+.117*sin(a),.096,.097,.096,F))
 if(v===2)range(3,i=>o(ivory,x+.141*(i-1),y+.065,z,.059,.051,.183,F))
 if(v===3)for(const s of sides)b(honey,x+.136*s,y+.09,z,.086,.144,.581,F,.018,s*.131)
 if(v===4)for(const s of sides){
  o(red,x+.118*s,y+.089,z,.136,.113,.113,F)
  rod(walnut,.012,[[x+.128*s,y+.164,z],[x+.052*s,y+.328,z],[x,y+.391,z]],W)
 }
 if(v===5)range(7,(i,a)=>o(linen,x+.124*cos(a),y+.108,z+.13*sin(a),.076,.141,.095,F))
}
kind('fruit','青梨果盘 南瓜果盏 柑橘拼盘 甜莓果盏 杨桃果盘 青苹小碗',garnishes,
 k=>{
 const {u,v,plate,o,rod,cyl,dye,lathe,patch}=k
 plate(0,0,0,.809,.24,dye)
 const r=[.381,.476,.391,.442,.531,.467][u],h=[.672,.453,.436,.368,.427,.493][u]
 patch([0xbeb84b,0xd88729,0xe99119,ruby,0xf3d665,0x84942c][u],F,24,12,(a,t)=>{
  const j=a*tau,L=r*sin(t*PI)*(1+cos(j*(u===1?8:5))*(u===4?.26:u===1?.11:.025))*(1+(u===0?.421:0)*cos(t*PI))
  return [L*cos(j),.11+h*(1-cos(t*PI)),L*sin(j),.72+.32*t]
 })
 garnish(k,0,.108+2*h,0,v)
 if(u!==3){
  rod(walnut,t=>.039-.021*t,[[0,.086+2*h,0],[.015,.212+2*h,.012],[.07,.286+2*h,0]],W,6)
  k.blade(sage,.018,.193+2*h,.008,.083,.14,-.016,-.27,T,3)
 }
})
kind('bake','蜂蜜吐司 红丝绒蛋糕 巧克力千层 乳酪卷 芝士塔 南瓜派',garnishes,
 k=>{
 const {u,v,plate,cyl,lathe,b,hoop,rod}=k
 plate(0,0,0,.796,.124)
 const n=[2,3,6,2,5,1][u],h=[.87,.681,.74,.544,.817,.303][u],c=[honey,ruby,walnut,0xd18a5a,ivory,0xcc782d][u]
 range(n,i=>{
  const y=.052+i*h/n,r=.531-i*.027
  if(u===0||u===2){
   b(c,0,y+h*.413/n,0,1.06,h*.85/n,.695,F)
   b(linen,0,y+h*.92/n,0,1.073,h*.164/n,.698,F)
  }else{
   cyl(c,0,y+h*.403/n,0,r,h*.81/n,r,F,18)
   cyl(ivory,0,y+h*.898/n,0,r+.009,h*.203/n,r+.011,F,18)
  }
 })
 garnish(k,0,.061+h,0,v)
 const radius=.511-(n-1)*.027
 range(9+u,(i,a)=>{
  const X=radius*sin(a)*.879,Z=radius*cos(a)*(u===0||u===2?.521:.879)
  k.patch(i%2?linen:ivory,F,8,4,(s,t)=>{
   const j=s*tau,r=.057*(1-.93*t*t)*(1+.152*cos(4*j+2*t))
   return [X+r*cos(j)+.025*t*t,.047+h+.079*t,Z+r*sin(j),.72+.34*t]
  })
 })
})
kind('plate','煎鲑鱼拼盘 牛肋排 烤香菇 蔬果拼盘 芦笋烤肠 扇贝拼盘','豆荚 柠片 辣椒 香芹 紫苏 菌菇',
 ({u,v,plate,cyl,b,rod,dye,blade,o})=>{
 plate(0,0,0,.961,.194)
 range(2+u,(i,a)=>{
  const x=.454*cos(a),z=.412*sin(a),C=[0xe19669,0x77402d,0xaa7e4f,0x7f922f,0x993c25,0xead7a6][u]
  if(u===0||u===1)b(C,x,.201,z,.381,.225,.863,F,.053,.113)
  else o(C,x,.201,z,.17,.133,u===4?.39:.22,F)
 })
 range(2+v,(i,a)=>blade([sage,0xf7db59,red,sage,0x713449,ivory][v],0,.22,0,.083+.012*v,.177,.332*cos(a),.312*sin(a),F))
})
function base(k,w=1.64,d=.94){
 const {b,trim}=k
 b(iron,0,.086,0,w,.172,d,M,.061)
 b(trim,0,.092,0,w+.009,.024,d+.009)
}
function cog(k,x,y,z,r,n){
 const {disc,trim,rod,hoop,b}=k
 disc(trim,x,y,z,r,.057,M,n*2);disc(iron,x,y,z+.038,r*.786,.045)
 range(n,(i,a)=>{
  const dx=sin(a)*r,dy=cos(a)*r
  rod(trim,r*1.34/n,[[x+.898*dx,y+.898*dy,z],[x+1.135*dx,y+1.135*dy,z]],M,5)
  if(!(i%2))rod(trim,r*.09,[[x,y,z+.072],[x+dx*.783,y+dy*.783,z+.072]],M,5)
 })
 disc(silver,x,y,z+.088,r*.181,.169,M,8)
}
function panel(k,x,y,z,w,h,facing=0){
 const {v,b,led,digits,dye,trim}=k
 b(iron,x,y,z,w,h,.172)
 b(night,x,y,z+.089,w*.802,h*.714,.031)
 digits(azure,L,x,y+.06*h,z+.11,16+13*v+facing,h*.218,true)
 for(const s of sides)led(x+s*w*.217,y-h*.246,z+.114,s<0?red:azure,.022)
}
kind('dial','罗盘时计 座钟 温度计 转速计 气压表 压力计',caps,
 ({u,v,foot,cyl,disc,rod,b,hoop,meter,crown,trim,dye})=>{
 foot(.58);const r=.434+.035*u,H=.75+.084*u
 if(u%2)b(walnut,0,H*.621,0,2*r,H,.418,W)
 else cyl(trim,0,H*.51,0,.241,H*.823,.133)
 disc(dye,0,H,0,r,.512,E,u===4?8:20)
 meter(0,H,.291,r*.887,u)
 if(u>2)for(const s of sides)hoop(trim,s*r,H,0,.152,.029,true)
 crown(0,H+r-.04,0,.351)
})
kind('mill','手摇谷磨 研粉机 破碎机 辊磨机 立式磨床 链轮磨机',probeNames,
 k=>{
 const {u,v,dye,trim,cyl,disc,rod,b,mount,led}=k
 base(k);const h=.87+.097*u
 b(dye,-.216,h*.5+.078,0,.813,h-.134,.623)
 cyl(silver,-.216,h+.181,0,.146,.386,.433)
 cyl(night,-.216,h+.379,0,.395,.011,.395,E)
 cog(k,-.224,.31+h*.36,.359,.322,6+2*u)
 b(iron,.496,.397,-.02,.392,.47,.462)
 mount(.496,.632,0)
 rod(trim,.029,[[.472,.479,.216],[.474,.443,.392],[.103,.439,.38]])
})
kind('boiler','低压锅炉 蒸馏塔 循环锅炉 双缸锅炉 坩埚炉 冷凝塔',probeNames,
 k=>{
 const {u,v,cyl,disc,rod,mount,meter,trim,hoop,lathe,dye}=k
 base(k)
 const h=.821+u*.17
 lathe(copper,M,-.266,.154,0,[[0,.296],[.062,.454],[h,.452],[h+.148,.343],[h+.237,.127],[h+.48,.134],[h+.48,0]],16)
 for(let i=0;i<2+u;i++)hoop(trim,-.266,.269+h*i/(u+2),0,.458,.021)
 meter(-.26,.36+h*.46,.468,.196,u)
 cyl(dye,.516,.42,0,.215,.552)
 mount(.516,.698,0)
 rod(trim,.044,[[.512,.491,0],[.516,.55,-.275],[.516,h,-.265],[.039,h,-.188]])
})
kind('motor','直流马达 减速电机 双轴电机 步进电机 变频电机 同步电机',probeNames,
 k=>{
 const {u,v,b,rod,cyl,disc,trim,dye,mount,led}=k
 base(k,1.83,1.24)
 const r=.369+.034*u
 b(iron,-.251,.361,0,.663,.41,.927)
 disc(dye,-.251,.32+r,-.077,r,.941,M,18)
 range(6+u*2,(i,a)=>rod(iron,.039,[[-.251+r*sin(a),.32+r+r*cos(a),-.511],[-.251+r*sin(a),.32+r+r*cos(a),.312]],M,5))
 disc(trim,-.251,.32+r,.406,r*.777,.084)
 cog(k,-.251,.32+r,.481,r*.61,6+u*2)
 b(iron,.603,.446,0,.372,.558,.58)
 mount(.602,.724,0);panel(k,.601,.458,.33,.381,.329)
 rod(copper,.032,[[.61,.431,-.262],[.59,.516,-.642],[-.26,.378+r,-.685],[-.26,.38+r,-.479]])
})
kind('turbine','引风轮 水力轮 增压轮 涵道轮 轴流风扇 两级涡轮',probeNames,
 k=>{
 const {u,v,b,hoop,disc,rod,patch,trim,dye,mount}=k
 base(k,2.03,1.129)
 b(iron,-.222,.537,-.156,.412,.83,.481)
 disc(night,-.241,.961,-.13,.704,.512,E,22)
 hoop(silver,-.241,.961,.17,.713,.044,true,24)
 range(5+u*2,(i,a)=>patch(i%2?trim:dye,M,4,5,(s,t)=>{
  const p=a+.45*t+.37*s,r=.106+t*.541
  return [-.24+r*cos(p),.961+r*sin(p),.176+.1*t+.119*s,.7+.32*s]
 }))
 disc(trim,-.241,.961,.235,.158,.503)
 b(dye,.764,.418,0,.354,.542,.481)
 mount(.764,.691,0)
})
kind('pump','叶片泵 膜片泵 柱塞泵 高压泵 真空泵 真空管组',probeNames,
 k=>{
 const {u,v,b,hoop,cyl,disc,rod,meter,trim,dye,mount}=k
 base(k,1.931)
 b(iron,.687,.361,0,.429,.401,.516)
 mount(.689,.561,0)
 const n=1+u%3,h=.751+.136*u
 range(n,i=>{
  const x=-.268+(i-(n-1)/2)*.423,r=.345-.048*n
  cyl(dye,x,.141+h*.5,0,r,h)
  cyl(trim,x,.162+h,0,r+.04,.113)
  rod(silver,.068,[[x,h+.114,0],[x,h+.438,0],[.692,h+.438,0],[.692,.44,0]])
  meter(x,.148+h*.621,r,r*.759,i)
 })
})
kind('robot','双指臂 真空吸臂 针式探臂 三叉爪 精密夹持臂 标刻臂',probeNames,
 k=>{
 const {u,v,b,dye,trim,cyl,rod,disc,mount,place}=k
 base(k,1.921,1.169)
 const h=1.497+.052*u,t=.47+(u%2)*.08
 cyl(iron,-.427,.326,0,.336,.331,.254)
 const arm=[[-.43,.49,0],[-.684,h-.431,0],[.072,h,0],[t,h-.341,0]]
 arm.forEach(([x,y,z],i)=>{
  if(i)rod(dye,.121,[arm[i-1],[x,y,z]],M,8)
  disc(iron,x,y,z,.207-i*.024,.391-i*.036)
  disc(trim,x,y,.211-i*.018,.119-i*.012,.093,M,9)
 })
 rod(night,.022,arm.map(([x,y,z])=>[x-.088,y+.149,z-.213]),T)
 place(t,h-.433,0,0,1,()=>{
  if(u===1)cyl(iron,0,-.107,0,.207,.244,.046)
  else if(u===2||u===5)cyl(trim,0,-.146,0,u===5?.132:.013,.326,.116)
  else range(u===3?3:2,(j,a)=>rod(trim,.036,[[0,0,0],[.171*cos(a),-.149,.171*sin(a)],[.109*cos(a),-.344,.109*sin(a)]]))
 })
 b(iron,.413,.247,0,.521,.186,.397)
 mount(.37,.332,0)
})
kind('power','电源柜 电容箱 真空管放大器 电阻桥 继电器箱 线圈调谐台',probeNames,
 k=>{
 const {u,v,b,trim,dye,rod,cyl,led,meter,mount}=k
 base(k)
 b(dye,0,.444,0,1.449,.56,.771)
 panel(k,-.291,.48,.408,.687,.319,u)
 meter(.37,.489,.425,.197)
 range(1+u,i=>{
  const x=-.617+1.233*i/(u+1)
  cyl(silver,x,.911,-.211,.089,.462,.078)
  cyl(u%2?azure:copper,x,1.189,-.211,.086,.161,.066,u%2?L:M)
 })
 mount(.401,.73,.118)
 rod(copper,.038,[[-.497,.732,.115],[-.441,.98,.169],[.06,1.016,.197],[.091,.737,.194]])
})
kind('signal','电子示波器 频谱仪 雷达终端 录音调音台 波形监视器 短波电台',probeNames,
 k=>{
 const {u,v,b,trim,dye,rod,disc,led,mount}=k
 base(k,1.863)
 const h=.836+.102*u
 b(iron,0,.16+h*.5,0,1.73,h,.783)
 b(night,-.202,.167+h*.56,.427,1.141,h*.737,.136,E)
 rod(azure,.012,seq(27,t=>[-.71+1.017*t,.164+h*.561+.217*h*sin(t*10*(u+1))*(1.-.244*cos(14*t)),.497]),L,4)
 range(2+u,i=>disc(i%2?trim:silver,.592,.346+(h-.29)*i/(u+2),.417,.071,.144))
 mount(-.47,.158+h,0)
})
kind('scope','光谱仪 显微镜 目镜组 定焦镜架 观星望远镜 光学校准器',probeNames,
 k=>{
 const {u,v,b,trim,dye,rod,cyl,disc,mount,led}=k
 base(k,1.791)
 rod(iron,.137,[[-.451,.156,-.154],[-.628,.843,-.159],[-.317,1.316,-.144],[-.146,1.344,.124]],M,8)
 const n=u%3+1
 range(n,i=>{
  const x=-.183+.218*(i-(n-1)/2),H=.563+.123*u
  cyl(dye,x,1.332,.121,n===1?.148:.099,H)
  for(const s of sides)cyl(trim,x,1.332+H*.5*s,.121,n===1?.176:.109,.079)
 })
 b(iron,-.124,.547,.054,.74,.093,.48)
 disc(trim,-.549,.826,.037,.181,.181)
 cyl(azure,-.147,.612,.103,.121,.044,.122,L)
 mount(.648,.176,0)
})
kind('optic','折叠相机 测距镜头 立体相机 放映机 测绘相机 红外读头',probeNames,
 k=>{
 const {u,v,b,dye,trim,cyl,disc,hoop,rod,mount,led}=k
 base(k)
 const y=.873+.081*u
 cyl(iron,0,y*.512,0,.221,y*.891,.125)
 b(dye,0,y,0,1.38,.769,.594)
 const n=u===2?2:1
 range(n,i=>{
  const x=-.153+.501*(i-.5*(n-1)),r=n===1?.291:.212
  range(2+u,j=>disc(j%2?iron:trim,x,y,.336+.082*j,r-j*.009,.086))
  disc(night,x,y,.413+.082*(u+1),r*.72,.079,E)
  led(x+.058,y+.117,.46+.082*(u+1),azure,.026)
 })
 mount(.351,y+.397,0)
})
kind('brew','蒸汽咖啡壶 滤泡台 摩卡炉 蒸汽茶机 虹吸杯 蒸馏壶',probeNames,
 k=>{
 const {u,v,b,dye,trim,cyl,disc,meter,o,rod,mount}=k
 base(k)
 const r=.416-.017*u,H=.897+.149*u
 cyl(copper,-.262,.139+H*.5,0,r,H,r*.78,M,10+u*2)
 cyl(trim,-.262,H+.156,0,r*.913,.09,r*.364)
 meter(-.268,.223+H*.46,r*.89,r*.481,u)
 rod(trim,.047,[[-.254,H+.172,0],[-.154,H+.362,0],[.471,H+.362,0],[.471,H+.165,0]])
 mount(.471,.17,0)
})
kind('oven','双门烤箱 暖盘机 四层蒸笼 风干机 小型面包炉 温控糖炉',probeNames,
 k=>{
 const {u,v,b,dye,trim,cyl,disc,led,mount}=k
 base(k)
 const H=.98+.118*u
 b(dye,0,H*.5+.137,0,1.461,H,.827)
 b(night,-.173,H*.5+.143,.421,.958,.831*H,.076,E)
 range(1+u,i=>{
  const y=.336+i*H*.694/(1+u)
  b(trim,-.173,y,.463,.826,.038,.073)
  led(.528,y,.422,i===u?red:azure)
 })
 mount(-.392,H+.138,0)
})
kind('book','蝴蝶古籍 木函书 账簿 诗集 手稿 圣歌谱','系绳 带扣 鎏金包角 皮筋封套 题签 玺印',
 k=>{
 const {u,v,b,trim,dye,rod,disc,cyl}=k
 const n=[1,2,3,4,5,6][u],h=1.328/n**.56
 range(n,i=>{
  const x=(i-(n-1)*.5)*1.27/n,w=1.239/n,H=.93+.471*h+.11*cos(i)
  b(ivory,x,H*.5,0,.869*w,H-.047,.769,T)
  for(const s of sides)b(i%2?dye:walnut,x+s*.458*w,H*.5,0,.061*w,H,.86,T)
  b(i%2?dye:walnut,x,H*.5,.427,w,H,.071,T)
  for(const y of [.112,H-.143])b(trim,x,y,.47,.927*w,.021,.016)
  if(v===0)rod(honey,.013,[[x-w*.34,H*.29,.482],[x+w*.34,H*.71,.482],[x-w*.34,H*.68,.482],[x+w*.34,H*.286,.482]],T)
  if(v===1)b(trim,x,H*.418,.481,w*.677,.131,.043)
  if(v===2)for(const s of sides)b(trim,x+s*.39*w,.098,.484,.173*w,.19,.038)
  if(v===3)b(ruby,x-.142*w,H*.5,.481,w*.144,H,.023,T)
  if(v===4)b(linen,x,H*.567,.472,w*.687,H*.319,.021,T)
  if(v===5)disc(red,x,H*.5,.49,min(.159,w*.342),.036)
 })
})
kind('scroll','卷轴筒 筒装羊皮卷 航海图卷 竹简谱卷 书信匣 绣帛卷',caps,
 k=>{
 const {u,v,cyl,rod,hoop,b,lathe,foot,dye,trim,crown}=k
 foot(.723);const r=.232-u*.016,n=u+1,H=1.42-.081*u
 range(n,(i,a)=>{
  const x=n===1?0:.403*cos(a),z=n===1?0:.403*sin(a)
  cyl(i%2?linen:ivory,x,.113+H*.5,z,r,H,r,T)
  for(const s of sides)cyl(dye,x,.119+H*.5+s*H*.364,z,r*1.037,.093,r*1.037,T)
  crown(x,.116+H,z,r)
 })
})
kind('ink','双孔笔座 木笔筒 铜墨瓶 宽口釉罐 笔洗 陶砚','羽管笔 双羽笔 三支笔 四支排笔 细笔丛 六支画笔',
 ({u,v,cyl,lathe,rod,blade,dye,trim,b,hoop})=>{
 const h=[.33,.87,.48,.737,.36,.17][u],r=[.433,.316,.425,.471,.607,.587][u]
 lathe(dye,E,0,0,0,[[0,0],[0,r*.86],[h*.066,r],[h*.79,r*.886],[h,r],[h,r*.79],[h*.52,r*.71],[h*.517,0]],u%2?18:8)
 hoop(trim,0,h,0,r,.019)
 range(v+1,(i,a)=>{
  const x=.427*sin(a),z=.433*cos(a),H=h+.78+.128*cos(i)
  rod(honey,.034,[[x*.285,h*.512,z*.285],[x,H,z]],W)
  if(v<2)blade(ivory,x,H-.075,z,.186,.622,.152,.214,T,10)
  else rod(i%2?walnut:dye,t=>.08*(1-.91*t),[[x,H,z],[x*1.091,H+.089,z*1.09],[x*1.204,H+.296,z*1.204]],T)
 })
})
kind('lamp','矮脚台灯 仕女灯 折臂灯 书案灯 笼灯 旅行台灯',caps,
 ({u,v,foot,rod,cyl,lathe,hoop,trim,dye,o,crown})=>{
 foot(.589);const x=(u-2)*.116,h=1.086+.126*u
 rod(trim,.061,[[0,.127,0],[-x*.718,h*.513,0],[x,h,0]])
 o(ivory,x,h,0,.199,.309,.201,L)
 const r=.557-.038*u
 lathe(dye,T,x,h-.134,0,[[0,r],[.069,r],[.432,r*.54],[.459,r*.54]],u%2?12:20)
 hoop(trim,x,h-.148,0,r,.025);crown(x,h+.304,0,r*.582)
})
kind('play','迷宫棋 十字棋 双人博弈盘 金属筹码盘 绒面骰盘 回字棋','双棋子 三棋子 四棋子 五棋子 六棋子 七棋子',
 k=>{
 const {u,v,b,dye,trim,cyl,rod,place}=k
 base(k,1.912,1.913)
 const n=3+u
 range(n,i=>range(n,j=>b((i+j)%2?ivory:dye,-.776+1.551*(i+.5)/n,.185,-.776+1.551*(j+.5)/n,1.49/n,.044,1.49/n,W)))
 range(2+v,i=>{
  const idx=(i*(n*n-1)+u)% (n*n)
  const x=-.776+1.551*(idx%n+.5)/n,z=-.776+1.551*(Math.floor(idx/n)+.5)/n
  cyl(i%2?trim:red,x,.273,z,.568/n,.151,.361/n,E,8)
 })
})
kind('wheel','星盘 转轮 转马架 摩天轮 摇奖轮 旋灯轮',caps,
 ({u,v,dye,trim,b,disc,hoop,rod,o,foot,crown})=>{
 foot(.794)
 for(const s of sides)rod(trim,.049,[[s*.331,.129,-.12],[0,1.008,-.12]])
 hoop(dye,0,1.011,0,.68,.052,true,22)
 range(5+u*2,(i,a)=>{
  const x=.691*sin(a),y=1.011+.691*cos(a)
  disc(silver,x,y,.126,.032,.027,M,6)
  rod(trim,.019,[[0,1.011,0],[x,y,0]])
  if(u%2)b(i%2?dye:trim,x,y,.059,.165,.173,.153)
  else o(i%2?ruby:dye,x,y,.019,.111,.111,.111)
 })
 disc(trim,0,1.011,.08,.137,.38);crown(0,1.691,0,.281)
})
kind('harp','月亮琴 弓形琴 立式竖琴 便携竖琴 高足琴 帝国竖琴',caps,
 ({u,v,foot,rod,trim,dye,crown})=>{
 foot(.687)
 const h=1.27+.161*u,w=.556+.021*u
 const y=x=>h-.37*x+.177*sin(x*PI)
 rod(trim,.074,[[-w,.13,0],[-w,h,0],...seq(10,a=>[w*(2*a-1),y(a),0]).slice(1),[w*.62,.122,0],[-w,.13,0]],W)
 range(6+2*u,i=>{
  const a=(i+1)/(7+2*u)*.76,x=w*(2*a-1)
  rod(i%3?ivory:red,.012,[[x,.113,0],[x,y(a),0]],M,4)
  rod(brass,.024,[[x,y(a),.065],[x,y(a),.119]],M,6)
 })
 crown(-w,h,0,.23)
})
kind('string','木吉他 曼陀琴 班卓琴 月琴 小提琴 鲁特琴',caps,
 ({u,v,foot,b,rod,disc,hoop,crown,o,trim,dye})=>{
 foot(.593)
 const r=[.531,.481,.559,.568,.41,.512][u],h=1.967+.074*u
 if(u===2||u===3)disc(honey,0,.747,0,r,.342,W)
 else{
  o(honey,0,.631,0,r,.512,.191,W,16)
  o(honey,0,1.087,0,r*(u===4?.72:.58),.38,.169,W,14)
 }
 b(walnut,0,(h+1)*.5,.029,.221,h-1,.14,W)
 range(12,i=>b(silver,0,h-.145-(h-1.29)*(1-2**(-i/11))*1.52,.103,.221,.011,.012))
 disc(night,0,.889,.19,.189,.061,E);hoop(trim,0,.889,.22,.19,.012,true)
 b(iron,0,.53,.184,.367,.057,.076)
 for(let j=0;j<3+u;j++)rod(trim,.008,[[.166*(j/(u+2)-.5),.544,.212],[.166*(j/(u+2)-.5),h,.136]],M,4)
 b(trim,0,h,.074,.318,.19,.159)
 crown(0,h+.08,.061,.195)
})
kind('drum','手鼓 大鼓 腰鼓 马林鼓 低音鼓 桶鼓','单棒 双棒 鼓刷 软槌 三连槌 响铃',
 ({u,v,b,rod,hoop,lathe,cyl,o,dye,trim})=>{
 const h=.629+.19*u
 lathe(dye,W,0,0,0,[[0,.56],[h*.412,.439+.039*u],[h,.576],[h,0]],16)
 cyl(ivory,0,h,0,.567,.063,.567,T,18)
 for(const y of [.033,h])hoop(trim,0,y,0,.569,.034)
 range(6+u,(i,a)=>rod(brass,.017,[[.558*sin(a),.051,.558*cos(a)],[.558*sin(a+.283),h,.558*cos(a+.283)]]))
 range([1,2,4,1,3,5][v],i=>{
  const z=(i-2)*.115
  if(v===2)range(5,t=>rod(silver,.009,[[-.216,h+.068,z],[-.491,h+.036,z+.023*(t-2)]]))
  if(v===5)hoop(trim,-.259,h+.169,z,.085,.013,true)
  rod(walnut,v===3?.035:.023,[[-.259,h+.084,z],[.478,h+.061,z+.173]],W)
  o(v===5?trim:v===3?ivory:honey,-.254,h+(v===3?.121:.096),z,v===3?.118:.081,v===3?.106:.061,v===3?.098:.046,v===5?M:v===3?T:W)
 })
})
kind('bell','教堂钟 铜铃 餐铃 车铃 编钟 水晶钟',caps,
 ({u,v,dye,trim,lathe,rod,o,crown,hoop})=>{
 const h=.641+.151*u,r=.689-.063*u
 lathe(u===5?dye:trim,u===5?E:M,0,0,0,[[0,r],[.127,r*.83],[h*.47,r*.61],[h*.791,r*.507],[h*.93,r*.413],[h,0]],22)
 hoop(trim,0,.069,0,r*.92,.025)
 rod(iron,.027,[[0,h,0],[0,.019,0]])
 o(copper,0,.021,0,.121,.121,.121,M)
 crown(0,h,0,.224)
})
kind('pipe','排箫 银管琴 竹笛组 低音排管 双排音管 芦笙',caps,
 k=>{
 const {u,v,b,cyl,dye,trim,crown}=k
 base(k,1.693,.734)
 const n=5+u
 range(n,i=>{
  const x=(i-(n-1)*.5)*1.54/n,y=1.237+.42*cos(PI*i/n)+u*.078
  cyl(i%2?trim:honey,x,.169+y*.5,0,.685/n,y,.661/n,i%2?M:W,10)
  cyl(night,x,.176+y,0,.551/n,.011,.551/n,E,10)
 })
 b(dye,0,.733,.119,1.59,.145,.057)
 crown(-.61,1.779+.078*u,0,.191)
})
kind('horn','单簧号 法国号 低音号 小号 铜管号 船号',caps,
 ({u,v,foot,rod,lathe,cyl,hoop,crown,trim})=>{
 foot(.731)
 const n=1+u%3
 range(n,i=>hoop(trim,0,.817+i*.114,0,.472-.097*i,.062,true,22))
 rod(trim,.074,[[.477,.721,0],[.621,.571,0],[.619,1.139,0]])
 lathe(trim,M,.613,1.103,0,[[0,.081],[.279,.119],[.401,.214],[.511,.413],[.542,.416],[.512,.36],[.22,.081]],18)
 for(let i=0;i<2+u;i++)cyl(silver,-.311+i*.103,.842,.117,.041,.522,.041,M,8)
 crown(-.217,1.231,0,.206)
})
kind('tape','开盘录音机 磁带机 电影放映台 剪辑台 微型录音机 立体声录机',probeNames,
 k=>{
 const {u,v,b,dye,trim,disc,rod,led,mount}=k
 base(k,1.949,1.087)
 const y=.761+.094*u
 b(dye,0,y*.5+.298,0,1.791,y+.261,.814)
 for(const s of sides){
  const x=s*.418,r=.36-.016*u
  disc(silver,x,y,.452,r,.081,M,18)
  range(3+u,(i,a)=>disc(night,x+.61*r*cos(a),y+.61*r*sin(a),.513,r*.203,.039,E,8))
  disc(trim,x,y,.529,.083,.044)
  led(x,.337,.424,s>0?red:azure)
 }
 rod(walnut,.022,[[-.541,y-.242,.48],[-.219,y-.376,.521],[.293,y-.376,.521],[.532,y-.242,.48]],T)
 mount(-.428,y+.421,0)
})
installShops(kind)
installAnnex(kind)
// A proportional jig fits the same geometry to the assigned clearance.
// All parts go into the room worker's one existing indexed bench draw.
export function castStudy(A,q,W=.243,D=.186,H=.388){
 const t=recipes.get(q.key)
 A.fit(W,D,H,()=>t.make(jig(chase(A,q.key,q.f,Math.max(W,D,H)>.45?1:0,q.body+q.part),q)))
}
export function studyModel(q){
 const a=workshop(()=>.5)
 castStudy(a,q)
 const mesh=a.finish()
 mesh.name=q.name;mesh.castShadow=mesh.receiveShadow=true
 return mesh
}
export function rearShelf(A,q,f,id,add){
 const {j,W:w,D:d,h,slots,start}=q
 const depth=j?.156:.193,front=-d*.5+.026+depth,z=front-depth*.5
 const width=w-.115,s=width/slots
 // Raised individual bays leave the view through a window unobstructed.
 // Original items stay on the front work surface, with a separate support.
 const h0=h+.191+.024*((f+id+j)%4)
 const sections=[1,2,3,2][(id*13+f+j)%4],metal=f===3||f===7||f===6
 const col=metal?iron:walnut,band=metal?silver:brass
 const K=metal?M:W
 const floorY=i=>h0+.028*((Math.floor(i*sections/slots)+id)%3)
 A.record('cabinet',j,()=>{
  for(let i=0;i<slots;i++){
   const x=(i+.5-slots*.5)*s,y=floorY(i),t=y-h-.04
   A.box(col,K,x,y-.015,z,s-.001,.03,depth,.003)
   A.box(band,M,x,y-.023,front,s-.002,.006,.004)
   A.box(col,K,x,y-.03-t*.5,z-depth*.337,s-.013,t,.034)
   if(!i||floorY(i-1)!==y)A.box(band,M,x-s*.5+.017,h+.01+t*.5,z,.022,t,depth*.82)
   if(i===slots-1||floorY(i+1)!==y)A.box(band,M,x+s*.5-.017,h+.01+t*.5,z,.022,t,depth*.82)
   A.box(night,0,x,y-.017,front+.004,.087,.021,.006,.002)
   A.digits(ivory,0,x,y-.017,front+.008,1+id*12+start+i,.014,true)
  }
 })
 for(let i=0;i<slots;i++){
  const a=accession(f,id,start+i),x=(i+.5-slots*.5)*s,y=floorY(i)
  const kind=/^(bird|mammal|insect|book|scroll|fruit|drum|bake|banner|fan|skewer)$/.test(a.key)?'cloth':
   /^(lamp|vessel|cup|tea|flower|flask|candle|plate|coral|fish|kettle)$/.test(a.key)?'glass':
   /^(harp|string|ink|tower|play|ship|mask|bookcase|playhouse|tray|bonsai)$/.test(a.key)?'wood':
   a.key==='gem'?'stone':'metal'
  A.record(a.name,j,()=>A.place(x,y,z,0,1,()=>castStudy(A,a,s-.017,depth-.009,.362)),{kind})
  add(a.name)
 }
 return front+.015
}
