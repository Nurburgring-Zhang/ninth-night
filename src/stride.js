// Flat-floor step planner. A support ankle is an immutable world-space goal.
// Direction, pace and the landing location follow measured displacement,
// including sideways/backward travel and turns with the body facing a target.
const {abs,min,max,sin,cos,hypot,PI,atan2,exp,floor}=Math
const wrap=a=>atan2(sin(a),cos(a))
const sat=x=>min(1,max(0,x))
const smooth=x=>{const u=sat(x);return u*u*u*(10+u*(6*u-15))}
function anchor(s){
  return {s,x:0,z:0,heading:0,lift:0,pitch:0,plant:true,touch:0,age:0,duration:0}
}
function goal(p,s,x,z,yaw,ax,az){
  const c=cos(yaw),a=sin(yaw)
  p.x=x+s*(ax*c+az*a)
  p.z=z+s*(az*c-ax*a)
  p.heading=yaw+s*.085
}
export function stridePlan(root,size,width,kind){
  const feet=[anchor(-1),anchor(1)],base=kind==='runner'?3.1:kind==='heavy'?1.21:kind==='boss'?1.86:1.65
  let lastX,lastZ,lastY,vx=0,vz=0,yawRate=0,flight=null,next=0,cycle=0,settled=true
  const phase={feet,stride:0,forward:0,lateral:0,cycle,turn:0,weight:0,brake:0,pressure:0}
  const q={x:0,z:0,heading:0}
  function update(dt,wants,low,limp,reset){
    const x=root.position.x,z=root.position.z,yaw=root.rotation.y
    const c=cos(yaw),a=sin(yaw),dX=x-lastX,dZ=z-lastZ
    const natural=.149*size*width
    if(reset||hypot(dX,dZ)>max(.75,dt*9)){
      lastX=x;lastZ=z;lastY=yaw
      flight=null;vx=vz=yawRate=cycle=0;settled=true
      phase.weight=phase.pressure=phase.brake=phase.forward=phase.lateral=phase.cycle=phase.turn=0
      phase.stride=0
      for(const f of feet){
        goal(f,f.s,x,z,yaw,natural,.023*size)
        f.age=f.duration=f.lift=f.pitch=0;f.plant=true;f.touch++
      }
      return phase
    }
    if(dt<1e-6)return phase
    const dx=dX/dt,dz=dZ/dt,dy=wrap(yaw-lastY)/dt
    lastX=x;lastZ=z;lastY=yaw
    const speed=hypot(dx,dz),alpha=1-exp(-dt*19)
    const forward=(dx*a+dz*c)/max(.1,speed)
    const lateral=(dx*c-dz*a)/max(.1,speed)
    const turning=abs(dy),active=speed>.045||turning>.38
    const power=sat(speed/base+turning*.092)
    const arrive=settled&&active
    const acc=arrive?1:alpha
    const braking=(vx-dx)*a+(vz-dz)*c
    vx+=acc*(dx-vx);vz+=acc*(dz-vz)
    yawRate+=acc*(max(-5.3,min(5.3,dy))-yawRate)
    phase.brake+=(max(-1,min(1,braking/base))-phase.brake)*alpha
    phase.forward+=(forward*power-phase.forward)*alpha
    phase.lateral+=(lateral*power-phase.lateral)*alpha
    phase.turn+=(max(-1,min(1,yawRate/4))-phase.turn)*alpha
    phase.stride+=(power-phase.stride)*(1-exp(-dt*13))
    const side=abs(lateral)
    const stance=(.149*width+.044*side+.04*low)*size
    const offset=(.023+.025*side+.018*low)*size
    const rate=(.296-.085*sat((speed-1.45)/1.7)+.019*low)*(1-.07*side)
    // The leading foot lands ahead of the pelvis by roughly half a step.
    // Shorten lateral steps to keep the inside edges of the boots apart.
    const reach=(.475-.226*side)*size
    const ideal=max(.071,min(rate,reach/max(.18,speed),.78/max(1,turning)))
    const duration=dt<=.041?max(dt*2,dt*floor(ideal/dt+.04)) : ideal
    if(flight&&flight.age===0){
      // The body can change heading on the very frame a foot was due
      // to lift. If the other leg would trail, swap before toe-off.
      const support=feet[flight.s===1?0:1]
      const dist=f=>(x-f.x+f.s*(stance*c+offset*a))*dx+(z-f.z+f.s*(offset*c-stance*a))*dz
      if(dist(support)-dist(flight)>.098*speed){
        flight.plant=true
        flight=null
      }
    }
    if(flight){
      const f=flight
      f.age+=dt
      const support=feet[f.s===1?0:1]
      goal(q,support.s,x,z,yaw,natural,.023*size)
      if((q.x-support.x)*dx+(q.z-support.z)*dz>0&&hypot(support.x-q.x,support.z-q.z)>.298*size){
        // A sudden reversal or burst cancels the remaining hang time.
        if(f.duration-f.age>.022)f.duration=max(f.age+.022,f.duration-dt*.46)
      }
      const t=sat(f.age/f.duration)
      const look=max(0,f.duration-f.age)+duration*.5
      const predX=(dx*.7+vx*.3)*look,predZ=(dz*.7+vz*.3)*look
      const lead=min(1,(.273*size+.94*speed*max(0,f.duration-f.age))/max(.001,hypot(predX,predZ)))
      const face=yaw+yawRate*min(.13,look)*.65
      goal(q,f.s,x+predX*lead,z+predZ*lead,face,stance,offset)
      // Surface translation is confined to the airborne part. The goal
      // tracks velocity changes early, then settles before heel contact.
      const k=sat((1-exp(-dt*28))*(1-smooth((t-.58)*3.2)))
      f.tx+=(q.x-f.tx)*k;f.tz+=(q.z-f.tz)*k;f.ty+=wrap(q.heading-f.ty)*k
      // In a reversal the previous leading location may now be behind
      // the body. Replan before the heel touches, never move a planted sole.
      const radius=.257*size+max(0,f.duration-f.age)*speed
      const tx=f.tx-x-f.s*(stance*c+offset*a),tz=f.tz-z-f.s*(offset*c-stance*a)
      const range=hypot(tx,tz)
      if(t<.96&&range>radius){
        const clip=(1-radius/range)*min(1,dt*65)
        f.tx-=tx*clip;f.tz-=tz*clip
      }
      const d=smooth((t-.065)/.87)
      f.x=f.ox+(f.tx-f.ox)*d
      f.z=f.oz+(f.tz-f.oz)*d
      f.heading=f.oy+wrap(f.ty-f.oy)*d
      const arc=max(0,sin(PI*t))**1.52
      f.lift=arc*f.clear
      f.pitch=arc*(.30-.51*t)*f.direction
      cycle=(f.s<0?0:PI)+PI*t
      if(t>=1){
        f.lift=f.pitch=0;f.plant=true;f.touch++;flight=null
      }
    }
    if(!flight){
      let mismatch=0
      for(let i=0;i<2;i++){
        const f=feet[i]
        goal(q,f.s,x,z,yaw,stance,offset)
        const err=hypot(f.x-q.x,f.z-q.z)+.17*abs(wrap(f.heading-q.heading))
        if(err>mismatch){
          mismatch=err
          if(!active)next=i
        }
      }
      if(active||mismatch>.062*size){
        if(arrive)next=abs(lateral)>.18?+(lateral>0):+(forward<0)
        const f=feet[next];next=1-next
        flight=f;f.plant=false;f.age=0
        const asym=1+limp*(f.s===1?.105:-.104)
        f.duration=active?duration*(arrive?.405:1)*asym:.187
        f.clear=(active?.052+.078*sat(speed/3.1):.043)*(.96-.19*low)*(.98-.26*limp)
        f.direction=forward
        f.ox=f.x;f.oz=f.z;f.oy=f.heading
        const lead=(f.duration+.50*duration)
        goal(q,f.s,x+dx*lead,z+dz*lead,yaw+yawRate*min(.088,lead),stance,offset)
        f.tx=q.x;f.tz=q.z;f.ty=q.heading
        cycle=f.s<0?0:PI
        settled=false
      }else settled=true
    }
    phase.cycle=cycle
    phase.pressure+=((flight?sin(cycle)**2:0)-phase.pressure)*alpha
    phase.weight+=((flight?sin(cycle):0)-phase.weight)*alpha
    return phase
  }
  return {feet,phase,update}
}
