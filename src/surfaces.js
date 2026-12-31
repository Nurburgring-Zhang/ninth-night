// Authored at world scale. One repeating, mipmapped image supplies the
// stochastic fields for leather, brushed / scratched alloys and twill.
import * as T from 'three'
let bitmap
export function fields(){
  if(bitmap)return bitmap
  const n=512,mask=n-1,data=new Uint8Array(n*n*4)
  let seed=0x1efcab53
  const rng=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
  const random=Float32Array.from({length:n*n},rng)
  function noise(x,y,size){
    const i=x|0,j=y|0,m=size-1
    let a=x-i,b=y-j
    a*=a*(3-2*a);b*=b*(3-2*b)
    const p=(k,l)=>random[((i+k)&m)+n*((j+l)&m)]
    return (1-b)*((1-a)*p(0,0)+a*p(1,0))+b*((1-a)*p(0,1)+a*p(1,1))
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=4*(x+n*y),u=x/n,v=y/n
    let dust=0
    for(let k=4,amp=.37;k<=256;k*=2,amp*=.693) dust+=amp*noise(u*k,v*k,k)
    const f=Math.sin(.785398*x)*Math.sin(.785398*y)
    const twill=128+58*f+42*Math.sin(.392699*(x+y)+1.47*f)
    data[i]=255*random[i/4]
    data[i+1]=Math.min(255,dust*252)
    data[i+2]=Math.min(255,twill+42*(random[i/4]-.5))
  }
  // Hairline scratches. Some follow a machining direction, others cross it.
  for(let j=0;j<2800;j++){
    const x=rng()*n,y=rng()*n,angle=j%3?rng()*.16-.08:rng()*6.28
    const l=2+Math.pow(rng(),4)*117,a=rng()*239
    for(let t=0;t<l;t++){
      const i=4*(((x+Math.cos(angle)*t)&mask)+n*((y+Math.sin(angle)*t)&mask))
      data[i+3]=Math.max(data[i+3],a*Math.min(1,t/4,(l-t)/8))
    }
  }
  bitmap=new T.DataTexture(data,n,n)
  bitmap.wrapS=bitmap.wrapT=T.RepeatWrapping
  bitmap.minFilter=T.LinearMipmapLinearFilter;bitmap.magFilter=T.LinearFilter
  bitmap.generateMipmaps=true;bitmap.anisotropy=4;bitmap.needsUpdate=true
  return bitmap
}

