// The switchboard and air handler share a housing, not a menu. Meters read
// from Rules; labels and touch targets are projected by the workshop camera.
(() => {
'use strict';
const {B,shell,curve,blades,stamp,ink,orange,gold,mint,blue}=Workshop;
const {PI,sin,cos,min,max,round}=Math,H=PI/2;
const sides=[-1,1],dark=0x0b1929,steel=0x415a72,silver=0xb4cdd0,
  white=0xfff5dc,teal=0x108582,red=0xff4933,lemon=0xffec6c,ice=0x88fafa;
const roomPower=n=>String(round(n/10)/100).replace('.',',');
const watts=n=>n<1000?n+' Вт':roomPower(n)+' кВт';
const price=n=>'$'+n.toLocaleString('ru-RU');
const disc=(m,x,y,z,r,c,d=.034,n=20)=>m.cyl(x,y,z,r,r,d,c,n,H);
function screw(m,x,y,z){
  disc(m,x,y,z,.054,steel,.025,8);
  m.box(x,y,z-.016,.078,.016,.012,dark,0,0,x*y);
}
function indicator(m,x,y,z,c,r=.083){
  disc(m,x,y,z,r*1.34,dark);
  m.ball(x,y,z-.028,r,r,r*.78,c,10,5);
  disc(m,x+r*.27,y+r*.34,z-r*.96,r*.22,white,.014,8);
}
function label(m,txt,x,y,z,size,c){
  stamp(m,txt,x-(txt.length*2-1)*size,y+2*size,z,size,c);
}
// Scale narrow values to watts, large ones to kilowatts. W is a 5x5 glyph.
function reading(m,n,x,y,z,w,step,c){
  const k=n>=1000,str=String(k?round(n/10)/100:n)+(k?' K':' ');
  const l=min(step,w/(str.length*4+5)),left=x-(str.length*2+2)*l;
  stamp(m,str,left,y+2*l,z,l,c);
  const end=left+str.length*4*l;
  for(const s of sides){
    m.box(end+(2+2*s)*l,y+.5*l,z,l,4*l,.009,c);
    m.box(end+(2+s)*l,y-2*l,z,l,l,.009,c);
  }
  m.box(end+2*l,y-l,z,l,l,.009,c);
}
function cabinet(m,cooling){
  // The feeds bend out of sight behind the mounting plate. The clamps
  // remain in frame even on short landscape phones.
  const paint=cooling?0x32899e:0x306478;
  m.box(0,0,1.31,38,26,.31,paint);
  for(let j=-7;j<=7;j++)m.box(0,j*.66,1.144,38,.026,.029,0x204e60);
  for(const s of sides){
    const x=4.77*s;
    m.box(x,0,.97,1.13,12,.11,ink);
    for(let i=0;i<3;i++){
      const u=x+s*(i-1)*.32,c=cooling?[blue,silver,orange][i]:[orange,gold,blue][i];
      const a=1.02-i*.34;
      curve(m,[[3.71*s,a,.52],[u-s*.14,a,.52],[u,a+.22,.52],[u,5,.52]],.119,c,3);
      curve(m,[[3.71*s,-a,.52],[u-s*.14,-a,.52],[u,-a-.22,.52],[u,-5,.52]],.119,c,3);
      for(const t of sides){
        m.cyl(u,t*1.62,.52,.153,.153,.13,steel);
        m.cyl(u,t*1.74,.52,.155,.155,.094,silver);
      }
    }
    for(const t of sides){
      m.box(x,t*2.14,.35,1.22,.18,.094,steel);
      for(const j of sides)screw(m,x+j*.536,t*2.14,.277);
      m.box(4.13*s,t*.68,.457,.32,1.05,.56,steel);
      m.box(4.08*s,t*.68,.117,.253,1.12,.168,silver);
    }
    const pipe=s*5.66;
    m.cyl(pipe,0,.54,.254,.254,13,cooling?teal:steel,12);
    for(const t of sides)m.cyl(pipe,t*.43,.54,.322,.322,.17,silver,12);
    m.hoop(pipe,0,-.047,.468,.068,orange,16,H);
    for(let j=0;j<3;j++)m.box(pipe,0,-.051,.92,.073,.071,orange,0,0,PI*j/3);
    disc(m,pipe,0,.127,.158,steel,.58,10);
    disc(m,pipe,0,-.176,.112,silver,.04,6);
  }
  shell(m,0,.008,.625,8.41,4.57,.738,.27,dark);
  shell(m,0,.027,.247,8.261,4.42,.45,.209,steel);
  shell(m,0,.027,.013,8.094,4.231,.146,.137,silver);
  shell(m,-1.014,0,-.067,5.711,3.857,.129,.094,ink);
  shell(m,2.908,0,-.067,1.949,3.857,.129,.094,ink);
  for(const t of sides){
    for(const x of [-3.966,1.884,3.966])screw(m,x,1.89*t,-.084);
    for(let j=-6;j<=6;j++)m.box(j*.15+t*2.487,t*2.038,-.076,.087,.11,.048,steel,0,0,.37);
    m.box(.29,t*2.038,-.077,1.83,.105,.036,dark);
    for(let j=0;j<8;j++)m.box(-.411+j*.211,t*2.038,-.1,.113,.101,.028,gold,0,0,.49);
  }
}
function scale(m,x,y,z,r){
  for(let i=-6;i<=6;i++){
    const a=i*.218,major=i%2===0,c=i>3?red:i>1?gold:teal;
    const d=r*(major?.232:.147);
    m.box(x+sin(a)*(r-.5*d),y+cos(a)*(r-.5*d),z,
      r*.107,d,.014,c,0,0,-a);
  }
}
// Insulated feeds and slotted mounting strips show through the spare bays.
function wiring(m,count){
  if(count===4)return;
  for(const t of sides){
    m.box(-1.013,t*.715,-.148,5.543,.33,.031,steel);
    for(let j=-12;j<=12;j++)m.box(-1.013+j*.212,t*.715,-.166,.105,.205,.017,ink);
    m.box(-1.013,t*.866,-.179,5.543,.035,.028,silver);
    if(count===3)continue;
    for(let j=0;j<3;j++){
      const x=-1.013+t*(2.591-.143*j);
      curve(m,[[x-t*.36,1.708,-.153],[x,1.165,-.168],[x,.45,-.213],
        [x,-.53,-.21],[x,-1.194,-.196],[x-t*.41,-1.676,-.147]],.054,[blue,gold,orange][j],3);
    }
    for(const a of sides){
      shell(m,-1.013+t*2.077,a*1.704,-.189,.666,.186,.131,.041,steel);
      m.box(-1.013+t*2.077,a*1.703,-.259,.498,.056,.025,dark);
      m.box(-1.013+t*2.448,a*.387,-.259,.518,.108,.083,steel);
      m.box(-1.013+t*2.448,a*.387,-.305,.378,.102,.039,silver);
    }
  }
  if(count===2){
    shell(m,-1.013,0,-.211,.804,.88,.066,.084,dark);
    shell(m,-1.013,0,-.258,.698,.772,.048,.061,gold);
    for(const t of sides)m.face([[-.177,0],[.126,.323],[.025,0]].map(([x,y])=>[-1.013+t*x,t*y,-.288]),ink);
  }
}
function gauge(m,x,y,ratio){
  shell(m,x,y,-.254,1.118,.75,.13,.085,steel);
  shell(m,x,y,-.327,1.01,.649,.057,.063,white);
  const p=y-.202,a=2.614*(min(1,ratio)-.5);
  scale(m,x,p,-.366,.463);
  m.line([x,p,-.389],[x+.376*sin(a),p+.376*cos(a),-.389],.024,ratio>.86?red:ink);
  disc(m,x,p,-.398,.068,ink);
  disc(m,x,p,-.423,.032,silver);
}
function breaker(m,x,i,tripped,selected,ratio){
  const status=tripped?red:selected?mint:ratio>.82?gold:ice;
  shell(m,x,0,-.163,1.307,3.598,.154,.075,selected?teal:steel);
  shell(m,x,.439,-.246,1.233,2.557,.152,.07,0xc2d5d5);
  gauge(m,x,1.23,ratio);
  shell(m,x,.594,-.337,1.072,.359,.081,.035,ink);
  label(m,String(i+1).padStart(2,'0'),x-.115,.593,-.391,.052,white);
  indicator(m,x+.308,.589,-.4,status,.097);
  shell(m,x,-.216,-.352,.986,1.075,.1,.066,steel);
  shell(m,x,-.216,-.406,.694,.921,.067,.053,dark);
  for(const s of sides){
    m.box(x+s*.31,-.226,-.46,.069,.819,.075,silver);
    for(const k of sides)screw(m,x+s*.397,-.216+k*.428,-.426);
  }
  m.box(x,.12,-.448,.118,.067,.034,teal);
  m.box(x,-.56,-.448,.118,.067,.034,orange);
}
function lever(m,c){
  for(const s of sides){
    m.line([s*.198,0,.04],[s*.198,0,-.345],.075,steel,8);
    m.line([s*.198,0,-.039],[s*.198,0,-.237],.078,silver,8);
  }
  m.cyl(0,0,0,.078,.078,.58,silver,10,0,0,H);
  shell(m,0,0,-.389,.927,.342,.251,.07,ink);
  shell(m,0,0,-.458,.871,.287,.223,.053,c);
  for(let j=-3;j<=3;j++)m.box(j*.095,0,-.58,.044,.184,.028,ink);
}
function push(m,x,y,c,power){
  disc(m,x,y,-.18,.529,steel,.13);
  disc(m,x,y,-.258,.474,dark,.112);
  disc(m,x,y,-.363,.407,c,.189);
  disc(m,x,y,-.426,.354,c,.093);
  if(power){
    m.hoop(x,y,-.482,.193,.033,white,20,H);
    m.box(x,y+.178,-.484,.179,.121,.066,c);
    m.box(x,y+.138,-.523,.071,.27,.037,white);
  }else{
    m.box(x,y,-.48,.428,.094,.052,ink);
    m.box(x,y,-.48,.094,.429,.05,ink);
  }
}
function rotor(m,x,y){
  shell(m,x,y,-.19,1.559,1.565,.151,.09,steel);
  disc(m,x,y,-.266,.727,dark,.09,28);
  m.hoop(x,y,-.331,.689,.034,teal,24,H);
  for(const s of sides)for(const t of sides)screw(m,x+s*.66,y+t*.66,-.291);
  for(const s of sides)m.box(x,y,-.453,1.388,.035,.045,steel,0,0,s*.787);
  m.hoop(x,y,-.432,.49,.014,silver,24,H);
  disc(m,x,y,-.481,.158,ink);
  disc(m,x,y,-.508,.117,mint);
}
function shutter(m,x,door){
  shell(m,x,.863,-.203,1.651,1.632,.165,.084,steel);
  shell(m,x,.882,-.293,1.447,1.25,.086,.074,dark);
  m.box(x,.855,-.353,1.244,1.056,.051,0x6dd6ed);
  for(let i=-2;i<=2;i++){
    const h=.426+sin(45*i)*.132;
    m.box(x+i*.241,.348+h/2,-.395,.241,h,.029,0x4286ae);
  }
  for(let j=0;j<(door?1:6);j++){
    const y=1.319-j*.174;
    m.box(x,y,-.433,1.291,.162,.068,silver);
    m.box(x,y+.059,-.465,1.291,.031,.03,white);
  }
  const y=door?1.218:.352;
  m.box(x,y,-.457,1.304,.113,.109,ink);
  for(let j=-3;j<=3;j++)m.box(x+j*.177,y,-.516,.094,.109,.037,gold,0,0,.47);
  for(const s of sides)m.box(x+s*.683,.854,-.438,.09,1.224,.16,ink);
  indicator(m,x,.132,-.323,door?mint:gold,.067);
  shell(m,x,-.61,-.195,1.579,.983,.139,.084,steel);
  shell(m,x,-.61,-.291,1.389,.817,.184,.083,dark);
  shell(m,x,-.61,-.396,1.231,.637,.237,.079,door?orange:teal);
  for(const t of sides)for(const s of sides){
    m.box(x+s*.135,-.614+t*.114,-.529,.369,.081,.035,white,0,0,(door?.596:-.596)*s);
  }
}
function createUtilities({scene,cam,material,model:Model}){
  const root=new B.TransformNode('utilities',scene);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const canvas=scene.getEngine().getRenderingCanvas();
  let targets=[],pages=1,cache='',fans=[],arms=[],tempMesh,needle,tempShown,mode='';
  root.setEnabled(false);
  function mesh(name,build){
    const m=new Model();build(m);
    return m.make(scene,material,name,root);
  }
  function grid(m,s,z,page,prior){
    const start=page*4,count=min(4,s.lines.length-start),step=min(2.397,5.483/count);
    const active=s.rigs[s.selected].line;
    wiring(m,count);
    for(let j=0;j<count;j++){
      const i=start+j,x=-1.013+(j-(count-1)*.5)*step,limit=s.lines[i];
      const tripped=s.tripped[i],selected=i===active;
      const load=tripped?s.rigs.reduce((n,r)=>n+(r.on&&r.line===i?Rules.spec(r).watts:0),0):z.loads[i];
      breaker(m,x,i,tripped,selected,load/limit);
      const angle=tripped?-.84:selected?.84:.29;
      const arm=mesh('breaker',o=>lever(o,tripped?red:selected?mint:blue));
      arm.position.set(x,-.219,-.475);
      arm.rotation.x=prior.find(a=>a.i===i)?.mesh.rotation.x??angle;
      arms.push({mesh:arm,i,angle});
      const name='Линия '+(i+1),label=tripped?'Включить':selected?'Здесь':name;
      const value=limit<10000?load+'/'+limit+' Вт':roomPower(load)+'/'+roomPower(limit)+' кВт';
      targets.push({id:'line'+i,pos:[x,-.19,-.76],w:1.178,h:1.325,action:tripped?'reset':'line',arg:i,
        text:(tripped?'Включить автомат. ':selected?'Выбрана. ':'Выбрать. ')+name+' · '+value,
        caption:label+'\n'+value});
    }
    const x=2.887,service=Rules.services.find(o=>o.id==='line');
    const maxed=s.lines.length>=Rules.rooms[s.room].limit;
    for(const t of sides)shell(m,x,t*.917,-.148,1.733,1.712,.084,.073,0x264459);
    push(m,x,1.129,Rules.reason(s,'connect')?teal:0x1cce85,true);
    targets.push({id:'connect',pos:[x,1.129,-.42],w:1.36,h:1.097,action:'connect',
      text:'Подключить все машины',caption:'Подключить\nвсе'});
    push(m,x,-.699,maxed?silver:gold,false);
    targets.push({id:'electrician',pos:[x,-.699,-.42],w:1.32,h:1.039,action:'service',arg:'line',
      text:service.name+' · '+service.description+' · '+price(service.price),
      caption:maxed?'Все линии\nдобавлены':'+1 линия\n'+price(service.price)});
  }
  function cooling(m,s,z){
    const center=-1.013;
    for(const t of sides){
      const x=center+t*1.84;
      rotor(m,x,.926);
      const fan=mesh('impeller',o=>blades(o,0,0,0,.663,t===1?0x5bcdee:0x47e0ce));
      fan.position.set(x,.926,-.361);fans.push(fan);
    }
    // The upper readout shows temperature; below, current draw and cooling
    // capacity appear alongside an illuminated strip of available headroom.
    shell(m,center,.905,-.209,1.94,1.633,.137,.066,steel);
    shell(m,center,.905,-.293,1.783,1.488,.087,.062,dark);
    scale(m,center,1.032,-.355,.552);
    needle=mesh('temperature needle',o=>{
      o.box(0,.193,0,.051,.421,.032,white);
      disc(o,0,0,-.021,.064,red);
    });
    needle.position.set(center,1.032,-.388);
    const ratio=z.watts/z.cooling;
    for(let j=0;j<12;j++)m.box(center+(j-5.5)*.132,.315,-.356,.101,.094,.032,
      j/12>=ratio?steel:j>=10?red:j>=8?gold:mint);
    for(const [i,n] of [z.watts,z.cooling].entries()){
      const x=center+(i-.5)*.89;
      reading(m,n,x,.549,-.36,.768,.032,i?ice:ratio>1?red:white);
    }
    m.box(center,.55,-.359,.022,.168,.015,silver,0,0,-.28);
    const options=Rules.services.filter(p=>p.cooling&&p.room<=s.room);
    const step=min(2.337,5.445/options.length);
    if(options.length<4)for(const t of sides){
      const x=center+t*2.296;
      for(let j=0;j<2;j++){
        const y=-.726-j*.368;
        curve(m,[[x+t*.225*j,.14,-.159],[x+t*.225*j,y+.16,-.159],
          [x-t*.175,y,-.159],[center,y,-.159]],.071,j?blue:teal,4);
      }
      if(options.length<3){
        m.box(x+t*.115,-.235,-.234,.542,.126,.082,silver);
        for(const j of sides)screw(m,x+t*.115+j*.197,-.235,-.281);
      }
      for(let i=0;i<4;i++)m.box(x-t*.109,-1.364-i*.093,-.145,.842,.052,.04,steel);
    }
    for(let j=0;j<options.length;j++){
      const p=options[j],x=center+(j-(options.length-1)/2)*step;
      const c=[0x29b3e4,0x1eccac,gold,orange][j],w=options.length===1?1.82:1.216;
      shell(m,x,-.925,-.174,w+.078,1.698,.131,.093,steel);
      shell(m,x,-.331,-.284,w-.078,.363,.095,.043,dark);
      reading(m,p.cooling,x,-.33,-.352,w-.199,.044,ice);
      shell(m,x,-.832,-.282,w-.093,.606,.189,.069,dark);
      shell(m,x,-.793,-.391,w-.163,.516,.237,.074,c);
      m.box(x,-.796,-.529,.37,.079,.05,ink);
      m.box(x,-.796,-.529,.082,.372,.05,ink);
      for(const t of sides)for(let i=0;i<3;i++)m.box(x+t*(w*.5-.204),-.797+(i-1)*.092,-.51,.11,.049,.032,steel);
      targets.push({id:p.id,pos:[x,-.738,-.48],w:w+.022,h:.853,action:'service',arg:p.id,
        text:p.name+' · +'+watts(p.cooling)+' · '+price(p.price),caption:p.name+'\n'+price(p.price)});
    }
    shutter(m,2.885,s.door);
    const action=s.door?'Закрыть':'Открыть',flow=watts(Rules.rooms[s.room].vent);
    targets.push({id:'door',pos:[2.885,-.593,-.49],w:1.604,h:1.037,action:'door',
      text:action+' ворота · '+(s.door?'−':'+')+flow,caption:action+' ворота\n'+(s.door?'−':'+')+flow});
  }
  function updateTemp(s){
    const n=round(s.temp);
    needle.rotation.z=1.307-2.614*min(1,max(0,(s.temp-22)/23));
    if(tempShown===n)return;
    tempMesh?.dispose();
    tempShown=n;
    tempMesh=mesh('thermometer',o=>{
      const c=n>=45?red:n>30?lemon:mint;
      label(o,n+' C',-1.013,.816,-.362,.046,c);
      o.hoop(-.916,.897,-.382,.035,.013,c,8,H);
    });
  }
  function show(s,area,page=0){
    const aspect=canvas.clientWidth/max(1,canvas.clientHeight);
    cam.position.set(0,.526,-9.7);
    cam.fov=2*Math.atan(max(5.666,8.982/aspect)/19.4);
    cam.setTarget(new B.Vector3(0,0,0));
    cam.getViewMatrix(true);cam.getProjectionMatrix(true);scene.updateTransformMatrix(true);
    root.setEnabled(true);
    const z=Rules.stats(s);
    pages=area==='grid'?Math.ceil(s.lines.length/4):1;
    page=max(0,min(page,pages-1));
    const key=JSON.stringify([area,page,s.room,s.lines,s.tripped,z.loads,s.rigs[s.selected].line,
      s.door,z.cooling,Rules.reason(s,'connect')]);
    if(cache!==key){
      const prior=arms;
      for(const child of root.getChildMeshes())child.dispose();
      targets=[];fans=[];arms=[];tempShown=needle=tempMesh=null;
      cache=key;mode=area;
      mesh('utility cabinet',m=>{
        cabinet(m,area==='cooling');
        if(area==='grid')grid(m,s,z,page,prior);
        else cooling(m,s,z);
      });
    }
    if(mode==='cooling')updateTemp(s);
  }
  function update(s,clock,dt){
    if(!root.isEnabled())return;
    if(mode==='cooling'){
      updateTemp(s);
      if(!reduced.matches)fans.forEach((f,j)=>f.rotation.z=clock*(j?2.893:-3.127)*min(2.7,1+s.coolers*.11));
    }else for(const a of arms){
      a.mesh.rotation.x+=(a.angle-a.mesh.rotation.x)*(reduced.matches?1:1-Math.exp(-dt*19));
    }
  }
  return {show,hide(){root.setEnabled(false)},update,get targets(){return targets},get pages(){return pages}};
}
window.createUtilities=createUtilities;
})();
