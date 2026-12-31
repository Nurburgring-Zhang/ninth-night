import {rayLight} from './localLight13.js'
import {probeGLSL} from './irradiance.js'
// All view-space distances are metres. In the world target opaque floors
// carry measured material roughness in the spare alpha channel.
export const surfaceLight=`
uniform sampler2D tex,depth;
uniform vec2 lens,inv,planes;
uniform vec3 up;
uniform mat3 axes;
uniform vec3 eye,keyPoint;
uniform float roof,tick,quality;
${probeGLSL}
${rayLight}
float Z(vec2 p){
 float d=texture2D(depth,p).x;
 return planes.x*planes.y/(planes.y-d*(planes.y-planes.x));
}
vec3 viewRay(vec2 p){return vec3((p-.5)*2.*lens,-1.);}
vec3 pointAt(vec2 p){return viewRay(p)*Z(p);}
vec3 chooseSide(vec3 a,vec3 b){return abs(a.z)<abs(b.z)?a:b;}
// Reject the far side of a silhouette rather than estimating a normal across a depth jump.
vec3 solveN(vec2 p,vec3 P){
 vec2 dx=vec2(inv.x,0.),dy=vec2(0.,inv.y);
 vec3 A=chooseSide(pointAt(p+dx)-P,P-pointAt(p-dx));
 vec3 B=chooseSide(pointAt(p+dy)-P,P-pointAt(p-dy));
 vec3 n=cross(A,B);
 return n*inversesqrt(max(dot(n,n),1.e-16));
}
// Trace towards the room's actual key. Bias follows pixel footprint.
float contactLight(vec3 P,vec3 N) {
 if(roof>.5||-P.z>14.||quality<.75)return 1.;
 vec3 ray=keyPoint-P;
 float range=length(ray);
 ray/=max(.0001,range);
 float nDotL=dot(ray,N);
 if(nDotL<.045||range>13.)return 1.;
 float bias=clamp(-P.z*lens.y*inv.y*.81,.002,.019);
 vec3 S=P+N*bias;
 float occ=0.;
 for(int j=1;j<=6;j++){
  float x=float(j);
  vec3 Q=S+ray*(.012*x+.005*x*x);
  if(Q.z>-.08)break;
  vec2 tc=.5-Q.xy/(2.*Q.z*lens);
  if(any(lessThan(tc,vec2(.001)))||any(greaterThan(tc,vec2(.999))))break;
  float dz=-Q.z-Z(tc);
  float a=smoothstep(bias*.61,bias*1.45+.004,dz)*(1.-smoothstep(.052,.111,dz));
  occ=max(occ,a*(1.-.018*x*x));
 }
 return 1.-.28*occ*smoothstep(.045,.46,nDotL)*(1.-smoothstep(7.5,13.,range));
}
// Integrate the cosine above a tangent plane, avoiding false occlusion on a sloping floor.
vec3 gatherRoom(vec3 c,vec3 P,vec2 uv){
 if(-P.z>33.||quality<.25)return c;
 vec3 N=solveN(uv,P);
 c=gatherProbes(c,P,N);
 float radius=clamp(0.19-.027*P.z,.20,.60);
 vec2 stride=min(vec2(53.)*inv,vec2(radius)/(-2.*P.z*lens));
 float ao=0.,horizon=0.,tight=0.;
 vec3 bleed=vec3(0.);
 vec2 direction=vec2(.9563,.2924);
 const mat2 rotateStep=mat2(-.737369,.67549,-.67549,-.737369);
 for(int j=0;j<12;j++){
  if((quality<.75&&j>=6)||(quality<.9&&j>=9))break;
  float f=(float(j)+.7)*(quality<.75?.166667:quality<.9?.111111:.083333);
  vec2 q=uv+direction*stride*(.055+.945*f*f);
  direction=rotateStep*direction;
  if(any(lessThan(q,vec2(0.)))||any(greaterThan(q,vec2(1.))))continue;
  vec3 L=pointAt(q)-P;
  float d2=max(.000001,dot(L,L));
  float visibility=max(0.,(dot(N,L)-.0015)*inversesqrt(d2)-.095)
                  *(1.-smoothstep(.05,1.,d2/(radius*radius)));
  ao+=visibility;
  // Retain the near contact silhouette independently from broad
  // diffuse occlusion. Reuse the same depths and colour samples.
  float closeRange=1.-smoothstep(.00017,.017,d2);
  horizon=max(horizon,visibility*closeRange);
  tight+=closeRange*visibility;
  if(quality>.75&&visibility>.022){
   vec3 lit=min(textureLod(tex,q,1.38).rgb,vec3(1.42));
   float energy=dot(lit,vec3(.2126,.7152,.0722));
   bleed+=mix(lit,vec3(energy),.125)*visibility/(1.+3.2*d2);
  }
 }
 float fade=1.-smoothstep(15.,33.,-P.z);
 float shade=clamp((quality<.75?.37:quality<.9?.27:.212)*ao,0.,.57)*fade;
 float nearAO=min(.245,.17*horizon+.048*tight)*fade*smoothstep(.38,.84,quality);
 float lamp=contactLight(P,N);
 float coverage=1.-shade-nearAO*(1.-shade);
 vec3 ambient=c*coverage*lamp;
 vec3 bounced=sqrt(max(vec3(0.),c))*bleed*(.083*fade);
 return ambient+bounced*(1.-nearAO);
}
float hash21(vec2 p){
 vec3 q=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));
 q+=dot(q,q.yzx+19.19);
 return fract((q.x+q.y)*q.z);
}
// Each cell contains an impact with a unique centre and an independent lifetime.
vec2 ripple(vec2 p){
 vec2 cell=floor(p);
 float seed=hash21(cell);
 float t=fract(tick*1.78+seed);
 vec2 d=fract(p)-.5-vec2(hash21(cell+12.3)-.5,hash21(cell-3.7)-.5)*.37;
 float r=length(d);
 float w=r-.3*t;
 return d/max(.012,r)*sin(88.*w)*exp(-270.*w*w)*(1.-t)*(1.-smoothstep(.24,.32,r));
}
vec2 projectPt(vec3 v){return .5-v.xy/(2.*v.z*lens);}
vec3 reflectFloor(vec3 base,vec2 uv,vec3 P,float material){
 float h=eye.y+dot(up,P);
 if(abs(h)>.035||P.z< -23.||P.z>-.25||quality<.25)return base;
 float rough=clamp(material,.09,.92);
 if(material>=.77 && material<=.975)return base;
 if(material>.975)rough=.57;
 vec3 normal=up;
 // Perturb the reflected lobe with the measured local roughness slope
 // without bending or displacing the floor geometry.
 if(roof<.5&&quality>.75){
  vec2 d=inv*2.;
  vec2 grad=vec2(texture2D(tex,uv+vec2(d.x,0.)).a-texture2D(tex,uv-vec2(d.x,0.)).a,
                 texture2D(tex,uv+vec2(0.,d.y)).a-texture2D(tex,uv-vec2(0.,d.y)).a);
  normal=normalize(up+.014*vec3(clamp(grad,vec2(-.41),vec2(.41)),0.));
 }
 vec3 position=eye+axes*P;
 if(roof>.5){
  vec2 xz=position.xz;
  vec2 wet=ripple(xz*2.9)+ripple(xz*1.79+21.)*.72;
  wet+=vec2(sin(xz.y*38.+tick*6.+sin(xz.x*21.)),sin(xz.x*56.+tick*3.+xz.y*7.))*.073;
  normal=normalize(up+vec3(wet.x,0.,wet.y)*axes*.049*(1.-smoothstep(6.,19.,-P.z)));
 }
 vec3 D=normalize(P),R=reflect(D,normal);
 float cosine=clamp(-dot(D,normal),0.,1.);
 if(dot(up,R)<.035)return base;
 float edge=1.-cosine;edge*=edge;edge*=edge;
 float previous=.016;
 float travel=0.;
 vec2 hit=vec2(0.);
 float accept=0.;
 for(int i=1;i<=19;i++){
  if((quality<.75&&i>10)||(quality<.9&&i>14))break;
  float n=float(i)*(quality<.75?1.32:quality<.9?1.16:1.);
  float t=.038*n+.053*n*n;
  vec3 testPt=P+t*R;
  if(testPt.z>-.08)break;
  vec2 p=projectPt(testPt);
  if(any(lessThan(p,vec2(.001)))||any(greaterThan(p,vec2(.999))))break;
  float delta=-testPt.z-Z(p);
  if(delta>=0.){
   float l=previous,r=t;
   for(int j=0;j<4;j++){
    float mid=(l+r)*.5;
    vec3 m=P+mid*R;
    if(-m.z>Z(projectPt(m)))r=mid;else l=mid;
   }
   vec3 m=P+R*r;
   vec2 q=projectPt(m);
   float err=abs(-m.z-Z(q));
   float limit=.09+.042*r;
   if(err<limit){
    hit=q;travel=r;
    accept=(1.-smoothstep(.5*limit,limit,err))*smoothstep(.018,.14,r);
    break;
   }
  }
  previous=t;
 }
 // Compare energy against finite off-camera lights only when a ray
 // actually left the picture or crossed a disocclusion boundary.
 if(roof<.5&&quality>.75&&accept<.975){
  vec3 alt=reflectedSources(position,normalize(axes*R),base,rough,edge);
  base=mix(base,alt,1.-accept*.84);
 }
 if(accept<=.0)return base;
 vec2 border=smoothstep(vec2(.002),vec2(.074),min(hit,1.-hit));
 // Suppress false reflection hits at depth discontinuities and grazing angles.
 float fresnel=mix(.143,.39,roof)+(.46-.03*roof)*edge;
 vec2 dh=inv*min(4.,1.+travel*rough);
 float z0=Z(hit);
 float slopeX=abs(Z(hit+vec2(dh.x,0.))-Z(hit-vec2(dh.x,0.)));
 float slopeY=abs(Z(hit+vec2(0.,dh.y))-Z(hit-vec2(0.,dh.y)));
 float seam=smoothstep(.007,.092,max(slopeX,slopeY)/z0);
 accept*=(1.-seam*.88)*(1.-smoothstep(4.,15.,travel)*(.78-.38*roof));
 accept*=mix(.46,1.,smoothstep(.012,.11,cosine));
 float weight=accept*border.x*border.y*fresnel*(1.-smoothstep(.22,.77,rough))*
   (1.-smoothstep(13.,23.,-P.z));
 float spread=rough*rough*(.68+travel*.45);
 float lod=clamp(log2(max(1.,spread*1.1/(-P.z*lens.y*inv.y)))-1.8,.22,5.2);
 float smoothLod=clamp(lod+.64*seam,.22,5.6);
 if(weight<=.000001)return base;
 vec3 reflected=min(vec3(4.35),textureLod(tex,hit,smoothLod).rgb);
 weight*=1.-.56*(1.-roof)*smoothstep(.085,.455,rough);
 vec3 tint=mix(.46+sqrt(max(vec3(0.),base)),vec3(.86,.94,1.),roof);
 // A broad surface lobe and a finer, stretched coat highlight use
 // the same hit. Only smooth, near-floor surfaces need an extra sample.
 if(quality>.90&&roof<.5&&rough<.39&&weight>.018){
  float mask=(1.-smoothstep(.18,.39,rough))*(1.-smoothstep(2.,10.,-P.z));
  vec3 coat=min(vec3(3.12),textureLod(tex,hit,max(.22,smoothLod-1.25)).rgb);
  reflected=mix(reflected,coat,.32*mask);
 }
 return mix(base,reflected*tint,weight);
}
`

