import * as T from 'three'
const titles=[
 ['藏画修复室','ATELIER • CONSERVATION','#244b43'],
 ['万国宴务处','SERVICE • DE TABLE','#732e20'],
 ['精密机工部','MECHANICAL WORKS','#253e50'],
 ['游艺事务局','SALLE DE JEUX','#562639'],
 ['万国图书馆','BIBLIOTHÈQUE IX','#1c4637'],
 ['留声档案室','ARCHIVES • SONORES','#66251e'],
 ['越洋航运社','TRANSOCEANIC LINES','#193c52'],
 ['御藏保管局','CABINET DES OBJETS','#62472b'],
 ['宫邸内务署','PRIVATE RESIDENCE','#523746']
]
let stock
export function press(){
 if(stock)return stock
 if(typeof document==='undefined')return null
 const c=document.createElement('canvas')
 c.width=2560;c.height=1792
 const a=c.getContext('2d')
 a.fillStyle='#463626';a.fillRect(0,0,2560,1792)
 const rule=(x,y,w,h,col)=>{a.fillStyle=col;a.fillRect(x,y,w,h)}
 const ink=(s,x,y,font,col,align='left',width=460)=>{
  a.textAlign=align;a.font=font;a.fillStyle=col;a.fillText(s,x,y,width)
 }
 for(const [i,[cn,name,tint]] of titles.entries()){
  const x=(i%3)*512,y=Math.floor(i/3)*144,no='0'+(i+1)
  a.save();a.translate(x,y)
  const gold='#ffe7ac'
  rule(1,0,510,144,tint)
  a.strokeStyle=gold;a.lineWidth=2;a.strokeRect(11,10,490,124)
  a.lineWidth=1;a.strokeRect(16,15,480,114)
  a.beginPath();a.arc(71,72,40,0,2*Math.PI);a.stroke()
  ink(no,71,83,'bold 31px Georgia,serif',gold,'center')
  ink(cn.split('').join(' '),134,72,'bold 42px "Microsoft YaHei",sans-serif',gold,'left',337)
  ink(name,136,106,'bold 21px Georgia,serif','#ffecd2','left',322)
  a.restore()
  a.save();a.translate(x,432+y)
  rule(0,0,512,144,'#e2d2ac')
  ink(name,22,59,'bold 29px Georgia,serif',tint,'left',440)
  rule(21,75,461,4,tint);rule(21,84,461,1,tint)
  ink('IX    /    '+no+'      '+cn,22,118,'24px sans-serif',tint)
  for(let k=0;k<38;k++)rule(343+3.6*k,96,1+(k%3===0),18+k%5,tint)
  a.restore()
 }
 const chars='1234567890-=QWERTYUIOP[]ASDFGHJKL;:↑ZXCVBNM,./<>'
 for(let j=0;j<48;j++){
  const x=j%16*64,y=864+(j>>4)*52
  rule(x,y,64,52,'#c4c4b5')
  ink(chars[j],x+32,y+39,'bold 38px sans-serif','#131719','center',53)
 }
 for(let j=0;j<140;j++){
  const x=1536+j%8*128,y=Math.floor(j/8)*96
  rule(x,y,128,96,'#dfcca2')
  ink('Nº',x+25,y+52,'bold 25px serif','#723422','center')
  ink(String(j+1).padStart(2,'0'),x+80,y+64,'bold 47px serif','#3e3130','center')
  rule(x+17,y+71,95,2,'#933c2d')
 }
 stock=new T.CanvasTexture(c);stock.anisotropy=8
 stock.colorSpace=T.SRGBColorSpace;stock.name='IX / Letterpress'
 return stock
}
function rect(style,id){
 if(style==='key')return [id%16*64+4,864+Math.floor(id/16)*52+3,56,46]
 if(style==='folio')return [1536+id%8*128+4,Math.floor(id/8)*96+4,120,88]
 return [id%3*512+4,Math.floor(id/3)*144+(style==='paper'?432:0)+4,504,136]
}
export function runUV(uv,style,id,i){
 const [x,y,w,h]=rect(style,id)
 for(let v=0;v<4;v++){
  uv[2*i+2*v]=Math.round(65535*(x+(v%2)*w)/2560)
  uv[2*i+2*v+1]=Math.round(65535*(1-(y+(v>=2?0:h))/1792))
 }
}
export function workshopMarks(A,f,id,w,h,d,metal){
 const {box,cyl,print,line}=A
 const m=metal?0xbccdd1:0xc99242,k=2,z=d*.5,dx=(id%2?1:-1)*(.5*w-.256)
 box(0x241b14,0,dx,h-.052,z+.001,.312,.083,.009,.003)
 box(m,k,dx,h-.052,z+.008,.307,.079,.007,.002)
 print('crest',f-1,dx,h-.052,z+.012,.258,.069,true)
 for(const dir of [-1,1]){
  const a=dx+dir*.141
  cyl(0x4a3824,k,a,h-.052,z+.013,.0064,.003,.0064,16,true)
  line(m,k,a-.003,h-.054,z+.0149,.006,.004,.001,true)
  const x=dir*(w*.5-.055)
  for(const side of [-1,1])line(m,k,x-side*.012,h-.084,z+.001,0,.062,.002,true,.001)
  for(let i=0;i<3;i++)cyl(m,k,x,h-.028-i*.023,z+.002,.0044,.004,.0034,14,true)
  const X=dir*(w*.5-.083)
  if(metal){
   for(const u of [-1,1])box(0x213134,k,X+u*.013,h-.156,z-.036,.006,.054,.003)
  }else for(const v of [.079,.089,.161])cyl(m,k,X,v,z-.065,.038,.005,.038,24)
 }
}
