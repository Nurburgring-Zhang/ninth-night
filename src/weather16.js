// The flash and pressure wave share the simulation clock. Pausing, saving
// or taking a long exposure must not schedule real-time callbacks.
const noise=x=>{const a=Math.sin(x*127.1+71.91)*43758.545;return a-Math.floor(a)}
export function weatherAt(t,f){
 const epoch=Math.floor(t/42),id=epoch*11+f
 const since=t-(42*epoch+9+noise(id)*18)
 const after=since-.09-.16*noise(id+43)
 const flash=since<0||since>.95?0:(.85+.15*noise(id+11))*(Math.exp(-18*since)+(after<0?0:(.26+.44*noise(id+19))*Math.exp(-13*after)))
 return {epoch,flash,rain:.61+.26*Math.sin(t*.069+f)+.11*Math.cos(t*.23),thunder:since-(1.28+3.41*noise(id+8)),pan:noise(id+29)*1.52-.76}
}
export function thunderTrack(){
 let last=-1,clock=-1
 return (weather,t,play)=>{
  const {epoch,thunder,pan}=weather
  if(clock>=0&&t>clock&&last!==epoch&&thunder>=0&&thunder<t-clock+1e-6){
   last=epoch;play('thunder',pan,0,.74-.27*Math.abs(pan))
  }
  clock=t
 }
}
