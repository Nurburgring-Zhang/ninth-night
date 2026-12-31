import {miniature} from './florist18.js'
import {WOOD as W,METAL as M,ENAMEL as E,CLOTH as T,LIGHT as L,FOOD as F} from './propsWorkshop.js'
const {PI,sin,cos}=Math,tau=2*PI
const ivory=0xe9dbb9,black=0x151720,wood=0x713d25,brass=0xd8a34b,ruby=0xad3347,copper=0xaf5729,green=0x397248,cream=0xf3d2a3
const each=(n,fn)=>{for(let i=0;i<n;i++)fn(i,i*tau/n)}
const signs=[-1,1]
const finials='圆顶 双角 尖冠 球饰 立环 宝塔'
export function installAnnex(kind){
 kind('fish','青鲭 锦鲤 神仙鱼 红鲷 刺尾鱼 狮子鱼','单尾 剑尾 旗尾 叉尾 燕尾 蝶尾',({u,v,dye,trim,o,patch,foot,cyl,rod})=>{
  const z=0,h=.178+.043*u,y=.6+h
  foot(.422);cyl(brass,0,y*.5,0,.046,y)
  o(dye,0,y,0,.646,h,.19,E,18)
  for(const s of signs){
   o(black,.459,y+.063,s*.132,.052)
   o(ivory,.478,y+.075,s*.172,.014)
   patch(trim,T,5,9,(j,t)=>[.303-.412*t,y+.035*j-.139*t*j,s*(.13+.22*j*t)])
   patch(dye,T,6,12,(a,t)=>[-.327+.652*t,y+s*(h-.062+a*(.082+.025*u))*sin(PI*t),.019*cos(t*19)])
   patch(v%2?trim:ruby,T,5,10,(a,t)=>[-.553-.426*t-.047*v*a*t,y+s*(.031+.282*a*t+.05*v*t*t),.065*sin(a*PI*2)])
   each(5+u,i=>{
    const x=(i-(4+u)*.5)*.721/(5+u)
    rod(trim,.009,[[x-.037,y-h*.48,s*.16],[x,y,s*.185],[x-.037,y+h*.48,s*.16]],M,4)
   })
  }
 })
 kind('coral','赤枝珊瑚 橙角珊瑚 海扇珊瑚 石松珊瑚 黄鹿角 杯形珊瑚','浅礁 海葵 群管 丛礁 珠贝 软藻',({u,v,dye,trim,o,rod,cyl,patch,large})=>{
  o(0x87654c,0,.123,0,.62,.184,.447)
  each(4+u,(i,a)=>{
   const h=.771+.262*cos(i*3.59)+.082*u,x=.517*sin(a),z=.269*cos(a)
   rod(i%2?ruby:dye,t=>.096-.059*t,[[0,.173,0],[x*.358,h*.48,z*.34],[x,h*.762,z],[x*.914,h,z]],E)
   for(const s of signs)rod(ruby,t=>.048-.021*t,[[x*.739,h*.653,z*.807],[x+s*.143,h*.839,z],[x+s*.11,h+.137,z]],E)
   for(const s of signs){
    const X=x+s*.11,Y=h+.137
    patch(0xfd8769,E,large?12:7,3,(u,v)=>{
     const a=u*tau,r=.029*(1+.157*cos(6*a))*(1-v*v*.65)
     return [X+r*sin(a),Y-.008+.043*v+.006*cos(6*a)*v,z+r*cos(a),.63+.45*v]
    })
    if(large)each(3,(j,b)=>rod(0xf4a58b,.009,[[X,Y,z],[X+.05*cos(b),Y+.041,z+.05*sin(b)]],E,4))
   }
  })
  each(v+1,i=>cyl(trim,(i-v*.5)*.612/(v+1),.305,.263,.064,.234+.048*cos(i*4),.048))
 })
 kind('bonsai','岭南榕树 雪松盆景 水杉盆景 江南红枫 青梅盆景 紫藤盆景','山石 双山 竹篱 玉石群 月石 山径石',miniature)
 kind('fan','团扇 宫扇 扇面屏 折扇 鎏金扇 羽扇',finials,({u,v,dye,trim,patch,rod,foot,crown})=>{
  foot(.522)
  const d=.714+.173*u,y=.482+.058*u
  rod(wood,.066,[[0,.134,0],[0,y,0]],W)
  each(8+u,i=>{
   const a=-d+i*2*d/(8+u)
   patch(i%2?dye:ivory,T,4,8,(x,t)=>{
    const r=.127+.873*t,h=a+x*2*d/(8+u)
    return [r*sin(h),y+r*cos(h),-.037*sin(x*PI)*t]
   })
   rod(trim,.013,[[0,y,.018],[sin(a),y+cos(a),.012]],M,5)
   for(const R of [.719,.954])patch(brass,M,6,1,(j,t)=>{
    const r=R+.015*t,theta=a+j*2*d/(8+u)
    return [r*sin(theta),y+r*cos(theta),.003-.037*sin(j*PI)*(r-.127)/.873]
   })
  })
  crown(0,.138,0,.185,v)
 })
 kind('skewer','蜜汁烤串 香草烤蔬串 菌菇串 辣椒串 海盐肉串 番茄串','大葱片 葱串 香菇串 薯角串 玉米串 芝士串',({u,v,plate,o,rod})=>{
  plate(0,0,0,.903,.195)
  for(const s of signs){
   rod(wood,.019,[[-.728,.293,s*.252],[.774,.293,s*.252]],W)
   const n=3+(s>0?u:v)
   each(n,i=>o([0x8c361a,green,0xcda459,ruby,copper,cream][s>0?u:v],(i-(n-1)*.5)*1.22/n,.291,s*.252,.51/n,.151,.169,F,8))
  }
 })
 kind('tray','果脯架 乳酪架 点心塔 金桔盘 杏仁薄片架 巧克力架',finials,({u,v,plate,cyl,trim,o,crown})=>{
  const n=2+u%3
  cyl(trim,0,n*.201,0,.05,n*.4)
  each(n,i=>{
   const r=.753-.102*i
   plate(0,i*.4,0,r,.158)
   each(4+u,(j,a)=>o(j%2?copper:[cream,ivory,0x914343,0xd67019,0xddaa63,wood][u],r*.686*cos(a),.198+i*.4,r*.686*sin(a),.125,.084,.101,F,8))
  })
  crown(0,n*.393,0,.121,v)
 })
 kind('kettle','手冲壶 厨房铜壶 鸣笛壶 开水锅 搪瓷提壶 炉边壶',finials,({u,v,lathe,rod,crown,dye})=>{
  const h=.594+.171*u
  lathe(dye,E,0,0,0,[[0,0],[0,.441],[.091,.536],[.477*h,.549],[h,.336],[h,0]],22)
  rod(copper,.052,[[-.366,.817*h,0],[-.518,h+.234,0],[0,h+.548,0],[.518,h+.234,0],[.366,.817*h,0]])
  rod(copper,t=>.145-.071*t,[[.407,.4*h,0],[.679,.427*h,0],[.822,.857*h,0],[.997,.898*h,0]])
  crown(0,h,0,.331,v)
 })
 kind('banner','船旗 皇家燕尾旗 双垂幡 绣章旗 帆布军旗 三角旗',finials,({u,v,foot,cyl,crown,patch,rod,dye,trim})=>{
  foot(.449);cyl(wood,0,.889,0,.048,1.682,.048,W)
  rod(trim,.034,[[-.699,1.492,0],[.699,1.492,0]])
  patch(dye,T,30,14,(x,y)=>[(x-.5)*1.213,1.477-y*(.654+.12*u-.249*cos(u*x*PI*2)),.044+.073*y*sin(x*5*PI),.781+.194*cos(x*8*PI)])
  each(9,i=>rod(trim,.008,[[(i-4)*.137,1.492,.039],[(i-4)*.137,1.393,.055]],M,5))
  for(const line of [.817,.956])patch(trim,T,56,1,(x,t)=>{
   const y=line+.019*t
   return [(x-.5)*1.213,1.477-y*(.654+.12*u-.249*cos(u*x*PI*2)),.051+.073*y*sin(x*5*PI)]
  })
  crown(0,1.698,0,.159,v)
 })
 kind('playhouse','剪影剧台 布偶剧院 弦偶戏台 歌剧院 木偶戏棚 演武场',finials,({u,v,b,o,rod,cyl,crown,dye})=>{
  const h=1.092+.118*u
  b(wood,0,.123,0,1.831,.243,1.044,W)
  b(black,0,h*.5,-.43,1.676,h,.091,T)
  for(const s of signs)cyl(ruby,s*.766,h*.5,0,.112,h,.112)
  b(dye,0,h,0,1.78,.202,.926,T)
  each(u+2,i=>{
   const x=(i-(u+1)*.5)*1.331/(u+2)
   cyl(i%2?dye:cream,x,.418,0,.106,.391,.047,T)
   o(cream,x,.678,0,.086)
   rod(wood,.011,[[x,.707,0],[x,h,0]],W,4)
  })
  crown(0,h+.07,0,.272,v)
 })
 kind('dialtype','便携打字机 法文打字机 和文打字机 德文打字机 数码计算机 机械加法器',finials,({u,v,b,rod,cyl,dye,crown})=>{
  const n=7+u
  b(dye,0,.159,0,1.63,.318,1.283,M,.085)
  b(black,0,.455,-.368,1.514,.376,.406)
  rod(black,.093,[[-.902,.656,-.303],[.902,.656,-.303]])
  b(ivory,0,.902,-.38,1.092,.537,.022,T)
  each(4,j=>each(n,i=>cyl(i%2?ivory:copper,(i-(n-1)*.5)*1.364/n,.319,-.054+.178*j,.044,.118,.051,M,7)))
  crown(-.671,.639,-.387,.086,v)
 })
 kind('bookcase','船舱书盒 私印藏书盒 画册匣 手稿柜 掌本书格 折帙柜',finials,({u,v,b,crown,dye})=>{
  for(const s of signs)b(wood,s*.736,.646,0,.091,1.292,.641,W)
  for(const y of [.041,.651,1.287])b(wood,0,y,0,1.521,.082,.622,W)
  for(const j of [0,1])each(3+u,i=>{
   const w=1.36/(3+u),x=(i-(2+u)*.5)*w,y=.096+j*.619,h=.379+.086*cos(i*7.12+j)
   b([dye,ruby,green][(i+j)%3],x,y+h*.5,0,w*.91,h,.508,W)
   b(brass,x,y+h*.71,.254,w*.763,.048,.018)
  })
  crown(0,1.328,0,.34,v)
 })
}