// Bake soft, short-range contact shading once per template. Use a small
// occupancy volume local to each independently moving part. Counts are
// accumulated at two distances across the normal hemisphere.
export function contactShade(geometry,detail=52){
  const {position:p,normal:n,color:c}=geometry.attributes,a=p.array,index=geometry.index.array
  geometry.computeBoundingBox()
  const box=geometry.boundingBox,size=box.getSize(new T.Vector3())
  const scale=detail/Math.max(size.x,size.y,size.z)
  const x0=8-box.min.x*scale,y0=8-box.min.y*scale,z0=8-box.min.z*scale
  const d=detail+18,dd=d*d,bits=new Uint8Array(dd*d)
  for(let i=0;i<index.length;i+=3){
    const base=index[i]*3,u=index[i+1]*3,v=index[i+2]*3
    const x=a[base]*scale+x0,y=a[base+1]*scale+y0,z=a[base+2]*scale+z0
    const ux=(a[u]-a[base])*scale,uy=(a[u+1]-a[base+1])*scale,uz=(a[u+2]-a[base+2])*scale
    const vx=(a[v]-a[base])*scale,vy=(a[v+1]-a[base+1])*scale,vz=(a[v+2]-a[base+2])*scale
    const steps=Math.ceil(Math.max(Math.abs(ux),Math.abs(uy),Math.abs(uz),Math.abs(vx),Math.abs(vy),Math.abs(vz)))
    if(steps<=1){bits[(x|0)+(y|0)*d+(z|0)*dd]=1;continue}
    for(let j=0;j<=steps;j++){
      const f=j/steps,xx=x+f*ux,yy=y+f*uy,zz=z+f*uz
      for(let k=0;k<=steps-j;k++){
        const t=k/steps
        bits[((xx+t*vx)|0)+((yy+t*vy)|0)*d+((zz+t*vz)|0)*dd]=1
      }
    }
  }
  // Bake the ambient hemisphere into linear vertex colours. A cavity
  // under an overhang receives warmer floor fill. Open faces keep the
  // cooler sky response. No screen or light-space term is baked twice.
  const dirs=[1,d,dd,-1,-d,-dd]
  for(let i=0;i<a.length;i+=3){
    const x=a[i]*scale+x0,y=a[i+1]*scale+y0,z=a[i+2]*scale+z0
    const nx=n.array[i],ny=n.array[i+1],nz=n.array[i+2]
    const near=((x+1.52*nx)|0)+d*((y+1.52*ny)|0)+dd*((z+1.52*nz)|0)
    const far=((x+3.1*nx)|0)+d*((y+3.1*ny)|0)+dd*((z+3.1*nz)|0)
    let occlusion=bits[near]*.19+bits[far]*.07,upper=0,lower=0
    for(let j=0;j<6;j++){
      const axis=j%3,cos=(axis===0?nx:axis===1?ny:nz)*(j>=3?-1:1)
      if(cos<-.3)continue
      const block=bits[near+dirs[j]]*.052+bits[far+dirs[j]*2]*.042
      if(j===1)upper=block
      if(j===4)lower=block
      occlusion+=block
    }
    const ao=Math.min(.7,occlusion+.37*upper)
    const k=1-ao
    const bounce=Math.min(.08,Math.max(-.08,(upper-lower)*.52-ny*ao*.079))
    c.array[i]*=k*(1+bounce);c.array[i+1]*=k*(1+.11*bounce);c.array[i+2]*=k*(1-.87*bounce)
  }
  geometry.userData.bake19=detail
  return geometry
}
export function framePatina(mat){
  mat.customProgramCacheKey=()=>'chased-gilt19'
  mat.onBeforeCompile=s=>{
   s.uniforms.relief={value:fields()}
   s.vertexShader=vary+s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vObjectP=position;vObjectN=normal;')
   s.fragmentShader=vary+s.fragmentShader.replace('void main() {',fieldShader+embossShader+'\nvoid main() {')
    .replace('#include <metalnessmap_fragment>',weightShader+`
     vec4 fleck=surfaceNoise(vObjectP*4.84,w);
     float gilt=smoothstep(.24,.51,vColor.r);
     float ridge=dot(vObjectP,vec3(237.,237.,54.));
     float tooth=cos(ridge)*(1.-smoothstep(.72,2.97,fwidth(ridge)));
     float raw=(fleck.g-.53)+.18*(fleck.r-.5);
     float metalnessFactor=mix(.067,.78,gilt);
     roughnessFactor=clamp(.49-.21*gilt+.27*raw+.085*fleck.a,.17,.7);
     diffuseColor.rgb*=1.+.31*raw+.08*tooth;
     float chased=.00026*raw+.000099*tooth-.00017*fleck.a;
    `)
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n normal=emboss(normal,chased);')
  }
  return mat
}

