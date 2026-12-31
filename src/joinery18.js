// All surfaces are in the parent's local box. Keep fittings in its existing
// material buffers so a broken or streamed-out cabinet takes its hardware too.
export function joinery({slab,panel,sweep,turn},n,w,h,z,num,wood,oak,ink){
 const M='iron',gold=0xd3a764,shadow=0x261c18,paper=0xe2c993,copper=0xad6949
 const {PI,cos,sin,min}=Math, tau=2*PI
 const strip=(m,c,x,y,q,l,t,s=1)=>panel(m,c,1,1,(u,v)=>[x+l*(u-.5)*s,y+t*(v-.5),q,.77+v*.21,x+u*l,y+v*t])
 function disk(c,x,y,q,r,s=1){
  panel(M,c,10,2,(u,v)=>[x+s*r*cos(u*tau)*(1-v*.94),y+r*sin(u*tau)*(1-v*.94),q+s*.003*v,.62+v*.28+.19*sin(tau*u)])
 }
 if(n===0||n===7){
  const rows=n?4:5,cols=n?3:1,W=(w-.156)/cols,H=(h-.224)/rows
  for(let j=0;j<rows;j++)for(let k=0;k<cols;k++){
   const x=(k-(cols-1)/2)*W,y=.123+H*(j+.5)
   for(const s of [-1,1]){
    disk(gold,x+s*(n?.047:.098),y-(n?.045:0),z-.034,.017)
    strip(M,gold,x,y+s*(H*.5-.023),z-.039,W-.05,.005)
   }
   if(!n){
    disk(gold,x+W*.317,y,z-.038,min(.033,H*.27))
    strip(M,shadow,x+W*.317,y,z-.034,.008,.023)
    disk(shadow,x+W*.317,y+.008,z-.033,.007)
   }else for(let i=0;i<3;i++)strip(wood,shadow,x-.031+.02*i,y+.052,z-.021,.013,.002+.003*((j+num+i)%3))
  }
 }else if(n===1||n===11){
  const count=n===1?3:2,R=(w-.15)/count,H=h-.24
  for(const side of [-1,1]){
   for(let j=1;j<count;j++){
    const x=(j-count*.5)*R
    for(const y of [.23,h-.23]){
     slab(M,gold,x,y,.068*side,.084,.066,.017,.007)
     turn(M,copper,x,y-.042,.075*side,.012,.084,t=>1+.16*cos(t*tau*3),6,6)
    }
   }
   if(n===1)for(let j=0;j<count;j++){
    const x=(j-1)*R
    panel(M,gold,64,1,(u,v)=>{
     const a=tau*u*side,l=.157+.062*cos(8*a)-.013*v
     return [x+R*l*cos(a),h*.5+H*l*sin(a),side*.091,.83+.14*cos(5*a)]
    })
    disk(copper,x,h*.5,side*.091,.045,side)
   }else for(const s of [-1,1]){
    const x=s*.066
    disk(gold,x,.53*h,.094*side,.037,side)
    sweep(M,gold,15,t=>[x+.043*cos(t*tau),h*.53-.041+.043*sin(t*tau),side*(.115-.011*sin(t*tau))],.007,5)
   }
  }
 }else if(n===3){
  const v=(h-.224)/3,L=(w-.162)/10
  for(let row=0;row<3;row++)for(let j=0;j<10;j++){
   const x=(j-4.5)*L,ht=v*(.61+.027*((j*17+row*3+num)%12)),y=.139+v*row
   for(const s of [-1,1]){
    strip(wood,shadow,x,y+.557*ht,s*(z-.024),L*.79,.25*ht,s)
    for(const t of [.452,.65,.89])strip(M,gold,x,y+t*ht,s*(z-.022),L*.71,.006,s)
    for(const t of [.5,.566])strip(wood,paper,x,y+t*ht,s*(z-.021),L*(.39+.12*((j+row)%3)),.004,s)
    panel(wood,paper,1,2,(u,a)=>[x+(u-.5)*(L-.018),y+ht+.001,s*z*.5+(.5-a)*(z-.078),a===.5?.87:1])
   }
  }
 }else if(n===4||n===9){
  if(n===4)for(const s of [-1,1]){
   const x=s*(w*.5-.084),y=h*.632
   sweep(M,copper,19,t=>[x+.05*cos(t*tau),y+.05*sin(t*tau),z-.009],.007,5)
   for(const t of [0,PI/3,-PI/3])slab(M,copper,x,y,z-.01,.099,.008,.011,.003,t)
   disk(gold,x,y,z-.006,.014)
  }
  else for(let j=0;j<11;j++){
   const x=(j-5)*(w-.21)/11
   turn(M,copper,x,.189,z-.05,.034,.043,t=>1+.075*sin(PI*t*3),5,10)
   strip(M,shadow,x,.28,z-.019,.026,.035)
  }
  for(const s of [-1,1])for(let i=0;i<6;i++)strip(M,shadow,s*(w*.5-.047),h*.36+i*.031,z-.02,.036,.012)
 }else if(n===6){
  for(let j=-1;j<=1;j++){
   const x=.15*j,y=h*.72
   disk(j?gold:copper,x,y+.054,z-.019,.013)
   for(let i=-2;i<=2;i++)strip(M,paper,x+i*.017,y-.065,z-.02,.007,i?.01:.016)
  }
  for(let i=0;i<9;i++)slab(M,0x586665,0,h*.3+.009+i*.029,z-.026,w*.582,.009,.029,.002)
  for(const s of [-1,1])for(let i=0;i<3;i++){
   const x=s*(w*.5-.108),y=.17+i*(h-.34)*.5
   disk(gold,x,y,z-.033,.019)
   strip(M,shadow,x,y,z-.029,.019,.004)
  }
 }else{
  if(n===10)for(let i=-7;i<=7;i++){
   const x=i*(w-.145)/15
   panel(wood,i%3?0xc2955a:0xac744a,1,52,(u,v)=>[x+.021*(u-.5),.025+v*(h-.05),z-.014+.008*cos(22*PI*v+i*PI),.9+.1*u])
  }
  if(n===8||n===2){
   for(let i=-3;i<=3;i++)for(const s of [-1,1]){
    const x=w*.127*i
    turn(M,copper,x,h-.007,s*z*.391,.016,.007,t=>1-.53*t*t,2,8)
    for(let j=0;j<6;j++)strip(wood,paper,x+(j-2.5)*.018,h*.848,s*(z+.0006),.011,.0028,s)
   }
   for(const s of [-1,1])sweep(wood,oak,10,t=>[(t-.5)*(w-.072),.71*h,s*(z-.006)],.006,5)
  }
  if(n!==8)for(const s of [-1,1])for(const a of [-1,1]){
   const x=s*w*.33,y=.53*h
   for(const d of [-1,1])slab(M,gold,x,y+d*.042,a*(z-.004),.082,.014,.008,.003)
   for(const d of [-1,1])slab(M,gold,x+d*.034,y,a*(z-.004),.012,.086,.009,.003)
   for(let i=0;i<3;i++)strip(M,shadow,x,y-.071-i*.03,a*(z+.001),.009,.008,a)
  }
 }
}
