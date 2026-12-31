// Both a full-scale machine and its works model are assembled from this
// set of jigs. Moving assemblies are posed, with real joints and tendons.
import {WOOD as W,METAL as M,ENAMEL as E,CLOTH as T,LIGHT as L} from './propsWorkshop.js'
const {sin,cos,PI}=Math,tau=PI*2
const black=0x121c28,cream=0xe4d6ae,red=0xb73526,gold=0xcd9344,copper=0xa34c23,teal=0x136865,blue=0x235676,silver=0xabbcbb,white=0xfff0cf,grey=0x4c5e64,wood=0x634128,hot=0xff7227
const each=(n,fn)=>{for(let i=0;i<n;i++)fn(i,i*tau/n)}
const signs=[-1,1],series=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n,i))
export const equipment=[
 ['lathe','卧式车床 台式车床 管材车床 盘面车床 螺纹车床 六角车床'],
 ['loom','平纹织机 斜纹织机 提花织机 织锦机 纱罗织机 刺绣排针机'],
 ['piston','对置汽缸 直列汽缸 活塞压气机 油压缸 气动锻锤 平衡缸'],
 ['shear','龙门剪板机 铜带剪切机 斜口剪床 皮革剪裁机 铆模剪切台 料板冲裁机'],
 ['engine','矿车牵引机 运煤蒸汽车 调车机车 短轴车头 货场吊车头 轨道巡检车'],
 ['crane','井口吊机 门式起重机 箱梁吊架 滑车吊架 桥式吊机 吊桶升降架'],
 ['belt','板链输送机 分选带 包裹转运带 传料台 原石输送带 皮带秤'],
 ['forge','双门熔炉 陶坯窑 铁匠炉 玻璃窑 铜锭预热炉 钢锭回火炉'],
 ['saw','截木圆锯 细齿锯机 石料开片机 型材切割机 双斜切锯 锯台'],
 ['drill','台式钻床 摇臂钻床 深孔钻床 套筒钻机 立钻 单轴镗床'],
 ['elevator','矿井吊笼 齿条提升机 楼宇货梯 罐笼提升机 食品升降机 仓库索梯'],
 ['relay','继电排柜 真空放电柜 瓷瓶隔离柜 整流阀柜 闸刀柜 三相变压柜'],
 ['press','纸张压平机 液压冲床 书脊压印机 葵花榨油机 压砖机 模具压床'],
 ['scale','等臂天平 药材天平 砝码秤 金衡天平 支点秤 木梁吊秤'],
 ['mixer','搅拌釜 搪瓷混料机 行星搅拌机 蒸煮釜 浆池搅拌器 和面机'],
 ['flywheel','惯性飞轮 驱动带轮 双槽皮带轮 张紧轮曲柄 制动轮 鼓式绞盘'],
 ['derrick','油田磕头机 平衡游梁泵 深井抽杆泵 斜梁扬水泵 双支点杆泵 地热井机'],
 ['centrifuge','分离离心机 冷却转盘 液体分装机 标本旋转架 螺旋分馏器 分度器']
]
const fittings='测温管 轴套 探照镜 线圈 传感尺 限位叉'
export function installShops(kind){
 for(const [key,names] of equipment)kind(key,names,fittings,k=>buildMechanism(key,k))
}
function buildMechanism(key,k){
 const {u,v,b,rod,cyl,disc,hoop,mount,patch,place,o,lathe,dye,trim,meter,led}=k
 const n=u+2,H=1.25+.106*u,t=.055*u,coat=[teal,blue,copper,grey,red,wood][u]
 const bar=(a,z,c=silver,r=.037)=>rod(c,r,[a,z],M,7)
 const bolt=(x,y,z)=>disc(silver,x,y,z,.044,.033,M,6)
 const wheel=(x,y,z,r,C=gold,count=n+3)=>{
  hoop(C,x,y,z,r,.044,true,24)
  disc(C,x,y,z,.127,.187,M,12)
  bolt(x,y,z+.094)
  each(count,(_,a)=>bar([x,y,z],[x+r*sin(a),y+r*cos(a),z],C,.036))
 }
 const gantry=(w,h)=>{
  for(const s of signs){
   b(coat,s*w,.17+h*.5,-.086,.166,h,.287)
   b(silver,s*w,.17+h*.5,.065,.054,h,.067)
   b(black,s*w,.212,-.071,.259,.164,.451)
   bolt(s*w,h+.17,.114)
  }
  b(coat,0,h+.152,-.085,2*w+.22,.167,.368)
 }
 b(black,0,.069,0,2.05,.138,1.172,M,.039)
 b(coat,0,.141,0,2,.042,1.134)
 if(k.large){
  // Ventilation slots, engraved service plaque and strain-relieved
  // braided harness routed to the removable instrument at the right.
  const code=equipment.findIndex(row=>row[0]===key)
  for(const s of signs){
   b(grey,.12,.071,s*.585,1.76,.085,.011,M,.004)
   each(23,i=>b(black,.089+(i-8)*.054,.069,s*.595,.027,.052,.009,M,.004))
   for(const x of [-.723,-.392,.934])disc(silver,x,.07,s*.595,.019,.022,M,6)
  }
  b(gold,-.55,.07,.599,.244,.077,.007,M,.002)
  k.digits(black,0,-.55,.07,.606,1300+code*6+u,.053,true)
  for(const s of signs){
   const r=.031*s
   rod(s<0?copper:black,.012,series(14,t=>[.192+t*.606,.179+.173*(1-t)**2+.015*sin(3*PI*t),.415+r+.049*t+.029*sin(1.6*PI*t)]))
   cyl(grey,.192,.251,.415+r,.026,.201,.023,M,6)
   for(const y of [.285,.314,.341])cyl(silver,.192,y,.415+r,.03,.014,.032,M,8)
  }
  for(const t of [.42,.71,.86])b(silver,.192+t*.606,.174+.173*(1-t)**2+.015*sin(3*PI*t),.415+.049*t+.029*sin(1.6*PI*t),.029,.054,.109,M,.006)
 }
 for(const s of signs)for(const a of signs)cyl(silver,s*.891,.169,a*.48,.048,.051,.047,M,6)
 if(key==='lathe'){
  for(const s of signs){
   b(grey,0,.403,s*.217,1.79,.172,.149)
   b(coat,s*.753,.531,0,.372,.703+s*.118,.722)
   b(silver,0,.47,s*.201,1.863,.049,.123)
  }
  const h=.708
  bar([-.649,h,0],[.579,h,0],copper,.121)
  each(n,(i,a)=>{
   const x=-.51+i*.152
   bar([x,h,0],[x+.065,h,0],i%2?gold:silver,.172-.036*sin(a))
  })
  b(dye,.129,.58,.246,.463,.168,.448);wheel(.127,.511,.503,.176)
  b(silver,.097,.746,.217,.166,.24,.09);b(black,.068,.881,.18,.26,.059,.241)
  meter(-.764,.664,.386,.146)
 }else if(key==='loom'){
  gantry(.854,H)
  for(const h of [.42,H-.011])bar([-.902,h,.113],[.902,h,.113],wood,.108)
  patch(dye,T,20,14,(x,y)=>[(x-.5)*1.5,.385+(H-.392)*y,.14+.081*cos(y*PI*2),.72+.2*cos(x*PI*n*2)+.1*cos(y*PI*12)])
  each(13+u,i=>{
   const x=-.721+i*1.442/(12+u)
   bar([x,H,.209],[x,.394,.222],i%3?cream:gold,.009)
  })
  b(wood,0,.653+t,.269,1.681,.122,.102,W)
  o(cream,.357-t,.782+t,.278,.23,.059,.048)
  wheel(.859,.694,.264,.172)
 }else if(key==='piston'||key==='relay'){
  const valve=key==='relay'
  if(valve)gantry(.901,1.821)
  each(n,(i,a)=>{
   const x=(i-.5*(n-1))*1.62/n,r=.582/n,h=valve?1.08:.82+t*.51+.107*sin(a)
   cyl(valve?copper:grey,x,h*.5+.17,0,r,h)
   if(!valve)cyl(silver,x,1.075,0,r*.51,.564+.322*cos(a))
   each(valve?6:3,j=>cyl(valve?cream:coat,x,.215+j*(h-.091)/(valve?5:2),0,r*1.21,.055,r*1.21,valve?E:M))
   if(valve)rod(silver,.03,[[x,h+.159,0],[x,h+.44,.108],[x,1.946,.037]])
   else disc(gold,x,1.369+.161*cos(a),0,r*.783,r*1.35)
   led(x,.251,.411)
  })
  if(!valve)rod(gold,.056,series(n-1,j=>[(j-.5)*(n-1)*1.62/n,1.369+.161*cos(j*tau*(n-1)/n),0]))
  b(black,0,.247,.355,1.669,.122,.087)
 }else if(key==='shear'||key==='press'){
  gantry(.823,H)
  const press=key==='press'
  b(grey,0,.35,0,1.52,.286,.802)
  b(wood,0,.547,.047,1.24,.111,.792,W)
  if(press){
   cyl(silver,0,H*.5+.647,0,.071,H-.712)
   b(coat,0,.72+t,0,1.258,.193,.733)
   wheel(0,H+.13,.14,.282)
   for(const s of signs)bar([s*.533,.431,0],[s*.533,H+.1,0],gold,.043)
  }else{
   b(dye,0,H-.303,.043,1.513,.267,.274)
   patch(silver,M,3,1,(x,y)=>[(x-.5)*1.452,H-.431-y*(.14+x*.309),.163+.022*y])
   each(n,i=>bolt((i-.5*(n-1))*1.21/n,H-.29,.191))
   b(silver,0,.621,.197,1.323,.032,.684)
  }
 }else if(key==='engine'){
  for(const s of signs){
   b(silver,0,.203,s*.356,1.94,.084,.081)
   each(n,i=>{const x=(i-.5*(n-1))*1.64/n,r=.717/n
    disc(black,x,.247+r,s*.356,r,.175,M,16)
    disc(gold,x,.247+r,s*.446,.648*r,.043,M,12)
   })
  }
  const h=.249+1.433/n
  b(red,0,h,0,1.823,.105,.923)
  bar([-.764,h+.32,0],[.414,h+.32,0],grey,.31)
  cyl(black,-.59,h+.764,0,.088,.391,.198)
  for(const s of signs)b(coat,.641,h+.4,s*.32,.091,.774,.137)
  b(black,.532,h+.805,0,.702,.084,.956)
  cyl(gold,-.217,h+.651,0,.125,.216,.124)
  disc(gold,-.454,h+.301,.316,.134,.068)
 }else if(key==='crane'||key==='elevator'){
  const high=key==='elevator',w=high?.593:.862,h=high?2.03+t:1.437+t,x=high?0:.358-t*2
  gantry(w,h)
  const a=high?.401:.293,Y=.192+.063*u
  b(black,x,h+.035,.117,.47,.217,.288)
  wheel(x,h+.041,.286,.158)
  for(const s of signs){
   bar([x+s*.171,h,.22],[x+s*a,Y+.645,.22],black,.016)
   b(gold,x+s*a,Y+.334,.178,.059,.677,.548)
  }
  b(grey,x,Y+.049,.178,a*2+.027,.091,.548)
  b(coat,x,Y+.646,.178,a*2+.034,.071,.548)
  each(n,i=>bar([x+(i-(n-1)/2)*(a*1.87/n),Y+.08,.446],[x+(i-(n-1)/2)*(a*1.87/n),Y+.62,.446],silver,.018))
  if(high)each(10,i=>b(silver,-.788,.328+.166*i,0,.235,.026,.038))
 }else if(key==='belt'){
  for(const s of signs)b(black,0,.445,s*.316,1.827,.571,.081)
  each(8+u,i=>{
   const x=(i-(7+u)*.5)*1.741/(8+u)
   disc(i%2?grey:silver,x,.695,0,.828/(8+u),.772,M,10)
   bolt(x,.695,.391)
  })
  each(n,i=>b(i%2?wood:cream,(i-(n-1)*.5)*1.74/n,.886+.091*(i%2),0,1.613/n,.169+.173*(i%2),.439,W,.024))
  b(coat,.697,.872,-.36,.161,1.366,.156)
  b(coat,.697,1.586,0,.247,.154,.903);led(.697,1.586,.456)
 }else if(key==='forge'){
  b(coat,0,.676,-.086,1.673,1.013,.863)
  b(black,0,.655,.362,1.218,.72,.053)
  b(hot,0,.619,.394,1.095,.507,.031,L)
  each(n+2,i=>b(grey,(i-.5*(n+1))*1.161/(n+2),.639,.429,.043,.612,.049))
  cyl(copper,0,1.387,-.086,.429,.475,.176)
  cyl(grey,0,1.821,-.086,.184,.444+t,.211)
  for(const s of signs)rod(gold,.044,[[s*.71,.928,.38],[s*.71,1.427,.329],[s*.16,1.555,-.093]])
 }else if(key==='saw'){
  b(coat,0,.482,0,1.637,.644,.744);b(silver,0,.794,.02,1.959,.113,.986)
  const r=.415+.036*u
  disc(silver,0,.926,0,r,.071,M,36)
  patch(grey,M,(n+13)*2,1,(a,t,i)=>{
   const R=r+(t?(i%2?.087:0):-.023)
   return [R*cos(a*tau),.926+R*sin(a*tau),.009]
  })
  disc(gold,0,.926,.056,.116,.067)
  b(red,-.57,.895,.311,.293,.097,.329)
  b(black,.72,.868,.095,.049,.095,.853)
 }else if(key==='drill'){
  cyl(silver,0,1.123,-.328,.112,1.916)
  b(coat,0,1.942,-.05,.736,.361,1.019)
  b(grey,0,.544+t,-.024,1.173,.153,.953)
  cyl(gold,0,1.624,.263,.129,.302,.197)
  rod(silver,.036,series(36,x=>[.043*sin(36*x),.749+t+x*(.806-t),.263+.043*cos(36*x)]))
  wheel(.36,1.892,.301,.178)
  each(n,i=>b(black,(i-(n-1)/2)*.872/n,.629+t,.027,.044,.022,.772))
 }else if(key==='scale'){
  const y=1.54+t
  cyl(wood,0,.167+y*.5,0,.219,y,.051,W)
  disc(gold,0,y,.081,.15,.163)
  const d=(u-2.5)*.046
  bar([-.689,y-d,.186],[.689,y+d,.186],gold)
  for(const s of signs){
   const x=s*.659,h=.546+s*d
   each(3,(_,a)=>bar([x,y+s*d,.186],[x+.308*sin(a),h,.186+.308*cos(a)],copper,.014))
   cyl(gold,x,h,.186,.235,.091,.328)
   each(1+(s>0?u:5-u),i=>cyl(silver,x,h+.081+i*.074,.186,.149,.066,.158,M,8))
  }
 }else if(key==='mixer'){
  lathe(copper,M,0,.166,0,[[0,.205],[.163,.402],[.396,.52],[.96,.551],[1.003,.583],[1.021,.498],[.443,.459],[.268,0]],24)
  bar([-.82,.19,-.036],[-.82,1.827,-.036],grey,.094)
  b(coat,-.374,1.853,0,1.105,.192,.382)
  cyl(silver,0,1.375,0,.051,.896)
  each(n,(_,a)=>rod(silver,.033,[[0,1.33,0],[.352*sin(a),1.086,.352*cos(a)],[0,.631,0]]))
 }else if(key==='flywheel'){
  wheel(-.297,.89,0,.651,coat,n+4)
  wheel(.697,.546,0,.239)
  for(const s of signs)bar([-.29,.89+s*.66,0],[.701,.546+s*.248,0],black,.026)
  for(const s of signs)bar([-.29,.899,.122],[-.29+s*.46,.188,.199],copper,.063)
  b(grey,.68,.371,-.193,.43,.414,.397)
 }else if(key==='derrick'){
  const h=1.518+t
  for(const s of signs)bar([s*.435,.16,-.03],[0,h,-.03],coat,.068)
  wheel(.574,.583,.092,.351)
  bar([-.851,h-.357+t,.087],[.762,h+.357-t,.087],red,.081)
  bar([-.851,h-.357+t,.087],[-.851,.21,.087],silver)
  bar([.756,h+.357-t,.128],[.626,.717,.128],gold,.051)
  disc(silver,0,h,.116,.129,.074)
  cyl(red,-.847,.389,.083,.115,.464)
 }else{
  cyl(black,0,.524,0,.452,.733,.203)
  cyl(silver,0,1.119,0,.102,.58)
  hoop(gold,0,1.333,0,.581,.033)
  each(n+3,(i,a)=>{
   const x=sin(a),z=cos(a)
   bar([0,1.331,0],[.58*x,1.331,.58*z],silver)
   cyl(i%2?teal:blue,.58*x,1.194,.58*z,.083,.534,.114,E,12)
   cyl(trim,.58*x,1.488,.58*z,.118,.053,.118)
  })
 }
 // A real separate instrument installed on the front right service foot.
 mount(.877,.177,.474,v)
}
