// One continuous digit per phalanx chain. Finger lengths and opposed thumb
// paths are authored around the actual guard, grip, handguard and knife.
// The geometry is shared. Each actor owns the 30 animated joints.
import * as T from 'three'
const V=T.Vector3,S=T.MathUtils.smoothstep,clamp=T.MathUtils.clamp
const names=['index','middle','ring','little','thumb']
const jointNames=['base','middle','tip']
const count=b=>b.xyz.length/3
const {sin,cos}=Math
export function sculptHand(g,b,melee,mutant,glove,trim,plate,ivory){
  const {s}=b,[x,y,z]=b.hand.toArray()
  const knife=melee&&!mutant&&s<0,trigger=!melee&&s<0,support=!melee&&s>0
  const curled=trigger||knife
  b.fingers=[]
  const datum=knife?[x,y,z+.04]:[-.085,.397,.227]
  const offset=(x,y,z)=>[x+datum[0],y+datum[1],z+datum[2]]
  const at=(i,j,k)=>[x+i,y+j,z+k]
  const seam=mutant?trim:[0x5e5748,.02,.72,0]
  if(curled){
    g.loft([[-.033,-.045,-.013,.013,.021],[-.036,-.029,-.012,.021,.034],[-.038,.007,-.008,.023,.042],[-.035,.041,-.012,.021,.036],[-.027,.052,-.018,.012,.014]].map(([i,j,k,...d])=>[...offset(i,j,k),...d]),glove,22,15)
    g.ball(...offset(-.022,.023,-.029),.026,.027,.019,glove,16)
    g.cord([offset(-.051,.023,-.031),offset(-.060,.018,-.008),offset(-.055,.015,.014)],.0027,seam,9,6)
    for(let i=0;i<4;i++){
      const y=.029-.018*i
      g.ball(...offset(-.052,y,.010),.008,.0095,.015,plate,12)
      g.tube(offset(-.053,y,.008),offset(-.049,y,.019),.002,seam,.0015,7)
    }
  }else if(support){
    g.loft([[-.018,-.035,.034,.022,.033],[.001,-.027,.016,.035,.049],[.009,-.013,.007,.024,.054],[.011,.018,0,.015,.044],[.008,.037,-.006,.009,.019]].map(([i,j,k,...d])=>[...at(i,j,k),...d]),glove,22,14)
    for(let j=0;j<4;j++)g.ball(...at(.028,-.008,.032-.021*j),.008,.018,.0093,plate,12)
    g.cord([at(.018,.01,-.037),at(.032,-.001,0),at(.021,.005,.041)],.0024,seam,9,6)
  }else{
    g.loft([[0,0,-.043,.028,.031],[0,0,-.016,.045,.034],[0,0,.024,.052,.029],[0,0,.041,.048,.022],[0,0,.054,.027,.009]].map(([i,j,k,...d])=>[...at(i,j,k),...d]),glove,21,15)
    for(let j=0;j<4;j++){
      const f=(1.5-j)*s
      g.cord([at(.006*f,.025,-.017),at(.014*f,.03,.009),at(.019*f,.018,.044)],.0028,mutant?glove:plate,10,7)
    }
  }
  for(let j=0;j<5;j++){
    const thumb=j===4,fire=trigger&&j===0
    let knots,axis
    if(curled){
      const h=.0295-j*.0193
      const r=knife?-.006:0
      knots=thumb?[[-.031,.017,-.026],[-.009,.032,-.043],[.023,.025,-.03],[.032,.009,-.012]].map(q=>offset(...q)):
        fire?[[-.119,.427,.236],[-.117,.427,.272],[-.098,.426,.281],[-.079,.426,.278]]:
        [[-.04,h,.013],[-.021,h,.039+r],[.010,h-.001,.043+r],[.028-(j===3?.005:0),h-.002,.021+r]].map(q=>offset(...q))
      axis=new V(0,thumb?-1:1,0)
    }else if(support){
      const k=.037-.021*j
      knots=thumb?[[.01,.006,-.02],[.021,.025,-.027],[.015,.046,-.017],[.009,.057,.004]].map(q=>at(...q)):
        [[-.018,-.035,k],[-.054,-.032,k],[-.076,-.013,k],[-.082,.012-.004*j,k]].map(q=>at(...q))
      axis=new V(0,0,thumb?1:-1)
    }else{
      const f=(j-1.5)*s,reach=[.039,.042,.038,.031][j]
      knots=thumb?[[-s*.024,.001,-.003],[-s*.047,-.013,.017],[-s*.059,-.027,.038],[-s*.051,-.035,.061]].map(q=>at(...q)):
        [[f*.021,.011,.036],[f*.023,.013,.036+reach],[f*.027,.002,.062+reach],[f*.029,-.019,.076+reach]].map(q=>at(...q))
      axis=new V(1,thumb?s*.45:0,0).normalize()
    }
    const r=thumb?.0133:j===3?.0091:j===0?.0095:.0102
    const meta={knots:knots.map(p=>new V(...p)),axis,j,fire,thumb,curled,support,knife,start:count(g)}
    // Eighteen rings plus a rounded tip. A small trough at each joint
    // catches the light on both a leather glove and the extended claws.
    g.loft(knots.map((p,i)=>[...p,r*[1.24,1,.91,.77][i],r*[1.04,1.015,.97,.78][i],.021]),glove,14,18)
    meta.shellEnd=count(g)
    for(let k=1;k<=3;k++){
      const t=r*(k===3?.82:k===2?.94:1.035)
      g.ball(...knots[k],t,t,t,k===1&&!mutant?plate:glove,12)
      const a=meta.knots[k].clone().lerp(meta.knots[k-1],.105).toArray()
      const c=meta.knots[k].clone().lerp(meta.knots[k-1],.168).toArray()
      if(k<3)g.tube(c,a,t*1.027,seam,t*1.04,15)
      if(k===3&&melee&&mutant&&!thumb){
        const dir=meta.knots[k].clone().sub(meta.knots[k-1]).normalize()
        const p=meta.knots[k].clone().addScaledVector(dir,.014)
        const q=p.clone().addScaledVector(dir,.02);q.y-=.008
        g.loft([[...knots[k],.0074,.0077],[...p.toArray(),.005,.005],[...q.toArray(),.0006,.0007]],ivory,12,8)
      }
      meta['end'+k]=count(g)
    }
    b.fingers.push(meta)
  }
}
export function fingerWeights(arms,ix,w,offset){
  for(const [i,a] of arms.entries())for(const digit of a.fingers){
    const {start,shellEnd,end1,end2,end3,j}=digit
    const first=offset+15*i+3*j
    for(let k=start;k<end3;k++){
      const row=k*4
      if(k<shellEnd){
        const ring=Math.floor((k-start)/14)
        const part=ring<3?-1:ring<9?0:ring<15?1:2
        const alpha=part<2?S(ring,part<0?0:(part+1)*6-2,(part+1)*6+2):0
        ix[row]=part<0?3+3*i:first+part
        ix[row+1]=part<2?first+part+1:0
        w[row]=1-alpha;w[row+1]=alpha
      }else{
        const layer=k<end1?0:k<end2?1:2
        ix[row]=first+layer
        if(layer<2){
          ix[row+1]=first+layer+1
          w[row]=.5;w[row+1]=.5
        }
      }
    }
  }
  if(arms[0].knifeStart!=null)
    for(let i=arms[0].knifeStart;i<arms[0].knifeEnd;i++)ix[4*i]=0
}
export function attachDigits(c,makeBone){
  const suffix=c.b.s<0?'.R':'.L'
  c.digits=c.b.fingers.map(d=>{
    const joints=[]
    for(let i=0;i<3;i++){
      const origin=i===0?c.b.wrist:d.knots[i-1]
      joints.push(makeBone(i===0?c.hand:joints[i-1],names[d.j]+'.'+jointNames[i]+suffix,d.knots[i].clone().sub(origin)))
    }
    return {d,joints}
  })
  return c.digits.flatMap(f=>f.joints)
}
const yaw=new T.Quaternion(),vertical=new V(0,1,0)
export function flexDigits(c,t,aim,lead,attack,hit,release,pull,guard){
  for(const {d,joints} of c.digits){
    const j=d.j
    let curl,splay=0
    const hold=1-release,breath=.005*sin(t*3.37+j*.37)
    if(d.fire){
      // Index finger lies on the outside until the weapon is presented.
      // Under pressure the pad follows the 4 mm travel of the trigger.
      const safe=(1-Math.max(aim,pull))*(1-release)
      const open=.72*release
      joints[0].rotation.y=-.122*safe-.09*release
      joints[1].rotation.y=.126*pull-1.025*safe-.663*open
      joints[2].rotation.y=.035*pull-.235*safe-.34*open
      continue
    }
    if(d.curled||d.support){
      curl=(breath+.012*lead+.009*hit+.016*attack)*hold
        -release*(d.thumb?.26:d.support?.61:.76)*(1-.065*j)
    }else{
      const phase=t*4.86+j*.38
      const voluntary=.058+.052*sin(phase)+.031*sin(phase*1.31)
      const closing=S(attack,.02+.036*j,.69+.037*j)
      curl=clamp(voluntary+.34*lead+.41*closing+.22*guard+.25*hit,-.075,.94)*hold-.185*release
      splay=c.b.s*((1.5-j)*(.044+.071*lead)+.027*cos(phase))*(1-.77*closing)*hold
      if(j===4){curl*=.69;splay=-c.b.s*.19*lead}
    }
    for(let k=0;k<3;k++){
      const q=joints[k].quaternion
      q.setFromAxisAngle(d.axis,curl*(k===0?.42:k===1?.94:.59))
      if(k===0&&splay!==0)q.multiply(yaw.setFromAxisAngle(vertical,splay))
    }
  }
}

