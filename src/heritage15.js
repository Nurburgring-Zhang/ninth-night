import {gilding} from './chisel19.js'
import * as T from 'three'



const TAU=2*Math.PI, H=6.4, DECK=9*H, SEA=-13
const {sin,cos,abs,pow,sqrt,max,min,floor}=Math
const rand=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
const ink=0x161f28, granite=0x757c7f, trim=0xbcb6aa, brass=0xc29053, slate=0x314453
const TILE=1, ROCK=2, METAL=3, GLASS=4, LAMP=5, PLAN=6
const shade=(c,v)=>min(255,(c>>16)*v)<<16|min(255,((c>>8)&255)*v)<<8|min(255,(c&255)*v)
const axes=(x,z,a=0)=>{
 const s=sin(a),c=cos(a)
 return (u,y,v)=>[x+u*c+v*s,y,z+v*c-u*s]
}
const xyz=(x,y,z)=>[x,y,z]

// Store only position and packed surface parameters. Split before 16-bit overflow.
class Stonework {
 constructor(root,mat,capacity=65535){
  this.capacity=capacity
  this.root=root;this.mat=mat
  this.pos=new Float32Array(capacity*3)
  this.attr=new Uint8Array(capacity*4)
  this.index=new Uint16Array(capacity*6)
  this.n=this.k=0
 }
 point([x,y,z],color,kind){
  const p=this.n++*3,a=p/3*4
  this.pos[p]=x;this.pos[p+1]=y;this.pos[p+2]=z
  this.attr[a]=color>>16;this.attr[a+1]=color>>8;this.attr[a+2]=color;this.attr[a+3]=kind
 }
 connect(a,b,c,d){
  this.index[this.k++]=a;this.index[this.k++]=b;this.index[this.k++]=c
  if(d!==undefined){this.index[this.k++]=a;this.index[this.k++]=c;this.index[this.k++]=d}
 }
 quad(a,b,c,d,color,kind=0){
  if(this.n+4>=this.capacity)this.flush()
  const n=this.n
  for(const v of [a,b,c,d])this.point(v,color,kind)
  this.connect(n,n+1,n+2,n+3)
 }
 // Consecutive contours with optional variation in colour.
 strip(A,B,color,kind=0,c2=color){
  if(this.n+2*A.length>=this.capacity)this.flush()
  for(let i=0;i<A.length;i++){
   const n=this.n
   this.point(A[i],color,kind);this.point(B[i],c2,kind)
   if(i)this.connect(n-2,n-1,n+1,n)
  }
 }
 block(P,x,y,z,w,h,d,c,kind=0){
  if(this.n+8>=this.capacity)this.flush()
  const n=this.n
  for(const j of [-1,1])for(const l of [-1,1])for(const i of [-1,1])
   this.point(P(x+w*i*.5,y+h*j*.5,z+d*l*.5),c,kind)
  for(const f of [[2,3,7,6],[1,0,4,5],[0,2,6,4],[3,1,5,7],[4,6,7,5],[0,1,3,2]])
   this.connect(n+f[0],n+f[1],n+f[2],n+f[3])
 }
 flush(){
  if(!this.n)return
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(this.pos.slice(0,this.n*3),3))
  g.setAttribute('surface',new T.BufferAttribute(this.attr.slice(0,this.n*4),4))
  g.setIndex(new T.BufferAttribute(this.index.slice(0,this.k),1))
  if(this.smooth)g.computeVertexNormals()
  const m=new T.Mesh(g,this.mat);m.castShadow=m.receiveShadow=false;m.name=this.root.name
  this.root.add(m);this.k=this.n=0
 }
}

