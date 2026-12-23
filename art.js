// Studio series. One opaque material per batch, with finish codes in the fourth
// vertex channel. Coordinates are in desk units and +Z points away from the player.
(() => {
'use strict';
const W=Workshop,{B,TAU}=W,H=Math.PI/2;
const ink=0x182431,black=0x091322,steel=0x506279,silver=0xa9bdcc,white=0xedece2,
 mint=0x56ffba,gold=0xffc237,orange=0xff5827,blue=0x3085ff;
const finish={lamp:2,wood:3,mat:4,metal:5,wall:6,display:7,vents:8,logo:9,sky:10,poster:11};
function coat(m,id,draw){
 const start=m.col.length;draw();
 for(let i=start+3;i<m.col.length;i+=4)m.col[i]=id;
}
function materials(scene){
 const vertexSource=`
 precision highp float;
 attribute vec3 position,normal;
 attribute vec4 color;
 uniform mat4 worldViewProjection,world;
 varying vec3 n,p,c;
 varying float f;
 void main(){
   n=normalize(mat3(world)*normal); c=color.rgb; f=color.a;
   p=(world*vec4(position,1.)).xyz;
   gl_Position=worldViewProjection*vec4(position,1.);
 }`;
 const fragment=`
 precision highp float;
 varying vec3 n,p,c;
 varying float f;
 uniform vec3 eye;
 uniform float bench,time;
 float box2(vec2 q,vec2 halfSize){
   vec2 d=abs(q)-halfSize;
   return length(max(d,0.))+min(max(d.x,d.y),0.);
 }
 float shade(vec2 q,vec2 r,float softness){
   return 1.-smoothstep(-softness,softness,box2(q,r));
 }
 float hash(vec2 a){
   vec3 b=fract(a.xyx*.1031);
   b+=dot(b,b.yzx+33.33);
   return fract((b.x+b.y)*b.z);
 }
 float noise(vec2 a){
   vec2 i=floor(a),u=fract(a);u=u*u*(3.-2.*u);
   return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),
              mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
 }
 float lines(vec2 a,float w){
   vec2 u=abs(fract(a-.5)-.5);
   return 1.-smoothstep(w,w+.035,min(u.x,u.y));
 }
 void main(){
   vec3 v=normalize(eye-p),N=normalize(n);
   if(dot(N,v)<0.) N=-N;
   vec3 paint=c;
   float metal=1.-step(.4,abs(f-5.));
   float light=1.-step(.4,abs(f-2.));
   float k=p.x+.79*p.z-.94*p.y;
   float warm=smoothstep(.8,1.13,k)*(1.-smoothstep(5.95,6.32,k));
   warm*=.24+.76*smoothstep(.024,.095,abs(fract(k*.535)-.5));
   float ao=1.;
   if(bench>.5){
     if(abs(f-3.)<.4){
       vec2 uv=p.xz;
       float slope=noise(uv*vec2(.63,3.))*.18;
       float grain=noise(vec2(uv.x*1.85,(uv.y+slope)*47.));
       paint*=.913+.105*grain+.067*noise(uv*vec2(.55,7.));
       paint+=.022*sin(76.*(uv.y+slope));
     }else if(abs(f-4.)<.4){
       vec2 st=p.xz*4.;
       float grid=lines(st,.012)*.09+lines(st*.25,.005)*.048;
       paint+=grid*vec3(.5,.85,1.);
       float dist=box2(p.xz-vec2(.0,-.34),vec2(2.50,1.99));
       paint+=vec3(.12,.14,.15)*(1.-smoothstep(.005,.017,abs(dist+.05)));
     }else if(abs(f-6.)<.4){
       paint*=.96+noise(p.xy*7.)*.045;
       float bolts=length(fract(p.xy*4.2)-.5);
       paint*=.61+.39*smoothstep(.048,.086,bolts);
       ao*=.55+.45*smoothstep(0.,1.5,p.y);
     }else if(abs(f-8.)<.4){
       vec2 q=abs(N.x)>.5?p.zy:p.xy;
       vec2 b=q*18.;b.x+=floor(b.y)*.5;
       paint*=.3+.7*smoothstep(.24,.39,length(fract(b)-.5));
     }
     if((abs(f-3.)<.4||abs(f-4.)<.4)&&p.y>-.01&&p.z<2.4){
       vec2 uv=p.xz;
       ao*=1.-.43*shade(uv-vec2(3.47,-.49),vec2(.19),.18);
       ao*=1.-.51*shade(uv-vec2(3.95,1.13),vec2(.31),.24);
       ao*=1.-.48*shade(uv-vec2(-1.77,-1.44),vec2(.135,.26),.125);
       ao*=1.-.68*shade(uv-vec2(-4.59,.24),vec2(.34),.19);
       ao*=1.-.38*shade(mat2(.986,.166,-.166,.986)*(uv-vec2(2.842,-1.513)),vec2(.54,.72),.137);
       float sun=1.-.76*shade(uv-vec2(2.244,.284),vec2(.75,.54),.155);
       sun*=1.-.88*shade(uv-vec2(3.358,.644),vec2(.65,.54),.25);
       sun*=1.-.79*shade(uv-vec2(3.209,-.64),vec2(.31,.29),.123);
       sun*=1.-.91*shade(uv-vec2(-.732,-.414),vec2(2.08,1.362),.25);
       ao*=.73+.27*sun;warm*=sun;
       vec2 d=p.xz-vec2(.08,.32);
       vec2 a=mat2(.952,.305,-.305,.952)*d;
       ao*=1.-.58*shade(a,vec2(1.4,.72),.25);
       ao*=1.-.21*shade(a+vec2(.48,.64),vec2(1.5,1.19),.52);
       ao*=1.-.49*shade(p.xz-vec2(-2.976,.32),vec2(1.,.59),.38);
       ao*=1.-.5*shade(p.xz-vec2(-3.14,-.98),vec2(1.08,.42),.25);
       ao*=1.-.5*shade(p.xz-vec2(2.49,.405),vec2(.66,.44),.19);
       ao*=1.-.42*shade(p.xz-vec2(3.98,.8),vec2(.56,.56),.31);
       ao*=.74+.26*smoothstep(.01,.58,2.23-p.z);
     }
     vec3 local=p-vec3(.08,.044,.32);
     local.xz=mat2(.952,.305,-.305,.952)*local.xz;
     if(abs(local.x)<1.32&&local.y<2.93&&local.z>-.71&&local.z<.31&&local.y>.24){
       float edge=min(1.31-abs(local.x),min(2.94-local.y,local.y-.23));
       ao*=.62+.38*smoothstep(-.08,.28,edge);
       ao*=.68+.32*smoothstep(-.21,.68,-local.z);
       warm*=.06;
     }
   }
   vec3 key=normalize(vec3(.62,.93,-.55));
   vec3 rim=normalize(vec3(.8,.87,.79));
   float diffuse=max(dot(N,key),0.);
   float high=max(0.,dot(N,normalize(key+v)));
   float edge=pow(1.-abs(dot(N,v)),3.);
   vec3 lit=paint*(vec3(.54,.62,.755)+vec3(.507,.457,.34)*diffuse+.105*N.y);
   lit+=vec3(.79,.91,1.)*(.045+.21*metal)*pow(high,34.);
   lit+=vec3(.60,.81,1.)*edge*(.073+.12*metal);
   if(bench>.5){
     lit+=vec3(1.,.86,.56)*(.38*paint+.08)*warm*max(0.,dot(rim,N));
     lit+=vec3(1.,.67,.34)*.24*max(0.,dot(rim,N))*edge;
     lit+=vec3(1.,.59,.25)*(.32*paint+.057)*(1.-smoothstep(.0,2.6,length(p-vec3(-3.97,2.17,-.11))));
     lit*=ao;
     if(p.z>2.64)lit=mix(lit,vec3(.71,.84,.98),.32);
     if(abs(f-6.)<.4)lit*=.78+.22*smoothstep(1.44,4.97,p.y);
     if(abs(f-2.)<.4&&c.g>.6&&c.g<.86&&c.r>.87)paint+=.096*sin(time*4.2);
     lit=lit/(1.+max(lit-.80,0.)*.69);
     
     lit=mix(lit,vec3(.61,.8,.96),.55*smoothstep(3.,11.,p.z));
   }
   if(abs(f-10.)<.4)lit=mix(vec3(1.,.94,.75),paint,smoothstep(-1.,6.,p.y));
   if(abs(f-7.)<.4)lit=paint*(.963+.037*sin(p.y*167.))+vec3(.09,.11,.13)*smoothstep(-2.1,-1.68,p.x+.48*p.y);
   lit=mix(lit,paint*1.04+.026,light);
   lit+=.009*(hash(gl_FragCoord.xy)-.5);
   gl_FragColor=vec4(mix(lit,vec3(.46,.67,.78),.6*smoothstep(35.,80.,length(eye-p))),1.);
 }`;
 function mat(fragmentSource,alpha=false){
   const a=new B.ShaderMaterial('studio',scene,{vertexSource,fragmentSource},
     {attributes:['position','normal','color'],uniforms:['worldViewProjection','world','eye','bench','time'],needAlphaBlending:alpha});
   a.backFaceCulling=false;return a;
 }
 return {solid:mat(fragment),
   shade:mat('precision highp float; varying vec3 c; void main(){gl_FragColor=vec4(.02,.038,.09,c.r*.58);}',true),
   bright:mat('precision highp float; varying vec3 c; void main(){gl_FragColor=vec4(c,.62);}',true)};
}

// Rounded rectangles with a bevel on each side. All faces share a material.
function shell(m,x,y,z,w,h,d,r,color,steps=2){
 const a=w/2,b=h/2;r=Math.min(a*.995,b*.995,r);
 const t=Math.min(d*.36,r*.55);
 const ring=(Z,k)=>{
   const pts=[];
   for(let j=0;j<4;j++)for(let i=0;i<=steps;i++){
     const u=(j+i/steps)*H;
     pts.push([x+(a-r)*(j===0||j===3?1:-1)+(r-k)*Math.cos(u),
               y+(b-r)*(j<2?1:-1)+(r-k)*Math.sin(u),z+Z]);
   }
   return pts;
 };
 const rings=[ring(-d/2,t),ring(-d/2+t,0),ring(d/2-t,0),ring(d/2,t)];
 m.face(rings[0].slice().reverse(),color);m.face(rings[3],color);
 for(let j=1;j<4;j++)for(let i=0;i<rings[0].length;i++){
   const a=rings[j-1],b=rings[j],k=(i+1)%a.length;
   m.face([a[i],a[k],b[k],b[i]],color);
 }
}
function disk(m,x,y,z,r,c,d=.018,n=24){m.cyl(x,y,z,r,r,d,c,n,H)}
function screw(m,x,y,z,r=.033){
 disk(m,x,y,z,r*1.13,black,.012,10);
 disk(m,x,y,z-.009,r*.8,silver,.01,10);
 m.box(x,y,z-.016,r*.97,.31*r,.007,ink,0,0,.78);
}
function shadow(m,x,y,z,w,d){
 for(let i=0;i<10;i++){
   const a=w*.43+.025*i,b=d*.39+.021*i;
   m.face([[x-a,y,z-b],[x-a,y,z+b],[x+a,y,z+b],[x+a,y,z-b]],0x280000);
 }
}
function curve(m,pts,r,color,n=8){
 const P=i=>pts[Math.max(0,Math.min(pts.length-1,i))];
 let prev=pts[0];
 for(let i=0;i<pts.length-1;i++)for(let j=1;j<=n;j++){
   const t=j/n;
   const pt=P(i).map((b,k)=>{
    const a=P(i-1)[k],c=P(i+1)[k],d=P(i+2)[k];
    return b+.5*t*((c-a)+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));
   });
   m.line(prev,pt,r,color,8);prev=pt;
 }
}
const glyphs={
 A:'25755',B:'65656',C:'34443',D:'65556',E:'74647',F:'74644',G:'34553',H:'55755',I:'72227',K:'55655',L:'44447',M:'57755',N:'57775',O:'25552',P:'65644',R:'65655',S:'34216',T:'72222',U:'55557',V:'55552',W:'55575',X:'55255',Y:'55222',Z:'71247','-':'00700','.':'00002','/':'11244',
 0:'75557',1:'26227',2:'61247',3:'71217',4:'55711',5:'74616',6:'34757',7:'71122',8:'75757',9:'75716'
};
function stamp(m,text,x,y,z,l,c){
 [...text].forEach((ch,k)=>[...(glyphs[ch]||'')].forEach((row,j)=>{
   for(let i=0;i<3;i++)if(row & (4>>i))m.box(x+(i+k*4)*l,y-j*l,z,l,l,.006,c);
 }));
}
const cache=new Map();
function model(m,key,scale=1,replace={}){
 if(!cache.has(key)){
   const [colors,count,data]=W.catalog[key],src=Uint8Array.from(atob(data),c=>c.charCodeAt(0));
   const view=new DataView(src.buffer);
   const indices=new Uint16Array(src.buffer,count*10);
   const xyz=new Float32Array(count*3),n=new Float32Array(count*3),palette=new Uint8Array(count);
   for(let i=0;i<count;i++){
     for(let j=0;j<3;j++){
       xyz[i*3+j]=view.getInt16(i*10+j*2,true)/1536;
       n[i*3+j]=view.getInt8(i*10+6+j)/127;
     }
     palette[i]=src[i*10+9];
   }
   cache.set(key,{xyz,n,indices,palette,colors});
 }
 const {xyz,n,indices,palette,colors}=cache.get(key);
 const rgba=colors.map(([c,f])=>{
   const [v,a]=replace[c]||[c,f];
   return [(v>>16)/255,(v>>8&255)/255,(v&255)/255,a];
 });
 const base=m.pos.length/3;
 for(let i=0;i<xyz.length;i++) {m.pos.push(xyz[i]*scale);m.normal.push(n[i])}
 for(const i of palette){
   const a=1-(i>>5)*.065,clr=rgba[i&31];
   m.col.push(clr[0]*a,clr[1]*a,clr[2]*a,clr[3]);
 }
 for(const i of indices)m.idx.push(base+i);
}
const slots={cpu:[-.27,2.03,-.135],cooler:[-.27,2.03,-.32],ram:[.47,2.02,-.16],ssd:[.839,.55,-.29],psu:[-.52,.53,-.36],gpu:[-.04,1.2,-.38]};
function blades(m,x,y,z,r,c){
 m.group(x,y,z,0,0,0,o=>model(o,'rotor',r,{[0xb4c8d2]:[c,2]}));
}
function tower(m,on,server,parts,held){
 model(m,'chassis',1,server?{[0xe8eef0]:[steel,5]}:{});
 const lit=on?mint:parts?.gpu?gold:silver;
 coat(m,2,()=>{
   for(let i=0;i<18;i++){
     const a=.58+i*.285;
     m.line([.987+.115*Math.sin(a),2.97+.115*Math.cos(a),-.819],[.987+.115*Math.sin(a+.285),2.97+.115*Math.cos(a+.285),-.819],.017,lit,6);
   }
   m.box(.987,3.063,-.819,.038,.126,.026,lit);
   if(!server&&!parts.gpu){
     const aim=Rules.parts[held]?.slot==='gpu';
     const color=aim?mint:gold;
     for(const x of [-1.04,.956])for(const y of [1.063,1.337]){
       m.box(x,y,-.354,.11,.033,.046,color);
       m.box(x+(x<0?-.04:.04),y+(y<1.2?.032:-.032),-.354,.03,.088,.046,color);
     }
     if(aim)m.box(-.04,1.2,-.322,1.756,.095,.041,mint);
   }
 });
 if(!on)for(const h of [.951,2.191])m.group(1.57,h,0,0,-H,0,o=>blades(o,0,0,0,.515,silver));
}
function fanCount(p){return p.tf<4?1:p.tf<12?2:3}
function component(m,p,on=false){
 const k=p.slot;
 if(k==='gpu'){
   const n=fanCount(p),color=p.tf>=40?0x21bfb0:n===3?0x396cee:n===2?0xff9b16:0xfa5131;
   model(m,'vector'+n,1,{[0xfa5131]:[color,1],[0xffd08a]:[on?mint:white,on?2:1]});
   if(!on)for(let j=0;j<n;j++)blades(m,-.662+j*.453,0,-.225,.19,white);
   const label=p.tf+' TF',size=n===3?.299/(4*label.length-1):.024;
   coat(m,2,()=>stamp(m,label,(n===3?.708:.631)-(label.length*2-1)*size,2*size,-.221,size,white));
 }else if(k==='cable'){
   const c=p.id==='lanCable'?blue:ink;
   m.hoop(0,0,0,.279,.045,c,24,H);
   shell(m,.26,.07,0,.181,.269,.182,.019,c);
 }else if(slots[k]){
   model(m,k,1,k==='ram'&&on?{[0xe8eef0]:[mint,2]}:{});
   if(k==='cooler'&&!on)blades(m,0,.0,-.359,.329,white);
   if(k==='psu')stamp(m,p.psu+'W',.111,.045,-.361,.022,white);
   if(k==='ssd')stamp(m,'SSD',-.067,.043,-.108,.022,ink);
   if(k==='cpu')stamp(m,'K'+p.tier,-.128,.088,-.134,.04,ink);
 }
}
function socket(m){model(m,'socket')}
function router(m,on){
 model(m,'router');
 coat(m,2,()=>{for(let i=0;i<5;i++)disk(m,-.439+i*.112,.176,-.529,.023,i<2||on?mint:steel,.018,8)});
}
function monitor(m,on,training){
 model(m,'monitor');
 coat(m,7,()=>{
   m.box(0,1.342,-.53,2.466,1.39,.005,on?0x0b2637:0x393980);
   if(!on){
     const colors=[0x494894,0x6058a1,0x825895,0xae627e,0xe8786b,0xff9c54];
     colors.forEach((c,j)=>m.box(0,1.824-j*.131,-.536,2.466,.132,.004,c));
     disk(m,-.45,1.424,-.543,.307,0xffe7a3,.005,56);
     const ridge=(y,z,points,c)=>{
       const dx=2.464/(points.length-1);
       for(let i=1;i<points.length;i++){
         const x=-1.232+i*dx;
         m.face([[x-dx,.647,z],[x,.647,z],[x,y+points[i],z],[x-dx,y+points[i-1],z]],c);
       }
     };
     ridge(1.23,-.55,[.38,.28,.06,.14,.09,.16,.4,.24,.27,.47],0x8f4b7a);
     ridge(1.128,-.56,[.36,.21,.25,.07,.01,.11,.22,.37,.26,.5],0x463669);
     ridge(.934,-.57,[.36,.08,.16,.07,0,.15,.21,.16,.32,.47],0x15274a);
     ridge(.725,-.58,[.38,.21,.16,.14,.08,.11,.13,.29,.27,.52],0x081a31);
   }else{
     stamp(m,'SILICON',-.984,1.869,-.548,.03,mint);
     for(let j=0;j<6;j++){
       const w=.346+.286*Math.sin(j*1.53);
       m.box(-.982+w*.5,1.56-j*.133,-.547,w,.059,.019,j%2?0x549fca:white);
       m.box(-.905+w+.111,1.56-j*.133,-.547,.222,.059,.019,j%3?mint:gold);
     }
     for(let j=0;j<14;j++){
       const h=.129+Math.pow(Math.sin(.81*j),2)*.28+j*.023;
       m.box(.277+j*.058,.896+h*.5,-.547,.041,h,.019,training?mint:blue);
     }
   }
 });
 coat(m,2,()=>disk(m,1.18,.566,-.506,.022,on?mint:orange));
}
function workshop(m,s,office){
 model(m,'bench');model(m,'wall',1,s.room?{[0x415870]:[0x798e99,6]}:{});
 model(m,'tools');
 const placed=(key,x,y,z,ry=0)=>m.group(x,y,z,0,ry,0,o=>model(o,key));
 placed('lamp',-4.58,0,.243);placed('plant',3.98,0,1.16);
 placed('mug',3.48,0,-.478,-.29);
 if(!office){
   placed('keyboard',-3.115,.046,-1.075,-.21);
   placed('mouse',-1.76,.036,-1.398);
   m.group(2.883,.093,-1.489,0,.167,0,o=>{
     o.box(0,0,0,1.031,.117,1.354,0xf6dbad);
     o.box(0,.072,0,1.073,.031,1.371,0x214969);
     o.box(.353,.091,0,.042,.012,1.387,orange);
     for(let j=0;j<11;j++)o.hoop(-.497,.035,-.575+j*.112,.084,.014,ink,8,H);
     o.line([-.327,.126,-.334],[.137,.126,.391],.032,gold,6);
   });
 }
 coat(m,10,()=>m.box(0,3.4,14.1,40,26,.36,0x6ec6ec));
 for(let j=0;j<17;j++){
   const x=2+j*1.02,h=2.17+1.44*Math.cos(j*2.42),z=8+1.62*Math.sin(j*1.32);
   m.box(x,h-4,z,1.43,8,1.57,j%3?0x6b95ab:0xceb196);
   m.box(x,h,z,1.52,.114,1.616,white);
   m.box(x-.099,h+.16,z,.502,.228,.47,steel);
   for(let i=0;i<4;i++)for(let k=0;k<4;k++)m.box(x-.503+i*.313,h-.313-k*.489,z-.794,.206,.261,.032,(i+j+k)%5?0x346379:0xffdb8b);
 }
 m.box(0,-3.39,0,39,.12,40,0x192935);
}
Object.assign(W,{model,shell,curve,shadow,blades,materials,workshop,monitor,router,socket,tower,slots,component,stamp,ink,blue,orange,gold,mint,fanCount});
})();
