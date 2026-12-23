(() => {
'use strict';
const W=Workshop,{B,Model,ink,blue,mint,gold}=W,V=B.Vector3;
const yaw=.31, tx=.08,tz=.32,ty=.044;
function pc([x,y,z]){return [tx+x*Math.cos(yaw)+z*Math.sin(yaw),ty+y,tz+z*Math.cos(yaw)-x*Math.sin(yaw)]}
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const fullscreenOS=matchMedia('(max-width:960px), (max-height:590px)');
const order=['cpu','cooler','ssd','psu','ram','gpu'];
const slotNames=['Процессор','Кулер','SSD','Блок питания','Память','Видеокарта'];
const cableNames=['Питание ПК','Розетка','Сеть ПК','Роутер','Подача','Отвод'];
const shelfSize=6;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function createView(canvas){
 const engine=new B.Engine(canvas,true,{stencil:false,preserveDrawingBuffer:false,antialias:true});
 const scene=new B.Scene(engine),cam=new B.FreeCamera('desk',new V(0,3,-7),scene);
 cam.minZ=.06;cam.maxZ=160;cam.inputs.clear();scene.activeCamera=cam;
 scene.skipPointerMovePicking=true;scene.skipPointerDownPicking=true;scene.skipPointerUpPicking=true;
 scene.clearColor=new B.Color4(.52,.78,.87,1);
 const mats=W.materials(scene),material=mats.solid;
 const options={scene,cam,material,model:Model};
 const hall=window.createHall(options),dock=window.createDelivery(options),city=window.SiliconDistrict.create(options,window.createCity(options));
 const utilities=window.SiliconPlant.create(options,window.createUtilities(options));
 let area='desk',width,height,back,deskRoom=-1,fans=[],props=[],targets=[],hand,cord,partMeshes=[];
 let pendingDesk=false,dirty=true,distance,handSize,officeRendered=false;
 engine.onContextRestoredObservable.add(()=>{officeRendered=false;pendingDesk=area==='desk'});
 function mesh(name,draw,mat=material){
   const m=new Model();draw(m);
   if(!m.pos.length)return null;
   const obj=m.make(scene,mat,name);props.push(obj);return obj;
 }
 function put(obj,xyz,rx=0,ry=0,rz=0,size=1){
   obj.position.set(...xyz);obj.rotation.set(rx,ry,rz);obj.scaling.setAll(size);return obj;
 }
 function hot(id,pos,w,h,text,action,arg){targets.push({id,pos,w,h,text,action,arg})}
 function spinner(pos,ry,r,c){
   const fan=mesh('rotor',m=>W.blades(m,0,0,0,r,c));
   put(fan,pos,0,ry);fans.push(fan);
 }
 // The same physical cartridge sits on the mat, follows the finger and
 // slides into the next open rail. A pair of handles flanks the GPU vents.
 function blade(m,kit,on){
   const accent=kit.type==='rack'?0xff9645:kit.parts.gpu==='gpu6400'?gold:
     kit.parts.gpu==='gpu3200'?0xc78cff:0x45dbff;
   W.shell(m,0,0,0,1.948,.435,.603,.036,0x68889b);
   W.shell(m,0,.007,-.279,1.982,.468,.153,.03,ink);
   for(let i=0;i<4;i++){
     const x=(i-1.5)*.408;
     m.box(x,.226,.03,.363,.035,.402,0x16817e);
     for(let j=-1;j<2;j++)m.box(x+j*.103,.254,.024,.074,.025,.314,ink);
   }
   for(let i=0;i<12;i++)m.box(-.708+i*.085,.01,-.369,.039,.211,.033,0x67839e);
   for(const side of [-1,1]){
     m.box(side*.884,.009,-.389,.107,.333,.063,accent);
     m.box(side*.884,.009,-.426,.046,.193,.021,ink);
   }
   m.box(-.232,.163,-.369,1.046,.041,.036,accent);
   W.stamp(m,String(kit.units/4)+' GPU',.371,.029,-.373,.021,0xcfe7ef);
   m.box(.56,.142,-.374,.279,.043,.034,on?mint:accent);
   for(let i=0;i<11;i++)m.box(-.5+i*.098,.09,.326,.064,.084,.069,gold);
 }
 const bayY=i=>.612+i*.632;
 function bays(o,r,taking){
   o.box(0,1.565,-.266,2.47,2.498,.176,0x0c192c);
   for(let i=0;i<4;i++){
     const y=bayY(i),active=i===r.blades&&!r.on;
     const edge=active?(taking?mint:gold):0x4e6d82;
     o.box(0,y-.274,-.476,2.058,.047,.416,edge);
     if(i<r.blades)continue;
     for(const sign of [-1,1]){
       o.box(sign*.98,y,-.499,.074,.514,.328,edge);
       o.box(sign*.731,y,-.365,.251,.074,.048,0x354b64);
     }
     if(active){
       o.box(0,y,-.4,.299,.066,.056,edge);
       o.box(0,y,-.4,.066,.299,.056,edge);
     }
   }
 }
 function plug(m,j,c){
   W.shell(m,0,0,0,.245,.215,.381,.033,c);
   m.box(0,0,-.132,.252,.22,.041,j===0?gold:0xa1ecff);
   for(const u of [-.064,.064])m.box(u,0,.238,.032,.047,.139,0xdce1cf);
 }
 function cables(m,s,r,held,shown,z){
   const ends=[pc([-1.33,.546,-.85]),[2.219,1.349,1.004],pc([-1.33,1.858,-.85]),[2.798,.226,-.114],pc([1,.85,-.83]),pc([1,1.9,-.83])];
   const colors=[0x263040,blue,0x10bbaf];
   for(let j=0;j<r.wires.length/2;j++){
     if(!Rules.hasCable(s,r,j))continue;
     const c=colors[j],x=(j-1)*1.31+(r.wires.length===4?.62:0);
     const pos=[];
     let moving=-1;
     for(let k=0;k<2;k++){
       const i=j*2+k,b=r.wires[i],e=ends[i];
       const p=b?e:[x+(k?.349:-.349),.196,z+.12];
       pos.push([p[0],p[1],p[2]-.24]);
       if(held==='plug'+i||held==='pull'+i){
         moving=k;
         hand=mesh('plug',o=>plug(o,j,c));handSize=1.2;
         if(!b)hot('port'+i,e,.55,.51,cableNames[i],'wire',i);
       }else if(shown||b||r.wires[i^1]){
         m.group(...p,0,0,0,o=>plug(o,j,c));
         if(!b)hot('plug'+i,p,.478,.43,cableNames[i],'plug',i);
         else hot('pull'+i,p,.35,.328,cableNames[i],'pull',i);
       }
       if(i>=4)W.shell(m,e[0],e[1],e[2]+.17,.251,.25,.24,.048,0x009d95);
     }
     if(moving!==-1){
       const links=Array.from({length:16},()=>mesh('flex',o=>o.cyl(0,0,0,.047,.047,1,c,8)));
       cord={origin:new V(...pos[1-moving]),links};continue;
     }
     if(shown||r.wires[2*j]||r.wires[2*j+1]){
       const [a,b]=pos,side=j===2?1:-1;
       const both=r.wires[j*2]&&r.wires[j*2+1];
       const middle=both&&j===0?
         [[-1.498,.192,-.66],[-.947,.117,-.785],[-.042,.117,-.77],[.76,.124,-.711],[1.842,.184,-.373],[1.824,.669,.301],[1.971,1.179,.601]]:
        both&&j===1?
         [[-1.704,.397,-.746],[-1.426,.124,-1.017],[-.588,.106,-1.126],[1.711,.106,-1.049],[2.731,.118,-.761],[2.916,.165,-.556]]:
        both?
        [[a[0]+side*.26,.16,a[2]-.21],[(a[0]+b[0])*.5,.116,Math.min(a[2],b[2])-.38],[b[0],.24,b[2]-.2]]:
        [[x-.33,.106,z-.39],[x,.094,z-.503],[x+.33,.11,z-.39]];
       W.curve(m,[a,...middle,b],.049,c);
     }
   }
 }
 const artOptions={
   scene,cam,mesh,attach:obj=>props.push(obj),hot:t=>targets.push(t),
   animated:rotor=>fans.push({rotation:{set z(angle){rotor.rotation.y=angle}}}),
   animateFit:(part,k)=>partMeshes.push({part,k}),
   labels:{shade:mats.shade,fit:'Установить',mat:'Положить на стол',on:'Включить',off:'Выключить',computer:'Компьютер',
     takeBlade:'Перетащи модуль в шасси',installBlade:'Установить модуль'}
 };
 const benchArt=W.createBench?.(artOptions),rackArt=window.SiliconFleet?.createRack?.(artOptions);
 let activeBench;
 function bench(s,ui){
   activeBench=s.legacy?null:['pc','frame'].includes(s.rigs[s.selected].type)?benchArt:rackArt;
   if(activeBench){
     activeBench.show(s,ui,width,height);return true;
   }
   const r=s.rigs[s.selected],on=r.on&&!s.tripped[r.line],full=r.type!=='pc'||order.every(k=>r.parts[k]);
   const {held}=ui,server=['rack','liquid'].includes(r.type);
   const kit=Rules.parts[r.id],manual=!!kit.bladePrice;
   const list=r.type==='pc'?s.tray:[];
   if(deskRoom!==s.room){
     back?.dispose();back=mesh('workshop',m=>{W.workshop(m,s,false);});props.pop();deskRoom=s.room;
   }
   back.setEnabled(true);
   const mon=[-2.946,.014,.375],net=[2.481,.046,.43],outlet=[2.219,1.349,1.154];
   const shade=new Model();
   W.shadow(shade,tx,.037,tz,2.72,1.29);W.shadow(shade,net[0],.038,net[2],1.18,.75);
   W.shadow(shade,mon[0],.036,mon[2],1.42,.73);
   mesh('tools',m=>{
     m.group(...mon,0,-.23,0,o=>W.monitor(o,on,s.training));
     m.group(...outlet,0,0,0,o=>W.socket(o));
     W.curve(m,[[outlet[0],outlet[1],outlet[2]+.09],[outlet[0]+.25,.23,outlet[2]+.34],[outlet[0]+.35,.092,1.54]],.041,ink);
     W.curve(m,[[mon[0]+.62,.197,mon[2]],[mon[0]+.92,.084,.94],[-1.22,.095,1.12],[-.85,.5,.67]],.039,ink);
     m.group(tx,ty,tz,0,yaw,0,o=>{
       W.tower(o,on,server,r.parts,held);
       if(server){
         if(manual)bays(o,r,held==='blade');
         else for(let j=0;j<8;j++){
           const y=.443+j*.3;
           W.shell(o,0,y,-.414,2.428,.271,.454,.024,ink);
           for(let k=0;k<13;k++)o.box(-.994+k*.128,y,-.661,.055,.157,.043,0x415469);
           o.box(.81,y,-.661,.241,.087,.043,on?mint:gold);
         }
         if(r.type==='liquid')for(const j of [-1,1])o.box(j*1.086,1.56,-.687,.09,2.43,.112,j<0?blue:0x13b39a);
       }
     });
     const cableZ=manual||list.length&&s.useTray?-.94:list.length?-2.04:-1.37;
     cables(m,s,r,held,full&&r.blades!==0&&r.wires.includes(false),cableZ);
   });
   if(manual){
     for(let i=0;i<r.blades;i++){
       const part=put(mesh('blade',o=>blade(o,kit,on)),pc([0,bayY(i),-.366]),0,yaw);
       partMeshes.push({part,k:'blade'+i});
     }
     if(r.blades<4){
       if(held==='blade'){
         hot('bay',pc([0,bayY(r.blades),-.693]),1.92,.598,'Установить модуль','installBlade');
         hand=mesh('blade-hand',o=>blade(o,kit,false));handSize=1;
       }else{
         const pos=[0,.307,-1.92];
         W.shadow(shade,0,.038,pos[2],1.97,.676);
         put(mesh('blade-tray',o=>blade(o,kit,false)),pos,0,.04);
         hot('blade',pos,1.975,.512,'Перетащи модуль в шасси','takeBlade');
       }
     }
   }
   if(!server)for(const k of order){
     const id=r.parts[k];
     if(!id||k==='cpu'&&r.parts.cooler||held==='remove-'+k)continue;
     const part=put(mesh(id,o=>W.component(o,Rules.parts[id],on)),pc(W.slots[k]),0,yaw);
     if(r.type==='pc'){
       const [w,h]=({psu:[1.02,.5],ssd:[.62,.495],ram:[.306,.83],gpu:[1.84,.414],cpu:[.65,.65],cooler:[.81,.83]})[k];
       const center=W.slots[k].slice();center[2]-=({psu:.32,cooler:.31,gpu:.19})[k]||.098;
       hot('remove-'+k,pc(center),w,h,Rules.parts[id].name,'remove',k);
     }
     partMeshes.push({part,k});
   }
   put(mesh('router',o=>W.router(o,r.wires[3])),net);
   if(on){
     for(const h of [.951,2.191])spinner(pc([1.57,h,0]),yaw-Math.PI/2,.515,mint);
     if(!server&&r.parts.gpu&&held!=='remove-gpu'){
       for(let i=0;i<W.fanCount(Rules.parts[r.parts.gpu]);i++)spinner(pc([-.702+.453*i,1.2,-.605]),yaw,.19,mint);
     }
     if(!server&&held!=='remove-cooler')spinner(pc([-.27,2.03,-.679]),yaw,.329,Rules.parts[r.parts.cooler]?.air>300?mint:0x6ac4e5);
   }
   hot('terminal',[mon[0],1.29,mon[2]-.51],2.01,1.34,'Компьютер','computer');
   hot('power',pc([.987,2.97,-.788]),.42,.428,on?'Выключить':'Включить','power');
   if(held&&Rules.parts[held]){
      const k=Rules.parts[held].slot;
      if(!r.parts.cooler||k!=='cpu')hot('slot',pc(W.slots[k]),k==='gpu'?1.76:.76,k==='gpu'?.52:.73,'Установить','fit',held);
   }
   ui.shelfPages=Math.max(1,Math.ceil(list.length/shelfSize));
   ui.shelf=Math.min(ui.shelf,ui.shelfPages-1);
   if(s.useTray){
     // Lay out mixed stock directly on the mat, keeping each stack in place.
     const start=ui.shelf*shelfSize;
     list.slice(start,start+shelfSize).forEach((id,i)=>{
       if(!id||held===id)return;
       const p=Rules.parts[id],size=p.slot==='gpu'?.42:p.slot==='psu'?.69:.82;
       const x=(i%2?1:-1)*(.5+Math.floor(i/2))*.91;
       const pos=[x,.317,-1.77];
       W.shadow(shade,pos[0],.038,pos[2],.73,.439);
       put(mesh(id,o=>W.component(o,p)),pos,.56,.08,p.slot==='ram'?Math.PI/2:0,size);
       hot(id,pos,.852,.56,p.name,'take',id);
     });
   }else{
     const loose={cpu:[-.366,.113,-1.256,1.14,-.25,.99],
       cooler:[-1.49,.406,-.938,.34,.18,.95],ssd:[2.441,.152,-.695,1.21,-.19,1.13],
       psu:[.942,.351,-1.166,0,-.21,.94],ram:[-.47,.148,-1.288,1.42,1.71,1.1],
       gpu:[.12,.369,-1.694,1.19,-.095,1.06]};
     if(width/height<1.28){
       loose.cooler=[-1.128,.331,-.814,.43,.21,.81];loose.ssd=[1.117,.14,-1.523,1.29,-.18,.83];
       loose.psu=[.32,.271,-.83,0,-.19,.73];
     }
     for(const id of list){
       if(!id||held===id)continue;
       const p=Rules.parts[id],k=p.slot;
       const [x,y,z,rx,ry,size]=loose[k],pos=[x,y,z];
       const w=({gpu:2,psu:1.14,ram:1})[k]||.77;
       W.shadow(shade,x,.038,z,w*size,.501*size);
       put(mesh(id,o=>W.component(o,p)),pos,rx,ry,0,size);
       hot(id,pos,w*size,.656*size,p.name,'take',id);
     }
   }
   props.push(shade.make(scene,mats.shade,'contact'));
   if(held?.startsWith('remove-')||held?.startsWith('pull'))
     hot('mat',[0,.32,-1.96],3.6,.59,'Положить на стол','mat');
   const carried=held?.startsWith('remove-')?r.parts[held.substring(7)]:held;
   if(carried&&Rules.parts[carried]){
     hand=mesh('hand',o=>W.component(o,Rules.parts[carried]));handSize=1;
   }
 }

 function project(){
   const vp={x:0,y:0,width,height};
   const transform=scene.getTransformMatrix();
   for(const t of targets){
     const pos=new V(...t.pos);
     const pt=V.Project(pos,B.Matrix.IdentityReadOnly,transform,vp);
     const ratio=height/(V.Distance(cam.position,pos)*2*Math.tan(cam.fov/2));
     Object.assign(t,{x:pt.x,y:pt.y,width:ratio*t.w,height:ratio*t.h});
   }
 }
 function camera(){
   const door=area==='delivery';
   distance=door?Math.max(7.26,4.36*height/width):Math.max(6.63,7.54*height/width);
   const h=door?1.25:1.18;
   cam.position.set(0,h+distance*.43,-distance);
   cam.fov=door?.82:.803;
   cam.setTarget(new V(0,h,0));cam.getViewMatrix(true);cam.getProjectionMatrix(true);
   scene.updateTransformMatrix(true);project();
 }
 function office(s){
   // A separate operator's desk. Leave the display surface to the interactive desktop.
   mesh('office',m=>{
     W.workshop(m,s,true);
     W.shell(m,0,.092,0,2.37,.15,1.22,.062,ink);
     W.shell(m,0,.57,.25,.67,1.16,.56,.057,0x96a3ad);
     W.shell(m,0,.111,-1.205,3.81,.167,1.316,.073,0xffefd4);
     for(let j=0;j<5;j++)for(let i=0;i<15;i++){
       if(!j&&i>=4&&i<=8)continue;
       m.box((i-7)*.24+(!j&&i===3?.6:0),.224,-1.68+j*.233,!j&&i===3?1.394:.209,.106,.2,
         i===0&&j===4||i===14&&j===2?0xff702b:i>12||i<2||j===4?0x48627c:0xe6d7ba);
     }
     W.shell(m,2.578,.046,-1.167,1.09,.034,1.48,.055,ink);
     m.ball(2.578,.16,-1.18,.296,.182,.475,0xffedd2,14,8);
     m.box(2.578,.316,-1.03,.067,.051,.146,ink);
     W.curve(m,[[2.578,.17,-.856],[2.6,.089,.46],[1.06,.071,.685],[0,.4,.34]],.037,ink);
   });
   cam.fov=.77;
   cam.position.set(0,2.97,-5.12);
   cam.setTarget(new V(0,1.465,0));
 }
 const stations={
   demoDay:['Демо-день','demoDay'],
   computer:['Рабочий компьютер','computer'],grid:['Электрощит','grid'],cooling:['Охлаждение','cooling'],
   delivery:['Доставка','delivery'],city:['Город','movePanel'],machine:['В мастерскую','desk'],addRig:['Добавить технику','addRig']
 };
 const stationSize={computer:[2.25,1.46],grid:[1.56,1.59],cooling:[1.92,1.29],delivery:[2.95,2.96],city:[2.34,1.77]};
 function positionHall(){
   const pts=hall.stations();
   const size=clamp(height*.083,35,66);
   for(const p of pts){
     const t=targets.find(o=>o.id===p.id);
     if(!t)continue;
     const dim=p.dim||stationSize[t.id],diameter=p.r?2*p.r:size*.77;
     Object.assign(t,{x:p.x,y:p.y,width:dim?Math.max(size,dim[0]*p.px):diameter,
       height:dim?Math.max(size,dim[1]*p.px):diameter});
   }
   // Leave the models visible. Keep their labels in touch-sized rows at either side.
   const compact=height<=520||width<=840;
   // Pin services in stable corners and retain a hit surface on each object.
   if(pts.some(p=>p.dim)){
     const edge=compact?67:clamp(height*.114,84,112);
     const bottom=height-(compact?72:101),top=compact?76:112;
     const narrow=compact&&width/height<2;
     const points={city:[edge,bottom],delivery:[edge,bottom-(compact?43:56)],
       demoDay:[edge,bottom-(compact?43:56)*(targets.some(t=>t.id==='delivery')?2:1)],
       computer:[width-edge,bottom],grid:[width-edge,top],cooling:[width-edge,top+(compact?43:56)]};
     if(narrow){
       points.grid=[width-77,top];
       points.cooling=[width-31,top];
     }
     for(const t of targets)if(points[t.id]){
       t.pinned=true;
       [t.labelX,t.labelY]=points[t.id];
     }
     return;
   }
   const gap=compact?42:clamp(height*.078,48,80),edge=compact?58:clamp(height*.095,74,94);
   for(const side of [-1,1]){
     const group=targets.filter(t=>stationSize[t.id]&&(t.x<width/2?-1:1)===side&&t.x>=0&&t.x<=width);
     if(!group.length)continue;
     group.sort((a,b)=>a.y-b.y);
     const outer=Math.max(...group.map(t=>side*t.x+t.width*.5));
     const x=clamp(side*(outer+edge+height*.032),edge+8,width-edge-8);
     let top=compact?(side<0?110:76):Math.max(126,height*.19);
     for(const [i,t] of group.entries()){
       const bottom=height-(compact?64:83)-gap*(group.length-i-1);
       t.labelX=x;
       t.labelY=clamp(t.y,top,bottom);
       top=t.labelY+gap;
     }
   }
 }
 function build(s,ui){
   cam.mode=B.FreeCamera.PERSPECTIVE_CAMERA;
   const mode=ui.area;
   pendingDesk=mode==='desk';
   const entering=area!==mode;
   area=mode;
   targets=[];fans=[];partMeshes=[];hand=null;cord=null;
   for(const obj of props)obj.dispose();
   props=[];back?.setEnabled(false);if(mode!=='delivery')dock.hide();
   if(mode!=='city')city.hide();
   const util=mode==='grid'||mode==='cooling';
   if(!util)utilities.hide();
   material.setFloat('bench',mode==='desk'||mode==='office'&&s.legacy?1:0);
   // Behind the monitor keep the current room. A full-screen OS is opaque.
   if(mode==='office'&&!s.legacy){
     officeRendered=false;
     if(fullscreenOS.matches)hall.hide();
     else{hall.show(s);hall.pointToMachine(false)}
     return;
   }
   if(mode==='hall'){
     hall.show(s);if(entering)hall.focus(-1);
     for(const {id} of hall.stations()){
       const [text,action]=stations[id];
       targets.push({id,text,action});
     }
     positionHall();return;
   }
   hall.hide();
   if(mode==='office'){office(s);return}
   if(util){
     utilities.show(s,mode,ui.linePage);
     targets=utilities.targets;project();return;
   }
   if(mode==='city'){city.show(s,ui.city);return}
   if(mode==='delivery'){
     dock.show(s,ui.parcels);targets=dock.targets;
   }else if(bench(s,ui))return;
   camera();
 }
 function moveHand(x,y,snap){
   if(area==='desk'&&activeBench)return activeBench.move(x,y,snap);
   if(!hand)return;
   const p=V.Unproject(new V(x,y,.5),width,height,B.Matrix.IdentityReadOnly,cam.getViewMatrix(),cam.getProjectionMatrix());
   const v=p.subtract(cam.position).normalize();
   const at=cam.position.add(v.scale(distance*.495));
   const ratio=handSize*.535*(snap?.93:1);
   hand.position.copyFrom(at);hand.scaling.setAll(ratio);
   hand.rotation.set(.164,snap?yaw:.18,snap?0:-.054);
   if(!cord)return;
   let start=cord.origin;
   for(let i=0;i<cord.links.length;i++){
     const k=(i+1)/cord.links.length,end=V.Lerp(cord.origin,at,k);
     end.y-=Math.sin(k*Math.PI)*Math.min(.6,at.y*.21);
     const dir=end.subtract(start),len=dir.length(),obj=cord.links[i];
     obj.position.copyFrom(V.Lerp(start,end,.5));obj.scaling.set(1,len+.022,1);
     obj.rotation.set(Math.acos(clamp(dir.y/Math.max(.001,len),-1,1)),Math.atan2(dir.x,dir.z),0);
     start=end;
   }
 }
 function resize(){
   width=canvas.clientWidth;height=canvas.clientHeight;
   engine.setHardwareScalingLevel(1/Math.min(devicePixelRatio||1,2,Math.sqrt(2450000/(width*height))));engine.resize();
 }
 function draw(s,t,dt){
   // Fresh submeshes can have no ready draw calls yet. Keep the last
   // complete frame until the whole replacement workbench can be drawn.
   if(pendingDesk){
     pendingDesk=false;
     // Start compilation for every visible mesh in one pass, including
     // child rotors. Inactive rooms and hidden templates must never block.
     for(const m of scene.meshes){
       if(m.isVisible&&m.isEnabled()&&m.subMeshes?.length&&!m.isReady(true))pendingDesk=true;
     }
     if(pendingDesk)return false;
   }
   if(area==='office'&&!s.legacy){
     if(fullscreenOS.matches||officeRendered)return false;
     hall.update(s,t,dt);
     officeRendered=scene.isReady();
   }
   let changed=false;
   if(area==='hall'){
     hall.update(s,t,dt);
     if(dirty){positionHall();dirty=false;changed=true}
   }
   else if(area==='delivery')dock.update(s,t,dt);
   else if(area==='city')city.update(s,t,dt);
   else if(area==='grid'||area==='cooling')utilities.update(s,t,dt);
   if(!reduced.matches){
     for(const f of fans)f.rotation.z=t*8;
     if(snap&&!snap.obj.isDisposed()){
       const now=performance.now();
       snap.at??=now;
       const u=Math.min(1,(now-snap.at)/256);
       snap.obj.scaling.setAll(1+Math.sin(u*Math.PI*2)*.121*(1-u));
       if(u===1)snap=null;
     }
   }
   material.setFloat('time',reduced.matches?0:t);
   material.setVector3('eye',cam.position);scene.render();return changed;
 }
 let snap;
 function clickIn(slot){
   const obj=partMeshes.find(o=>o.k===slot)?.part;
   if(obj)snap={obj};
 }
 resize();
 return {build,draw,resize,hall,city,utilities,moveHand,clickIn,refreshHall(){dirty=true},
   loop:fn=>engine.runRenderLoop(fn),get pendingDesk(){return pendingDesk},get targets(){return targets}};
}
Object.assign(W,{createView,order,slotNames,cableNames,shelfSize});
})();