// Four independent channels: ashlar, overlapping slate, fracture mask, random field.
function makeMap(){
 const R=rand(9281),n=512,data=new Uint8ClampedArray(n*n*4)
 const noise=Float32Array.from({length:n*n},R)
 const grain=(x,y)=>noise[(x&511)+((y&511)<<9)]
 function field(x,y,k){
  const a=x/k,b=y/k,X=floor(a),Y=floor(b),u=a-X,v=b-Y,m=n/k-1
  return (grain(X,Y)*(1-u)+grain((X+1)&m,Y)*u)*(1-v)+
   (grain(X,(Y+1)&m)*(1-u)+grain((X+1)&m,(Y+1)&m)*u)*v
 }
 for(let y=0,p=0;y<n;y++)for(let x=0;x<n;x++){
  const f=field(x,y,128)*.26+field(x,y,32)*.24+field(x,y,8)*.21+field(x,y,4)*.13+field(x,y,2)*.08+grain(x,y)*.08
  const i=y>>5,j=x+floor(grain(i,42)*64),s=min(j&63,y&31)
  const brick=s<1?-.46:s<2?.08:s<3?-.08:0
  data[p++]=255*(.45+f*.46+grain(j>>6,i)*.28+brick+(R()-.5)*.19)
  data[p++]=255*(.51+f*.42+grain((x+(y>>4)*12)>>5,y>>4)*.21-.25*((y&15)/15)-((y&15)===0||(x+12*(y>>4))%32===0?.23:0))
  data[p++]=255*(.18+abs(f-.44)*1.69+f*.48+(R()-.5)*.27)
  data[p++]=255*R()
 }
 const t=new T.DataTexture(new Uint8Array(data.buffer),n,n)
 t.wrapS=t.wrapT=T.RepeatWrapping;t.generateMipmaps=true
 t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=8;t.needsUpdate=true
 return t
}