const vary='varying vec3 vObjectP,vObjectN;\n'
export const fieldShader=`
uniform sampler2D relief;
vec4 surfaceNoise(vec3 p,vec3 w){
  return texture2D(relief,p.zy)*w.x+texture2D(relief,p.xz)*w.y+texture2D(relief,p.xy)*w.z;
}
`
export const embossShader=`
vec3 emboss(vec3 N, float height){
  vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition);
  vec3 Da=cross(b,N), Db=cross(N,a);
  float det=dot(a,Da);
  vec3 slope=sign(det)*(dFdx(height)*Da+dFdy(height)*Db)/max(abs(det),1.e-11);
  return normalize(N-clamp(slope,vec3(-.28),vec3(.28)));
}
`
const weightShader=`
  vec3 w = vObjectN*vObjectN;
  w *= w;
  w /= max(dot(w,vec3(1.)),.00001);
`
// Each moving assembly has a transform shared by every vertex, including
// its normals. Surface coordinates stay in the rest pose during animation.
export function machinery(moves=null){
  const mat=new T.MeshStandardMaterial({vertexColors:true})
  mat.name=moves?'Anodized steel / moving controls':'Field equipment'
  mat.customProgramCacheKey=()=>moves?'equipment:articulated12':'equipment:rigid12'
  mat.onBeforeCompile=s=>{
    s.uniforms.relief={value:fields()}
    if(moves)s.uniforms.action={value:moves}
    const data='varying vec4 vFinish;\n'
    const rig=moves?'attribute float part;uniform mat4 action['+moves.length+'];\n':''
    s.vertexShader=vary+data+rig+'attribute vec4 finish;\n'+s.vertexShader
      .replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
        ${moves?'mat4 pose=action[int(part+0.5)]; objectNormal=mat3(pose)*objectNormal;':''}`)
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        vFinish=finish;vObjectP=position;vObjectN=normal;
        ${moves?'transformed=(pose*vec4(transformed,1.)).xyz;':''}`)
    s.fragmentShader=vary+data+s.fragmentShader
      .replace('void main() {',fieldShader+embossShader+'\nvoid main() {')
      .replace('#include <metalnessmap_fragment>',weightShader+`
        vec4 grit=surfaceNoise(vObjectP*7.5,w);
        vec4 stains=surfaceNoise(vObjectP*2.35+7.12,w);
        float metalnessFactor=vFinish.x;
        float fabric=smoothstep(.64,.83,vFinish.y);
        float abrasion=smoothstep(.15,.7,grit.a+stains.a*.56);
        float grease=stains.g-.55;
        float wear=vFinish.w*smoothstep(.40,.78,grit.g+.24*grease);
        float bare=clamp(wear*.53+abrasion*.29,0.,1.)*smoothstep(.14,.52,vFinish.x);
        float pores=grit.r-.5;
        float grain=mix(.2*pores+grease*.51,(grit.b-.5)*.76+grease*.85+.19*pores,fabric);
        // Keep machining lines parallel to each control, independent of
        // its pose. Suppress them when a pixel spans a whole tool pass.
        float nnLathe=dot(vObjectP,vec3(29.,461.,178.))+.52*grease;
        float nnMilled=sin(nnLathe*6.283185)*(1.-smoothstep(.16,.51,fwidth(nnLathe)))*metalnessFactor;
        float nnMicro=max(length(dFdx(vObjectP)),length(dFdy(vObjectP)));
        float nnFilter=1.-smoothstep(.00041,.0017,nnMicro);
        float nnSoil=smoothstep(.55,.86,stains.g+.16*grease)*saturate(vFinish.w)*metalnessFactor;
        diffuseColor.rgb *= max(.42,1.+.59*grain+.058*nnMilled-.17*nnSoil);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.57,.54,.46),bare*(.48+.13*nnFilter));
        if(vFinish.y<.23)diffuseColor.rgb*=1.+.38*grease;
        metalnessFactor=mix(metalnessFactor,.93,bare);
        roughnessFactor=clamp(vFinish.y+.14*grease+.054*pores-.063*bare+.08*abrasion+.042*nnMilled
                          +.087*nnSoil+.034*metalnessFactor*(1.-nnFilter),.11,.98);
        float reliefHeight=mix(.000055*pores*nnFilter-.000099*abrasion+.000015*nnMilled,
                               .00026*(grit.b-.5)+.00012*grit.g,fabric);
        totalEmissiveRadiance+=diffuseColor.rgb*vFinish.z;
      `)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        normal=emboss(normal,reliefHeight);`)
  }
  return mat
}

// Add a broad fibre highlight to the silhouette, in linear light.
// Reflected direct light already includes the room's light and shadows.
export const napShader=`
  float grazing=1.-saturate(dot(normal,normalize(vViewPosition)));
  outgoingLight+=cloth*grazing*grazing*(.36*totalDiffuse+.064*sqrt(max(diffuseColor.rgb,vec3(0.))));
`
export function furnishing(mat){
  mat.name='Inlaid timber / marble / velvet / enamel'
  mat.customProgramCacheKey=()=> 'furnishing:relief18'
  mat.onBeforeCompile=s=>{
    s.uniforms.relief={value:fields()}
    s.vertexShader=vary+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vObjectP=position;vObjectN=normal;`)
    s.fragmentShader=vary+s.fragmentShader.replace('void main() {',fieldShader+embossShader+'\nvoid main() {')
      .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
      ${weightShader}
      vec4 patina=surfaceNoise(vObjectP*1.74,w);
      vec4 grain=surfaceNoise(vObjectP*3.91,w);
      float tile=floor(vMapUv.x*3.)+3.*floor(vMapUv.y*2.);
      float wood=1.-step(.5,tile),cloth=1.-step(.5,abs(tile-3.));
      float alloy=1.-step(.5,abs(tile-2.));
      float marble=1.-step(.5,abs(tile-1.));
      float shade=patina.g-.55;
      float pores=grain.r-.5;
      float ridges=(grain.b-.5)*cloth+pores*.12;
      float abrasion=smoothstep(.09,.58,grain.a+patina.a*.65);
      float scuff=abrasion*(.78*alloy+.49*wood+.24*marble);
      float oxide=alloy*smoothstep(.095,.255,shade+.12*(grain.g-.55));
      float polish=smoothstep(.77,.99,vObjectN.y)*(wood+marble+alloy);
      // Object-locked growth bands and narrow mineral fissures. Band limit
      // secondary structure instead of adding white noise to the whole panel.
      // Saw-cut growth rings intersect the board tangentially, reducing
      // the appearance of printed diagonal lines near a mitred corner.
      vec2 nnCore=vObjectP.yz-vec2(.075,-.38)+.012*vec2(shade,grain.g-.51);
      float nnLine=length(nnCore*vec2(.97,1.14))*93.+1.37*shade+.71*vObjectP.x;
      float nnRing=wood*sin(6.283185*nnLine)*(1.-smoothstep(.13,.49,fwidth(nnLine)));
      float nnStrata=dot(vObjectP,vec3(2.06,-2.92,2.31))+patina.g*1.36+.27*grain.g;
      float nnVein=marble*(1.-smoothstep(.013,.064,abs(fract(nnStrata)-.5)))*(1.-smoothstep(.035,.26,fwidth(nnStrata)));
      float nnInlay=wood*(.5+.5*nnRing)*smoothstep(.44,.68,grain.g);
      float nnCotton=dot(vObjectP,vec3(61.,313.,189.))+shade*.11;
      float nnWelt=cloth*sin(6.283185*nnCotton)*(1.-smoothstep(.17,.49,fwidth(nnCotton)));
      diffuseColor.rgb*=1.+shade*.38+.29*ridges+.21*scuff+.081*nnRing-.14*nnVein+.045*nnWelt;
      diffuseColor.rgb*=vec3(1.)-vec3(.06,.11,.17)*nnInlay;
      diffuseColor.rgb*=mix(vec3(1.),vec3(.42,.66,.59),oxide);
      metalnessFactor*=1.-.53*oxide;
      roughnessFactor=clamp(roughnessFactor+shade*.31+.064*pores+.22*oxide-.041*polish
                          +scuff*(.17-.31*alloy)-.045*nnRing+.048*nnVein-.046*wood-.034*marble,.13,.99);
      float reliefHeight=.00029*ridges-.00012*scuff+.00032*shade*wood+.00013*oxide+.000092*nnRing-.00011*nnVein+.000042*nnWelt;
      float cutPhase=dot(vObjectP,vec3(13.2,194.,51.9))+shade*.36;
      float mill=alloy*sin(6.283185*cutPhase)*(1.-smoothstep(.13,.46,fwidth(cutPhase)));
      float pinholes=marble*smoothstep(.57,.81,grain.g+.35*shade)*smoothstep(.04,.35,pores);
      float stain18=wood*smoothstep(.54,.83,grain.g+.19*nnRing)*smoothstep(.42,.71,patina.g);
      diffuseColor.rgb*=1.+.046*mill-.208*pinholes-.127*stain18;
      reliefHeight+=.000044*mill-.000131*pinholes-.000096*stain18;
      roughnessFactor=clamp(roughnessFactor+.063*mill+.132*pinholes+.061*stain18,.119,.99);
      `)
      .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
        normal=emboss(normal,reliefHeight);`)
      .replace('#include <opaque_fragment>',napShader+'\n#include <opaque_fragment>')
  }
  return mat
}

// Indexed fillet with a flat central panel. Only the corners get extra
// samples, keeping seams continuous from a wide panel to the tiny radius.
export function fillet(w,h,d,r,steps=2){
  const l=steps*2+1,g=new T.BoxGeometry(1,1,1,l,l,l)
  r=Math.min(w*.495,h*.495,d*.495,r)
  const {position:p,normal:n,uv}=g.attributes,v=new T.Vector3(),dir=new T.Vector3()
  const size=new T.Vector3(w,h,d)
  for(let i=0;i<p.count;i++){
    v.fromBufferAttribute(p,i)
    const project=x=>Math.sign(x)*Math.max(0,Math.abs(x)-.5/l)
    dir.set(project(v.x),project(v.y),project(v.z)).normalize()
    for(let j=0;j<3;j++)v.setComponent(j,(size.getComponent(j)*.5-r)*Math.sign(v.getComponent(j))+r*dir.getComponent(j))
    const side=(i/((l+1)**2))>>1
    let u=side===0?v.z/d:v.x/w,b=side===1?v.z/d:v.y/h
    uv.setXY(i,.5+u,.5+b)
    n.setXYZ(i,dir.x,dir.y,dir.z);p.setXYZ(i,v.x,v.y,v.z)
  }
  return g
}
