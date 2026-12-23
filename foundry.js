// Foundry, the first four-bay workshop. The compiled Blender scene stores one
// mesh per shape, local transforms and contact occlusion per placed instance.
(() => {
'use strict';
const {B,foundryData:data}=Workshop;
const slots=[
 {x:-3.566,y:.91,z:-2.029,w:.423,d:1.014},
 {x:-3.566,y:.91,z:-.976,w:.423,d:1.014},
 {x:-.929,y:.892,z:-.239,w:1.014,d:.423},
 {x:.164,y:.892,z:-.239,w:1.014,d:.423}
];
function plan(){
 return {foundry:true,room:0,desk:true,w:4.18,d:4.18,h:3.05,cols:4,rows:1,slots,scale:1};
}
const points={
 computer:[1.85,1.336,3.53,[1.47,1.28]],
 grid:[-2.037,.618,3.65,[.77,.77]],
 cooling:[-2.994,.716,2.699,[1.234,1.175]],
 delivery:[-3.237,.658,.195,[.9,.97]],
 city:[-5.63,-.285,-3.81,[1.57,1.2]]
};
const rgb=([color,style])=>[(color>>16)/255,(color>>8&255)/255,(color&255)/255,style];
function reader(blob,unit=2048){
 const src=atob(blob),bytes=new Uint8Array(src.length);
 for(let i=0;i<src.length;i++)bytes[i]=src.charCodeAt(i);
 const view=new DataView(bytes.buffer);
 let i=0;
 const short=()=>{i+=2;return view.getUint16(i-2,true)};
 return {
  available:()=>i<src.length,short,
  byte:()=>bytes[i++],
  signed:()=>view.getInt8(i++)/127,
  position:()=>{i+=2;return view.getInt16(i-2,true)/unit},
  scale:()=>{const x=short();return (1+(x&1023)/1024)*2**((x>>10)-15)},
  take:n=>{i+=n;return bytes.subarray(i-n,i)}
 };
}
function geometry(data){
 const palette=data.colors.map(rgb);
 const r=reader(data.meshes),shapes=[];
 while(r.available()){
   const count=r.short(),size=r.short(),num=r.short();
   const vertices=new Float32Array(count*6),indices=new Uint16Array(size),map=new Uint16Array(count);
   for(let i=0;i<vertices.length;){
     for(let j=0;j<3;j++)vertices[i++]=r.position();
     for(let j=0;j<3;j++)vertices[i++]=r.signed();
   }
   for(let i=0;i<size;i++)indices[i]=r.short();
   for(let i=0;i<count;i++)map[i]=num<256?r.byte():r.short();
   shapes.push({count,num,vertices,indices,map});
 }
 const groups={};
 for(const [k,v] of Object.entries(data.assemblies)){
   const list=groups[k]=[],a=reader(v,data.positionScale);
   while(a.available()){
     const shape=shapes[a.short()],color=palette[a.byte()];
     const x=a.position(),y=a.position(),z=a.position();
     const sx=a.scale(),sy=a.scale(),sz=a.scale();
     const m=Array.from({length:9},a.signed),ao=a.take(data.sparseAO?1:shape.num);
     list.push({shape,color,x,y,z,sx,sy,sz,m,ao});
   }
 }
 return groups;
}
function paint(scene,standalone=false){
 // Thin bevels need an in-triangle sample for normals during multisampling.
 const qualifier=scene.getEngine().webGLVersion>1?'centroid ':'';
 const material=new B.ShaderMaterial('Foundry enamel',scene,{
  vertexSource:`
   precision highp float;
   attribute vec3 position,normal;
   attribute vec4 color;
   uniform mat4 world,worldViewProjection;
   varying vec3 p;
   ${qualifier}varying vec4 n;
   varying vec4 c;
   void main(){
     p=${standalone?'position':'(world*vec4(position,1.)).xyz'};
     // Unpack the finish and AO here. If unpacked after interpolation, a
     // subpixel edge can extrapolate a different finish onto a fragment.
     c=vec4(color.rgb,floor(color.w));
     n=vec4(normalize(mat3(world)*normal),fract(color.w));
     gl_Position=worldViewProjection*vec4(position,1.);
   }`,
  fragmentSource:`
   precision highp float;
   uniform sampler2D sunlight;
   uniform float extension;
   varying vec3 p;
   ${qualifier}varying vec4 n;
   varying vec4 c;
   float spot(vec2 a,vec2 r){vec2 d=a/r; return 1.-smoothstep(.15,1.,dot(d,d));}
   void main(){
     float finish=floor(c.w+.5);
     vec3 N=normalize(n.xyz);
     float shade=1.-.82*clamp(n.w,0.,.5);
     vec3 key=normalize(vec3(.38,.87,-.42));
     float diffuse=max(0.,dot(key,N));
     float spec=pow(max(0.,dot(normalize(vec3(.69,.95,-.57)),N)),24.);
     float gloss=finish==5.?.116:.054;
     vec3 lit=(c.rgb*(vec3(.69,.675,.756)+vec3(.49,.435,.332)*diffuse)+vec3(.056,.043,.048)+gloss*spec)*shade;
     if(finish==4.&&${standalone?'false':'true'}){
       vec2 uv=p.xz/27.+.5;
       lit=texture2D(sunlight,clamp(uv,.001,.999)).rgb;
       // Fade to the matching infinite backdrop before the light map ends.
       lit=mix(lit,.54*vec3(.31,.29,.37),smoothstep(10.75,13.45,max(abs(p.x),abs(p.z))));
       if(extension>.5){
         vec2 d=p.xz-vec2(-.46,-.384);
         lit*=1.-.31*spot(d,vec2(1.93,.91));
         vec2 foot=abs(d)-vec2(1.236,.395);
         lit*=1.-.65*spot(foot,vec2(.163,.148));
       }
     }else if(finish==2.)lit=c.rgb*1.1+.065;
     else if(finish==7.){
       float u=p.x< -3.8?p.z+1.72:p.x+1.883;
       float sky=spot(vec2(u,p.y-1.85),vec2(1.7,1.55));
       lit=mix(c.rgb,vec3(.67,.91,.938),.55+.33*sky);
     }
     else if(finish==8.)lit=p.x< -3.8||p.z>3.86?mix(c.rgb,vec3(.92,.98,.918),.24):c.rgb*1.02+.016;
     else{
       float warm=spot(p.xz-vec2(1.375,3.58),vec2(.944,1.11))*(1.-smoothstep(2.,2.8,p.y));
       lit+=vec3(.23,.109,.04)*warm;
       if(p.y>.93&&p.y<1.02){
         lit*=1.-.34*spot(vec2(abs(p.x-1.85)-.18,p.z-3.18),vec2(.163,.183));
       }
       if(finish==6.){
         float sun=smoothstep(.23,3.2,p.y);
         lit+=vec3(.105,.042,.017)*sun;
         lit=mix(lit,vec3(.79,.349,.25),.15);
       }
       if(finish==3.){
         float grain=sin(245.*(p.x< -2.?p.x:p.z)+sin(p.x*32.)*.6+sin(p.z*24.)*.62);
         lit=mix(lit,vec3(1.,.801,.646),.44)+.014*grain;
       }
       lit=lit/(1.+max(lit-.87,0.)*.76);
     }
     gl_FragColor=vec4(lit,1.);
   }`
 },{attributes:['position','normal','color'],uniforms:['world','worldViewProjection','extension'],samplers:['sunlight']});
 if(!standalone){
 const tex=new B.Texture('data:image/webp;base64,'+data.bounce,scene,false,true,B.Texture.TRILINEAR_SAMPLINGMODE);
 tex.wrapU=tex.wrapV=B.Texture.CLAMP_ADDRESSMODE;
 material.setTexture('sunlight',tex);
 }
 material.backFaceCulling=false;
 return material;
}
function batch(data,scene,parent,mat){
 const groups=geometry(data);
 // Rebuild only changing bays. Keep below WebGL 1's 16-bit element limit.
 function build(parts,origin=[0,0,0]){
   const result=[];
   const capacity=Math.min(60000,parts.reduce((n,[name])=>n+groups[name].reduce((a,{shape})=>a+shape.count,0),0));
   const pos=new Float32Array(capacity*3),normal=new Float32Array(pos.length),colors=new Float32Array(capacity*4);
   let indices=[];
   let start=0;
   function finish(){
     if(!start)return;
     const mesh=new B.Mesh('foundry',scene),vd=new B.VertexData();
     vd.positions=pos.slice(0,start*3);vd.normals=normal.slice(0,start*3);
     vd.colors=colors.slice(0,start*4);vd.indices=new Uint16Array(indices);
     vd.applyToMesh(mesh);mesh.material=mat;mesh.parent=parent;mesh.isPickable=false;
     mesh.position.set(...origin);result.push(mesh);
     indices=[];start=0;
   }
   for(const [group,transform,recolor] of parts){
     const [tx,ty,tz,rot,scale]=transform||[0,0,0,0,1],a=Math.cos(rot),b=Math.sin(rot);
     for(const {shape,color,x,y,z,sx,sy,sz,m,ao} of groups[group]){
       const {vertices:v,indices:ii,map,count}=shape;
       if(start+count>capacity)finish();
       const [r,g,h,f]=recolor?recolor(color):color;
       for(let i=0;i<count;i++){
         const k=i*6,j=(start+i)*3,l=(start+i)*4;
         const X=x+m[0]*sx*v[k]+m[3]*sy*v[k+1]+m[6]*sz*v[k+2];
         const Y=y+m[1]*sx*v[k]+m[4]*sy*v[k+1]+m[7]*sz*v[k+2];
         const Z=z+m[2]*sx*v[k]+m[5]*sy*v[k+1]+m[8]*sz*v[k+2];
         pos[j]=(a*X+b*Z)*scale+tx-origin[0];pos[j+1]=Y*scale+ty-origin[1];pos[j+2]=(a*Z-b*X)*scale+tz-origin[2];
         const nx=v[k+3]/sx,ny=v[k+4]/sy,nz=v[k+5]/sz;
         const ax=m[0]*nx+m[3]*ny+m[6]*nz,ay=m[1]*nx+m[4]*ny+m[7]*nz,az=m[2]*nx+m[5]*ny+m[8]*nz;
         normal[j]=a*ax+b*az;normal[j+1]=ay;normal[j+2]=a*az-b*ax;
         colors[l]=r;colors[l+1]=g;colors[l+2]=h;colors[l+3]=f+ao[data.sparseAO?0:map[i]]/64;
       }
       for(const i of ii)indices.push(start+i);
       start+=count;
     }
   }
   finish();return result;
 }
 return build;
}
function station(scene,parent,noCarpet=false){
 const mat=paint(scene,true);
 const assemblies={station:data.assemblies.station};
 if(!noCarpet)assemblies['station-mat']=data.assemblies['station-mat'];
 const build=batch({...data,assemblies},scene,parent,mat);
 const pieces=build(Object.keys(assemblies).map(k=>[k]));
 const engineer=window.SiliconEngineer?.mount(scene,parent);
 return {
   update(t){engineer?.update(t)},
   dispose(){engineer?.dispose();pieces.forEach(m=>m.dispose());mat.dispose()}
 };
}
function mount(scene,parent){
 const mat=paint(scene),build=batch(data,scene,parent,mat);
 const staticScene=build([['room'],['bench'],['fixed'],['station'],['station-mat']]);
 const fanOrigin=[-2.984,.631,2.642];
 const fan=build([['fan']],fanOrigin)[0],axis=new B.Vector3(.437,0,-.9).normalize();
 const engineer=window.SiliconEngineer?.mount(scene,parent);
 let key='',models=[],spin=false,angle=0,prev=0;
 function show(s){
   const stamp=JSON.stringify([s.rigs.map(r=>[r.on,r.parts]),s.tripped,s.bag,s.coolers]);
   if(stamp===key)return;
   key=stamp;
   const parts=[];
   const expanded=s.rigs.length>=3;
   mat.setFloat('extension',expanded?1:0);
   if(expanded)parts.push(['bench',[1.324,-.018,-3.812,Math.PI/2,1]]);
   parts.push(['breaker',null,c=>s.tripped.some(Boolean)?[1,.16,.05,2]:c]);
   if(!s.rigs[0].parts.gpu&&s.bag.some(id=>Rules.parts[id]?.slot==='gpu'))parts.push(['gpu']);
   spin=s.rigs.some(r=>r.on&&!s.tripped[r.line]);
   s.rigs.forEach((r,i)=>{
     const {x,z}=slots[i],second=i>1;
     // The original PC faces +X. On the second table rotate it to face -Z.
     const t=second?[x+2.029,-.018,z-3.566,Math.PI/2,1]:[0,0,z+2.029,0,1];
     parts.push(['pc-case',t]);
     for(const part of ['psu','cooler','ram'])if(r.parts[part])parts.push(['pc-'+part,t]);
     if(!r.parts.gpu){parts.push(['pc-gpu',t]);return}
     const q=second?[x+.529,.285,z-2.625,Math.PI/2+.133,.8]:[x+2.625,.303,z+.529,.133,.8];
     const accent=Rules.parts[r.parts.gpu].tf>=8?[.23,.46,.97,1]:Rules.parts[r.parts.gpu].tf>=4?[1,.61,.108,1]:null;
     parts.push(['gpu',q,c=>c[0]>.84&&c[1]<.36&&accent?accent:c]);
   });
   models.forEach(m=>m.dispose());models=build(parts);
 }
 function update(time){
   engineer?.update?.(time);
   if(spin&&time>0)angle+=Math.min(.048,Math.max(0,time-prev))*4.7;
   prev=time;
   fan.rotationQuaternion=B.Quaternion.RotationAxis(axis,angle);
 }
 function dispose(){
   engineer?.dispose();
   [...staticScene,...models,fan].forEach(m=>m.dispose());mat.dispose(true,true);
 }
 return {show,update,dispose};
}
window.SiliconFoundry={plan,points,mount,batch,station};
})();