// Direct colours are art-directed in display space, converted back before output.
const displayGLSL=`
 void outputRGB(vec3 rgb){
  gl_FragColor=sRGBTransferEOTF(vec4(clamp(rgb,0.,1.),1.));
  #include <colorspace_fragment>
 }
`
function stoneShader(uniforms,inside=false){
 if(!inside)gilding(uniforms)
 return new T.ShaderMaterial({
  uniforms,side:T.DoubleSide,
  vertexShader:`
   attribute vec4 surface;
   varying vec4 paint;
   varying vec3 world;
   void main(){
    paint=vec4(surface.rgb/255.,surface.a);
    world=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
   }`,
  fragmentShader:inside?`
   varying vec3 world;
   varying vec4 paint;
   uniform float cut;
   ${displayGLSL}
   void main(){
    if(world.y>cut)discard;
    vec3 n=normalize(cross(dFdx(world),dFdy(world)));
    float l=.66+.31*abs(n.y)+.09*n.x+.07*n.z;
    outputRGB(paint.rgb*(paint.a<5.5?1.:l));
   }`:`
   uniform sampler2D atlas,brick,normalMap,arm,relief19;
   uniform float photogram;
   uniform float cut,storm,rain;uniform vec3 frameOffset;uniform float noon;
   varying vec3 world;
   varying vec4 paint;
   ${displayGLSL}
   void main(){
    vec3 p=world+frameOffset;

    float k=paint.a;
    vec3 n=normalize(cross(dFdx(p),dFdy(p)));
    vec3 view=normalize(cameraPosition-world);
    vec3 moon=normalize(vec3(-.58,.55,.63));
    vec3 key=normalize(vec3(.65,.45,-.9));
    vec2 uv=abs(n.y)>.7?p.xz:vec2(abs(n.x)>abs(n.z)?p.z:p.x,p.y);
    vec4 tex=texture2D(atlas,uv*.13);
    float weather=texture2D(atlas,uv*vec2(.067,.021)).b;
    float fleck=texture2D(atlas,uv*.43).b;
    float rock=step(1.5,k)*(1.-step(2.5,k));
    float rough=k<.5?tex.r:k<1.5?tex.g:k<2.5?tex.b:1.;
    float relief=(rough*.92+.12*fleck+.18*weather);
    if(k>.5&&k<1.5){
     vec2 cell=uv*vec2(1.96,3.9);
     cell.x+=.5*mod(floor(cell.y),2.);
     vec2 w=clamp(fwidth(cell),.0001,.85),q=fract(cell);
     float toe=.5-.5*cos((q.x-.5)*3.14159);
     float overlap=smoothstep(.0,w.y,abs(q.y-.91+.23*toe));
     float gutter=smoothstep(.0,.033+w.x,abs(q.x-.5));
     relief*=.57+.24*overlap+.33*gutter;
    }
    vec3 albedo=paint.rgb;
    float polish=.34;
    if(photogram>.5&&k<.5){
      vec2 st=uv*.194;
      vec3 sampleRGB=texture2D(brick,st).rgb;
      vec3 reliefN=texture2D(normalMap,st).rgb*2.-1.;
      vec3 orm=texture2D(arm,st).rgb;
      albedo*=mix(vec3(1.),sampleRGB*2.41,.65)*(.47+.76*orm.r);
      vec3 tangent=abs(n.x)>abs(n.z)?vec3(0.,0.,1.):vec3(1.,0.,0.);
      n=normalize(n+.69*reliefN.x*tangent+vec3(0.,.69*reliefN.y,0.));
      polish=1.-orm.g*.7;
      relief=.86+weather*.31;
    }
    float wet=pow(max(dot(n,normalize(view+moon)),0.),18.);
    vec3 light=vec3(.35,.44,.53)*(.84+.27*n.y)
      +vec3(.69,.79,.87)*max(0.,dot(n,moon))*(.78+storm)
      +vec3(.19,.32,.44)*max(0.,dot(n,key));
    light=mix(light,vec3(.56,.60,.68)*(.94+.30*n.y)
           +vec3(.86,.71,.51)*max(0.,dot(n,moon))
           +vec3(.25,.33,.41)*max(0.,dot(n,key)),noon);
    light=light*(1.-.19*rain)+vec3(.58,.75,1.1)*storm;
    float foot=1.-smoothstep(-13.,20.,p.y);
    light*=1.-.26*foot;
    if(k<.5){
      float tide=1.-smoothstep(-12.92,-8.15,p.y+2.2*(weather-.5)+fleck);
      float trail=texture2D(atlas,uv*vec2(.293,.031)).b;
      float wash=smoothstep(.43,.82,.52*trail+.39*weather+.12*fleck);
      albedo*=mix(vec3(1.),vec3(.68,.72,.63),wash*(.41+.38*foot));
      albedo=mix(albedo,albedo*vec3(.34,.54,.58),tide);
      float ledge=mod(p.y,6.4);
      float cavity=smoothstep(5.31,6.39,ledge)*step(.0,p.y)*step(p.y,57.6);
      light*=1.-.21*cavity;
    }
    float rim=pow(max(0.,1.-abs(dot(n,view))),3.);
    vec3 col=albedo*light*relief+vec3(.18,.24,.28)*(wet*(polish+weather)+.21*rim);
    if(k>3.5&&k<5.5){
      col=paint.rgb;
      if(k<4.5){
       // Daylight on the leaded panes is view dependent. Warm rooms retain
       // their lamp colour at dusk while clear panes pick up the sky.
       vec3 ray=reflect(-view,n);
       float direct=smoothstep(.35,.68,paint.r);
       float up=smoothstep(-.41,.33,ray.y+.14*(weather-.52));
       float fresnel=.21+.66*rim;
       vec3 sky=mix(vec3(.087,.173,.194),vec3(.597,.745,.821),up)*(.38+.62*noon);
       vec2 cell=vec2(uv.x*.85+uv.y,uv.x*.85-uv.y);
       vec2 span=fwidth(cell);
       vec2 lead=1.-smoothstep(vec2(.013),vec2(.036)+span,abs(fract(cell)-.5));
       float lattice=max(lead.x,lead.y)*(1.-smoothstep(.11,.58,max(span.x,span.y)));
       float pleat=.07*cos(uv.x*7.25+weather*2.)*(1.-smoothstep(.14,.94,span.x));
       vec3 room=paint.rgb*(.78+.14*weather+.05*tex.a+pleat);
       col=mix(room,sky,fresnel*(1.-.56*direct)+.14*(1.-direct));
       col*=1.-.44*lattice;
       col+=vec3(1.,.84,.59)*.36*pow(max(0.,dot(ray,moon)),81.)*noon;
       col+=storm*vec3(.27,.41,.67);
      }
    }
    if(k>27.5&&k<31.5){
      // Relief remains locked to bay axes. Pilasters, eaves, medallions
      // and the gold brocade have distinct repeat scales and cut depths.
      float side=abs(n.x)>abs(n.z)?p.z:p.x;
      vec3 tangent=abs(n.x)>abs(n.z)?vec3(0.,0.,1.):vec3(1.,0.,0.);
      vec2 design=vec2(side,uv.y);
      if(k<28.5)design=vec2(side+.5,uv.y*.59);
      else if(k<29.5)design=vec2(side*1.25,(mod(uv.y+.91,6.4)-.28)/.299);
      else if(k<30.5)design=vec2(side+.5,mod(uv.y+7.035,14.07)-6.535);
      else design=vec2(side*.61,uv.y*.67);
      vec4 stamp=texture2D(relief19,design);
      vec3 bevel=normalize(n+(stamp.r-.5)*tangent*1.48+vec3(0.,(stamp.g-.5)*1.48,0.));
      float occlusion=.17+stamp.b*1.03;
      float gilt=stamp.a*(k>30.5?.75:.51);
      vec3 pigment=mix(paint.rgb,vec3(.92,.664,.241),gilt);
      vec3 sky=vec3(.36,.457,.575)*(.92+.23*bevel.y);
      vec3 l=vec3(.83,.76,.618)*max(0.,dot(bevel,moon));
      vec3 shade=mix(sky*.59,sky+l,.39+.61*noon)+vec3(.11,.16,.172)*max(0.,dot(bevel,key));
      float glint=pow(max(0.,dot(bevel,normalize(view+moon))),38.);
      col=pigment*shade*occlusion*(.83+.29*fleck)+vec3(.86,.72,.41)*gilt*glint;
      col*=1.-.17*rain+.52*storm;
    }else if(k>6.5)col=paint.rgb*(.94+.15*n.y+.19*dot(n,moon))*(.8+.41*fleck);
    else if(k>5.5)col=paint.rgb*(.82+.23*tex.r)*(.69+.31*abs(n.y));
    float dist=distance(cameraPosition,world);
    float haze=1.-exp(-max(0.,dist-125.)*.0012);
    if(k>1.5&&k<2.5){
      float cliff=texture2D(atlas,p.xz*.012+p.y*.003).b;
      float salt=texture2D(atlas,vec2(p.x*.07+p.z*.11,p.y*.026)).b;
      float mountain=smoothstep(150.,235.,length(p.xz-vec2(114.,54.)));
      col=mix(col,vec3(.14,.19,.23)*(.31+salt+.4*cliff),.62+mountain*.35);
      col*=.65+.82*salt;
      haze+=mountain*(.37+.17*(1.-smoothstep(-10.,44.,p.y)));
      haze+=.41*(1.-smoothstep(-25.,-10.,p.y))*(.82+weather);
    }
    if(cut<150.)haze*=.42;
    outputRGB(mix(col,mix(vec3(.32,.43,.49),vec3(.79,.86,.91),noon)+storm*.14,clamp(haze,0.,1.)));
   }`
 })
}

