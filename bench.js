// Reviewed Bench and Frame meshes. Coordinates follow Babylon X,Y(up),Z.
// All scene positions are expressed in Blender millimetres, then scaled 1:100.
(() => {
'use strict';
const W=Workshop,{B}=W,V=B.Vector3,P=Math.PI/2;
const point=a=>new V(...a.map(v=>v*.01));
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const palette={gpu1:[1,.27,.19],gpu4:[1,.6,.05],gpu8:[.25,.64,1],gpu12:[.12,.83,.61]};
const vertexSource=`
precision highp float;
attribute vec3 position;
attribute vec4 color;
uniform mat4 worldViewProjection,world;
varying vec4 ink;
varying vec3 q,pos;
void main(){q=position;pos=(world*vec4(position,1.)).xyz;ink=color;gl_Position=worldViewProjection*vec4(position,1.);}`;
const fragmentSource=`
precision highp float;
varying vec4 ink;
varying vec3 q,pos;
uniform vec3 paint;
uniform float running,frame,seated,guidance;
float hash(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711056,.00583715))));}
float dist(vec2 p,vec2 extent){vec2 d=abs(p)-extent;return length(max(d,0.))+min(max(d.x,d.y),0.);}
void main(){
 vec3 c=ink.rgb;
 if(ink.a>8.5){
   vec2 v=q.xz;
   float f=frame;
   vec2 d=mix(vec2(1.2,-.95),vec2(0.,-.85),f);
   vec2 h=mix(vec2(4.02,2.935),vec2(4.695,3.185),f);
   float mat=dist(v-d,h);
   c=vec3(.94,.666,.412);
   c+=.015*sin(v.y*53.+.6*sin(v.x*4.))+.01*sin(v.y*116.+v.x*1.6);
   c*=.81+.19*smoothstep(-.02,.09,mat);
   if(mat<0.){
     vec2 grid=abs(fract((v-d)*4.+.5)-.5);
     float line=1.-smoothstep(.014,.041,min(grid.x,grid.y));
     c=vec3(.478,.419,.593)+line*vec3(.134,.111,.126);
   }
   float shadow=dist(v-vec2(.09,-.065),mix(vec2(1.99,1.605),vec2(3.405,1.46),f));
   c*=.55+.45*smoothstep(-.12,.26,shadow);
   c*=.982+.018*sin(v.x+v.y);
 }else if(ink.a>3.5)c=vec3(1.,.73,.11);
 else if(ink.a>2.5)c=mix(c,vec3(.4,1.,.7),running);
 else if(ink.a>1.5&&paint.x>=0.)c=paint*c.r;
 else c=vec3(.99,.957,.966)*c+vec3(.03,.014,.031);
 if(guidance>.5&&pos.y<.33&&ink.a<1.5){
   float g=max(0.,dist(pos.xz+vec2(.66,.65),vec2(.723,.071)));
   c+=vec3(.42,.22,.02)*exp(-g*29.);
 }
 if(frame<.5&&seated>.5){
   float drop=dist(pos.xz+vec2(.78,.85),vec2(1.14,.23));
   float shade=(1.-smoothstep(.015,.24,drop))*(1.-smoothstep(.34,.65,pos.y));
   c*=1.-shade*.39;
   // Seat the cooler in the board and darken only the rear of its opening.
   float rear=dist(pos.xz+vec2(.80,-.34),vec2(.46,.46));
   c*=1.-.185*(1.-smoothstep(.0,.15,rear))*(1.-smoothstep(.26,.56,pos.y));
 }
 gl_FragColor=vec4(c+.016*(hash(gl_FragCoord.xy)-.5),1.);
}`;
function createBench({scene,cam,mesh,attach,hot,animated,animateFit,labels}){
 const data=W.benchAssets,templates=new Map(),materials=new Map();
 let handheld,dragCord,width,height,span,distance,frame,active;
 function material(key=''){
   if(!materials.has(key)){
     const mat=new B.ShaderMaterial('bench',scene,{vertexSource,fragmentSource},{
       attributes:['position','color'],uniforms:['worldViewProjection','world','paint','running','frame','seated','guidance']});
     mat.backFaceCulling=false;
     mat.setVector3('paint',new V(...(palette[key]||[-1,0,0])));
     materials.set(key,mat);
   }
   return materials.get(key);
 }
 // Cache immutable vertex and index buffers across shelf changes and drags.
 function asset(key,at=data[key][0],scale=1,parent=null,finish=''){
   if(!templates.has(key)){
     const [,count,blob]=data[key],raw=Uint8Array.from(atob(blob),x=>x.charCodeAt(0));
     const src=new DataView(raw.buffer),vd=new B.VertexData(),positions=new Float32Array(3*count),colors=new Float32Array(4*count);
     for(let i=0;i<count;i++){
       for(let j=0;j<3;j++){
         positions[i*3+j]=src.getInt16(i*10+j*2,true)*.0005;
         colors[i*4+j]=raw[i*10+6+j]/255;
       }
       colors[i*4+3]=raw[i*10+9]===1?4:raw[i*10+9];
     }
     vd.positions=positions;vd.colors=colors;vd.indices=new Uint16Array(raw.buffer,count*10);
     const template=new B.Mesh('base-'+key,scene);
     vd.applyToMesh(template);template.isPickable=false;template.setEnabled(false);
     templates.set(key,template);
   }
   const obj=templates.get(key).clone(key,parent,true);
   obj.setEnabled(true);obj.material=material(finish);obj.position.copyFrom(point(at));obj.scaling.setAll(scale);
   if(!parent)attach(obj);
   return obj;
 }
 function camera(w,h,connecting){
   width=w;height=h;
   const target=point(frame?[129,104,-38]:connecting?[115,38,-26]:[132,36,6]);
   const offset=point(frame?[-443,747,-1152]:[-101,1150,-539]);
   const yspan=frame?7.36:connecting?5.98:5.07;
   const xspan=frame?12.19:8.47;
   span=Math.max(yspan*width/height,xspan);
   const half=span*height/width*.5;
   distance=offset.length();
   cam.mode=B.FreeCamera.ORTHOGRAPHIC_CAMERA;
   cam.orthoLeft=-span/2;cam.orthoRight=span/2;cam.orthoTop=half;cam.orthoBottom=-half;
   cam.position.copyFrom(target.add(offset));cam.setTarget(target);
   cam.getViewMatrix(true);cam.getProjectionMatrix(true);scene.updateTransformMatrix(true);
 }
 function screen(id,x,y,w,h,label,action,arg){
   const target={id,x,y,width:w,height:h,w:w*span/width,h:h*span/width,text:label,action,arg,bench:true};
   hot(target);return target;
 }
 function spot(id,at,w,h,label,action,arg){
   const pt=V.Project(point(at),B.Matrix.IdentityReadOnly,scene.getTransformMatrix(),{x:0,y:0,width,height});
   return screen(id,pt.x,pt.y,w*.01*width/span,h*.01*width/span,label,action,arg);
 }
 function shadow(x,z,w,d){
   mesh('contact',m=>W.shadow(m,x*.01,.002,z*.01,w*.01,d*.01),labels.shade);
 }
 function hardware(key,id,at,scale=1,rx=0,ry=0,running=active){
   const name=key==='gpu'?'gpu1':key;
   const body=asset(name,at,scale,null,key==='gpu'?id:'');
   body.rotation.set(rx,ry,0);
   if(key==='cooler'||key==='gpu'){
     const rotor=key==='gpu'?asset('gpuRotor',[31,27,58],1,body):asset('coolerRotor',[0,44,0],1,body);
     if(running)animated(rotor);
   }
   return body;
 }
 function applyBoard(r,held){
   const installed=k=>r.parts[k]&&held!=='remove-'+k;
   const poses={cpu:[-80,34,34,62,56],cooler:[-80,84,34,98,91],ram:[7,51,33,47,110],
     gpu:[-80,88,-82,203,67],psu:[137,130,76,87,122],ssd:[138,80,-73,70,92]};
   asset('chassis');asset('board');asset('slot');
   if(!installed('gpu')||Rules.parts[held]?.slot==='gpu')asset('guide');
   if(installed('gpu'))asset('gpuLock');
   if(installed('psu')){
     asset('powerLeads');
     if(installed('ssd'))asset('driveLeads');
   }
   for(const k of W.order){
     const [x,y,z,w,h]=poses[k];
     if(installed(k)){
       const g=k==='gpu',part=hardware(k,r.parts[k],g?[-70,26.5,-65]:undefined,1,g?-P:0);
       animateFit(part,k);
       if(k!=='cpu'||!installed('cooler'))spot('remove-'+k,[x,y,z],w,h,Rules.parts[r.parts[k]].name,'remove',k);
     }
     if(Rules.parts[held]?.slot===k&&(k!=='cpu'||!installed('cooler'))){
       const gpu=k==='gpu',at=gpu&&!installed(k)?[-70,30,-65]:[x,y,z];
       const dest=spot('slot',at,gpu?147:Math.max(76,w),gpu?43:Math.max(72,h),labels.fit,'fit',held);
       // starterDrop measures the forgiving motherboard zone from this width.
       if(gpu)dest.w=1.46;
     }
   }
 }
 function frameBoard(){
   asset('frame0');asset('frame1');asset('powerButton');
   for(let i=0;i<6;i++)hardware('gpu','gpu110',[(i-2.5)*105+18,162,1],1,-P,P);
   asset('board',[8,36,1],.86).rotation.y=-P;
   asset('ssd',[112,45,0],.8);
   hardware('cpu','cpu',[-21,43,2],.86,0,-P);
   hardware('cooler','cooler',[-21,51,2],.86,0,-P);
   hardware('ram','ram64',[-21,40,60],.86,0,-P);
 }
 function shelf(ui,list,connecting){
   const n=W.shelfSize;
   ui.shelfPages=Math.max(1,Math.ceil(list.length/n));ui.shelf=Math.min(ui.shelf,ui.shelfPages-1);
   if(!list.length)return;
   const multiple=list.length>1,top=ui.shelf*n;
   const slots={gpu:[216,116,52,-14,0,51],ram:[40,130,42,0,0,0],cooler:[94,94,74,0,-16,0],cpu:[55,55,17,0,0,0],ssd:[70,100,14,0,0,0],psu:[88,139,128,0,0,0]};
   list.slice(top,top+n).forEach((id,i)=>{
     if(!id||id===ui.held)return;
     const p=Rules.parts[id],k=p.slot,[w,d,h,dx,dy,dz]=slots[k];
     const scale=connecting?Math.min(1,(multiple?86:159)/w,72/d):multiple?Math.min(1,96/w,77/d):k==='gpu'?1:1.11;
     const center=connecting?(multiple?[245+i%3*102,-105-Math.floor(i/3)*97]:[342,-141]):multiple?[278+i%2*126,102-Math.floor(i/2)*103]:[354,-19];
     const at=[center[0]-dx*scale,(1-dy)*scale,center[1]-dz*scale];
     if(!connecting&&!multiple&&k==='gpu')at.splice(0,3,...data.gpu1[0]);
     const obj=hardware(k,id,at,scale,0,0,false);
     if(!multiple&&k==='gpu')obj.rotation.y=-.016;
     if(k==='gpu'&&p.tf>1){
       const label=String(p.tf)+' TF';
       const text=mesh('rating',m=>W.stamp(m,label,-.02*label.length*2,0,0,.023,0xffebca),material());
       text.parent=obj;text.position.set(-.721,.376,.737);text.rotation.x=P;
     }
     shadow(center[0],center[1],w*scale*1.08,d*scale*1.13);
     spot(id,[center[0],(h/2-dy)*scale,center[1]],Math.max(w*scale,78),Math.max(d*scale,66),p.name,'take',id);
   });
 }
 function cables(s,r,held,connecting){
   const ends=frame?[[-211,91,-124],[567,49,145],[211,91,-124],[529,22,-89]]:
     [[-126,71,-163],[281,39,101],[100,74,-163],[429,22,101]];
   const loose=frame?[[-232,22,-260],[584,22,1],[155,19,-244],[526,18,-216]]:
     [[-90,17,-271],[259,18,-16],[91,15,-259],[428,15,-16]];
   const scale=frame?1:.73;
   const show=connecting||frame;
   if(show){
     for(const i of [1,3]){
       const [x,y,z]=ends[i];
       // Reuse the socket and Wi-Fi router from Atelier.blend.
       const size=frame?1:.81;
       const dock=mesh('dock',m=>W.model(m,i===1?'socket':'router'),material());
       if(i===1){
         dock.scaling.set(1.92*size,1.71*size,.89*size);
         dock.position.set(x*.01,y*.01,z*.01+.115*size);
       }else{
         dock.scaling.set(size,size*1.49,size);
         dock.position.set(x*.01-.317*size,.005,z*.01+.573*size);
       }
       shadow(x-(i===1?0:24),z+42,121,99);
     }
   }
   for(let j=0;j<2;j++){
     const key=j?'plugRJ45':'plugAC',socket=j?'networkIn':'powerIn';
     asset(socket,ends[j*2],scale);
     if(show)asset(socket,ends[j*2+1],scale);
     if(!Rules.hasCable(s,r,j))continue;
     const pos=[],color=j?0x2879ef:0x343447;
     let moving=-1;
     for(let k=0;k<2;k++){
       const i=j*2+k,b=r.wires[i],e=ends[i];
       const p=b?[e[0],e[1],e[2]-(j?33:28)*scale]:loose[i];
       const lift=held==='plug'+i||held==='pull'+i;
       pos.push([p[0],p[1],p[2]-36*scale]);
       if(lift){
         moving=k;
         handheld={obj:asset(key),scale};
         if(!b)spot('port'+i,e,84,68,W.cableNames[i],'wire',i);
       }else if(k===0||show){
         asset(key,p,scale);
         spot((b?'pull':'plug')+i,p,68,58,W.cableNames[i],b?'pull':'plug',i);
       }
     }
     if(moving!==-1){
       dragCord={origin:point(pos[1-moving]),links:Array.from({length:14},()=>mesh('flex',m=>m.cyl(0,0,0,.047,.047,1,color,8),material()))};
     }else{
       const [a,b]=pos;
       let route;
       if(!show)route=[a,[a[0]-14,15,a[2]-44],[a[0]-87,8,-377],[a[0]-367,7,-540]];
       else{
         const z=Math.min(a[2]-52,j?-331:-311);
         const edge=frame?(j?539:652):j?516:214;
         route=[a,[a[0],13,z],[a[0]+76,11,z-32],[edge,10,z-18],[edge,9,b[2]-76],b];
       }
       mesh('lead',m=>W.curve(m,route.map(v=>v.map(a=>a*.01)),j?.049:.062,color,12),material());
     }
   }
 }
 function show(s,ui,w,h){
   const r=s.rigs[s.selected],held=ui.held;
   active=r.on&&!s.tripped[r.line];
   frame=r.type==='frame';handheld=dragCord=null;
   const list=frame?[]:s.tray,full=frame||W.order.every(k=>r.parts[k]);
   const connecting=full&&r.wires.includes(false);
   camera(w,h,connecting);
   mesh('cutting mat',m=>{
     m.box(0,-.027,0,30,.04,30,0);
     for(let i=3;i<m.col.length;i+=4)m.col[i]=9;
   },material());
   if(frame)frameBoard();else{
     applyBoard(r,held);
     if(!connecting&&list.length<=1)asset('tools');
   }
   shelf(ui,list,connecting);
   if(full||r.wires.some(Boolean))cables(s,r,held,connecting);
   const power=spot('power',frame?[299,91,-169]:[184,149,126],47,47,active?labels.off:labels.on,'power');
   power.width=power.height=clamp(power.width,37,60);
   if(held?.startsWith('remove-')||held?.startsWith('pull'))
     screen('mat',w/2,h*.835,w*.49,h*.12,labels.mat,'mat');
   const item=held?.startsWith('remove-')?r.parts[held.slice(7)]:held;
   if(Rules.parts[item]){
     const k=Rules.parts[item].slot;
     handheld={obj:hardware(k,item,[0,0,0],1,0,0,false),slot:k,scale:k==='gpu'?1:1.14};
   }
   const size=clamp(h*.067,38,58),tw=clamp(w*.154,116,172);
   screen('terminal',w-tw*.5-15-(ui.shelfPages>1?147:0),h-size*.5-14,tw,size,labels.computer,'computer');
   const seated=!!r.parts.gpu&&held!=='remove-gpu';
   for(const mat of materials.values()){
     mat.setFloat('seated',+seated);
     mat.setFloat('guidance',+(!frame&&!seated));
     mat.setFloat('frame',+frame);
     mat.setFloat('running',+active);
   }
 }
 function move(x,y,snap){
   if(!handheld)return;
   const {obj,slot,scale}=handheld;
   const near=V.Unproject(new V(x,y,0),width,height,B.Matrix.IdentityReadOnly,cam.getViewMatrix(),cam.getProjectionMatrix());
   const at=near.add(cam.getTarget().subtract(cam.position).normalize().scale(distance*.55));
   obj.position.copyFrom(at);
   obj.scaling.setAll(scale*(snap?.95:1));
   obj.rotation.set(snap&&slot==='gpu'?-P:0,-.016,0);
   if(slot==='gpu'&&!snap)obj.position.z-=.51;
   if(!dragCord)return;
   const {origin,links}=dragCord;
   let a=origin;
   for(let i=0;i<links.length;i++){
     const t=(i+1)/links.length,b=V.Lerp(origin,at,t);
     b.y-=Math.sin(t*Math.PI)*.43;
     const v=b.subtract(a),l=v.length();
     links[i].position.copyFrom(V.Lerp(a,b,.5));links[i].scaling.set(1,l+.012,1);
     links[i].rotation.set(Math.acos(clamp(v.y/Math.max(l,.001),-1,1)),Math.atan2(v.x,v.z),0);
     a=b;
   }
 }
 return {show,move};
}
W.createBench=createBench;
})();
