// R15 · fittings are cut into the existing rigid batches. No extra draws,
// invisible billboards, image loads, skin palettes or per-frame allocation.
const blued=[0x273640,.63,.42,0], recess=[0x10151c,.23,.63,0]
const slate=[0x454b4b,.06,.87,0],wax=[0x302419,.08,.57,0]
const thread=[0xb4a489,.018,.92,0],steel=[0x8a9190,.77,.32,0]
const lamp=[0x72e8c0,.07,.26,.77],enamel=[0xc73e27,.21,.48,0]
const sides=[-1,1]
export function fieldGear(t,legs,boot,f,heavy,fast,pirate,boss,uniform,trim){
  // Shaped pack: canvas storm flap, double topstitch, lashing ladder,
  // turned corners, drawstring and retained leather strap handles.
  t.box(0,.37,-.213,.293,.331,.058,uniform,.022)
  t.box(0,.459,-.239,.273,.131,.034,slate,.013)
  t.box(0,.404,-.253,.238,.023,.014,wax,.005)
  for(const s of sides){
    t.cord([[0,.512,-.255],[s*.103,.51,-.255],[s*.127,.493,-.254],[s*.13,.422,-.253],[s*.101,.403,-.254]],.0027,uniform,7,4)
    t.cord([[s*.088,.207,-.228],[s*.088,.253,-.246],[s*.088,.347,-.245],[s*.088,.442,-.256]],.007,wax,6,5)
    t.box(s*.088,.383,-.251,.041,.043,.022,blued,.004)
    t.box(s*.088,.384,-.262,.029,.03,.007,recess)
    t.box(s*.088,.382,-.266,.013,.036,.006,steel)
    for(let i=0;i<6;i++)t.box(s*(.01+.013*i),.411,-.261,.009,.0023,.0018,thread)
    // Recessed brass lace eyes and shaped shin reinforcements.
    boot.cord([[s*.037,-.124,.066],[s*.035,-.171,.069],[s*.029,-.214,.065]],.0041,blued,4,5)
    for(let k=0;k<3;k++){
      const y=-.139-k*.031,z=.07+.087*(y+.171)
      boot.box(s*.026,y,z,.021,.009,.006,recess,0,.087,0,s*.23)
      boot.tube([s*.031,y,z],[s*.031,y,z+.005],.0036,k===1?trim:steel,.0033,6)
    }
    const px=s*.273
    t.box(px,.079,-.012,.009,.113,.031,wax)
    t.box(s*.28,.107,-.012,.01,.037,.044,blued,.003)
    t.box(s*.285,.107,-.012,.005,.021,.033,recess)
    t.box(s*.289,.11,-.012,.004,.031,.009,steel)
    for(let j=0;j<5;j++)t.box(s*.28,.026,.047-.026*j,.003,.0028,.017,thread)
  }
  for(let k=0;k<3;k++)t.box(0,.237+k*.039,-.246,.211,.016,.012,slate)
  for(let k=-1;k<=1;k++)t.box(k*.047,.276,-.253,.015,.1,.01,wax)
  t.cord([[-.082,.561,-.189],[-.064,.604,-.199],[0,.624,-.209],[.064,.604,-.199],[.082,.561,-.189]],.011,wax,8,6)
  // Each floor has its own stitched heraldic patch, knot and chevrons.
  t.box(0,.462,-.256,.123,.071,.01,recess,.004)
  for(let k=0;k<1+(f-1)%3;k++)for(const s of sides){
    t.box(s*.016,.444+.014*k,-.264,.036,.007,.004,trim,0,0,0,-s*.43)
  }
  for(let k=0;k<Math.ceil(f/3);k++)t.box(-.012+k*.012,.488,-.264,.008,.006,.004,thread)
  for(let k=0;k<6;k++)legs.box(.119,-.198-.012*k,.047,.003,.008,.003,thread)
  legs.cord([[.117,-.22,-.046],[.124,-.182,-.038],[.129,-.168,-.011],[.126,-.17,.002]],.0038,wax,6,4)
  if(!pirate||heavy){
    // Cable from the shoulder set to a clipped mic and a keyed connector.
    t.cord([[-.154,.468,.168],[-.182,.49,.172],[-.206,.52,.141],[-.198,.576,.116],[-.157,.595,.121],[-.111,.522,.189]],.0046,recess,11,6)
    t.box(-.111,.508,.199,.038,.054,.019,blued,.006)
    for(let k=0;k<5;k++)t.box(-.111,.493+.006*k,.209,.024,.003,.004,recess)
    t.box(-.101,.525,.209,.006,.004,.004,lamp)
    t.box(-.164,.352,.208,.026,.009,.004,enamel)
    t.tube([-.145,.451,.18],[-.145,.48,.18],.009,steel,.009,10)
    for(let k=0;k<4;k++) t.tube([-.145,.454+.007*k,.18],[-.145,.458+.007*k,.18],.01,recess,.01,10)
    for(let k=-1;k<=1;k++){
      const x=.097*k
      for(let j=-2;j<=2;j++)t.box(x+.013*j,.28,.209,.008,.0026,.002,thread)
      t.box(x,.183,.198,.069,.013,.006,slate)
      t.box(x,.183,.202,.017,.011,.003,k===0?trim:uniform)
    }
  }
  if(boss||heavy){
    // Rolled mantle strapped above the pack. Differently exposed inner
    // rings at either end describe folded cloth rather than a solid bar.
    t.tube([-.184,.571,-.183],[.184,.571,-.183],.052,uniform,.049,14)
    for(const s of sides){
      t.tube([.108*s,.571,-.183],[.138*s,.571,-.183],.055,boss?trim:wax,.055,12)
      for(let j=0;j<3;j++)t.ring(.184*s,.571,-.183,.012+j*.015,.0036,j%2?slate:uniform,0,Math.PI/2,6.283,0,13)
    }
  }else if(fast){
    t.cord([[-.102,.531,-.221],[.005,.525,-.251],[.098,.538,-.221]],.008,trim,8,5)
  }
}
export function rifleGear(g,trim,heavy){
  for(const s of sides){
    const x=-.082+s*.041
    g.box(x,.517,.223,.007,.029,.075,blued)
    for(let j=0;j<6;j++)g.box(x+s*.004,.516,.201+.008*j,.004,.018,.003,recess,0,.21)
    g.box(x,.477,.298,.005,.008,.034,s>0?enamel:trim)
    g.tube([x,.482,.27],[x+s*.011,.482,.27],.008,steel,.007,8)
    g.box(x+s*.011,.482,.27,.002,.003,.01,recess,0,.43)
    for(let j=0;j<5;j++)g.box(-.082+s*.029,.513,.643+j*.01,.004,.012,.006,recess)
  }
  g.tube([-.055,.604,.241],[-.032,.604,.241],.014,blued,.014,12)
  g.tube([-.032,.604,.241],[-.03,.604,.241],.009,steel,.009,8)
  g.box(-.029,.604,.241,.003,.013,.002,recess,0,.35)
  if(heavy){
    g.tube([-.082,.515,.605],[-.082,.515,.627],.024,blued,.028,12)
    g.box(-.082,.566,.53,.021,.044,.033,blued,.004)
    g.box(-.082,.591,.53,.009,.018,.009,trim)
  }
}
export function receiver15(b,id,rear){
  // Separate slide and receiver coordinates keep the marks on the
  // correct moving part while charging. Retain the optical aperture.
  const pistol=id===1,cap=[lamp,enamel,thread,[0xd9ae54,.24,.32,.1]][id]
  b.action=pistol?3:0
  const z=pistol?rear-.032:rear+.049
  for(const s of sides){
    const x=s*(pistol?.0316:.0309)
    b.box(x,.002,z,.0016,.024,.043,blued)
    b.box(x+s*.001,.002,z,.0016,.019,.038,recess)
    for(let j=0;j<7;j++){
      const q=z-.015+j*.005
      b.box(x+s*.002,.002,q,.002,.016,.0017,j===id+1?cap:steel,0,.33)
    }
    b.tube([x,-.008,z-.024],[x+s*.0027,-.008,z-.024],.0039,steel,.0039,12)
    b.tube([x+s*.0027,-.008,z-.024],[x+s*.0032,-.008,z-.024],.002,recess,.002,6)
  }
  // Rear panel: recessed knurled elevation dial and luminous index notch.
  const back=pistol?rear+.002:rear+.106,y=pistol?.002:.008
  if(!pistol){
    b.tube([0,y,back-.003],[0,y,back+.004],.014,blued,.014,20)
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8,x=.013*Math.cos(a),h=.013*Math.sin(a)
      b.box(x,y+h,back+.002,.003,.0019,.006,i===4?cap:steel,0,0,0,a)
    }
    b.tube([0,y,back+.004],[0,y,back+.006],.0105,recess,.009,20)
    b.box(.0015,y+.003,back+.006,.0016,.008,.001,cap,0,0,0,-.48)
    for(let j=0;j<=id;j++)b.box(-.007+j*.004,-.013,back,.002,.004,.002,cap)
  }
  b.action=0
}