function glowField(root,cut){
 const pts=[],colors=[],coords=[]
 const glow=(p,r,c=0xff8729,intensity=1)=>{
  for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){
   pts.push(...p);coords.push(u,v,r)
   colors.push((c>>16)/255*intensity,((c>>8)&255)/255*intensity,(c&255)/255*intensity)
  }
 }
 glow.finish=()=>{
  if(!pts.length)return
  const g=new T.BufferGeometry()
  for(const [k,d] of [['position',pts],['offset',coords],['rgb',colors]])g.setAttribute(k,new T.Float32BufferAttribute(d,3))
  const m=new T.Mesh(g,new T.ShaderMaterial({
   uniforms:{cut},transparent:true,blending:T.AdditiveBlending,depthWrite:false,
   vertexShader:`attribute vec3 offset,rgb;
   varying vec3 col;varying vec2 xy;uniform float cut;
   void main(){vec4 p=modelViewMatrix*vec4(position,1.);p.xy+=offset.xy*offset.z;p.z+=.38;
     gl_Position=projectionMatrix*p;col=rgb*step(position.y,cut);xy=offset.xy;}`,
   fragmentShader:`varying vec3 col;varying vec2 xy;
    void main(){float r=length(xy);gl_FragColor=vec4(col,pow(max(0.,1.-r),3.)*.54);}`
  }))
  root.add(m)
 }
 return glow
}

