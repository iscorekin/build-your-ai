// Service bay, millimetres in FleetRack.blend, metres in Babylon.
(() => {
'use strict';
const W=Workshop,B=W.B,V=B.Vector3;
const vertexSource=`
precision highp float;
attribute vec3 position;
attribute vec4 color;
uniform mat4 worldViewProjection,world;
varying vec4 v;
varying vec3 p;
void main(){v=color;p=(world*vec4(position,1.)).xyz;gl_Position=worldViewProjection*vec4(position,1.);}`;
const fragmentSource=`
precision highp float;
varying vec4 v;
varying vec3 p;
uniform float onState,desert,amber;
float dist(vec2 a,vec2 b){return length(max(abs(a)-b,0.));}
void main(){
 vec3 c=v.rgb;
 if(v.a>9.5){
    c=vec3(.849,.647,.469);
    float under=min(dist(p.xz+vec2(.97,-.05),vec2(.72,.51)),dist(p.xz-vec2(1.03,.08),vec2(.68,.52)));
    c*=.52+.47*smoothstep(0.,.41,under);
    c*=1.-.22*smoothstep(1.3,2.15,p.z);
    c+=.024*sin(p.x*3.4+p.z*2.1);
 }else if(v.a>8.5)c=mix(c,vec3(.32,1.,.69),onState);
 else if(v.a>7.5)c*=1.-.17*desert;
 else if(abs(v.a-3.)<.25)c=mix(c,c.b*vec3(1.55,1.31,1.11),desert);
 else if(abs(v.a-1.)<.25)c=mix(vec3(.185,.19,.245),mix(vec3(.25,1.,.905),vec3(1.,.8,.25),amber),onState);
 if(v.a<9.5){
    c*=.98+.058*clamp(p.y,0.,1.8);
    if(p.z>1.42)c*=.86+.076*p.y;
 }
 gl_FragColor=vec4(c*vec3(1.,.97,.974)+vec3(.021,.018,.029),1.);
}`;
const A=-.97,T=1.03;
const clamp=(a,l,h)=>Math.min(h,Math.max(l,a));
function createRack({scene,cam,mesh,attach,hot,animateFit,labels}){
 const library=new Map();
 const mat=new B.ShaderMaterial('service',scene,{vertexSource,fragmentSource},
   {attributes:['position','color'],uniforms:['worldViewProjection','world','onState','desert','amber']});
 mat.backFaceCulling=false;
 let width,height,span,distance,hand,cord;
 function asset(key,x,y,z){
   if(!library.has(key)){
     const {pos,col,idx}=SiliconFleet.decode(W.rackAssets[key]);
     if(key==='blade'||key==='rail')for(let i=1;i<pos.length;i+=3)pos[i]-=1.964;
     const base=new B.Mesh('base-'+key,scene);
     const data=new B.VertexData();
     data.positions=pos;data.colors=col;data.indices=idx;data.applyToMesh(base);
     base.isPickable=false;base.setEnabled(false);library.set(key,base);
   }
   const o=library.get(key).clone(key,null,true);
   o.material=mat;o.setEnabled(true);o.position.set(x,y,z);attach(o);return o;
 }
 function camera(w,h){
   width=w;height=h;
   const center=new V(0,.863,0),offset=new V(-2.86,3.54,-9.83);
   span=Math.max(4.72,4.57*w/h);
   distance=offset.length();
   const half=span*h/w*.5;
   cam.mode=B.FreeCamera.ORTHOGRAPHIC_CAMERA;
   cam.orthoLeft=-span/2;cam.orthoRight=span/2;cam.orthoTop=half;cam.orthoBottom=-half;
   cam.position.copyFrom(center.add(offset));cam.setTarget(center);
   cam.getViewMatrix(true);cam.getProjectionMatrix(true);scene.updateTransformMatrix(true);
 }
 function screen(id,x,y,w,h,text,action,arg){
   hot({id,x,y,width:w,height:h,w:w*span/width,h:h*span/width,text,action,arg,bench:true});
 }
 function spot(id,at,w,h,text,action,arg){
   const pt=V.Project(new V(...at),B.Matrix.IdentityReadOnly,scene.getTransformMatrix(),{x:0,y:0,width,height});
   const unit=width/span;
   screen(id,pt.x,pt.y,Math.max(32,w*unit),Math.max(32,h*unit),text,action,arg);
 }
 function cables(r,held){
   const shadows=[];
   for(let j=0;j<r.wires.length/2;j++){
     const key='plug'+j,c=[0x343347,0x2876ea,0x1cb9bd][j];
     const x=-.503+.490*j;
     let moving=-1;
     const ends=[];
     for(let k=0;k<2;k++){
       const i=j*2+k,connected=r.wires[i];
       const socket=[(k?T:A)+x,k?.428:.293,-.661];
       const loose=[(j-(r.wires.length/4-.5))*1.35+(k?.283:-.283),.078,-1.34];
       const at=connected?socket:loose;
       ends.push([at[0],at[1],at[2]-.165]);
       if(held==='plug'+i||held==='pull'+i){
         moving=k;hand=asset(key,0,0,0);
         if(!connected)spot('port'+i,socket,.41,.33,W.cableNames[i],'wire',i);
       }else{
         asset(key,...at);
         spot((connected?'pull':'plug')+i,[at[0],at[1],at[2]-.08],.372,.323,W.cableNames[i],connected?'pull':'plug',i);
       }
     }
     if(moving!==-1){
       cord={origin:new V(...ends[1-moving]),links:Array.from({length:14},()=>mesh('hose',m=>m.cyl(0,0,0,.032,.032,1,c,8)))};
       continue;
     }
     const both=r.wires[j*2]&&r.wires[j*2+1];
     const [a,b]=ends,z=Math.min(a[2],b[2])-(both ? .49-j*.129 : .286);
     const delta=(b[0]-a[0])*.18;
     const route=[a,[a[0],.087,a[2]-.139],[a[0]+delta,.042,z],
       [b[0]-delta,.042,z],[b[0],.087,b[2]-.139],b];
     mesh('lead',m=>W.curve(m,route,.032,c,10));
     shadows.push(route);
   }
   // Sample the same spline to project a contact strip onto the service floor.
   if(shadows.length)mesh('hose shadows',m=>{
     for(const route of shadows){
       W.curve({line(a,b){
         const x=b[0]-a[0],z=b[2]-a[2],s=.052/(Math.hypot(x,z)||1);
         const edge=(p,k)=>[p[0]+z*k*s+.012,.003,p[2]-x*k*s-.012];
         const tint=Math.round(104*clamp(1-a[1]*2.4,.13,1))<<16;
         m.face([edge(a,-1),edge(a,1),edge(b,1),edge(b,-1)],tint);
       }},route,.032,0,10);
     }
   },labels.shade);
 }
 function show(s,ui,w,h){
   camera(w,h);
   const r=s.rigs[s.selected],count=r.blades??4,liquid=r.type==='liquid',running=r.on&&!s.tripped[r.line];
   const tf=Number(r.parts.gpu?.slice(3));
   hand=cord=null;ui.shelfPages=1;ui.shelf=0;
   mat.setFloat('onState',+running);mat.setFloat('desert',+(tf>=3200));mat.setFloat('amber',+(tf>=6400));
   mesh('floor',m=>{
     m.box(0,-.028,0,22,.05,16,0);
     for(let i=3;i<m.col.length;i+=4)m.col[i]=10;
   },mat);
   asset('studio',0,0,0);asset('case',A,0,0);asset('cart',T,0,0);asset('rackControls',A,0,0);
   if(liquid){
     asset('manifold',A,0,0);asset('rackControlsHose',A,0,0);asset('cartHose',T,0,0);
   }
   for(let i=0;i<4;i++){
     const y=1.964-.452*i;
     asset('rail',A,y,0);
     if(i<count)animateFit(asset('blade',A,y,0),'blade'+i);
   }
   if(count<4){
     if(ui.held==='blade'){
       hand=asset('module',0,0,0);
       spot('bay',[A,1.964-.452*count,-.57],1.42,.39,labels.installBlade,'installBlade');
     }else{
       asset('module',T,1.236,.087);
       spot('blade',[T,1.27,-.03],1.42,.707,labels.takeBlade,'takeBlade');
     }
   }
   if(count)cables(r,ui.held);
   if(ui.held?.startsWith('pull'))screen('mat',w*.5,h*.812,w*.48,h*.12,labels.mat,'mat');
   spot('power',[A+.562,2.27,-.631],.267,.267,running?labels.off:labels.on,'power');
   const size=clamp(h*.067,38,58),tw=clamp(w*.154,116,172);
   screen('terminal',w-tw*.5-15,h-size*.5-14,tw,size,labels.computer,'computer');
 }
 function move(x,y,snap){
   if(!hand)return;
   const near=V.Unproject(new V(x,y,0),width,height,B.Matrix.IdentityReadOnly,cam.getViewMatrix(),cam.getProjectionMatrix());
   const at=near.add(cam.getTarget().subtract(cam.position).normalize().scale(distance*.61));
   hand.position.copyFrom(at);hand.scaling.setAll(snap?.95:1);
   if(!cord)return;
   const {origin,links}=cord;
   at.z-=.153;
   let a=origin;
   for(let i=0;i<links.length;i++){
     const t=(i+1)/links.length,b=V.Lerp(origin,at,t);
     b.y=Math.max(.038,b.y-Math.sin(t*Math.PI)*.316);
     const v=b.subtract(a),l=v.length();
     links[i].position.copyFrom(V.Lerp(a,b,.5));links[i].scaling.set(1,l+.011,1);
     links[i].rotation.set(Math.acos(clamp(v.y/Math.max(l,.001),-1,1)),Math.atan2(v.x,v.z),0);
     a=b;
   }
 }
 return {show,move};
}
SiliconFleet.createRack=createRack;
})();
