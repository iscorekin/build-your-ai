// Little Harbor. Coordinates and traffic lane come from District.blend.
// Room selection is independent of the construction phase and the active lease.
(() => {
'use strict';
const {B,districtData:data}=Workshop,V=B.Vector3;
const {min,max,round,sin,cos,abs}=Math;
const clamp=(n,a,b)=>min(b,max(a,n)),bound=i=>clamp(round(i),0,4);
const angle=.559,up=cos(angle),depth=sin(angle),sites=data.sites;
const stages=['Survey','Planning','Foundation','Steel','Shell','Power','Fiber','Servers'];
// Leave bumper clearance at the roundabout planter and the atrium.
const travel=data.road.slice(9,-15),distances=[0];
for(let i=1;i<travel.length;i++){
 const [x,z]=travel[i],a=travel[i-1];
 distances.push(distances[i-1]+Math.hypot(x-a[0],z-a[1]));
}
// Slow semicircles at both turning points keep cars on their side of the road.
const miles=distances[distances.length-1],radius=.253,turn=Math.PI*radius;
const circuit=2*(miles+turn);
function paint(scene){
 const at=scene.getEngine().webGLVersion>1?'centroid ':'';
 const mat=new B.ShaderMaterial('Sea breeze',scene,{
  vertexSource:`
   precision highp float;
   uniform mat4 worldViewProjection,world;
   attribute vec3 position,normal;
   attribute vec4 color;
   varying vec3 p;
   ${at}varying vec3 n;
   varying vec4 c;
   void main(){
     n=normalize(mat3(world)*normal);
     p=(world*vec4(position,1.)).xyz;
     c=vec4(color.rgb*(1.-.77*fract(color.w)),floor(color.w));
     gl_Position=worldViewProjection*vec4(position,1.);
   }`,
  fragmentSource:`
   precision highp float;
   uniform sampler2D lightmap;
   uniform float tide,building;
   uniform vec3 carsX,carsZ,choice,footprint;
   varying vec3 p;
   ${at}varying vec3 n;
   varying vec4 c;
   void main(){
     float finish=floor(c.w+.5);
     vec3 normal=normalize(n);
     vec3 lit=c.rgb;
     if(finish==4.||finish==11.){
       vec2 uv=p.xz/25.8+.5;
       vec3 baked=texture2D(lightmap,clamp(uv,.001,.999)).rgb;
       if(finish==11.){
         float wave=sin(16.*p.z+1.21*sin(p.x*3.11+tide)+tide*1.3);
         float glitter=smoothstep(.891,.996,wave)*smoothstep(.77,.998,sin(p.x*4.15-3.43*p.z+tide*.78));
         float fringe=smoothstep(.431,.498,max(abs(uv.x-.5),abs(uv.y-.5)));
         lit=mix(baked,vec3(.083,.523,.719),fringe)+vec3(.184,.176,.15)*glitter+.014*wave;
       }else{
         lit=mix(c.rgb*.88,baked,smoothstep(.05,.54,abs(normal.y)));
         vec3 ax=carsX-p.x,az=carsZ-p.z;
         vec3 cover=1.-smoothstep(.039,.173,ax*ax+az*az);
         lit*=1.-.43*max(max(cover.x,cover.y),cover.z);
         vec2 off=p.xz-choice.xy;
         vec2 q0=abs(mat2(cos(choice.z),-sin(choice.z),sin(choice.z),cos(choice.z))*off)-footprint.xy;
         float edge=length(max(q0,0.))+min(max(q0.x,q0.y),0.);
         lit+=vec3(.218,.116,.019)*(1.-smoothstep(.03,.396,abs(edge)))*(.86+.14*sin(tide*3.81));
         if(building>0.&&p.x>2.3&&p.z>2.7){
           vec2 q=mat2(.986,.166,-.166,.986)*(p.xz-vec2(6.624,5.288));
           vec2 d=abs(q)-vec2(2.725,1.429);
           lit*=1.-.34*(1.-smoothstep(-.12,.49,max(d.x,d.y)))*min(1.,building*.33);
         }
       }
     }else if(finish==7.)lit=mix(c.rgb,vec3(.933,.981,.976),.16)+.081*normal.y;
     else if(finish==2.)lit=1.06*c.rgb+.094;
     else{
       float day=max(0.,dot(normal,normalize(vec3(-.62,.93,-.67))));
       float rim=max(0.,dot(normal,normalize(vec3(.42,.34,.65))));
       float spec=pow(max(0.,dot(normal,normalize(vec3(-.288,.97,-.845)))),19.);
       lit=lit*(vec3(.592,.634,.731)+vec3(.55,.462,.304)*day+vec3(.178,.182,.137)*rim)
             +vec3(.064,.047,.041)+(finish==5.?.122:.043)*spec;
       if(finish==6.)lit*=vec3(1.022,1.085,.898);
       if(finish==3.&&abs(normal.y)<.2){
         vec2 grid=vec2((p.x*.973+p.z*1.042)*2.36,p.y*5.21);
         grid.x+=floor(grid.y)*.5;
         vec2 cell=abs(fract(grid)-.5);
         lit*=1.-.127*smoothstep(.442,.5,max(cell.x,cell.y));
       }
       lit*=.797+.203*smoothstep(-.064,.66,p.y);
       lit=lit/(1.+max(lit-.91,0.)*.926);
     }
     gl_FragColor=vec4(lit,1.);
   }`
 },{attributes:['position','normal','color'],uniforms:['world','worldViewProjection','building','tide','carsX','carsZ','choice','footprint'],samplers:['lightmap']});
 const tex=new B.Texture('data:image/webp;base64,'+data.sun,scene,false,true,B.Texture.TRILINEAR_SAMPLINGMODE);
 tex.wrapU=tex.wrapV=B.Texture.CLAMP_ADDRESSMODE;mat.setTexture('lightmap',tex);mat.backFaceCulling=false;
 return mat;
}
function district({scene,cam,model:Model,material}){
 const root=new B.TransformNode('Little Harbor',scene),canvas=scene.getEngine().getRenderingCanvas();
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const mat=paint(scene),build=SiliconFoundry.batch(data,scene,root,mat);
 build([['map']]);
 const boat=build([['Boat']])[0],flag=build([['Flag']])[0];
 const cars=['Van','Taxi','Commuter'].map(name=>build([[name]])[0]);
 // This badge identifies the selected destination. The flag stays at home.
 const carsX=new V(0,0,0),carsZ=new V(0,0,0);
 const marker=new Model();
 function chevron(w,y,z,c){
   marker.face([[-w,y,z],[w,y,z],[0,y-w*.841,z]],c);
 }
 chevron(.606,.11,.01,0x172c41);
 marker.face([[-.299,.46,.01],[.299,.46,.01],[.299,.06,.01],[-.299,.06,.01]],0x172c41);
 chevron(.391,.029,-.021,0xffdb39);
 marker.face([[-.202,.368,-.021],[.202,.368,-.021],[.202,0,-.021],[-.202,0,-.021]],0xffdb39);
 const pin=marker.make(scene,material,'destination',root);
 let mark=-1,current=0,zoom=false,stage=-1,construction=[],dragged=0,release=0;
 let cx=0,cy=0,span=0,viewportWidth=0,viewportHeight=0,px=1;
 const top=i=>i===4?[.646,3.64,3.64,3.64,3.64,3.64,3.64,2.86][stage]:sites[i][6];
 function aim(dt,immediate=false){
   const w=canvas.clientWidth,h=max(1,canvas.clientHeight);
   const [x,z,y,,width]=sites[current],scale=w/h;
   // Project onto a vertical screen axis. The bottom quarter is reserved for
   // the move card; in overview the garage sits to its left.
   const full=max(h<380?15.46:14.65,24.7/scale),close=max(8.42,(width+4.17)/scale);
   const target=zoom?close:full,tx=zoom?x:0;
   const ty=zoom?z*depth+(y+top(current)*.5)*up-target*.063:h<380?.089:.459;
   if(!immediate&&cam.mode===B.FreeCamera.ORTHOGRAPHIC_CAMERA&&w===viewportWidth&&h===viewportHeight&&cx===tx&&cy===ty&&span===target)return;
   viewportWidth=w;viewportHeight=h;
   const k=immediate||reduced.matches?1:1-Math.exp(-11*dt);
   cx+=(tx-cx)*k;cy+=(ty-cy)*k;span+=(target-span)*k;
   if(abs(span-target)+abs(cx-tx)+abs(cy-ty)<.001){cx=tx;cy=ty;span=target}
   px=h/span;
   const to=new V(cx,cy*up,cy*depth);
   cam.mode=B.FreeCamera.ORTHOGRAPHIC_CAMERA;
   cam.position.set(cx,to.y+48*depth,to.z-48*up);cam.setTarget(to);
   cam.orthoTop=span*.5;cam.orthoBottom=-cam.orthoTop;
   cam.orthoRight=span*scale*.5;cam.orthoLeft=-cam.orthoRight;
   cam.getViewMatrix(true);cam.getProjectionMatrix(true);scene.updateTransformMatrix(true);
 }
 function show(s,index=s.room){
   const entering=!root.isEnabled()||!span;
   const v=s.room===4?7:clamp(s.build||0,0,7);
   if(stage!==v){
     stage=v;mat.setFloat('building',v);
     construction.forEach(m=>m.dispose());
     const parts=v<2?[stages[v]]:stages.slice(2,v+1);
     if(v>0&&v<7)parts.push('Crane');
     construction=build(parts.map(name=>[name]));
   }
   const [x,z,y,a,w,d]=sites[s.room];
   flag.position.set(x-.43*w*cos(a)+.45*d*sin(a),y,z-.45*d*cos(a)-.43*w*sin(a));
   if(entering){zoom=false;dragged=release=0}
   current=bound(index);root.setEnabled(true);aim(0,entering);
   update(s,0,0);
 }
 function focus(index){
   const dest=bound(index);
   zoom=dest!==current||!zoom;
   current=dest;dragged=release=0;
   if(reduced.matches)aim(0,true);
 }
 function drag(dx){
   const threshold=clamp(viewportWidth*.108,45,126);
   release=.22;dragged+=dx;
   if(abs(dragged)>=threshold){
     current=bound(current-Math.sign(dragged));zoom=true;dragged=0;
     if(reduced.matches)aim(0,true);
   }
 }
 function pick(x,y){
   if(!root.isEnabled())return -1;
   let hit=-1,least=Infinity;
   for(const [i,[u,v,h,a,w,d]] of sites.entries()){
     const height=i===4&&!stage?.817:top(i);
     const sx=viewportWidth*.5+(u-cx)*px;
     const sy=viewportHeight*.5-(v*depth+(h+height*.5)*up-cy)*px;
     const dx=abs(sx-x)/max(23,px*(w*cos(a)+d*abs(sin(a)))*.525);
     const dy=abs(sy-y)/max(21,px*(d*depth+height*up)*.546);
     const cost=dx*dx+dy*dy;
     if(dx<=1&&dy<=1&&least>cost){least=cost;hit=i}
   }
   if(hit===-1){zoom=false;if(reduced.matches)aim(0,true)}
   return hit;
 }
 function drive(m,t){
   const loop=t%circuit,along=loop<miles+turn?1:-1;
   const local=along>0?loop:loop-miles-turn;
   const distance=along>0?min(local,miles):max(0,miles-local);
   const a=max(0,local-miles)/radius;
   let i=1;
   while(i<distances.length-1&&distances[i]<distance)i++;
   const [x,z,y]=travel[i-1],next=travel[i],dx=next[0]-x,dz=next[1]-z;
   const L=distances[i]-distances[i-1],k=(distance-distances[i-1])/L;
   const across=radius*along*cos(a)/L,forward=radius*along*sin(a)/L;
   m.position.set(x+(k+forward)*dx+across*dz,y+k*(next[2]-y)+.012,z+(k+forward)*dz-across*dx);
   m.rotation.y=Math.atan2(dx*along,dz*along)-a;
   m.rotation.x=-Math.atan2(along*(next[2]-y),L);
 }
 function update(s,time,dt=.016){
   if(!root.isEnabled())return;
   if(release){release=max(0,release-dt);if(!release)dragged=0}
   const t=reduced.matches?0:time;
   aim(dt);
   const [x,z,y,a,w,d]=sites[current];
   // Leave the construction crane's hoist clear throughout the build.
   const building=current===4&&stage>=1&&stage<7;
   const above=building?2.634:top(current);
   const size=clamp(viewportHeight*.054,22,36)/px;
   // Keep a constant screen-space gap above the roof even in miniature.
   // Orthographic projection lets us pull the badge forward without drift.
   const peak=(y+above)*up+(z+d*.265)*depth;
   const screen=min(peak+size*(.604+.066*sin(t*4)),cy+span*.5-size*.69);
   pin.scaling.setAll(size);pin.rotation.x=angle;
   pin.position.set(x+(building?1.522:0),screen*up+8*depth,screen*depth-8*up);
   if(mark!==current){
     mark=current;mat.setVector3('choice',new V(x,z,a));mat.setVector3('footprint',new V(w*.53,d*.53,y));
   }
   mat.setFloat('tide',t*.57);
   boat.position.y=.026*sin(t*1.4);boat.position.x=.073*sin(t*.772);
   cars.forEach((m,i)=>drive(m,1.241+i*circuit/3+t*1.066));
   carsX.set(cars[0].position.x,cars[1].position.x,cars[2].position.x);
   carsZ.set(cars[0].position.z,cars[1].position.z,cars[2].position.z);
   mat.setVector3('carsX',carsX);mat.setVector3('carsZ',carsZ);
 }
 return {show,focus,pick,drag,update,hide(){root.setEnabled(false)},get index(){return current}};
}
function create(options,classic){
 let modern,active=classic;
 return {
  show(s,index){
   const next=s.legacy||!s.company?classic:(modern||=district(options));
   if(next!==active){active.hide();active=next}
   active.show(s,index);
  },
  hide(){active.hide()},
  focus(index){active.focus(index)},
  pick(x,y){return active.pick(x,y)},
  drag(dx){active.drag(dx)},
  update(s,t,dt){active.update(s,t,dt)},
  get index(){return active.index}
 };
}
window.SiliconDistrict={create};
})();
