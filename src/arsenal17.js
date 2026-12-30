// Slots select an inventory position. Only the weapon key selects a model,
// ammunition pool, firing profile and sound. Keep the first four keys stable.
const types=['卡宾枪','手枪','霰弹枪','冲锋枪','重机枪']
const sounds=['carbine','pistol','shotgun','smg','heavy']
function gun(name,category,cap,power,delay,load,spread,kick,pellets=1){
 const heavy=category===4,base=heavy?0:category
 return Object.freeze({name,id:sounds[category],kind:types[category],base,cap,power,delay,load,spread,kick,pellets,
  heavy,unlimited:base===1,shell:base===2,reach:[.91,.58,.99,.76,1.08][category],
  volume:[21,14,24,17,32][category],loudness:[1,.72,1,.84,1.32][category],
  stock:[5,5,4,3,3][category]*cap,limit:[360,360,120,360,720][category],
  recovery:[18,0,3,22,42][category],minimum:[120,0,18,72,180][category]})
}
export const weapons=Object.freeze([
 gun('K-18  卡宾枪',0,30,34,.115,1.48,.012,.053),
 gun('P-9  手枪',1,14,35,.22,1.07,.01,.055),
 gun('S-6  霰弹枪',2,7,24,.7,.49,.071,.108,8),
 gun('V-36  冲锋枪',3,36,24,.074,1.24,.022,.034),
 gun('AR-42  游隼',0,42,28,.088,1.74,.019,.046),
 gun('CX-24  斥候',0,24,53,.198,1.58,.0055,.076),
 gun('H-7  白犀',1,7,67,.415,1.52,.012,.095),
 gun('TX-22  夜莺',1,22,22,.138,1.21,.016,.036),
 gun('H-4  破城',2,4,28,.95,.57,.094,.136,10),
 gun('SP-10  狩猎',2,10,19,.493,.385,.053,.089,7),
 gun('W-50  蜂群',3,50,21,.065,1.74,.029,.033),
 gun('KX-28  雨燕',3,28,27,.085,1.13,.016,.042),
 gun('G-90  海狮',4,90,44,.117,3.05,.033,.078),
 gun('MT-120  铁卫',4,120,34,.076,3.72,.052,.067),
 gun('HX-72  雷神',4,72,71,.189,3.25,.022,.104)
])
export function defaultArsenal(){
 return {loadout:[0,1,2,3],stowed17:Array(weapons.length).fill(null)}
}
// Store only unmounted guns in the locker, including partially loaded
// magazines. Equipping the same model elsewhere moves the existing gun.
export function mountGun(state,slot,key){
 const source=state.loadout.indexOf(key)
 if(source<0){
  const w=weapons[key],previous=state.loadout[slot],stored=state.stowed17[key]
  state.stowed17[previous]=[state.mag[slot],state.reserve[slot]]
  state.loadout[slot]=key
  state.mag[slot]=stored?stored[0]:w.cap
  state.reserve[slot]=stored?stored[1]:w.stock
  state.stowed17[key]=null
 }else if(source!==slot){
  for(const list of [state.loadout,state.mag,state.reserve]){
   const old=list[source];list[source]=list[slot];list[slot]=old
  }
  // A gun moved aside from an already unlocked slot remains usable.
  if(state.unlocked[slot])state.unlocked[source]=true
 }
 state.unlocked[slot]=true
 return weapons[key]
}
