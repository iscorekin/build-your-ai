// The garage opening and delivery pad face the camera at the workshop scale.
// All animation follows the order list. No item or fee is tied to an animation.
(() => {
'use strict';
const {B,shell,stamp,component,ink,orange,gold,mint}=Workshop;
const {PI,sin,cos,min,max}=Math,H=PI/2;
const dark=0x101f2e,steel=0x405c75,frost=0xb7d6d6,white=0xfff5dd,teal=0x127d82;
const box=0xd58a48,edge=0xffc476,tape=0xffde8a,glass=0x266487;
const clamp=x=>min(1,max(0,x));
const smooth=x=>x*x*(3-2*x);
const sides=[-1,1];
function disc(m,x,y,z,r,c,d=.04){
  m.cyl(x,y,z,r,r,d,c,16,H);
}
function arrow(m,x,y,z,r,sign,color){
  for(const s of sides)m.box(x+s*r*.42,y,z,r*1.13,r*.34,.032,color,0,0,-s*sign*.59);
}
function garage(m,room,narrow){
  const gap=narrow?2.02:2.89;
  const paint=[0x448f91,0x547c99,0xa65638,0x275774,0xca7648][room];
  m.box(0,-.21,-2.5,24,.4,3.6,0x819697);
  for(let i=-5;i<=5;i++){
    m.box(i*1.26,.004,-3.15,1.245,.023,3.47,0x9aaead);
    m.box(i*1.26,.016,-1.79,1.242,.016,.27,steel);
    for(let j=0;j<9;j++)m.box(i*1.26+(j-4)*.141,.025,-1.79,.061,.009,.23,dark);
  }
  for(const side of sides){
    const x=side*gap;
    m.box(x+side*4,3,-1.1,8.04,9,.54,paint);
    m.box(x+side*4,.56,-1.37,8.02,1.12,.12,0x234c5c);
    m.box(x+side*4,1.13,-1.43,8.02,.08,.06,0xffc862);
    for(let i=0;i<8;i++)m.box(x+side*4,1.37+i*.43,-1.39,8,.012,.032,0x2b5b6b);
    m.box(x,2,-1.348,.225,4.06,.325,ink);
    m.box(x,1.82,-1.517,.178,3.61,.021,steel);
    m.box(x,.79,-1.56,.272,1.58,.168,dark);
    for(let i=0;i<5;i++)m.box(x,.19+i*.286,-1.662,.27,.129,.038,gold,0,0,.43);
    for(let i=0;i<3;i++)disc(m,x,1.72+i*.81,-1.54,.05,frost);
    m.box(x+.32*side,2.02,-1.424,.063,4.05,.09,ink);
    for(let i=0;i<3;i++)m.box(x+.32*side,.34+1.35*i,-1.49,.12,.049,.102,frost);
    const pole=side*(gap-.27);
    m.cyl(pole,.32,.98,.105,.105,.64,gold,10);
    m.cyl(pole,.53,.98,.107,.107,.132,ink,10);
    m.cyl(pole,.08,.98,.176,.176,.127,ink,10);
  }
  m.box(0,6.42,-1.282,21,5.47,.69,0x305067);
  m.box(0,3.816,-1.46,gap*2+.62,.31,.61,ink);
  m.box(0,3.743,-1.782,gap*2-.43,.082,.051,0xffffb4);
  for(const side of sides){
    m.box(side*(gap-.07),3.814,-1.785,.41,.171,.064,orange);
    m.box(side*(gap-.07),3.816,-1.833,.27,.083,.017,0xfff7ae);
  }
  // Wall reels, spare tyre stack, cone and drawers frame the opening.
  const left=-gap-1.14;
  for(let i=0;i<3;i++)m.hoop(left,2.44,-1.56-i*.119,.512,.089,i===2?orange:dark,22,H);
  m.box(left,2.96,-1.647,.17,.29,.54,ink);
  m.line([left+.397,2.24,-1.77],[left+.47,1.67,-1.77],.067,orange);
  m.box(left+.47,1.65,-1.78,.16,.21,.16,ink);
  for(let i=0;i<3;i++){
    m.cyl(left,.198+i*.408,-2.096,.63,.63,.395,ink,16);
    for(const s of sides)m.cyl(left,.198+i*.408+.094*s,-2.096,.64,.64,.043,dark,16);
  }
  m.hoop(left,1.197,-2.096,.415,.12,steel);
  const right=gap+1.32;
  shell(m,right,.617,-1.977,1.59,1.2,.985,.055,ink);
  for(let i=0;i<3;i++){
    shell(m,right,.25+i*.363,-2.49,1.46,.325,.081,.024,0xb74432);
    m.box(right,.294+i*.363,-2.56,.68,.044,.08,white);
  }
  shell(m,right,1.255,-1.97,1.64,.155,1.039,.057,orange);
  m.box(right+.15,1.387,-2.038,.53,.108,.52,orange);
  m.cyl(right+.15,1.774,-2.038,.22,.043,.72,orange);
  m.cyl(right+.15,1.8,-2.038,.137,.098,.144,white);
  m.box(right,2.99,-1.45,1.47,.705,.1,ink);
  stamp(m,'0'+(room+1),right-.387,3.196,-1.516,.11,gold);
}
function shutter(m,narrow){
  const gap=narrow?2.02:2.89;
  for(let j=0;j<10;j++){
    const y=.226+j*.38;
    if(j===7){
      const step=2*gap/4;
      for(let i=0;i<4;i++){
        const x=(i-1.5)*step;
        for(const s of sides){
          m.box(x+s*step*.405,y,-1.237,step*.191,.373,.134,0xbcd0ce);
          m.box(x,y+s*.155,-1.24,step,.071,.132,frost);
        }
        for(let a=0;a<3;a++)m.box(x+(a-1)*.153,y,-1.283,.025,.239,.019,steel);
      }
    }else{
      m.box(0,y,-1.24,gap*2,.376,.15,j===0?steel:0xbad0d3);
      m.box(0,y+.109,-1.314,gap*2,.059,.042,j===0?ink:0xdef1e5);
      for(const s of sides)m.box(s*(gap-.27),y,-1.344,.116,.189,.053,steel);
    }
  }
  m.box(0,.073,-1.281,gap*2,.106,.18,ink);
  shell(m,0,1.578,-1.349,1.274,.948,.116,.069,ink);
  shell(m,0,1.578,-1.422,1.146,.824,.046,.051,gold);
  for(let j=0;j<2;j++)arrow(m,0,1.632+j*.202,-1.453,.242,1,ink);
  for(const s of sides)m.box(s*.388,1.338,-1.554,.107,.119,.242,ink);
  m.box(0,1.338,-1.652,.86,.127,.106,dark);
}
function closeControl(m){
  m.box(0,.511,.077,.051,1.128,.058,ink);
  shell(m,0,0,0,.483,.577,.185,.049,ink);
  shell(m,0,0,-.089,.399,.487,.072,.037,orange);
  arrow(m,0,.024,-.145,.157,-1,white);
}
function yard(m,room){
  const desert=room===4;
  m.box(0,-.217,6,50,.414,15,desert?0xdd944f:0x82c160);
  m.box(0,-.096,3.68,36,.187,4.38,0x778692);
  m.box(0,-.091,.117,6.39,.198,3.317,0xced7cb);
  for(let i=-5;i<=5;i++){
    m.box(i*2.88,.011,5.27,1.961,.012,.11,0xffea98);
    m.box(i*2.88,.128,5.82,2.846,.267,.33,0xe2dbb8);
    for(const side of sides)m.box(side*3.32,.067,i*.64,.266,.135,.618,0xcde0d2);
  }
  // Painted loading pad and simplified corner markings.
  m.box(0,.024,-.237,5.364,.036,1.73,0x4d6b79);
  m.box(0,.048,-.237,5.116,.02,1.611,0x315461);
  for(const sx of sides)for(const sz of sides){
    m.box(sx*2.181,.061,-.237+sz*.742,.694,.014,.075,gold);
    m.box(sx*2.488,.061,-.237+sz*.49,.085,.014,.558,gold);
  }
  for(let j=-8;j<=8;j++)m.box(j*.286,.066,-1.196,.142,.013,.178,gold,0,.35);
  // Vary the surroundings over the expansion route.
  for(let i=-10;i<=10;i++){
    const x=i*1.31,z=9.48+(i%3)*.78;
    if(desert){
      const height=1.76+sin(i*11.3)*1.196;
      m.cyl(x,height/2,z,1.91,.69,height,0xde7751,7);
      m.cyl(x,height-.061,z,.78,.71,.137,0xffbb77,7);
    }else{
      const height=(room===0?1.42:2.52)+1.39*sin(i*9.92);
      m.box(x,height/2,z,1.287,height,1.42,[0x6a9fba,0x799fba,0x92b9cd][(i+12)%3]);
      for(let j=0;j<height-.23;j+=.37)m.box(x,.177+j,z-.721,1.078,.162,.026,0xc6ebe1);
    }
  }
  for(let i=-7;i<=7;i++){
    if(desert){
      const x=i*1.42;
      m.cyl(x,.607,6.45,.115,.124,1.19,teal,6);
      m.cyl(x+.271,.81,6.45,.081,.07,.471,teal,6);
      m.cyl(x+.115,.623,6.45,.081,.079,.347,teal,6,0,0,H);
    }else{
      m.cyl(i*1.37,.59,6.716,.105,.081,1.2,0x765140,6);
      m.ball(i*1.37,1.033+cos(i*1.77)*.386,6.716,.95,.931,.79,
        [0x72c76e,0xa3d555,0x42a883][(i+9)%3],7,4);
    }
  }
  for(const side of sides){
    const x=side*4.13;
    m.cyl(x,1.801,4.973,.076,.076,3.6,steel,9);
    m.box(x-side*.379,3.57,4.973,.817,.111,.107,ink);
    m.box(x-side*.701,3.495,4.973,.41,.137,.283,white);
    for(let i=0;i<5;i++)m.ball(x+side*.35, .68, .59*i-.33,.599,.77,.625,desert?0xca8651:0x8ec456,6,4);
  }
  m.box(0,4.4,13.226,37,13,.24,0x92dbff);
  for(let j=0;j<4;j++)m.ball(.2+j*1.24,3.74+sin(j)*.543,11.9,1.98,.59,.63,0xfff8d9,9,4);
}
// Cargo is on the right, cab on the left. The full truck enters along the road.
function truck(m){
  shell(m,0,.428,0,4.397,.218,1.666,.106,ink);
  shell(m,.774,1.402,0,2.93,1.807,1.824,.127,white);
  shell(m,.774,.798,-.918,2.886,.415,.032,.025,teal);
  m.box(.762,.621,-.945,2.861,.096,.035,0x19515c);
  m.box(.787,2.183,-.922,2.661,.089,.034,orange);
  for(let i=0;i<3;i++){
    m.box(.376+i*.188,1.537,-.931,.096,.561,.024,i===2?orange:gold,0,0,-.37);
  }
  // An isometric parcel emblem on both the truck and package labels.
  emblem(m,1.274,1.533,-.948,.444);
  for(let i=0;i<3;i++)m.box(-.214,1.496+i*.117,-.943,.619-i*.094,.058,.028,teal);
  for(const s of sides){
    m.box(.783+1.382*s,1.484,-.932,.058,1.334,.026,frost);
    m.box(.783+1.382*s,.789,-.96,.081,.143,.035,gold);
  }
  m.box(2.163,.437,-.881,.25,.256,.142,dark);
  m.box(2.129,.571,-.971,.134,.174,.049,orange);
  // Orange cab with a raked windshield, steering column and side mirror.
  shell(m,-1.493,.871,0,1.467,.721,1.703,.116,orange);
  shell(m,-1.4,1.534,0,1.26,.848,1.66,.092,0xe84f26);
  shell(m,-1.449,1.586,-.827,1.102,.664,.07,.08,ink);
  shell(m,-1.448,1.596,-.867,1.004,.55,.044,.064,glass);
  m.box(-1.222,1.601,-.898,.168,.543,.015,0x4997ae,0,0,-.403);
  m.box(-1.066,1.601,-.898,.041,.543,.015,0x88c8c6,0,0,-.403);
  m.box(-2.072,1.541,0,.232,.788,1.641,orange,0,0,-.23);
  m.box(-2.183,1.566,0,.061,.691,1.466,ink,0,0,-.23);
  m.box(-2.224,1.576,0,.035,.587,1.327,glass,0,0,-.23);
  m.box(-2.243,1.571,0,.044,.597,.066,steel,0,0,-.23);
  m.box(-1.996,1.251,-.947,.051,.17,.263,ink);
  shell(m,-1.996,1.418,-1.067,.156,.259,.136,.026,dark);
  shell(m,-1.462,2.027,0,1.478,.201,1.817,.073,white);
  m.box(-1.012,1.08,-.86,.24,.06,.044,ink);
  m.box(-1.49,.95,-.859,1.412,.074,.042,white);
  m.box(-1.346,.588,-.906,1.771,.082,.247,ink);
  shell(m,-2.246,.576,0,.209,.207,1.753,.068,steel);
  m.box(-2.234,.829,0,.092,.332,.711,dark);
  for(let i=0;i<3;i++)m.box(-2.283,.72+.098*i,0,.038,.044,.59,steel);
  for(const s of sides){
    m.box(-2.245,.899,s*.573,.111,.217,.283,0xfffa9e);
    m.box(-2.31,1.041,s*.573,.043,.062,.258,gold);
  }
  m.box(-2.359,.567,0,.02,.137,.423,white);
  m.box(-1.507,2.156,0,.303,.07,.501,ink);
  m.cyl(-1.507,2.246,0,.119,.105,.144,gold,10);
}
function emblem(m,x,y,z,s){
  const p=(u,v)=>[x+u*s,y+v*s,z];
  m.face([p(-1,.45),p(0,1),p(1,.45),p(0,-.08)],gold);
  m.face([p(-1,.45),p(0,-.08),p(0,-1),p(-1,-.44)],0xe2722e);
  m.face([p(1,.45),p(1,-.44),p(0,-1),p(0,-.08)],orange);
  m.face([[x-.68*s,y+.617*s,z-.008],[x-.444*s,y+.756*s,z-.008],
    [x+.552*s,y+.192*s,z-.008],[x+.312*s,y+.074*s,z-.008]],white);
}
function wheel(m){
  m.cyl(0,0,0,.357,.357,.275,dark,20,H);
  for(const s of sides){
    disc(m,0,0,.146*s,.269,ink);
    disc(m,0,0,.167*s,.212,frost);
    disc(m,0,0,.195*s,.094,steel);
    for(let i=0;i<6;i++)m.box(.154*sin(i*PI/3),.154*cos(i*PI/3),.193*s,.049,.054,.022,steel);
  }
}
function parcel(m,p){
  const face=-.553;
  shell(m,0,.503,0,1.433,.965,1.076,.046,box);
  m.box(0,.979,0,1.319,.016,1.009,0x633529);
  m.box(0,.506,face,.209,.951,.033,tape);
  m.box(0,.564,face-.025,.042,.792,.012,edge);
  for(const s of sides){
    m.box(.673*s,.503,face,.049,.87,.017,0xb67041);
    m.box(.651*s,.98,0,.119,.035,1.067,edge);
  }
  m.box(-.323,.579,face-.027,.594,.455,.026,white);
  for(let i=0;i<11;i++)m.box(-.564+i*.043,.479,face-.045,i%3?.026:.012,.142,.013,ink);
  stamp(m,p.slot.toUpperCase(),-.542,.732,face-.048,.026,ink);
  m.box(.378,.652,face-.029,.342,.064,.037,ink);
  for(const s of sides){
    m.box(.381+s*.093,.808,face-.033,.05,.161,.029,ink);
    arrow(m,.381+s*.093,.87,face-.035,.076,1,ink);
  }
  m.box(.381,.383,face-.021,.384,.341,.016,white);
  emblem(m,.381,.392,face-.042,.149);
}
function flap(m,side){
  m.box(0,0,-.264*side,1.418,.051,.529,edge);
  m.box(0,.003,-.266*side,.214,.062,.528,tape);
  m.box(0,.032,-.521*side,1.412,.008,.019,0xb26b38);
}
function content(m,p){
  if(p.slot!=='kit'){
    m.group(0,0,0,.245,.104,p.slot==='ram'?1.38:.028,o=>component(o,p));
    return;
  }
  const liquid=p.type==='liquid',frame=p.type==='frame';
  const tint=liquid?0x39c4e9:frame?gold:orange;
  for(let i=0;i<p.count;i++){
    const x=(i-(p.count-1)/2)*.607;
    shell(m,x,0,0,.558,.997,.429,.036,p.type==='pc'?white:steel);
    m.box(x,.003,-.208,.476,.876,.038,ink);
    if(p.bladePrice)for(let j=0;j<4;j++){
      m.box(x,.155-j*.194,-.233,.354,.022,.028,steel);
      m.box(x,.25-j*.194,-.233,.098,.025,.031,gold);
    }else for(let j=0;j<5;j++){
      m.box(x-.063,.298-j*.145,-.233,.223,.056,.028,steel);
      m.box(x+.123,.298-j*.145,-.232,.051,.048,.031,mint);
    }
    m.box(x,.388,-.24,.453,.056,.042,tint);
    if(liquid)for(const s of sides)m.box(x+s*.209,0,-.24,.031,.731,.041,s<0?tint:orange);
  }
}
function createDelivery({scene,material,model:Model}){
  const root=new B.TransformNode('delivery',scene);
  const canvas=scene.getEngine().getRenderingCanvas();
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  root.setEnabled(false);
  function mesh(parent,name,build){
    const m=new Model();
    build(m);
    return m.make(scene,material,name,parent);
  }
  function vehicle(){
    const base=new B.TransformNode('courier',scene);
    base.parent=root;
    const body=mesh(base,'van',truck);
    const wheels=[];
    mesh(base,'truck-contact',m=>{
      m.box(0,.021,0,4.606,.011,2.082,0x596b78);
      m.box(0,.03,0,4.29,.009,1.893,0x354c61);
    });
    for(const sx of sides)for(const sz of sides){
      const t=mesh(base,'wheel',wheel);
      t.position.set(sx*1.46,.371,sz*.837);
      wheels.push(t);
    }
    base.rotation.y=-.51;
    return {base,body,wheels,roll:0};
  }
  function packageFor(order){
    const p=Rules.parts[order.id];
    const base=new B.TransformNode('shipment',scene);
    base.parent=root;
    const carton=mesh(base,'parcel',m=>parcel(m,p));
    mesh(base,'shadow',m=>{
      m.box(0,.004,0,1.553,.006,1.251,ink);
      m.box(0,.009,0,1.462,.005,1.159,dark);
    });
    const lids=sides.map(sign=>{
      const lid=mesh(carton,'fold',m=>flap(m,sign));
      lid.position.set(0,1.007,.531*sign);
      return lid;
    });
    const part=mesh(carton,'cargo',m=>content(m,p));
    return {base,carton,lids,part,scale:p.count>1?.546:p.slot==='gpu'?.683:p.slot==='psu'?.928:1.13,
      opened:order.open?1:0,enter:0};
  }
  let architecture,door,close,van,last='',lift=0;
  const targets=[],parcels=new Map();
  function show(s,page=0,pageSize=3){
    const aspect=canvas.clientWidth/max(1,canvas.clientHeight);
    const narrow=aspect<.91;
    const key=s.room+'/'+narrow;
    const entering=!root.isEnabled();
    if(entering)lift=s.door?1:0;
    if(key!==last){
      architecture?.dispose();
      door?.dispose();
      close?.dispose();
      last=key;
      architecture=mesh(root,'loading-bay',m=>{garage(m,s.room,narrow);yard(m,s.room)});
      door=mesh(root,'shutter',m=>shutter(m,narrow));
      close=mesh(root,'close-control',closeControl);
    }
    close.position.set(narrow?1.181:min(2.549,2*aspect),2.707,-1.783);
    if(!van)van=vehicle();
    root.setEnabled(true);
    targets.length=0;
    close.setEnabled(s.door);
    targets.push({id:'door',pos:s.door?close.position.asArray():[0,1.578,-1.53],
      w:s.door?.552:1.297,h:s.door?.609:.997,text:s.door?'Закрыть ворота':'Открыть ворота',action:'door'});
    const first=page*pageSize,orders=s.orders.slice(first,first+pageSize);
    const scale=narrow&&orders.length>2?.714:1;
    for(const [order,pack] of parcels){
      if(!orders.includes(order)){
        pack.base.dispose();
        parcels.delete(order);
      }
    }
    if(entering&&!orders.some(o=>parcels.has(o)))van.roll=orders.some(o=>!o.left)?.32:0;
    orders.forEach((order,i)=>{
      if(order.left>0)return;
      let pack=parcels.get(order);
      if(!pack){
        pack=packageFor(order);
        parcels.set(order,pack);
      }
      const x=(i-(orders.length-1)/2)*1.68*scale,idx=first+i;
      pack.base.position.x=x;
      pack.base.position.y=.067;
      pack.base.position.z=-.255;
      pack.base.scaling.setAll(scale);
      if(s.door)targets.push({id:'box'+idx,pos:[x,.067+(order.open?.967:.574)*scale,-.47],w:1.425*scale,
        h:(order.open?1.698:1.151)*scale,text:Rules.parts[order.id].name,action:order.open?'collect':'open',arg:idx});
    });
    update(s,0,0);
  }
  function update(s,time,dt){
    if(!root.isEnabled())return;
    const instant=reduced.matches;
    const delta=instant?2:min(.16,dt);
    lift=clamp(lift+(s.door?1:-1)*delta*2.15);
    door.position.y=3.86*smooth(lift);
    door.setEnabled(lift<1);
    for(const [order,pack] of parcels){
      if(lift>.17)pack.enter=clamp(pack.enter+delta*2.83);
      const q=pack.enter;
      pack.carton.position.y=.544*(1-q)**2+.072*max(0,sin((q-.58)*PI/.42));
      pack.carton.position.z=.55*(1-smooth(q));
      pack.opened=clamp(pack.opened+delta*(order.open?2.97:-2.97));
      const f=pack.opened;
      for(let k=0;k<2;k++)pack.lids[k].rotation.x=(k===0?-3.518:3.255)*smooth(clamp(f*1.17));
      const t=clamp((f-.26)/.74);
      pack.part.setEnabled(t>0);
      if(t>0){
        const pop=1+(t-1)**2*(2.7*t-1);
        pack.part.position.y=.76+.714*pop+(instant?0:.039*sin(time*4.3));
        pack.part.rotation.y=instant?0:.128*sin(time*1.95);
        pack.part.scaling.setAll(pack.scale*pop);
      }
    }
    const coming=s.orders.some(o=>o.left<=1.45);
    if(coming&&s.door)van.roll=clamp(van.roll+delta*.705);
    else if(!coming)van.roll=0;
    van.base.setEnabled(coming&&van.roll>0);
    if(van.roll){
      const q=van.roll,travel=9*(1-q)**2;
      van.base.position.set(.091+travel,0,3.445+.251*travel);
      van.base.rotation.y=-.51+.264*(1-q);
      van.body.position.y=instant?0:.019*sin(q*PI*12)*(1-q)+.007*sin(time*7.4);
      van.body.rotation.z=instant?0:.025*sin(q*PI*7)*sin(q*PI);
      for(const tire of van.wheels)tire.rotation.z=-travel/.357;
    }
  }
  return {show,hide(){root.setEnabled(false)},update,targets};
}
window.createDelivery=createDelivery;
})();
