// A cutaway travel map, drawn at one scale so the player can see the jump
// from an extra garage bench to an entire campus. No economy lives here.
(() => {
'use strict';
const {B}=Workshop,V=B.Vector3;
const {PI,sin,cos,max,min,round}=Math,H=PI/2;
const teal=0x168688,ice=0x83e4ea,blue=0x1d7899,ink=0x20364c,slate=0x47647c;
const white=0xfff6d5,cream=0xf8cd86,red=0xe95433,gold=0xffb72d,mint=0x61ffcb;
const clay=0xbb5b39,leaf=0x60ad50,green=0x98ce57;
const stride=7.65,site=i=>stride*i;
const bound=x=>min(4,max(0,x));
const sides=[-1,1];
function tree(m,x,z,r=1,desert=false){
  m.cyl(x,.075,z,.63*r,.61*r,.016,desert?0xcf8043:0x529953,8);
  if(desert){
    m.cyl(x,.68*r,z,.137*r,.121*r,1.36*r,teal,7);
    for(const s of sides){
      m.box(x+.128*s*r,(.57+s*.127)*r,z,.33*r,.135*r,.144*r,leaf);
      m.cyl(x+.274*s*r,(.75+s*.127)*r,z,.081*r,.067*r,.47*r,leaf,6);
    }
  }else{
    m.cyl(x,.51*r,z,.126*r,.076*r,1.017*r,0x805342,6);
    for(let j=0;j<3;j++)m.ball(x+.23*cos(j*3)*r,(j===1?1.33:.97)*r,z+.221*sin(j*4)*r,
      .45*r,.51*r,.48*r,[leaf,green,0x3c9b5b][j],7,4);
  }
}
function vent(m,x,y,z,r){
  m.cyl(x,y,z,r,r,.21,slate,14);
  m.cyl(x,y+.11,z,r*.81,r*.81,.07,ink,14);
  for(let j=0;j<6;j++){
    const a=j*PI/3;
    m.box(x+.439*r*cos(a),y+.158,z+.439*r*sin(a),r*.669,.05,r*.252,0x96b1b6,0,.29-a);
  }
  m.cyl(x,y+.157,z,r*.174,r*.174,.089,white);
}
function garage(m){
  m.box(0,1.085,.46,4.19,2.12,3.33,cream);
  m.box(0,.39,.46,4.29,.55,3.42,teal);
  for(const s of sides){
    m.face([[-2.12,2.13,.46+1.67*s],[2.12,2.13,.46+1.67*s],[0,3.09,.46+1.67*s]],white);
    m.box(s*1.098,2.614,.46,2.57,.188,3.86,red,0,0,-s*.414);
    for(let j=0;j<11;j++)m.box(s*1.098,2.725,-1.399+j*.37,2.565,.058,.066,0xff7f39,0,0,-s*.414);
    m.box(s*1.098,2.608,-1.478,2.581,.183,.078,white,0,0,-s*.414);
    m.box(s*1.963,1.084,-1.23,.209,2.211,.113,white);
  }
  m.box(0,3.187,.46,.237,.168,3.88,clay);
  m.box(-.45,1.044,-1.235,2.35,2.023,.104,ink);
  for(let j=0;j<3;j++)m.box(-.45,1.9-.167*j,-1.319,2.218,.153,.11,0xa1c2c3);
  m.box(-.45,.759,-1.316,2.13,1.31,.103,0x315768);
  m.box(-.45,.522,-1.527,1.8,.124,.436,cream);
  for(const s of sides)m.box(-.45+s*.769,.32,-1.53,.098,.443,.27,slate);
  m.box(-.841,.88,-1.616,.702,.518,.231,white);
  m.box(-.841,.89,-1.742,.616,.432,.034,ink);
  for(const s of sides)m.box(-.841+s*.101,.929,-1.772,.056,.114,.029,mint);
  m.box(-.841,.804,-1.775,.156,.041,.029,mint);
  m.box(.038,.947,-1.511,.45,.763,.428,white);
  for(let i=0;i<2;i++)m.cyl(.038,.784+.322*i,-1.746,.158,.158,.057,teal,9,H);
  m.box(1.287,.999,-1.265,.783,1.886,.142,teal);
  m.box(1.287,1.377,-1.341,.56,.656,.083,ice);
  m.box(1.54,.839,-1.357,.098,.102,.083,gold);
  for(let j=0;j<4;j++)m.box(2.12,1.284,-.527+j*.592,.075,.76,.481,blue);
}
function loft(m){
  m.box(-.85,1.935,.32,2.42,3.829,3.09,0xe47b46);
  m.box(.854,2.341,.511,2.158,4.558,3.28,teal);
  for(let j=0;j<5;j++){
    const y=.402+.794*j;
    for(let k=0;k<5;k++)m.box(-1.762+k*.781,y,-1.27,.618,.51,.115,
      (k+j)%4===0?0xffdd80:0x58afc2);
    for(let k=0;k<4;k++)m.box(1.948,y,-.742+k*.791,.062,.519,.596,blue);
    m.box(.04,y+.356,.223,4.403,.16,3.432,white);
    m.box(-.875,y-.067,-1.576,2.095,.295,.065,ink);
    for(let k=0;k<5;k++)m.box(-1.764+.432*k,y-.024,-1.607,.395,.227,.04,k%2?0x639599:0x83c1c0);
  }
  m.box(0,.618,-1.486,1.076,1.153,.339,ink);
  for(const s of sides)m.box(s*.24,.611,-1.669,.394,1.003,.067,ice);
  m.box(0,1.258,-1.627,1.56,.177,.971,gold);
  m.box(.864,4.231,-1.171,1.85,.53,.115,ice);
  m.box(.845,4.633,.486,2.482,.175,3.604,white);
  for(let i=0;i<3;i++){
    m.cyl(-1.161+i*.464,4.066,-.567,.167,.219,.351,clay,7);
    m.ball(-1.161+i*.464,4.313,-.567,.292,.317,.275,green,7,4);
  }
  m.cyl(1.39,5.136,1.3,.037,.035,1.029,ink,6);
  m.ball(1.39,5.637,1.3,.11,.11,.11,red,7,4);
  vent(m,.518,4.801,.49,.438);
}
function warehouse(m){
  m.box(0,1.075,.224,5.356,2.101,3.605,clay);
  for(let j=0;j<3;j++){
    const x=(j-1)*1.785;
    m.box(x,2.456,.236,1.782,.785,3.63,0xa94131);
    m.box(x,2.511,-1.605,1.617,.51,.066,ice);
    for(let k=-1;k<=1;k++)m.box(x+.4*k,2.521,-1.651,.056,.515,.059,ink);
    m.box(x,2.875,.238,1.858,.155,3.94,slate);
    m.box(x,2.893,-1.732,1.839,.144,.117,white);
    m.box(x,2.981,.663,1.278,.123,1.584,blue);
    for(let k=0;k<5;k++)m.box(x,3.053,.097+k*.298,1.235,.025,.034,0x9bc6d0);
    m.box(x,1.043,-1.601,1.429,1.943,.124,ink);
    for(let k=0;k<5;k++)m.box(x,1.834-k*.275,-1.692,1.289,.244,.121,0x93acb6);
    for(const s of sides)m.box(x+s*.69,.335,-1.776,.132,.638,.155,gold);
  }
  for(let k=0;k<2;k++){
    m.cyl(2.353,2.825,1.411-k*.791,.177,.143,2.346,ink,9);
    m.cyl(2.353,3.78,1.411-k*.791,.158,.164,.212,red,9);
  }
}
function dataCenter(m,desert,phase){
  const w=desert?5.97:5.49;
  m.box(0,.146,.221,w+.177,.184,4.22,slate);
  for(const s of sides){
    m.box(0,.267,.221+s*1.743,w,.075,.16,gold);
    for(let i=-2;i<=2;i++)m.box(i*w*.231,1.413,.221+s*1.743,.171,2.294,.156,ink);
    m.box(0,2.553,.221+s*1.743,w,.174,.193,ink);
  }
  if(phase<4)return;
  m.box(0,1.429,.202,w,2.302,3.43,ink);
  m.box(0,2.603,.201,w+.138,.252,3.947,desert?0xf2a754:white);
  for(const s of sides)for(let j=0;j<7;j++){
    const z=-1.161+j*.437;
    m.box(w*.5*s,1.388,z,.117,2.082,.322,desert?0xc76b35:0x61cad0);
  }
  const nx=desert?8:6;
  for(let j=0;j<nx;j++){
    const x=(j-(nx-1)*.5)*(w-.29)/nx;
    m.box(x,1.365,-1.566,.601,1.941,.268,0x245172);
    m.box(x,1.372,-1.715,.493,1.774,.042,ink);
    for(let i=0;i<8;i++){
      m.box(x,2.115-i*.213,-1.76,.398,.154,.051,phase>=7?(i%3?blue:teal):slate);
      if(phase>=7)m.box(x+.129,2.117-i*.213,-1.789,.085,.059,.032,(i+j)%3?mint:gold);
    }
  }
  for(const s of sides){
    m.box(0,1.302+s*1.124,-1.765,w,.125,.116,phase>=6?mint:slate);
    m.box((w/2-.145)*s,1.317,-1.763,.217,2.263,.235,white);
  }
  if(phase>=5){
    for(let j=-1;j<=1;j++){
      m.box(j*1.524,2.917,.151,1.435,.461,2.373,0xbcd4d1);
      for(const s of sides)vent(m,j*1.524,3.203,.147+s*.542,.506);
      if(phase>=6)m.cyl(j*1.524,2.94,-1.198,.158,.158,.335,j?blue:red,8,H);
    }
  }
  if(desert&&phase===7){
    for(const s of sides)m.cyl(s*2.634,3.224,1.055,.073,.063,1.491,white,7);
    m.box(0,3.926,1.053,5.572,.206,.35,0xe6602f);
  }
}
function project(m,progress){
  for(let i=-2;i<=2;i++)for(const z of [-1.683,1.941])m.cyl(i*1.37,.39,z,.056,.056,.78,gold,6);
  if(progress===0)return;
  if(progress===2)m.box(0,.133,.243,5.932,.134,4.022,slate);
  if(progress>=3)dataCenter(m,true,progress);
  const x=-2.688,z=1.833;
  m.box(x,2.271,z,.328,4.57,.336,gold);
  for(let i=0;i<10;i++)m.box(x,.377+i*.404,z-.188,.178,.278,.038,ink);
  m.box(-1.238,4.497,z,5.975,.304,.303,gold);
  m.box(x+.364,4.181,z,.729,.603,.624,ink);
  m.box(x+.362,4.192,z-.329,.541,.353,.118,ice);
  m.box(-3.777,4.116,z,.728,.474,.529,slate);
  m.cyl(.919,3.412,z,.042,.042,1.95,ink,6);
  m.box(.919,2.518,z,.322,.326,.267,gold);
}
function landscape(m,progress){
  m.box(15,-.848,0,142,1,160,0x44b2cc);
  m.box(15,-.291,10.84,102,.547,34,0x4e9a64);
  m.box(15,-.128,-5.992,102,.27,.334,cream);
  m.box(15,.013,-4.575,102,.039,2.124,slate);
  for(let j=-10;j<32;j++)m.box(j*1.744,.04,-4.576,1.052,.012,.071,white);
  for(let j=0;j<54;j++)m.box(j*.976-11,-.337,-7.849+sin(j*3.91)*.727,.434,.068,.077,ice);
  for(let i=-2;i<7;i++){
    const x=site(i),desert=i>=4;
    m.box(x,.006,.721,stride,.062,8.31,desert?0xf3b35d:green);
    m.box(x,.007,7.821,stride,.049,5.983,desert?0xe59545:0x72b954);
    for(let k=0;k<4;k++){
      const X=x+(k-1.5)*1.897;
      m.ball(X,.435,9.284+sin(k*3.82),2.823,1.982+sin(k+i),2.618,desert?clay:leaf,7,4);
      m.cyl(X,2.13,14,4.925,.621,5.871+sin(i+k*2.1)*3.685,desert?0xd98c58:0x6ca69d,7);
    }
    if(i<0||i>4){
      for(let j=-2;j<=2;j++)tree(m,x+j*1.263,sin(j*1.852)*1.39,1.3,desert);
      continue;
    }
    m.box(x,.061,.232,6.832,.079,5.719,0xd8cdad);
    m.box(x,.112,.097,6.08,.035,4.602,0x7d9188);
    m.box(x,.093,-2.953,2.773,.061,1.204,0xadc0bb);
    for(const s of sides){
      tree(m,x+s*3.427,-1.613,.94,desert);
      tree(m,x+s*3.148,2.781,1.362,desert);
      for(let j=0;j<3;j++)tree(m,x+s*(.51+j*.874),4.212,1.241+sin(i+j)*.349,desert);
      const lamp=x+2.78*s;
      m.cyl(lamp,.912,-3.172,.047,.047,1.769,ink,7);
      m.box(lamp,1.814,-3.31,.217,.198,.508,white);
      m.box(lamp,1.932,-3.31,.254,.103,.577,slate);
    }
    m.group(x,.129,0,0,0,0,o=>{
      if(i===0)garage(o);
      if(i===1)loft(o);
      if(i===2)warehouse(o);
      if(i===3)dataCenter(o,false,7);
      if(i===4){
        if(progress>=7)dataCenter(o,true,7);
        else project(o,progress);
      }
    });
  }
}
function createCity({scene,cam,material,model:Model}){
  const root=new B.TransformNode('city',scene);
  const canvas=scene.getEngine().getRenderingCanvas();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  root.setEnabled(false);
  function shape(fn){
    const m=new Model();fn(m);
    return m.make(scene,material,'district',root);
  }
  let terrain,phase=-1,current=0,dest=0,dragTime=0,aspect=0,scope=0;
  const marker=shape(m=>{
    for(const sx of sides)for(const sz of sides){
      m.box(2.803*sx,.15,.23+sz*2.695,1.047,.087,.148,gold);
      m.box(3.275*sx,.15,.23+sz*2.279,.152,.089,.935,gold);
    }
    for(const s of sides)m.box(.298*s,.167,-2.92,.76,.104,.231,0xfff358,0,-s*.59);
  });
  const flag=shape(m=>{
    m.cyl(0,1.163,0,.049,.049,2.282,ink,8);
    m.box(.36,2.016,0,.709,.503,.055,teal);
    m.box(.207,1.983,-.056,.243,.096,.041,mint,0,0,-.693);
    m.box(.433,2.017,-.056,.365,.089,.041,mint,0,0,.685);
  });
  const traffic=[red,white,gold,teal].map(c=>shape(m=>{
    m.box(0,.264,0,.969,.281,.518,c);
    m.box(.033,.48,0,.577,.197,.458,blue);
    m.box(.033,.593,0,.556,.066,.446,c);
    for(const a of sides)for(const b of sides)m.cyl(.286*a,.167,b*.251,.124,.124,.095,ink,8,H);
  }));
  function aim(){
    aspect=canvas.clientWidth/max(1,canvas.clientHeight);
    const x=site(current),r=max(14.82,10.44/aspect);
    scope=r*.739*aspect;
    cam.fov=.708;
    cam.position.set(x+r*.255,.967+r*.476,-r*.842);
    cam.setTarget(new V(x,.967,0));
    cam.getViewMatrix(true);cam.getProjectionMatrix(true);scene.updateTransformMatrix(true);
  }
  function show(s,index=s.room){
    const b=s.room===4?7:s.build||0;
    if(phase!==b){
      terrain?.dispose();terrain=shape(m=>landscape(m,b));phase=b;
    }
    if(!root.isEnabled()){current=dest=bound(index);dragTime=0}
    else if(!dragTime)dest=bound(index);
    marker.position.x=site(round(dest));
    flag.position.set(site(s.room)-2.537,0,-2.158);
    root.setEnabled(true);
    aim();
  }
  function focus(index){
    dragTime=0;dest=bound(index);marker.position.x=site(round(dest));
    if(reduced.matches){current=dest;aim()}
  }
  function drag(dx){
    const limit=max(1,canvas.clientWidth*stride/scope);
    current=bound(current-dx/limit);
    dest=round(current);dragTime=.18;
    marker.position.x=site(dest);aim();
  }
  function update(s,time,dt=.016){
    dragTime=max(0,dragTime-dt);
    if(!dragTime&&current!==dest){
      current+=(dest-current)*(reduced.matches?1:1-Math.exp(-dt*11));
      if(Math.abs(current-dest)<.001)current=dest;
      aim();
    }else if(aspect!==canvas.clientWidth/max(1,canvas.clientHeight))aim();
    const t=reduced.matches?0:time;
    for(let i=0;i<traffic.length;i++){
      const k=i%2?1:-1;
      traffic[i].position.set(15+k*((15*i+t*(1.74+.147*i))%60-30),0,-4.57+k*.483);
    }
  }
  function pick(x,y){
    if(!root.isEnabled())return -1;
    const vp={x:0,y:0,width:canvas.clientWidth,height:canvas.clientHeight};
    const project=(i,h,z)=>V.Project(new V(site(i),h,z),B.Matrix.IdentityReadOnly,scene.getTransformMatrix(),vp);
    let hit=-1,best=Infinity;
    for(let i=0;i<5;i++){
      const base=project(i,0,-2.775),roof=project(i,[3.4,5.1,3.61,3.63,4.36][i],1.347);
      const mid=project(i,1.336,0),dist=Math.abs(mid.x-x);
      if(y>base.y+12||y<roof.y-12||dist>vp.width*3.597/scope||dist>=best)continue;
      hit=i;best=dist;
    }
    return hit;
  }
  return {show,hide(){root.setEnabled(false)},update,pick,drag,focus,get index(){return round(dest)}};
}
window.createCity=createCity;
})();