// Arched contours are measured from their individual springing lines.
// The outer bevel, deep reveal, leaded glass and hood moulding use different depths.
function aperture(B,G,R,P,x,y,z,w,h,gothic,light,lux=1){
 const r=w/2,bend=min(h*.52,r*(.83+gothic)),spring=y+h-bend
 const steps=w>4?24:w>2?13:8
 const rim=min(.29,w*.121)
 function contour(d,v){
  const a=[P(x+r+d,y-d,z+v)]
  for(let i=0;i<=steps;i++){
   const u=i/steps*TAU*.5
   a.push(P(x+(r+d)*cos(u),spring+(bend+d)*sin(u)*(1-gothic*.39*abs(cos(u))),z+v))
  }
  a.push(P(x-r-d,y-d,z+v))
  return a
 }
 const tint=light?shade(R()<.2?0xffd590:0xff9d44,.73+R()*.52):shade(0x244050,.72+R()*.46)
 const glass=contour(0,.07)
 B.strip(glass,glass.map(()=>P(x,spring-.01,z+.07)),tint,GLASS)
 B.quad(P(x-r,y,z+.07),P(x+r,y,z+.07),P(x+r,spring,z+.07),P(x-r,spring,z+.07),tint,GLASS)
 B.strip(glass,contour(rim*.67,.24),ink,METAL,0x4b4742)
 B.strip(contour(rim*.67,.24),contour(rim*1.25,.18),trim,METAL,granite)
 B.strip(contour(rim*1.25,.18),contour(rim*1.65,-.05),granite,METAL,ink)
 const bars=light||w>1.4
 if(bars){
  const thickness=.044+w*.021
  for(let i=1;i<=floor(w/.89);i++){
   const dx=(i/(floor(w/.89)+1)-.5)*w
   const rise=bend*sqrt(1-dx*dx/(r*r))*(1-abs(dx/r)*.39*gothic)
   B.quad(P(x+dx-thickness,y,z+.1),P(x+dx,y,z+.1),P(x+dx,spring+rise,z+.1),P(x+dx-thickness,spring+rise,z+.1),ink,METAL)
  }
  const n=h>3.5?3:2
  for(let j=1;j<=n;j++){
   const a=y+(spring-y)*j/n
   B.quad(P(x-r,a,z+.1),P(x+r,a,z+.1),P(x+r,a+thickness,z+.1),P(x-r,a+thickness,z+.1),ink,METAL)
  }
 }
 B.block(P,x,y-rim*.58,z+.12,w+rim*3.7,rim*1.24,.46,trim)
 if(w>1.55)B.block(P,x,y+h+rim*.43,z+.21,rim*1.78,rim*2.4,.3,trim)
 if(light)G(P(x,y+h*.53,z+.42),h*1.03,0xff8023,(.34+R()*.38)*lux)
}

function sweep(B,x,z,profile,N=64,scaleZ=1){
 let last
 for(const [y,r,c,k] of profile){
  const ring=[]
  for(let j=0;j<=N;j++){
   const a=TAU*j/N
   ring.push([x+sin(a)*r,y,z+cos(a)*r*scaleZ])
  }
  if(last)B.strip(last,ring,c,k)
  last=ring
 }
}
function finial(B,x,z,y,w,h,c=slate){
 sweep(B,x,z,[[y,w*.7],[y+h*.12,w,trim],[y+h*.17,w*.88,ink],
  [y+h*.23,w*.91,trim],[y+h*.56,w*.37,c,TILE],[y+h*.79,w*.17,c,TILE],
  [y+h*.83,w*.23,brass,METAL],[y+h*.88,w*.10,brass,METAL],[y+h,0,brass,METAL]],10)
}

function rose(B,G,P,x,y,z,r,N){
 const ring=(a,d)=>Array.from({length:81},(_,i)=>P(x+a*cos(TAU*i/80),y+a*sin(TAU*i/80),z+d))
 B.strip(ring(0,.1),ring(r,.1),0xffaf54,GLASS)
 B.strip(ring(r,.1),ring(r*1.07,.47),ink)
 B.strip(ring(r*1.07,.47),ring(r*1.23,.12),trim)
 for(let j=0;j<N;j++){
  const a=TAU*j/N
  const ray=(u,v)=>P(x+u*cos(a)+v*sin(a),y+u*sin(a)-v*cos(a),z+.23)
  B.quad(ray(0,-.038),ray(0,.038),ray(r,.102),ray(r,-.102),ink,METAL)
  const loop=Array.from({length:27},(_,i)=>ray(r*(.58+.34*cos(TAU*i/26)),.24*sin(TAU*i/26)))
  B.strip(loop,loop.map(p=>p.map((t,k)=>t+([sin(a),0,cos(a)][k])*.061)),granite,METAL)
 }
 B.strip(ring(.24*r,.25),ring(.34*r,.25),ink,METAL)
 G(P(x,y,z+.62),r*3.8,0xff9032,.8)
}


export {Stonework,makeMap,stoneShader,glowField,aperture,sweep,finial,rose,axes,xyz,shade,rand,ink,brass,granite,trim,slate,TAU,H,DECK,SEA,TILE,ROCK,METAL,GLASS,LAMP,PLAN}
