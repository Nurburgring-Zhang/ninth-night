// Drive the score from the session's simulation time. Music never runs a
// visibility query, consumes the simulation RNG or wakes a sleeping guard.
const SEARCH=0, PURSUIT=1, SHOWDOWN=2
const RELEASE=7, BOSS_RELEASE=9, CONFIRM=.22, BREATH=3.2

export function scoreDetector(){
 let owner,clock,level,dangerUntil,duelUntil,breathUntil,health,hits,kills,bossHealth
 return function detect(game){
  if(!game||game.f===10){owner=null;return SEARCH}
  const {state,boss,enemies,g}=game
  const {t,cur,done,died,stagger,delay,flash}=game.status
  if(died){owner=null;return SEARCH}
  // A restored save carries running totals and may place the clock well
  // past zero. Damage from a previous visit must not trigger an attack cue.
  if(owner!==state||t<clock){
   owner=state
   health=state.hp;hits=state.hits;kills=state.kills;bossHealth=boss.hp
   level=SEARCH;breathUntil=dangerUntil=duelUntil=-1
  }
  const hurt=state.hp<health||stagger>0
  const hit=state.hits>hits||state.kills>kills
  const bossHit=boss.hp<bossHealth
  const victory=bossHit&&!boss.hp
  clock=t;health=state.hp;hits=state.hits;kills=state.kills;bossHealth=boss.hp

  // Hearing sounds through a wall can wake patrols. Keep their approach
  // secret until there is real contact, including a shot during a brief peek.
  let engaged=hurt||hit&&!victory
  for(let i=0;!engaged&&i<enemies.length;i++){
   const a=enemies[i]
   if(!a.hp||a.boss)continue
   if(a.attack>0||a.warning>0||
     a.sight&&(flash>0||level===PURSUIT||a.brain.seenFor>=CONFIRM)){
    engaged=true
   }
  }
  if(engaged)dangerUntil=t+RELEASE

  // Hold the climax while the commander rotates behind cover or changes
  // phase. Retreating out of the arena ends it after a quiet interval.
  if(!done&&boss.hp>0){
   const inArena=g.arena.includes(cur)
   if(bossHit||boss.attack>0||boss.warning>0||boss.sight||
      (inArena&&(boss.alert>0||level===SHOWDOWN))){
    duelUntil=t+BOSS_RELEASE
   }
  }else if(victory){
   // Finish the phrase under the victory radio call. The killing shot
   // alone should not insert a false pursuit cue after that cadence.
   duelUntil=level===SHOWDOWN?t+delay:-1
   if(!engaged)dangerUntil=-1
  }
  // A new patrol may come around the corner just as the previous
  // release completes. Give the softer phrase a short minimum length.
  // Record incoming hits during this time so the next cue is not lost.
  const next=t<duelUntil?SHOWDOWN:t<dangerUntil&&t>=breathUntil?PURSUIT:SEARCH
  if(level!==SEARCH&&next===SEARCH)breathUntil=t+BREATH
  level=next
  return level
 }
}
