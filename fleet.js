// Fleet.blend. Each row owns a single opaque mesh and a soft contact pass.
(() => {
'use strict';
const W=Workshop,B=W.B;
const sizes={pc:[.94,1.42,1.18],frame:[1.08,1.32,1.26],rack:[1.06,2.36,1.36],liquid:[1.06,2.55,1.36]};
function decode([count,blob]){
 const raw=Uint8Array.from(atob(blob),x=>x.charCodeAt(0)),source=new DataView(raw.buffer);
 const pos=new Float32Array(count*3),col=new Float32Array(count*4);
 for(let i=0;i<count;i++){
   for(let j=0;j<3;j++){
     pos[i*3+j]=source.getInt16(i*10+j*2,true)*.00025;
     col[i*4+j]=raw[i*10+6+j]/255;
   }
   col[i*4+3]=raw[i*10+9];
 }
 return {pos,col,idx:new Uint16Array(raw.buffer,count*10)};
}
const library={};
const vertexSource=`
precision highp float;
attribute vec3 position;
attribute vec4 color;
uniform mat4 worldViewProjection;
varying vec4 v;
varying vec3 p;
void main(){v=color;p=position;gl_Position=worldViewProjection*vec4(p,1.);}`;
const fragmentSource=`
precision highp float;
varying vec4 v;
varying vec3 p;
uniform float time;
void main(){
 vec3 c=v.rgb;
 if(v.a>6.5)c*=mix(.78,.60+.36*smoothstep(.18,.34,abs(fract(p.z*21.7)-.5)),1.-smoothstep(.31,.65,fwidth(p.z)*21.7));
 else if(v.a>4.5){
    vec2 a=fract(p.xy*32.)-.5;
    c*=mix(.88,.75+.25*smoothstep(.18,.38,length(a)),1.-smoothstep(.28,.58,fwidth(p.x)*32.));
 }else if(v.a>.5)c*=1.+.083*sin(time*3.6+p.x*63.+p.y*16.);
 gl_FragColor=vec4(c,1.);
}`;
const shadowSource=`
precision highp float;
varying vec4 v;
void main(){
 vec2 a=abs(v.xy)-vec2(.58);
 float d=length(max(a,0.));
 gl_FragColor=vec4(.097,.064,.16,(1.-smoothstep(0.,.42,d))*.40);
}`;
function mount(scene,parent,p){
 const rows=new Map();
 if(!library.pc)for(const [k,v] of Object.entries(W.fleetAssets))library[k]=decode(v);
 const shader=(fragmentSource,blend=false)=>{
   const mat=new B.ShaderMaterial(blend?'feet':'fleet',scene,{vertexSource,fragmentSource},
     {attributes:['position','color'],uniforms:['worldViewProjection','time'],needAlphaBlending:blend});
   mat.backFaceCulling=false;mat.disableDepthWrite=blend;return mat;
 };
 const opaque=shader(fragmentSource),soft=shader(shadowSource,true);
 let first=-1;
 function batch(slots,row){
   const action=[],shadows=new W.Model(),pipes=new W.Model();
   let vertices=0,indices=0;
   for(let n=0;n<slots.length;n++){
     const {x,y,z,w,d,r,tf,on}=slots[n];
     const add=(key,dx=0,dy=0)=>{
       const src=library[key];vertices+=src.pos.length/3;indices+=src.idx.length;
       action.push({src,x:x+dx,y:y+dy,z,tf,on});
     };
     if(r.type==='pc'){
       add('pc');
       for(const k of ['ram','cpu','cooler','ssd','gpu','psu'])if(r.parts[k])add(k);
     }else if(r.type==='frame'){
       add('frame');
       for(let i=0;i<6;i++)add('card',-.15*i);
     }else{
       add('rack');
       for(let i=0;i<4;i++)add(i<(r.blades??4)?'blade':'rail',0,-i*.452);
       if(r.type==='liquid'){
         add('liquid');
         const prev=slots[n-1];
         // The two manifolds end in sealed sleeves on every standalone unit.
         if(prev?.r.type==='liquid'&&x-prev.x<1.84&&Math.abs(z-prev.z)<.001){
           for(const [dz,color] of [[-.29,0xe9742b],[.29,0x2da6b2]]){
             pipes.line([prev.x+.498,prev.y+2.457,z+dz],[x-.498,y+2.457,z+dz],.063,color,8);
           }
         }
       }
     }
     const j=shadows.pos.length/3;
     for(const [a,b] of [[-1,-1],[-1,1],[1,1],[1,-1]]){
       shadows.pos.push(x+w*.625*a,y+.005,z+d*.62*b);
       shadows.col.push(a,b,0,1);shadows.normal.push(0,1,0);
     }
     shadows.idx.push(j,j+1,j+2,j,j+2,j+3);
   }
   const vd=new B.VertexData(),total=vertices+pipes.pos.length/3;
   const pos=vd.positions=new Float32Array(total*3),col=vd.colors=new Float32Array(total*4);
   const idx=vd.indices=new (total>65535?Uint32Array:Uint16Array)(indices+pipes.idx.length);
   let a=0,b=0;
   for(const {src,x,y,z,tf,on} of action){
     for(let i=0,k=0;i<src.pos.length;i+=3,k+=4){
       const j=a*3+i,l=a*4+k;
       pos[j]=x+src.pos[i];pos[j+1]=y+src.pos[i+1];pos[j+2]=z+src.pos[i+2];
       let cr=src.col[k],cg=src.col[k+1],cb=src.col[k+2];
       const mask=src.col[k+3];
       if(mask===1){
         if(!on){cr=.19;cg=.175;cb=.234}
         else{
           cr=tf>=6400?1:.22;cg=tf>=6400?.80:.995;cb=tf>=6400?.21:.895;
           col[l+3]=1;
         }
       }else if(mask===2&&tf>=40){cr*=.36;cg*=.52;cb*=.80}
       else if(mask===3&&tf>=3200){cr=cb*1.47;cg=cb*1.24;cb*=1.04}
       else if(mask===4&&(tf===1||tf>=40)){cg*=.53;cb*=1.63}
       else if(mask===5||mask===7)col[l+3]=mask;
       else if(mask===8&&tf>=3200){cr*=.76;cg*=.77;cb*=.74}
       col[l]=cr;col[l+1]=cg;col[l+2]=cb;
     }
     for(const i of src.idx)idx[b++]=a+i;
     a+=src.pos.length/3;
   }
   pos.set(pipes.pos,a*3);
   for(let i=0;i<pipes.col.length;i++)col[a*4+i]=i%4===3?0:pipes.col[i];
   for(const i of pipes.idx)idx[b++]=a+i;
   const body=new B.Mesh('machines-'+row,scene);
   vd.applyToMesh(body);body.isPickable=false;body.material=opaque;body.parent=parent;
   shadows.make(scene,soft,'floor contact',body);
   body.setEnabled(row>=first);
   return body;
 }
 function show(s){
   const next=new Map();
   const boxes=s.rigs.map((r,i)=>{
     const {x,y,z,row}=p.slots[i],[w,h,d]=sizes[r.type],box={x,y,z,w,h,d};
     const tf=Number(r.parts.gpu?.slice(3))||0,on=r.on&&!s.tripped[r.line];
     if(!next.has(row))next.set(row,[]);
     next.get(row).push({...box,r,tf,on});
     return box;
   });
   for(const [row,entry] of rows)if(!next.has(row)){entry.body.dispose();rows.delete(row)}
   for(const [row,items] of next){
     const key=items.map(({r,tf,on})=>[r.type,r.blades,tf,+on,r.type==='pc'?Object.keys(r.parts).filter(k=>r.parts[k]).join('.'):''].join('/')).join('|');
     const old=rows.get(row);
     if(old?.key===key)continue;
     old?.body.dispose();
     rows.set(row,{key,body:batch(items,row)});
   }
   return boxes;
 }
 function focus(row){
   first=row;
   for(const [i,v] of rows)v.body.setEnabled(i>=row);
 }
 function update(t){opaque.setFloat('time',t)}
 function dispose(){
   for(const {body} of rows.values())body.dispose();
   rows.clear();opaque.dispose();soft.dispose();
 }
 update(0);
 return {show,focus,update,dispose};
}
window.SiliconFleet={mount,decode};
})();
