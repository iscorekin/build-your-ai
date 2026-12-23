// Cutaway view. A bay is always the same machine as the one on the workbench.
// Static architecture, rows, and the selection marker are updated independently.
(() => {
'use strict';
const {B}=Workshop, V=B.Vector3;
const {PI,sin,cos,min,max,abs,tan}=Math, Q=PI/2;
const clamp=(x,a,b)=>min(b,max(a,x));
const ink=0x1a2a41, slate=0x344862, steel=0x6586a2, pearl=0xfff6e0;
const amber=0xffb32f, sun=0xffff91, orange=0xf36435, mint=0x54ffcc, sky=0x44ceff;
const teal=0x187e85, aqua=0x56c3bf, copper=0xbb6954;
const lamp=0xedffff, shadow=0x17263a, tile=0xc6d8d5;
const config=[
  // Bays across, rows, span between aisles, floor and wall treatments
  [4,1,4,0xe6c18b,0x549b98],
  [5,2,5,0xd98a65,0x41516c],
  [5,4,5,0x87a8b8,0x9c533f],
  [10,6,5,0x496183,0x203550],
  [12,10,4,0xb9a28a,0xa2503b]
];
function floorplan(room){
  const [cols,rows,group,floor,wall]=config[room], desk=room<2, wet=room>=3;
  const pitch=desk?2.48:2.06, spacing=desk?1.45:1.16;
  const span=cols*spacing+(cols/group-1)*.78;
  const width=span+(desk?5.6:3.4), depth=rows*pitch+(desk?3.93:5.33);
  const height=desk?3.84:4.55;
  const slots=[];
  for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
    const x=(col+.5)*spacing+Math.floor(col/group)*.78-span/2;
    const z=(row+.5)*pitch-rows*pitch/2+(desk?.34:.89);
    slots.push({x,z,row,col,y:desk?.9:.11});
  }
  const scale=min(1,13/width,15/depth);
  return {room,desk,wet,cols,rows,group,floor,wall,pitch,spacing,span,width,depth,height,
    w:width/2,d:depth/2,h:height,slots,scale};
}
function services(p){
  const {w,d,desk,room}=p;
  return {
    computer:[-w+1.49,1.495,-d+1.07],
    grid:[-w+(desk?.79:1.3),2.584,desk?-d+1.91:-d*.55],
    cooling:[-w+(desk?.81:1.33),2.69,desk?d-1.42:d*.51],
    delivery:[w-(room===0?1.92:1.58),1.675,d-(room===0?.47:.695)],
    city:[w-1.55,1.301,-d+1.11]
  };
}

function createHall({scene,cam,material,model:Model}){
  const root=new B.TransformNode('hall',scene);
  const canvas=scene.getEngine().getRenderingCanvas();
  root.setEnabled(false);
  const vertex=behind=>`
    precision highp float;
    attribute vec3 position;
    attribute vec4 color;
    varying vec4 c;
    varying vec3 p;
    uniform mat4 worldViewProjection;
    void main(){
      gl_Position=worldViewProjection*vec4(position,1.);
      ${behind?'gl_Position.z=gl_Position.w*.9998;':''}
      c=color; p=position;
    }`;
  function shader(name,fragment,blend=false){
    const m=new B.ShaderMaterial('hall-'+name,scene,{
      vertexSource:vertex(name==='ground'),fragmentSource:`
        precision highp float;
        varying vec4 c;
        varying vec3 p;
        uniform float time;
        uniform vec2 bounds;
        uniform vec3 tint;
        void main(){${fragment}}`
    },{attributes:['position','color'],uniforms:['worldViewProjection','bounds','time','tint'],needAlphaBlending:blend});
    m.backFaceCulling=false;
    return m;
  }
  const led=shader('diodes',`
    float busy=step(.985,c.a);
    float pulse=sin(7.3*time+13.*p.y+3.*p.z+17.*p.x);
    float flash=smoothstep(-.95,-.82,pulse);
    gl_FragColor=vec4(c.rgb*mix(1.,.26+.74*flash,busy),1.);
  `);
  const contact=shader('contact',`
    vec2 q=abs(c.xy*2.-1.);
    gl_FragColor=vec4(.035,.06,.12,(1.-smoothstep(.38,1.,max(q.x,q.y)))*c.z);
  `,true);
  const ground=shader('ground',`
    vec2 d=abs(p.xz)-bounds;
    float r=length(max(d,0.))+min(max(d.x,d.y),0.);
    float gridSize=1.5;
    vec2 g=abs(fract(p.xz/gridSize)-.5);
    float grid=smoothstep(.491,.497,max(g.x,g.y));
    vec3 color=mix(tint,tint*.54,smoothstep(-3.,16.,r));
    color+=grid*.024*(1.-smoothstep(3.,11.,r));
    color*=.55+.45*smoothstep(-.28,1.2,r);
    gl_FragColor=vec4(color,1.);
  `);
  // Keep the backdrop on the far plane even at a low angle in portrait.
  const g=new Model();
  g.face([[-2048,-.56,-2048],[2048,-.56,-2048],[2048,-.56,2048],[-2048,-.56,2048]],0);
  const backdrop=g.make(scene,ground,'hall-base',root);
  class Layer {
    constructor(name){
      this.name=name;
      this.m=new Model();
      this.l=new Model();
      this.a=new Model();
    }
    lit(x,y,z,w,h,d,c,blink=false){
      const from=this.l.col.length;
      this.l.box(x,y,z,w,h,d,c);
      if(!blink)for(let i=from+3;i<this.l.col.length;i+=4)this.l.col[i]=0;
    }
    shade(x,y,z,w,d,opacity=.5){
      const a=this.a;
      a.face([[x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2]],0);
      a.col.splice(-16,16,0,0,opacity,1,1,0,opacity,1,1,1,opacity,1,0,1,opacity,1);
    }
    bake(){
      const meshes=[];
      for(const [m,mat] of [[this.m,material],[this.l,led],[this.a,contact]]){
        if(m.idx.length)meshes.push(m.make(scene,mat,this.name,root));
      }
      return meshes;
    }
  }
  const remove=meshes=>meshes.forEach(m=>m.dispose());
  function pipe(m,points,r,color,n=7){
    for(let i=1;i<points.length;i++)m.line(points[i-1],points[i],r,color,n);
  }
  function fan(m,x,y,z,r,c,blades=6){
    m.cyl(x,y,z,r,r,.052,ink,16,Q);
    m.hoop(x,y,z-.04,r*.91,r*.075,c,16,Q);
    for(let i=0;i<blades;i++){
      const a=i*PI*2/blades;
      m.box(x+r*.49*cos(a),y+r*.49*sin(a),z-.044,.63*r,.27*r,.03,slate,.23,0,a+.45);
    }
    m.cyl(x,y,z-.066,r*.22,r*.22,.056,c,10,Q);
  }
  function boxes(L,x,y,z,count){
    L.shade(x,y+.005,z,1.02,.98);
    for(let i=0;i<count;i++){
      L.m.group(x,y+.24+i*.49,z,0,i%2?.25:-.1,0,m=>{
        m.box(0,0,0,.71,.48,.62,i%2?0xffbb66:0xdf9256);
        m.box(0,0,0,.13,.49,.628,0xffdf96);
        m.box(.17,.02,-.314,.16,.15,.008,pearl);
        for(let j=0;j<3;j++)m.box(.17,.055-j*.032,-.32,.12,.01,.005,ink);
      });
    }
  }
  function architecture(p,s){
    const L=new Layer('hall-shell');
    const tint=Workshop.interior(L,p,s,services(p));
    ground.setVector3('tint',new V((tint>>16)/255,(tint>>8&255)/255,(tint&255)/255));
    ground.setVector2('bounds',new B.Vector2(p.w,p.d));
    return L.bake();
  }
  function computer(L,slot,r){
    if(p.room===0&&r.type==='pc')return Workshop.garagePC(L,slot,r);
    const {m}=L,{x,y,z}=slot,{parts:b,on,wires}=r;
    const frame=r.type==='frame', color=on?mint:0x597880;
    const edge=on?sky:steel;
    L.shade(x,y+.009,z,1.36,1.54,.72);
    if(frame){
      m.box(x,y+.068,z,.87,.124,1.07,ink);
      m.box(x,y+1.296,z,.88,.102,1.08,amber);
      for(const side of [-1,1])m.box(x+.39*side,y+.69,z+.469,.088,1.18,.114,slate);
      m.box(x-.382,y+.676,z,.072,1.18,.98,teal);
      for(const side of [-1,1])m.box(x+.39*side,y+.69,z-.469,.088,1.18,.114,steel);
      for(let i=0;i<6;i++){
        const a=y+.24+.179*i;
        m.box(x,a,z,.72,.142,.946,slate);
        m.box(x-.05,a,z-.48,.57,.086,.043,ink);
        L.lit(x+.244,a,z-.49,.074,.067,.042,color,on);
        m.box(x+.364,a,z,.04,.07,.61,i%2?amber:copper);
      }
    }else{
      // The open side faces the same way as on the bench. Keep empty sockets
      // recessed and bring each fitted part out to the lip of the chassis.
      m.box(x,y+.68,z+.117,.96,1.21,.28,ink);
      m.box(x,y+.858,z-.089,.875,.717,.123,0x14515c);
      for(const sign of [-1,1]){
        m.box(x,y+.712+sign*.58,z,1.042,.111,.89,pearl);
        m.box(x+sign*.471,y+.702,z,.082,1.083,.861,pearl);
        m.box(x+.347*sign,y+.066,z,.162,.102,.699,ink);
      }
      m.box(x+.518,y+.705,z,.036,1.023,.689,ink);
      for(let j=0;j<2;j++)m.group(x+.531,y+.456+j*.492,z,0,-Q,0,o=>fan(o,0,0,0,.219,edge,5));
      for(let j=0;j<5;j++)m.box(x-.241+.104*j,y+1.351,z,.047,.012,.426,steel);
      m.box(x-.114,y+.92,z-.165,.345,.339,.041,ink);
      m.box(x,y+.53,z-.16,.761,.064,.044,slate);
      m.box(x+.231,y+.92,z-.164,.165,.364,.042,ink);
      m.box(x,y+.406,z-.189,.858,.054,.443,slate);
      if(b.cpu){
        m.box(x-.114,y+.92,z-.236,.299,.299,.132,amber);
        m.box(x-.114,y+.92,z-.31,.219,.219,.053,pearl);
      }
      if(b.cooler){
        m.box(x-.114,y+.921,z-.351,.397,.396,.1,slate);
        fan(m,x-.114,y+.921,z-.421,.177,b.cooler==='cooler2'?mint:sky,5);
      }
      if(b.ram)for(const a of [.174,.273]){
        m.box(x+a,y+.92,z-.253,.073,.364,.192,0x19866a);
        m.box(x+a,y+.92,z-.36,.041,.314,.024,amber);
      }
      if(b.gpu){
        const tf=Rules.parts[b.gpu].tf;
        const accent=tf>=40?0x21bfb0:tf>=12?0x396cee:tf>=4?0xff9b16:0xfa5131;
        m.box(x,y+.572,z-.304,.809,.209,.297,ink);
        m.box(x,y+.652,z-.461,.802,.035,.022,accent);
        for(let i=0;i<(tf>=12?3:tf>=4?2:1);i++){
          m.cyl(x-.259+i*.247,y+.55,z-.46,.069,.069,.027,accent,8,Q);
          m.cyl(x-.259+i*.247,y+.55,z-.481,.038,.038,.024,ink,8,Q);
        }
      }
      if(b.psu){
        m.box(x-.178,y+.278,z-.223,.473,.18,.398,steel);
        for(let j=0;j<4;j++)m.box(x-.344+j*.054,y+.274,z-.429,.03,.132,.017,ink);
        m.box(x-.063,y+.281,z-.429,.149,.089,.024,pearl);
      }
      if(b.ssd){
        m.box(x+.243,y+.281,z-.264,.302,.164,.314,pearl);
        m.box(x+.16,y+.281,z-.426,.049,.164,.014,orange);
      }
    }
    L.lit(x+.218,y+1.276,z-(frame?.551:.451),.158,.041,.04,on?mint:orange,on);
    for(let i=0;i<2;i++){
      if(!wires[2*i]||!wires[2*i+1])continue;
      const sx=x-.18+i*.295;
      pipe(m,[[sx,y+.42,z+.48],[sx,y+.36,z+.62],[sx,y+.031,z+.62]],.027,i?sky:ink);
    }
    return {x,y,z,w:frame?.9:1.074,h:1.36,d:frame?1.18:1.01};
  }
  function cabinet(L,slot,r){
    const {m}=L,{x,y,z}=slot;
    const wet=r.type==='liquid', a=r.on;
    const stripe=!a?steel:wet?(r.parts.gpu==='gpu6400'?amber:r.parts.gpu==='gpu3200'?0xaf9bff:sky):orange;
    const light=a?mint:0x4d617b;
    L.shade(x,y+.009,z,1.24,1.4,.78);
    // Recessed face with server blades and a separate power bus.
    m.box(x,y+1.102,z,1.043,2.18,1.125,ink);
    m.box(x,y+2.185,z,1.072,.093,1.173,slate);
    m.box(x,y+1.13,z-.579,.97,2.065,.062,0x101f32);
    m.box(x+.524,y+1.1,z,.024,1.98,.98,slate);
    for(let i=0;i<3;i++)m.box(x+.537,y+.42+i*.65,z,.017,.042,.853,steel);
    for(const s of [-1,1]){
      m.box(x+s*.456,y+1.094,z-.599,.082,2.136,.088,steel);
      m.box(x+s*.335,y+.98,z-.611,.036,1.705,.066,stripe);
    }
    m.box(x,y+2.001,z-.626,.799,.209,.077,stripe);
    m.box(x-.043,y+2.001,z-.67,.489,.08,.04,ink);
    L.lit(x+.304,y+2.001,z-.67,.113,.084,.04,a?mint:orange,a);
    const blades=wet?8:4;
    for(let j=0;j<blades;j++){
      const yy=y+.168+(j+.5)*1.67/blades;
      if(j>=(r.blades??4)*blades/4){
        m.box(x,yy,z-.618,.59,.03,.041,steel);
        continue;
      }
      m.box(x,yy,z-.618,.593,1.67/blades-.047,.041,j%2?slate:0x435776);
      m.box(x-.042,yy,z-.65,.388,.073,.03,ink);
      L.lit(x+.222,yy,z-.645,.063,.067,.034,light,a);
      if(a)L.lit(x-.147+(j%3)*.088,yy,z-.67,.101,.034,.021,j%3?sky:amber,true);
    }
    for(let i=0;i<4;i++)m.box(x-.34+i*.223,y+2.239,z,.13,.014,.73,ink);
    L.lit(x,y+2.244,z-.469,.831,.019,.088,a?mint:orange);
    if(wet)for(let i=0;i<2;i++){
      const dx=x-.284+i*.568;
      const c=a?(i?orange:sky):steel;
      m.box(dx,y+2.272,z+.38,.133,.09,.153,c);
      if(!r.wires[4+i])continue;
      pipe(m,[[dx,y+2.26,z+.384],[dx,y+2.372,z+.539],[dx,y+2.372,z+.763],
        [dx,y+2.223,z+.84],[dx,y+.05,z+.84]],.047,c,6);
    }
    return {x,y,z,w:1.073,h:wet?2.402:2.25,d:1.27};
  }
  function marker(){
    const L=new Layer('hall-focus');
    for(const sx of [-1,1])for(const sz of [-1,1]){
      for(const y of [0,1]){
        L.lit(sx*.436,y,sz*.511,.181,.04,.045,amber);
        L.lit(sx*.5,y,sz*.44,.048,.04,.167,amber);
      }
      for(const y of [.067,.933])L.lit(sx*.5,y,sz*.511,.047,.135,.045,sun);
    }
    const arrow=new Model();
    // A high-contrast face stays readable even when the full complex is visible.
    function pointer(r,f,z,color){
      const a=.245*r;
      arrow.face([[0,f,z],[-.51*r,.54*r+f,z],[.51*r,.54*r+f,z]],color);
      arrow.face([[-a,.54*r+f,z],[-a,r+f,z],[a,r+f,z],[a,.54*r+f,z]],color);
    }
    pointer(1.1,-.053,.025,shadow);
    pointer(.85,.055,-.015,0xffff52);
    arrow.face([[0,.055,-.027],[-.433,.514,-.027],[.433,.514,-.027]],amber);
    return {frame:L.bake()[0],arrow:arrow.make(scene,material,'hall-pointer',root)};
  }

  // A single raised key over the next unreserved bay. Its flat face is kept
  // parallel to the camera, like the yellow pointer on the selected machine.
  function addKey(){
    const m=new Model();
    m.cyl(0,0,.034,.532,.532,.171,ink,24,Q);
    m.cyl(0,0,-.067,.478,.478,.074,0x07855c,24,Q);
    m.cyl(0,0,-.128,.466,.431,.079,0x69f0cd,24,Q);
    m.cyl(0,0,-.171,.418,.418,.033,0x116c62,24,Q);
    for(const [z,col] of [[-.207,0x047558],[-.259,0xfffee9]]){
      const y=z<-.24?.022:-.017;
      m.box(0,y,z,.605,.163,.069,col);
      for(const k of [-1,1])m.box(0,y+.19*k,z,.166,.218,.069,col);
    }
    return m.make(scene,material,'hall-add',root);
  }
  const add=addKey();
  let bay,slotKey='',pads=[],workshop,fleet,deliveries=false;
  function vacancies(s){
    // One boxed row can reserve four bays. Ordered RAM and other loose parts
    // never use a bay, including after their cardboard box has been opened.
    const count=s.rigs.length;
    const next=s.orders.reduce((n,o)=>n+(Rules.parts[o.id]?.count||0),count);
    const key=[p.room,p.foundry,p.exhibit,count,next].join('/');
    if(key===slotKey)return;
    slotKey=key;
    remove(pads);
    if(p.foundry||p.exhibit){
      // A reservation is handled by the delivery app, not an additional box.
      pads=[];
      bay=p.slots[next];
      if(bay){
        // Show the badge at the roof line if the bay is behind a populated row.
        const front=p.exhibit&&boxes3d[next-p.cols];
        const y=front?bay.y+front.h:p.foundry&&next===2&&count<3?.19:bay.y+.428;
        bay={...bay,y:y-.23};
        add.position.set(bay.x,y,bay.z);
      }
      add.setEnabled(!!bay);
      return;
    }
    const L=new Layer('hall-reservations');
    const limit=min(p.slots.length,Rules.rooms[p.room].limit);
    for(let i=count;i<min(next,limit);i++){
      const {x,y,z}=p.slots[i];
      boxes(L,x,y+.044,z,1);
      L.m.box(x,y+.048,z,.944,.054,.933,amber);
      L.m.box(x,y+.078,z,.89,.018,.882,slate);
    }
    bay=next<limit?p.slots[next]:null;
    add.setEnabled(!!bay);
    if(bay){
      const {x,y,z}=bay;
      L.m.box(x,y+.061,z,1.055,.089,1.166,ink);
      L.m.box(x,y+.111,z,.981,.03,1.092,teal);
      for(const sx of [-1,1])for(const sz of [-1,1]){
        L.lit(x+.362*sx,y+.143,z+.505*sz,.302,.043,.074,mint);
        L.lit(x+.471*sx,y+.148,z+.391*sz,.077,.052,.302,mint);
      }
      L.lit(x,y+.057,z-.589,.636,.05,.04,mint);
      add.position.set(x,y+(p.desk?.89:bay.row?2.139:1.176),z);
    }
    pads=L.bake();
  }
  function placeKey(t){
    if(!bay)return;
    const {a,b,c,d,position,tangent}=pose;
    add.position.y=bay.y+(pose.px?.23:p.desk?.89:bay.row?2.139:1.176)+.072*sin(t*3.8);
    if(pose.px){
      // Pull the key toward the orthographic camera without changing its
      // projection so a neighbouring chassis cannot hide the button.
      const lift=p.exhibit?9:1.7;
      add.position.x=bay.x+a*d*lift+b*pose.gap;
      add.position.y+=c*lift;
      add.position.z=bay.z-b*d*lift+a*pose.gap;
    }else{
      add.position.x=bay.x;
      add.position.z=bay.z;
    }
    const x=add.position.x-position.x,y=add.position.y-position.y,z=add.position.z-position.z;
    const depth=(-x*a+z*b)*d-y*c;
    if(depth<=0){
      add.setEnabled(false);
      return;
    }
    if(!add.isEnabled())add.setEnabled(true);
    const px=pose.px||canvas.clientHeight/(2*depth*tangent);
    // Keep the badge legible from the overview, without covering neighbors
    // when inspecting the rack immediately beside the empty slot.
    const size=p.foundry?clamp(30/px,.465,.75):p.exhibit?clamp(31/px,.45,2.3):min(92/px,clamp(36/px,.95,p.desk?1.17:1.54));
    add.scaling.setAll(size);
    add.rotation.set(tilt,-yaw,0);
    pose.key={x:canvas.clientWidth/2+(x*b+z*a)*px,
      y:canvas.clientHeight/2-((-x*a+z*b)*c+y*d)*px,r:.535*px*size};
    if(!p.foundry&&marked){
      // At the largest floor plans the next bay can be narrower than a finger.
      // Slide only the floating control along camera-right, keeping its depth.
      const u=marked.x-position.x,v=marked.y+marked.h*.72-position.y,w=marked.z-position.z;
      const scale=pose.px||canvas.clientHeight/(2*tangent*((-u*a+w*b)*d-v*c));
      const dx=pose.key.x-(canvas.clientWidth/2+(u*b+w*a)*scale);
      const dy=pose.key.y-(canvas.clientHeight/2-((-u*a+w*b)*c+v*d)*scale);
      const gap=pose.key.r+16;
      if(Math.abs(dy)<gap&&Math.abs(dx)<gap){
        const shift=(dx<0?-gap:gap)-dx;
        add.position.x+=b*shift/px;
        add.position.z+=a*shift/px;
        pose.key.x+=shift;
      }
    }
  }

  let p,roomKey='',shell=[],rows=[],boxes3d=[],selected=0,marked;
  let yaw=.54,tilt=.57,zoomLevel=1,focusIndex=-1,pose;
  const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
  const markerMeshes=marker();
  function aim(){
    if(!p)return;
    const aspect=canvas.clientWidth/max(1,canvas.clientHeight);
    const a=sin(yaw),b=cos(yaw),c=sin(tilt),d=cos(tilt);
    const box=boxes3d[focusIndex];
    const x=box?box.x:0, y=box?box.y+box.h*.55:p.h*(p.desk?.34:.275), z=box?box.z:0;
    if(p.foundry||p.exhibit){
      // The same orthographic camera, pivot and framing as the Cycles review.
      const width=box?3.7:max(14.8,aspect*8.76);
      // Always fit the rear corner while orbiting. Explicit zoom may crop it.
      const span=2*((a+b)*p.w*c+(p.h-1.315)*d)+.08;
      let height=max(width/(aspect*zoomLevel),box?0:span/max(1,zoomLevel));
      let centerY=1.315;
      if(p.exhibit){
        centerY=p.centerY??p.h*.46;
        const vertical=2*((a*p.w+b*p.d)*c+max(centerY,p.h-centerY)*d);
        const horizontal=2*(b*p.w+a*p.d);
        const groupWidth=p.cols>5?6.4:5.8;
        height=box?max(groupWidth/aspect,box.h+1.92)/zoomLevel:
          max(horizontal/aspect,vertical)*(p.margin??1.05)/zoomLevel;
      }
      const px=canvas.clientHeight/height;
      const target=box?new V(x,y,z):new V(0,centerY,0);
      // Anchor magnification on the occupied floor. The first bank after a
      // move is near the front edge, far from the centre of an empty hall.
      if(!box&&p.exhibit&&marked&&zoomLevel>1){
        const weight=1-1/(zoomLevel*zoomLevel);
        target.x=marked.x*weight;
        target.y+=(marked.y+marked.h*.55-centerY)*weight;
        target.z=marked.z*weight;
      }
      const position=target.add(new V(a*d,c,-b*d).scale(p.exhibit?56:18));
      root.scaling.setAll(1);
      cam.position.copyFrom(position);cam.setTarget(target);
      cam.mode=B.FreeCamera.ORTHOGRAPHIC_CAMERA;
      cam.orthoTop=height/2;cam.orthoBottom=-height/2;
      cam.orthoRight=height*aspect/2;cam.orthoLeft=-cam.orthoRight;
      cam.getProjectionMatrix(true);
      markerMeshes.arrow.rotation.set(tilt,-yaw,0);
      markerMeshes.arrow.scaling.setAll(clamp(canvas.clientHeight*.049,24,39)/px);
      // Separate the purchase key from the selection arrow on small screens.
      const gap=p.foundry&&bay&&marked&&bay.x===marked.x?max(0,26/px-a*(bay.z-marked.z))*.5:0;
      if(marked){
        const lift=p.exhibit?9:0;
        markerMeshes.arrow.position.x=marked.x-gap*b+a*d*lift;
        markerMeshes.arrow.position.y=marked.y+marked.h+.18+c*lift;
        markerMeshes.arrow.position.z=marked.z-gap*a-b*d*lift;
      }
      pose={a,b,c,d,position,aspect,px,gap};
      placeKey(0);
      return;
    }
    // Fit the projected corners, including the tall back and left walls.
    const tangent=tan(.305);
    let distance=0;
    for(const dx of [-1,1])for(const dz of [-1,1])for(const dy of [-1,1]){
      const X=dx*(box?box.w*.85:p.w+.07);
      const Z=dz*(box?box.d*.79:p.d+.07);
      const Y=box?dy*(box.h*.54+.23):(dy<0?-.5:dx+dz===0&&dx===1?1.3:p.h)-y;
      const depth=(-a*X+b*Z)*d-c*Y;
      const hx=X*b+Z*a, hy=(-X*a+Z*b)*c+Y*d;
      distance=max(distance,abs(hx)/(aspect*.94*tangent)-depth,abs(hy)/((p.desk?.86:.748)*tangent)-depth);
    }
    const range=distance/zoomLevel;
    const k=min(p.scale,24/range);
    root.scaling.setAll(k);
    const position=new V(x+a*d*range,y+c*range,z-b*d*range);
    cam.position.copyFrom(position.scale(k));
    cam.fov=.61;
    cam.setTarget(new V(x*k,y*k,z*k));
    markerMeshes.arrow.rotation.set(tilt,-yaw,0);
    markerMeshes.arrow.scaling.setAll(range*tangent*2*clamp(canvas.clientHeight*.049,26,43)/max(canvas.clientHeight,1));
    pose={a,b,c,d,position,tangent,aspect};
    placeKey(0);
  }
  function orient(){
    const mobile=canvas.clientWidth<canvas.clientHeight;
    yaw=mobile?.27:p.desk?.41:.55;
    tilt=p.desk?(mobile?.63:.492):(mobile?.86:.74);
    if(p.foundry){yaw=.8816;tilt=.4985}
    if(p.exhibit){yaw=p.yaw??.65;tilt=p.tilt??.60}
    focusIndex=-1;
    zoomLevel=1;
  }
  // Cut away the foreground to see the front panel of a selected rear rack.
  function reveal(){
    const first=Math.floor(focusIndex/p.cols);
    if(p.exhibit){
      fleet.focus(first);
      workshop.focus?.(first);
    }
    rows.forEach(({meshes},row)=>meshes.forEach(mesh=>mesh.setEnabled(row>=first)));
  }
  function show(s){
    const featured=!!s.company&&!s.legacy&&s.room===0;
    const location=s.company&&!s.legacy&&s.room>0&&window.SiliconFleet&&
      (s.room===1?window.SiliconLoft:window.SiliconFacilities);
    if(!p||p.room!==s.room||!!p.foundry!==featured||!!p.exhibit!==!!location){
      workshop?.dispose();workshop=null;
      fleet?.dispose();fleet=null;
      backdrop.setEnabled(!location);
      if(featured){
        workshop=SiliconFoundry.mount(scene,root);
        // Past the baked street the procedural ground is constant at 54% tint.
        ground.setVector2('bounds',new B.Vector2(-20,-20));
        ground.setVector3('tint',new V(.31,.29,.37));
      }
      if(location){
        p=location.plan(s.room);
        p.exhibit=true;
        if(p.slots.length!==Rules.rooms[s.room].limit)throw Error('Mismatched floor capacity');
        workshop=location.mount(scene,root,p);
        fleet=SiliconFleet.mount(scene,root,p);
      }else p=featured?SiliconFoundry.plan():floorplan(s.room);
      cam.mode=B.FreeCamera.PERSPECTIVE_CAMERA;
      orient();
      remove(shell);
      rows.forEach(r=>remove(r.meshes));
      rows=[];
      roomKey='';
    }else if(pose&&focusIndex<0&&(pose.aspect<1)!==(canvas.clientWidth<canvas.clientHeight))orient();
    if(p.foundry||p.exhibit){
      deliveries=!!s.orders.length;
      workshop.show(s);
      boxes3d=p.exhibit?fleet.show(s):s.rigs.map((r,i)=>({...p.slots[i],h:.731}));
    }else{
      const key=[s.room,s.room===4?s.gen:0,s.door,s.coolers,s.lines.length,s.tripped.join(),
        s.rigs.some(r=>r.on&&!s.tripped[r.line]),min(4,s.orders.filter(o=>o.left<=0).length)].join('/');
      if(key!==roomKey){
        remove(shell);
        shell=architecture(p,s);
        roomKey=key;
      }
      // No WebGL allocations on a selection-only change.
      for(let row=0;row<p.rows;row++){
        const offset=row*p.cols;
        const rack=s.rigs.slice(offset,offset+p.cols);
        const shape=JSON.stringify(rack.map(r=>[r.type,r.on&&!s.tripped[r.line],r.parts,r.wires,r.blades]));
        if(rows[row]?.key===shape)continue;
        if(rows[row])remove(rows[row].meshes);
        const L=new Layer('hall-row-'+row);
        rack.forEach((r,col)=>{
          const i=offset+col;
          const build=r.type==='pc'||r.type==='frame'?computer:cabinet;
          boxes3d[i]=build(L,p.slots[i],{...r,on:r.on&&!s.tripped[r.line]&&r.wires.every(Boolean)});
        });
        rows[row]={key:shape,meshes:L.bake()};
      }
      boxes3d.length=s.rigs.length;
    }
    vacancies(s);
    selected=s.selected;
    marked=boxes3d[selected];
    markerMeshes.frame.setEnabled(!!marked&&(!p.foundry||s.rigs.length>1));
    markerMeshes.arrow.setEnabled(!!marked);
    if(marked){
      const {x,y,z,w,h,d}=marked;
      markerMeshes.frame.position.set(x,y+.02,z);
      markerMeshes.frame.scaling.set(w+.055,h+.032,d+.103);
      markerMeshes.arrow.position.set(x,y+h+.15,z);
    }
    if(focusIndex>=0)focusIndex=selected;
    root.setEnabled(true);
    reveal();
    aim();
  }
  function hide(){
    if((p?.foundry||p?.exhibit)&&root.isEnabled())cam.mode=B.FreeCamera.PERSPECTIVE_CAMERA;
    root.setEnabled(false);
  }
  function update(s,time){
    if(!root.isEnabled())return;
    const aspect=canvas.clientWidth/max(1,canvas.clientHeight);
    if(pose.aspect!==aspect){
      if(focusIndex<0&&(pose.aspect<1)!==(aspect<1))orient();
      aim();
    }
    const t=reduced.matches?0:time;
    led.setFloat('time',t);workshop?.update(t);fleet?.update?.(t);
    placeKey(t);
    if(marked){
      markerMeshes.arrow.position.y=marked.y+marked.h+.18+.074*sin(t*4)+(p.exhibit?pose.c*9:0);
    }
  }
  function drag(dx,dy){
    if(!p)return;
    // Both benches must stay selectable, even at the ends of the orbit.
    yaw=clamp(yaw-dx*2/max(340,canvas.clientWidth),p.foundry?.5:p.exhibit?.32:.025,p.foundry?1.15:p.exhibit?1.16:1.49);
    tilt=clamp(tilt+dy*1.7/max(340,canvas.clientHeight),p.foundry?.45:p.exhibit&&p.room>1?.46:.37,p.foundry?1:p.exhibit?1.42:1.28);
    aim();
  }
  function zoom(factor){
    if(!p||!(factor>0))return;
    zoomLevel=clamp(zoomLevel*factor,.74,2.6);
    aim();
  }
  function focus(index){
    if(!p)return;
    if(!boxes3d[index]||index===focusIndex)orient();
    else {
      focusIndex=index;
      yaw=p.foundry?yaw:min(.435,yaw);
      tilt=max(.39,min(.535,tilt));
      zoomLevel=1;
    }
    reveal();
    aim();
  }
  // Ray / box intersection against bay dimensions rather than every fan triangle.
  function pick(x,y){
    if(!pose||!root.isEnabled())return -1;
    const {a,b,c,d,position,tangent,aspect,key}=pose;
    const nearKey=key?Math.hypot(x-key.x,y-key.y):Infinity;
    if(key&&nearKey<=key.r)return -2;
    let dir,origin;
    if(p.foundry||p.exhibit){
      const dx=(x-canvas.clientWidth/2)/pose.px,dy=(canvas.clientHeight/2-y)/pose.px;
      dir=[-a*d,-c,b*d];
      origin=[position.x+b*dx-a*c*dy,position.y+d*dy,position.z+a*dx+b*c*dy];
    }else{
      const u=(x*2/canvas.clientWidth-1)*aspect*tangent, v=(1-y*2/canvas.clientHeight)*tangent;
      dir=[b*u-a*c*v-a*d,d*v-c,a*u+b*c*v+b*d];
      origin=[position.x,position.y,position.z];
    }
    let chosen=-1, best=Infinity;
    for(let pass=0;pass<2&&chosen===-1;pass++)for(let index=0;index<boxes3d.length+(bay?1:0);index++){
      const vacant=index===boxes3d.length;
      if(pass&&nearKey<=22)return -2;
      const box=vacant?(p.foundry?{...bay,h:.39}:{...bay,w:1.055,h:.16,d:1.166}):boxes3d[index];
      const i=vacant?-2:index;
      if(Math.floor(index/p.cols)<Math.floor(focusIndex/p.cols))continue;
      const center=[box.x,box.y+box.h/2,box.z],half=[box.w/2,box.h/2,box.d/2];
      let lo=0,hi=Infinity;
      const margin=pass&&pose.px?min(.21,12/pose.px):pass?min(.45,position.subtract(new V(...center)).length()*tangent*26/canvas.clientHeight):0;
      for(let k=0;k<3;k++){
        const f=dir[k]||1e-9,mid=(center[k]-origin[k])/f,span=(half[k]+margin)/abs(f);
        lo=max(lo,mid-span);hi=min(hi,mid+span);
      }
      if(lo<=hi&&lo<best){best=lo; chosen=i;}
    }
    return chosen;
  }
  // Project in the local camera frame used by pick(), independent of DPR and
  // the root transform that scales the largest facilities into the fog range.
  function stations(){
    if(!pose||!root.isEnabled())return [];
    const {a,b,c,d,position,tangent,key}=pose;
    const points=p.foundry?{...SiliconFoundry.points}:p.exhibit?{...p.points}:services(p),result=[];
    if((p.foundry||p.exhibit)&&!deliveries)delete points.delivery;
    if(marked)points.machine=[marked.x,marked.y+marked.h*.72,marked.z];
    for(const [id,xyz] of Object.entries(points)){
      const x=xyz[0]-position.x,y=xyz[1]-position.y,z=xyz[2]-position.z;
      const depth=(-x*a+z*b)*d-y*c;
      if(depth<=0)continue;
      const px=pose.px||canvas.clientHeight/(2*tangent*depth);
      result.push({id,px,dim:xyz[3],x:canvas.clientWidth/2+(x*b+z*a)*px,
        y:canvas.clientHeight/2-((-x*a+z*b)*c+y*d)*px});
    }
    if(key)result.push({id:'addRig',x:key.x,y:key.y,r:key.r});
    return result;
  }
  function pointToMachine(active){markerMeshes.arrow.setEnabled(!!marked&&active)}
  return {show,hide,update,drag,zoom,focus,pick,stations,pointToMachine,get focused(){return focusIndex>=0}};
}
Workshop.rowLength=room=>room===0?2:config[room][0];
window.createHall=createHall;
})();
