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
  g.make(scene,ground,'hall-base',root);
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
  function plant(L,x,y,z,size){
    const m=L.m;
    L.shade(x,y+.008,z,.84*size,.75*size);
    m.cyl(x,y+.20*size,z,.21*size,.29*size,.4*size,0xe37442,8);
    m.cyl(x,y+.4*size,z,.31*size,.31*size,.11*size,pearl,8);
    m.cyl(x,y+.462*size,z,.26*size,.26*size,.03,0x623c3c,8);
    for(let i=0;i<9;i++){
      const a=i*2.52;
      const r=(i%3+1)*size*.093;
      m.cyl(x+r*cos(a),y+(.82-i%3*.086)*size,z+r*sin(a),.11*size,.018*size,
        (.88-i%3*.08)*size,[0x3b9c61,0x84c64c,0x368262][i%3],5,.33+i%3*.3,Q-a);
    }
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
  function display(L,x,y,z,on=true){
    const m=L.m;
    m.box(x,y+.04,z,.64,.072,.42,slate);
    m.box(x,y+.22,z,.115,.33,.11,steel);
    m.box(x,y+.59,z,1.16,.81,.38,pearl);
    m.box(x,y+.604,z-.198,1.06,.71,.034,ink);
    m.box(x,y+.604,z-.218,.99,.655,.011,0x0c4451);
    if(on){
      for(const s of [-1,1]){
        L.lit(x+.15*s,y+.67,z-.23,.076,.16,.02,mint);
        L.lit(x+.114*s,y+.525,z-.23,.045,.052,.02,mint);
      }
      L.lit(x,y+.491,z-.23,.19,.043,.02,mint);
    }
    L.lit(x+.464,y+.22,z-.211,.055,.026,.03,on?mint:amber);
    m.box(x,y+.035,z-.572,.92,.063,.32,ink);
    for(let i=0;i<10;i++)for(let j=0;j<3;j++){
      m.box(x+(i-4.5)*.089,y+.081,z-.565+(j-1)*.092,.076,.039,.076,i===9&&j===0?orange:pearl);
    }
    L.shade(x,y+.005,z-.22,1.4,1.38);
  }
  // The same bench, toolbox, and CRT as seen from the work area.
  function bench(L,p,row){
    const {m}=L,{span}=p;
    const z=p.slots[row*p.cols].z;
    const w=span+.31;
    L.shade(-.07,.008,z,w+.64,2.06,.46);
    m.box(-.07,.826,z,w,.14,1.64,0xd28148);
    m.box(-.07,.886,z,w,.026,1.64,0xffb56b);
    m.box(-.07,.755,z,w-.12,.12,1.51,0x84504c);
    for(const sign of [-1,1]){
      for(const side of [-1,1]){
        m.box(sign*(w/2-.26),.382,z+side*.605,.14,.76,.14,ink);
        L.shade(sign*(w/2-.26),.009,z+side*.605,.63,.54,.53);
      }
      m.box(sign*(w/2-.26),.16,z,.17,.1,1.22,steel);
    }
    m.box(-.07,.627,z+.63,w-.48,.17,.15,slate);
    m.box(-w/2+.99,.36,z,1.25,.7,1.3,slate);
    for(let j=0;j<3;j++){
      m.box(-w/2+.99,.145+j*.216,z-.664,1.15,.195,.045,teal);
      m.box(-w/2+.99,.167+j*.216,z-.693,.52,.06,.04,pearl);
    }
    for(let j=0;j<3;j++){
      m.box(w/2-.99,.145+j*.216,z-.664,1.15,.195,.045,teal);
      m.box(w/2-.99,.167+j*.216,z-.693,.52,.06,.04,pearl);
    }
    m.box(w/2-.99,.36,z,1.25,.7,1.3,slate);
    for(let i=0;i<p.cols;i++){
      const {x}=p.slots[row*p.cols+i];
      m.box(x,.9,z,1.18,.01,1.38,0x277174);
      m.box(x,.91,z+.626,1.15,.05,.102,slate);
      for(let j=0;j<4;j++)m.box(x+(j-1.5)*.253,.942,z+.626,.12,.015,.08,shadow);
    }
  }
  function factoryFloor(L,p){
    const {m}=L,{width,depth,w,d,floor,desk,wet}=p;
    m.box(0,-.41,0,width+.3,.15,depth+.3,ink);
    m.box(0,-.225,0,width+.15,.25,depth+.15,slate);
    m.box(0,-.06,0,width+.07,.105,depth+.07,desk?0xa36951:steel);
    m.box(0,-.017,0,width,.03,depth,floor);
    if(desk){
      for(let i=0;i<14;i++){
        const z=(i-6.5)*depth/14;
        m.box(0,-.008,z,width,.024,depth/14-.014,[floor,0xedab79,0xf1bd87][i%3]);
        m.box((i%3-1)*2,.005,z,.014,.004,depth/14,0xbb754f);
      }
    }else{
      for(let x=-w+.8;x<w;x+=1.08)m.box(x,.001,0,.014,.004,depth,slate);
      for(let z=-d+.5;z<d;z+=1.03)m.box(0,.001,z,width,.004,.014,slate);
      for(const s of [-1,1]){
        const x=s*(w-.91);
        m.box(x,.005,0,.12,.008,depth-.24,wet?sky:amber);
        for(let z=-d+.41;z<d;z+=.87)m.box(x,.012,z,.13,.008,.17,ink,0,.32);
      }
      for(let row=0;row<p.rows;row++){
        const z=p.slots[row*p.cols].z;
        for(let col=0;col<p.cols;col+=p.group){
          const x=p.slots[row*p.cols+col].x+p.spacing*(p.group-1)/2;
          const length=p.group*p.spacing-.02;
          m.box(x,.044,z,length,.12,1.36,ink);
          m.box(x,.10,z,length-.1,.018,1.3,slate);
          m.box(x,.055,z-.684,length-.12,.029,.01,wet?sky:amber);
          if(wet){
            // Exposed supply and return pipes on the back of every plinth.
            for(const s of [-1,1])m.cyl(x,.16,z+.76+s*.065,.054,.054,length, s<0?sky:orange,7,0,0,Q);
          }
        }
      }
      for(const {x,z} of p.slots){
        m.box(x,.111,z,.98,.008,1.11,ink);
        m.box(x,.129,z+.31,.67,.045,.18,steel);
        for(let j=-1;j<=1;j++)m.box(x+j*.21,.158,z+.31,.126,.02,.088,shadow);
        m.box(x,.12,z-.499,.4,.018,.03,0xb6e3ee);
      }
    }
    // The two exposed cuts through the slab make empty space legible.
    for(const s of [-1,1]){
      for(let i=0;i<3;i++)m.box(s*(w-.52-i*.25),-.219,-d-.077,.135,.21,.022,amber,0,0,-.28);
      m.box(w+.076,-.219,s*(d-.55),.026,.185,.65,teal);
    }
    L.shade(-w,.012,0,1.71,depth*1.45,.48);
    L.shade(0,.014,d,width*1.45,2.2,.51);
  }
  function windowCity(L,p){
    const {m}=L,{w,d,h,width}=p;
    m.box(0,2.45,d+.18,width,2.45,.15,0xffb285);
    m.box(0,3.21,d+.082,width,.77,.08,0xfd8976);
    m.cyl(2.33,2.93,d+.02,.4,.4,.056,sun,14,Q);
    for(let i=0;i<24;i++){
      const x=(i-11.5)*width/24;
      const height=.63+(.5+.5*sin(i*57.3))*1.14;
      m.box(x,1+height/2,d+.01,width/24,height,.06,[0x695d85,0x9a7395,0x645d81][i%3]);
      if(i%3===1)m.box(x,1+height,d,.037,.55,.067,slate);
      for(let j=0;j<height/.18;j++){
        if((i+j)%3===1)continue;
        m.box(x,1+j*.18,d-.03,.19,.069,.03,0xffce87);
      }
    }
    for(let i=0;i<=8;i++)m.box(-w+width*i/8,2.3,d-.093,.095,h-.92,.15,slate);
    for(const y of [1.05,2.85,h-.29])m.box(0,y,d-.105,width,.11,.17,ink);
    m.box(0,1,d-.086,width,.093,.34,pearl);
    m.box(0,h-.07,d,width-.12,.25,.284,slate);
  }
  function home(L,p,s){
    const {m}=L,{w,h,d,width,room}=p;
    m.box(0,.5,d,width,1,.21,teal);
    if(room===1){
      windowCity(L,p);
    }else{
      m.box(0,h/2,d,width,h,.2,p.wall);
      m.box(0,h-.13,d,width+.2,.26,.32,pearl);
      // Panelled garage door framing a sunny yard.
      const x=w-1.92;
      m.box(x,1.55,d-.14,3.27,3.09,.12,ink);
      m.box(x,1.5,d-.206,3.1,2.82,.04,0x88dbff);
      m.box(x,.48,d-.24,3.08,.92,.045,0xaee467);
      if(s.door)for(let i=-1;i<=1;i++){
        // The yard is a shallow backdrop, behind the frame and shutter.
        const l=x+.85*i;
        m.face([[l-.49,.4,d-.28],[l,1.92-.38*abs(i),d-.28],[l+.49,.4,d-.28]],
          [0x479a78,0x8acb67,0x419077][i+1]);
      }
      for(let i=s.door?8:0;i<10;i++){
        m.box(x,.161+i*.293,d-.38,3.17,.277,.106,0xffecbd);
        if(i===6)for(const j of [-1,0,1])m.box(x+j*.94,1.925,d-.44,.74,.185,.056,0x82d5f2);
      }
      for(const a of [-1,1])m.box(x+a*1.63,1.55,d-.37,.14,3.14,.22,steel);
      m.box(x,3.04,d-.36,3.49,.15,.33,slate);
      m.box(x,3.16,d-.36,1.55,.096,.3,orange);
      if(s.door)m.face([[x-1.533,.009,d-.41],[x+1.53,.009,d-.41],[x+1.01,.009,d-1.97],[x-2.05,.009,d-1.97]],0xffdf8b,true);
      const plate=-1.64;
      m.box(plate,2.04,d-.18,4.02,2.13,.12,ink);
      m.box(plate,2.04,d-.25,3.9,2.01,.055,0x34606b);
      for(let i=-6;i<=6;i++)for(let j=-2;j<=2;j++){
        m.box(plate+i*.286,1.99+.3*j,d-.28,.04,.04,.017,0x172939);
      }
      for(let i=0;i<5;i++){
        const x=plate-.92+i*.32;
        m.box(x,2.15,d-.31,.08,.64,.064,steel);
        m.box(x,1.89,d-.325,.14,.4,.093,i%2?amber:orange);
        if(i%2===0)m.box(x,2.44,d-.36,.23,.14,.14,pearl);
      }
      m.hoop(plate+1.04,2.05,d-.36,.44,.064,ink,15,Q);
      m.box(plate,1.13,d-.35,4.15,.1,.54,0xeeb96d);
      m.box(plate,2.88,d-.43,3.31,.17,.33,slate);
      L.lit(plate,2.824,d-.59,3.03,.078,.064,lamp);
    }
    for(let j=0;j<p.rows;j++)bench(L,p,j);
    plant(L,-w+.68,0,d-.64,1.14);
  }
  function industrial(L,p,s){
    const {m}=L,{w,d,h,width,depth,room,wall,wet,slots,cols,rows}=p;
    m.box(0,h/2,d,width,h,.22,wall);
    m.box(0,.56,d-.09,width,1.12,.23,ink);
    m.box(0,1.12,d-.188,width,.11,.13,wet?sky:amber);
    const n=room===2?4:6;
    for(let i=0;i<=n;i++){
      const x=width*i/n-w;
      m.box(x,h*.5,d-.14,.16,h,.39,slate);
      m.box(x,.62,d-.27,.27,1.23,.32,steel);
      if(i===n)continue;
      const center=x+width/(n*2), span=width/n-.23;
      m.box(center,2.61,d-.12,span,2.68,.18,ink);
      m.box(center,2.61,d-.215,span-.18,2.48,.04,room===2?0x7ddaf7:room===4?0xffbb65:0x255277);
      if(room===4){
        const edge=center-span*.49;
        if(i===4)m.cyl(center+.27,2.98,d-.249,.509,.509,.025,sun,20,Q);
        for(let j=0;j<4;j++){
          const r=span*.241, X=edge+j*r, Y=2.15+.61*sin(j+i*4+.3);
          m.face([[X,1.42,d-.268],[X+r*.24,Y,d-.268],[X+r*.77,Y,d-.268],[X+r,1.42,d-.268]],0xc5634c);
          m.face([[X+r*.24,Y,d-.273],[X+r*.77,Y,d-.273],[X+r*.71,1.42,d-.273],[X,1.42,d-.273]],0xa54139);
        }
      }else if(room===3){
        for(let j=-1;j<=1;j++){
          const x=center+j*span*.267;
          m.box(x,2.27,d-.25,span*.207,1.64,.06,0x10243c);
          for(let k=0;k<6;k++)L.lit(x,1.57+k*.25,d-.29,.33,.081,.04,(j+k)%3?mint:sky,true);
        }
      }
      for(const y of [1.39,2.44,3.71])m.box(center,y,d-.295,span,.087,.103,slate);
      for(const sign of [-1,1])m.box(center+sign*span*.144,2.58,d-.295,.058,2.56,.128,slate);
      m.box(center,4.08,d-.263,span-.11,.21,.31,ink);
      if(room===4){
        // One project per window, one lamp per field deployment.
        for(let j=0;j<3;j++){
          const done=s.gen>=Rules.career.projects[i].start+j;
          L.lit(center+(j-1)*span*.306,4.08,d-.427,span*.278,.14,.045,done?mint:steel,done);
        }
      }else L.lit(center,4.08,d-.427,span-.3,.106,.045,lamp);
    }
    // Cooling mains descend at the end of each row.
    for(let i=0;i<2;i++){
      const x=-w+.38+i*.36;
      const col=wet?[sky,orange][i]:[amber,steel][i];
      m.cyl(x,3.43,0,.135,.135,depth-.23,col,9,Q);
      for(let row=0;row<rows;row++){
        const z=slots[row*cols].z+.72;
        m.cyl(x,1.8,z,.08,.08,3.24,col,7);
        m.cyl(x,3.43,z,.174,.174,.19,ink,9,Q);
        for(const y of [.34,2.89])m.cyl(x,y,z,.118,.118,.13,pearl,7);
        m.cyl(-w+1.02,.21,z,.074,.074,1.11,col,6,0,0,Q);
      }
    }
    for(let i=0;i<rows;i++){
      const z=slots[i*cols].z;
      m.box(-w+.05,2.03,z,.25,4.14,.154,ink);
      m.box(-w+.47,3.17,z,.98,.104,.16,slate);
      m.box(-w+.13,1.01,z,.32,2,.88,steel);
      for(let j=0;j<5;j++)m.box(-w+.298,1.67-j*.205,z,.021,.099,.61,slate);
      L.lit(-w+.303,.41,z,.036,.086,.59,s.tripped[i]?orange:mint);
    }
    // Central control bridge with a luminous circuit insignia.
    const bridge=wet?5.68:3.45;
    m.box(0,.67,d-.89,bridge,1.32,1.45,slate);
    m.box(0,1.35,d-.89,bridge+.2,.13,1.61,pearl);
    m.box(0,1.16,d-1.64,bridge,.187,.092,amber);
    m.box(0,2.76,d-.473,2.06,2.25,.24,ink);
    m.box(0,2.76,d-.605,1.84,2.05,.062,teal);
    for(let i=-2;i<=2;i++){
      const h=i===0?1.22:abs(i)===1?.78:.39;
      L.lit(i*.254,2.78,d-.65,.135,h,.061,i===0?sun:mint);
    }
    for(let i=0;i<7;i++){
      const x=(i-3)*.378;
      m.box(x,1.446,d-1.07,.28,.06,.29,ink);
      L.lit(x,1.487,d-1.07,.19,.034,.18,i%4?mint:amber,i%2===0);
    }
    for(let j=0;j<7;j++)m.box(bridge/2+.32+j*.16,1.275-.19*j,d-.97,.18,.197,1.03,steel);
  }
  function operations(L,p,s){
    const {m}=L,{room,w,d}=p;
    const {computer,grid,cooling,delivery,city}=services(p);
    // A separate console, always on even when every training rig is offline.
    const [cx,cy,cz]=computer,y=cy-.59,z=cz+.23;
    L.shade(cx,.015,cz,3.22,2.06,.67);
    m.box(cx,y-.157,cz,2.24,.17,1.28,ink);
    m.box(cx,y-.069,cz,2.46,.129,1.54,0xb7613e);
    m.box(cx,y-.014,cz,2.47,.028,1.55,0xffcf84);
    for(const side of [-1,1]){
      m.box(cx+side*.962,.389,cz,.132,.776,1.217,slate);
      m.box(cx+side*.962,.054,cz,.203,.109,1.293,ink);
    }
    m.box(cx-.631,.398,cz,.55,.64,1.23,teal);
    for(let i=0;i<3;i++){
      m.box(cx-.632,.185+i*.211,cz-.618,.525,.185,.043,aqua);
      m.box(cx-.632,.235+i*.211,cz-.652,.225,.038,.027,pearl);
    }
    display(L,cx,y,z);
    plant(L,cx-.866,y,z-.031,.637);
    m.box(cx+.778,y+.014,cz-.312,.491,.019,.514,slate);
    m.ball(cx+.768,y+.058,cz-.362,.108,.086,.147,pearl);
    m.cyl(cx+.814,y+.161,z+.121,.123,.144,.311,orange);
    m.cyl(cx+.814,y+.317,z+.121,.117,.117,.012,0x5b3225);
    m.hoop(cx+.966,y+.163,z+.121,.071,.028,orange,8,Q);
    // Turn each wall unit slightly toward the front of the cutaway.
    for(const [x,y,z] of [grid,cooling]){
      m.box((x-w)/2,y,z,x+w-.209,.89,.583,slate);
      for(const side of [-1,1]){
        const a=z+.288*side;
        m.cyl(-w+.229,y/2,a,.064,.064,y,steel,8);
        m.cyl(-w+.229,.81,a,.089,.089,.111,ink,8);
      }
    }
    m.group(...grid,0,-1.05,0,o=>{
      o.box(0,0,.144,1.61,1.76,.32,ink);
      o.box(0,0,-.054,1.472,1.62,.104,amber);
      o.box(0,.421,-.118,1.181,.421,.052,slate);
      o.box(0,.421,-.148,.965,.31,.022,ink);
      for(let j=0;j<5;j++)o.box(-.348+j*.174,.421,-.167,.111,.196,.024,
        s.tripped.some(Boolean)?orange:j<4?mint:steel);
      o.box(0,-.252,-.115,1.304,.747,.088,0xffdb85);
      const n=min(s.lines.length,6),pitch=1.142/n;
      for(let i=0;i<n;i++){
        const x=(i-(n-1)*.5)*pitch,trip=s.tripped[i];
        o.box(x,-.253,-.173,pitch*.88,.612,.065,pearl);
        o.box(x,-.253,-.216,pitch*.613,.431,.04,ink);
        o.box(x,-.253+(trip?-.094:.094),-.268,pitch*.643,.198,.116,trip?orange:teal);
      }
    });
    m.group(...cooling,0,-1.05,0,o=>{
      o.box(0,0,.164,2.07,1.424,.344,0x285977);
      o.box(0,0,-.032,2.014,1.36,.114,pearl);
      o.box(.373,0,-.101,1.174,1.178,.083,steel);
      fan(o,.373,0,-.167,.562,sky,6);
      o.box(-.617,.313,-.109,.566,.433,.069,ink);
      for(let i=0;i<4;i++)o.box(-.781+i*.111,.313,-.152,.064,.27,.021,i<=s.coolers?mint:steel);
      for(let i=0;i<5;i++)o.box(-.617,-.103-i*.103,-.119,.511,.051,.052,teal);
    });
    // The garage has a full-height shutter. Other buildings use a loading bay.
    const [dx,,dz]=delivery;
    if(room){
      m.box(dx,1.57,dz+.126,2.717,3.13,.411,ink);
      m.box(dx,1.47,dz-.091,2.453,2.877,.041,0x3d758a);
      for(let i=s.door?7:0;i<9;i++){
        m.box(dx,.201+i*.307,dz-.124,2.432,.282,.077,pearl);
        if(i===5)for(const sign of [-1,1])m.box(dx+sign*.56,1.74,dz-.184,.873,.169,.049,sky);
      }
      for(const sign of [-1,1])m.box(dx+sign*1.271,1.55,dz-.142,.116,3.067,.164,orange);
      m.box(dx,3.02,dz-.147,2.768,.296,.322,amber);
      L.lit(dx,3.019,dz-.32,1.72,.098,.043,s.door?mint:lamp);
    }
    const ready=min(4,s.orders.filter(o=>o.left<=0).length);
    boxes(L,dx+.766,.021,dz-.652,1+min(ready,2));
    if(ready>2)boxes(L,dx-.11,.021,dz-.875,ready-2);
    // Tiny city model with an avenue, garage, and towers on a blue plinth.
    const [tx,,tz]=city;
    L.shade(tx,.016,tz,3.28,2.26,.59);
    m.box(tx,.111,tz,1.822,.19,1.229,ink);
    m.box(tx,.437,tz,1.652,.563,1.13,teal);
    m.box(tx,.715,tz,2.445,.173,1.685,slate);
    m.box(tx,.811,tz,2.369,.073,1.618,0x80cf64);
    L.lit(tx,.711,tz-.853,1.891,.062,.026,sky);
    m.box(tx,.862,tz-.194,2.357,.026,.228,ink);
    for(let i=-5;i<=5;i++)m.box(tx+i*.211,.879,tz-.194,.117,.012,.026,pearl);
    for(let i=0;i<3;i++){
      const x=tx+.311+i*.281,h=[.603,1.061,.784][i],z=tz+.221+i*.072;
      m.box(x,.846+h*.5,z,.263,h,.337,[teal,0x3873b0,0x315575][i]);
      m.box(x,.855+h,z,.289,.047,.358,pearl);
      for(let j=0;j<h/.177-1;j++)m.box(x,.978+j*.177,z-.175,.187,.078,.027,i===2?amber:sky);
    }
    m.box(tx-.619,1.048,tz+.264,.697,.396,.564,pearl);
    m.box(tx-.621,.993,tz-.027,.477,.269,.036,steel);
    for(const side of [-1,1])m.box(tx-.621+side*.202,1.318,tz+.264,.47,.126,.706,orange,0,0,-side*.42);
    for(const a of [-.86,-.47,.64,.948]){
      m.cyl(tx+a,.954,tz-.534,.033,.031,.236,copper,6);
      m.cyl(tx+a,1.162,tz-.534,.157,.013,.478,0x218c5a,7);
    }
  }
  function architecture(p,s){
    const L=new Layer('hall-shell'),{m}=L,{w,d,h,width,depth,desk,room}=p;
    factoryFloor(L,p);
    m.box(-w,h/2,0,.21,h,depth,p.wall);
    m.box(-w,.57,0,.26,1.15,depth,desk?teal:ink);
    m.box(-w,1.19,0,.31,.083,depth,desk?pearl:amber);
    m.box(-w,h-.074,0,.32,.194,depth+.17,desk?pearl:ink);
    m.box(0,h-.074,d,width+.26,.194,.29,desk?pearl:ink);
    if(room===2){
      for(let i=0;i<11;i++){
        const y=1.4+i*.28;
        m.box(-w+.109,y,0,.015,.03,depth,0xe39766);
        for(let j=-4;j<=4;j++)m.box(-w+.11,y+.14,j*1.06+i%2*.53,.014,.275,.035,0xe39766);
      }
    }
    if(desk)home(L,p,s); else industrial(L,p,s);
    operations(L,p,s);
    const tint=[0x518892,0x7c7292,0x557390,0x304965,0xd2885a][room];
    ground.setVector3('tint',new V((tint>>16)/255,(tint>>8&255)/255,(tint&255)/255));
    ground.setVector2('bounds',new B.Vector2(w,d));
    return L.bake();
  }
  function computer(L,slot,r){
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
        const accent=tf>=40?0xc176ff:tf>=12?orange:tf>=4?mint:amber;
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
    m.cyl(0,0,-.128,.466,.431,.079,0x5bffb0,24,Q);
    m.cyl(0,0,-.171,.418,.418,.033,0x12c779,24,Q);
    for(const [z,col] of [[-.207,0x047558],[-.259,0xfffee9]]){
      const y=z<-.24?.022:-.017;
      m.box(0,y,z,.605,.163,.069,col);
      for(const k of [-1,1])m.box(0,y+.19*k,z,.166,.218,.069,col);
    }
    return m.make(scene,material,'hall-add',root);
  }
  const add=addKey();
  let bay,slotKey='',pads=[];
  function vacancies(s){
    // One boxed row can reserve four bays. Ordered RAM and other loose parts
    // never use a bay, including after their cardboard box has been opened.
    const count=s.rigs.length;
    const next=s.orders.reduce((n,o)=>n+(Rules.parts[o.id]?.count||0),count);
    const key=[p.room,count,next].join('/');
    if(key===slotKey)return;
    slotKey=key;
    remove(pads);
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
    add.position.y=bay.y+(p.desk?.89:bay.row?2.139:1.176)+.072*sin(t*3.8);
    const x=add.position.x-position.x,y=add.position.y-position.y,z=add.position.z-position.z;
    const depth=(-x*a+z*b)*d-y*c;
    if(depth<=0){
      add.setEnabled(false);
      return;
    }
    if(!add.isEnabled())add.setEnabled(true);
    const px=canvas.clientHeight/(2*depth*tangent);
    // Keep the badge legible from the overview, without covering neighbors
    // when inspecting the rack immediately beside the empty slot.
    const size=min(92/px,clamp(36/px,.95,p.desk?1.17:1.54));
    add.scaling.setAll(size);
    add.rotation.set(tilt,-yaw,0);
    pose.key={x:canvas.clientWidth/2+(x*b+z*a)*px,
      y:canvas.clientHeight/2-((-x*a+z*b)*c+y*d)*px,r:.535*px*size};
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
    focusIndex=-1;
    zoomLevel=1;
  }
  // Cut away the foreground to see the front panel of a selected rear rack.
  function reveal(){
    const first=Math.floor(focusIndex/p.cols);
    rows.forEach(({meshes},row)=>meshes.forEach(mesh=>mesh.setEnabled(row>=first)));
  }
  function show(s){
    if(!p||p.room!==s.room){
      p=floorplan(s.room);
      orient();
      remove(shell);
      rows.forEach(r=>remove(r.meshes));
      rows=[];
      roomKey='';
    }else if(pose&&focusIndex<0&&(pose.aspect<1)!==(canvas.clientWidth<canvas.clientHeight))orient();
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
    vacancies(s);
    selected=s.selected;
    marked=boxes3d[selected];
    markerMeshes.frame.setEnabled(!!marked);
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
    led.setFloat('time',t);
    placeKey(t);
    if(marked){
      markerMeshes.arrow.position.y=marked.y+marked.h+.18+.074*sin(t*4);
    }
  }
  function drag(dx,dy){
    if(!p)return;
    yaw=clamp(yaw-dx*2/max(340,canvas.clientWidth),.025,1.49);
    tilt=clamp(tilt+dy*1.7/max(340,canvas.clientHeight),.37,1.28);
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
      yaw=min(.435,yaw);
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
    const u=(x*2/canvas.clientWidth-1)*aspect*tangent, v=(1-y*2/canvas.clientHeight)*tangent;
    const dir=[b*u-a*c*v-a*d,d*v-c,a*u+b*c*v+b*d];
    const origin=[position.x,position.y,position.z];
    let chosen=-1, best=Infinity;
    for(let pass=0;pass<2&&chosen===-1;pass++)for(let index=0;index<boxes3d.length+(bay?1:0);index++){
      const vacant=index===boxes3d.length;
      if(pass&&nearKey<=22)return -2;
      const box=vacant?{...bay,w:1.055,h:.16,d:1.166}:boxes3d[index];
      const i=vacant?-2:index;
      if(Math.floor(index/p.cols)<Math.floor(focusIndex/p.cols))continue;
      const center=[box.x,box.y+box.h/2,box.z],half=[box.w/2,box.h/2,box.d/2];
      let lo=0,hi=Infinity;
      const margin=pass?min(.45,position.subtract(new V(...center)).length()*tangent*26/canvas.clientHeight):0;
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
    const points=services(p),result=[];
    if(marked)points.machine=[marked.x,marked.y+marked.h*.72,marked.z];
    for(const [id,xyz] of Object.entries(points)){
      const x=xyz[0]-position.x,y=xyz[1]-position.y,z=xyz[2]-position.z;
      const depth=(-x*a+z*b)*d-y*c;
      if(depth<=0)continue;
      const px=canvas.clientHeight/(2*tangent*depth);
      result.push({id,px,x:canvas.clientWidth/2+(x*b+z*a)*px,
        y:canvas.clientHeight/2-((-x*a+z*b)*c+y*d)*px});
    }
    if(key)result.push({id:'addRig',x:key.x,y:key.y,r:key.r});
    return result;
  }
  function pointToMachine(active){markerMeshes.arrow.setEnabled(!!marked&&active)}
  return {show,hide,update,drag,zoom,focus,pick,stations,pointToMachine};
}
window.createHall=createHall;
})();
