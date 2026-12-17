// Hand-built scenery and components, in desk units. +Z points into the workshop.
(() => {
'use strict';
const {B,Model,TAU}=Workshop, {sin,cos,PI}=Math, H=PI/2;
const ink=0x172638,black=0x0d1b2a,steel=0x526579,silver=0xb0c4ce,white=0xfff3d9,
 mint=0x58ffd2,teal=0x137d80,gold=0xffbb38,orange=0xf56332,blue=0x2684ed;

function materials(scene){
 const vertexSource=`
 precision highp float;
 attribute vec3 position,normal;
 attribute vec4 color;
 uniform mat4 worldViewProjection,world;
 varying vec3 n,p,c;
 void main(){
   n=normalize(mat3(world)*normal);
   c=color.rgb;
   p=(world*vec4(position,1.)).xyz;
   gl_Position=worldViewProjection*vec4(position,1.);
 }`;
 const fragment=`
 precision highp float;
 varying vec3 n,p,c;
 uniform vec3 eye;
 uniform float bench;
 void main(){
   vec3 l=normalize(vec3(.69,.88,-.48));
   float diff=max(0.,dot(n,l));
   vec3 col=c*(vec3(.67,.74,.85)+vec3(.395,.325,.232)*diff+.045*n.y);
   col+=.04*pow(1.-abs(dot(n,normalize(eye-p))),3.);
   if(bench>.5){
     float k=p.x-.48*p.y+.65*p.z;
     float sunbeam=smoothstep(-.8,.6,k)*(1.-smoothstep(4.4,4.6,k));
     sunbeam*=.42+.58*smoothstep(.04,.12,abs(fract(.53*k)-.5));
     col*=vec3(.95,.97,1.)+.13*sunbeam;
     col+=vec3(.1,.053,.012)*sunbeam;
     float orangeLight=1.-smoothstep(.0,2.8,length(p-vec3(-3.7,2.5,-.3)));
     col+=vec3(.18,.083,.01)*orangeLight;
     if(p.z>2.25) col=mix(col,vec3(1.,.86,.62),.07);
   }
   if((c.g>.97&&c.b>.6&&c.r<.62)||(c.r>.98&&c.g>.89&&c.b<.6)) col=mix(col,c,0.9);
   gl_FragColor=vec4(mix(col,vec3(.46,.67,.78),.6*smoothstep(35.,80.,length(eye-p))),1.);
 }`;
 function mat(f,alpha){
  const m=new B.ShaderMaterial('enamel',scene,{vertexSource,fragmentSource:f},{attributes:['position','normal','color'],uniforms:['worldViewProjection','world','eye','bench'],needAlphaBlending:alpha});
  m.backFaceCulling=false;return m;
 }
 const solid=mat(fragment,false);
 const shade=mat('precision highp float; varying vec3 c; void main(){gl_FragColor=vec4(.05,.08,.15,c.r*.42);}',true);
 const bright=mat('precision highp float; varying vec3 c; void main(){gl_FragColor=vec4(c,.62);}',true);
 return {solid,shade,bright};
}
// Box with clipped corners and bevelled front and rear edges.
function shell(m,x,y,z,w,h,d,r,color){
 const a=w/2,b=h/2,t=Math.min(d*.34,r*.46);
 function ring(Z,k){
   return [[-a+r,-b+k],[a-r,-b+k],[a-k,-b+r],[a-k,b-r],[a-r,b-k],[-a+r,b-k],[-a+k,b-r],[-a+k,-b+r]].map(([X,Y])=>[x+X,y+Y,z+Z]);
 }
 const rings=[ring(-d/2,t),ring(-d/2+t,0),ring(d/2-t,0),ring(d/2,t)];
 m.face(rings[0].slice().reverse(),color);m.face(rings[3],color);
 for(let j=1;j<4;j++)for(let i=0;i<8;i++){
   const a=rings[j-1],b=rings[j],k=(i+1)%8;
   m.face([a[i],a[k],b[k],b[i]],color);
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
function shadow(m,x,y,z,w,d){
 for(let j=0;j<5;j++)m.box(x+.012*j,y+.001*j,z+.007*j,w+.04*j,.001,d+.037*j,0x3e0000);
}
function disk(m,x,y,z,r,c,d=.022,n=22){m.cyl(x,y,z,r,r,d,c,n,H)}
function screw(m,x,y,z,r=.038,c=silver){
 disk(m,x,y,z,r,c,.018,8);m.box(x,y,z-.012,r*1.4,r*.32,.007,ink,0,0,.7);
}
function blades(m,x,y,z,r,c,angle=0){
 for(let i=0;i<8;i++){
   const t=TAU*i/8+angle;
   m.group(x,y,z,0,0,t,o=>{
      o.face([[0,.08*r,0],[r*.32,r*.39,.02],[r*.29,r*.86,0],[0,.97*r,0],[-r*.28,r*.89,-.02],[-.06*r,.53*r,-.02]],c,true);
   });
 }
 disk(m,x,y,z-.015,r*.3,ink,.04);
 disk(m,x,y,z-.043,r*.17,c);
}
function fan(m,x,y,z,r,c,spinning=false){
 disk(m,x,y,z,r,black,.08);
 m.hoop(x,y,z-.045,r*.94,.024,c,28,H);
 if(!spinning)blades(m,x,y,z-.075,r*.91,c);
}
const glyphs={
 A:'25755',B:'65656',C:'34443',D:'65556',E:'74647',F:'74644',G:'34553',H:'55755',I:'72227',K:'55655',L:'44447',M:'57755',N:'57775',O:'25552',P:'65644',R:'65655',S:'34216',T:'72222',U:'55557',V:'55552',X:'55255',Y:'55222',Z:'71247','-':'00700','.':'00002','/':'11244',
 0:'75557',1:'26227',2:'61247',3:'71217',4:'55711',5:'74616',6:'34757',7:'71122',8:'75757',9:'75716'
};
function stamp(m,text,x,y,z,l,c){
 [...text].forEach((ch,k)=>[...(glyphs[ch]||'')].forEach((row,j)=>{
   for(let i=0;i<3;i++)if(row & (4>>i))m.box(x+(i+k*4)*l,y-j*l,z,l,l,.006,c);
 }));
}
function plant(m,x,y,z,s){
 m.group(x,y,z,0,0,0,o=>{
   o.cyl(0,.27*s,0,.25*s,.36*s,.54*s,0xe46940,12);
   o.cyl(0,.49*s,0,.39*s,.39*s,.13*s,0xff9753,12);
   o.cyl(0,.56*s,0,.33*s,.33*s,.02,0x593c35,12);
   for(let i=0;i<13;i++){
     const a=i*2.4,d=(i%3)*.135+.23;
     o.group(0,.51*s,0,0,a,0,v=>{
       const top=[0,s*(1.34-1.55*d),s*d*1.2],mid=[0,.56*s,d*s*.63],base=[0,0,0];
       v.face([base,[-.18*s,.49*s,d*s*.43],top,mid],i%2?0x299468:0x72bc56);
       v.face([base,mid,top,[.18*s,.49*s,d*s*.43]],i%2?0x62cd6a:0xa9df58);
     });
   }
 });
}
function workshop(m,s,narrow){
 // Worktop, inset desk mat and ruler.
 m.box(0,-.19,-.22,14,.33,4.28,0xa65b3e);
 for(let j=0;j<7;j++){
   const z=-2.04+j*.61;
   m.box(0,-.038,z,14,.076,.605,[0xe9a965,0xf3b66c,0xe6a466,0xe8a968][j%4]);
   for(let k=0;k<17;k++)m.box(sin(j*13+k*2)*6,.001,z+cos(k*1.68)*.26,.15+sin(j*k)*.33+.3,.002,.009,0xd79359);
 }
 m.box(0,.012,-.23,5.45,.022,3.47,0x15384c);
 m.box(0,.026,-.23,5.37,.012,3.39,0x22616a);
 for(let i=-13;i<=13;i++)m.box(i*.2,.033,-.23,.007,.002,3.2,0x418187);
 for(let i=-8;i<=8;i++)m.box(0,.033,i*.2-.23,5.2,.002,.007,0x418187);
 for(let i=0;i<101;i++)m.box(i*.05-2.5,.034,-1.86,.01,.002,i%5?.043:.095,0xa3dacc);
 m.box(0,-.34,-2.22,13.9,.13,.2,0x653e34);
 for(let i=-2;i<=2;i++){
   m.box(i*2.45,-1.15,-2.05,2.41,1.6,.12,0x166877);
   shell(m,i*2.45,-.64,-2.15,2.27,.48,.12,.048,0x288697);
   m.box(i*2.45,-.63,-2.27,.66,.072,.12,ink);
 }
 // Window on right and working wall.
 const wall=[0x4f939b,0x51719d,0xaa6446,0x315071,0x935c40][s.room];
 m.box(-3.35,3.75,2.7,11,13,.18,wall);
 for(let j=0;j<11;j++)m.box(-3.35,.2+j*.65,2.59,11,.02,.012,0x396077);
 m.box(0,.15,2.4,16,1,.4,0x255367);
 m.box(.05,2.92,2.41,4.22,4.35,.23,0x183649);
 m.box(.05,2.92,2.27,4.08,4.19,.095,0x346271);
 for(let i=0;i<19;i++)for(let j=0;j<19;j++)m.box(-1.83+.21*i,1+j*.21,2.215,.049,.05,.01,0x1b4253);
 // Sunlit view and distant buildings.
 for(let i=0;i<14;i++)m.box(6,i*.52,10,22,.54,.2,0xbfefff-i*0x060200);
 for(let i=0;i<16;i++){
  const x=1.4+i*.74,h=1.6+sin(i*12.76)*.62+((s.room===1||s.room===3)?(i%4)*.7:0);
  m.box(x,h/2+.45,6.1+i%3,.74,h,1,s.room===4?0xd99359:0x91bac9);
  for(let j=0;j<h-.3;j+=.3)m.box(x,.71+j,5.58+i%3,.52,.117,.02,0xbbe3e1);
 }
 for(let i=0;i<12;i++){
   if(s.room===0)m.ball(2.4+i*.39,1.53+sin(i*5)*.35,3.52,.69,.8,.69,[0x75bc63,0x9fd458,0x529d67][i%3],8,4);
   m.ball(3.8+i*.31,4.27+cos(i)*.18,8,.82,.43,.45,0xffffee,7,4);
 }
 for(let j=0;j<3;j++){
  m.box(2.22+j*2.06,3.38,2.39,.18,5.56,.32,0xffefc1);
  m.box(2.24+j*2.06,3.38,2.19,.07,5.56,.08,0xfff9e4);
 }
 for(let j=0;j<3;j++)m.box(4.28,.78+j*2.35,2.39,4.3,.15,.32,0xfde4b3);
 m.box(4.32,.72,2.06,4.64,.19,1.1,0xd68848);
 plant(m,3.45,.82,1.86,.95);
 plant(m,4.29,.82,1.96,.63);
 // Tools on hooks, loose extension lead and bins.
 for(let j=0;j<4;j++){
   const x=1.24+j*.19;
   m.cyl(x,3.37,2.06,.03,.03,.72,silver);
   m.cyl(x,3.59,2.06,.064,.064,.39,[orange,gold,teal,orange][j]);
   m.box(x,3.48,1.982,.045,.16,.012,white);
 }
 m.box(1.51,3.37,2.05,.88,.09,.24,ink);
 for(let j=0;j<4;j++)m.hoop(-1.44,3.07,2.06-j*.038,.428,.046,j%2?black:ink,32,H);
 m.box(-1.44,3.45,1.93,.13,.22,.29,orange);
 curve(m,[[-1.09,2.87,1.92],[-1.04,2.68,1.92],[-1.03,2.29,1.93]],.044,black);
 m.box(-1.03,2.28,1.93,.14,.23,.1,gold);
 m.box(-.12,4.02,1.93,4.78,.12,.8,0xbe7544);
 m.box(-.12,3.92,1.76,3.87,.071,.28,0xfff184);
 for(let i=0;i<6;i++){
   shell(m,-1.95+i*.72,4.32,1.91,.65,.5,.62,.06,[0xe57043,0x2e7e9b,0x1d4d5b][i%3]);
   m.box(-1.95+i*.72,4.35,1.59,.28,.12,.02,white);
 }
 // Storage on left, workshop lamp and a mug of pencils.
 for(let j=0;j<3;j++){
   m.box(-4.18,1.2+j*1.7,1.93,3.89,.14,.93,0xbb7449);
   for(let i=0;i<4;i++){
     let x=-5.68+i*.8,y=1.82+j*1.7;
     m.box(x,y,2.1,.75,1.11,.81,i%2===1?0xc08452:0x25546b);
     m.box(x,y+.2,1.68,.39,.17,.024,white);
     m.box(x,y+.19,1.66,.29,.056,.01,0x946953);
     m.box(x,y-.2,1.68,.26,.078,.026,ink);
   }
 }
 for(let i=0;i<2;i++)m.box(-5.96+i*3.61,2.06,1.72,.13,6,.25,ink);
 const x=-4.33;
 m.cyl(x,.09,.44,.42,.33,.18,orange,18);
 const joints=[[x,.1,.46],[x-.38,1.49,.52],[x+.42,2.98,.51]];
 for(let i=0;i<2;i++)m.line(joints[i],joints[i+1],.078,ink);
 for(const p of joints)disk(m,...p,.136,gold,.2);
 m.group(x+.52,2.88,.46,.13,0,.57,o=>{
   o.cyl(0,0,0,.55,.22,.6,orange,18);
   o.cyl(0,.36,0,.19,.19,.18,ink,14);
   o.hoop(0,-.31,0,.54,.04,0xffac49);
   o.ball(0,-.31,0,.42,.14,.42,0xfff28c,16,6);
 });
 m.cyl(3.45,.4,-.21,.28,.32,.77,0xf89a31,14);
 m.cyl(3.45,.79,-.21,.29,.29,.02,0x713339);
 for(let j=0;j<5;j++)m.cyl(3.45+sin(j*3)*.19,1.02,-.21+j*.04,.04,.04,.62+j*.08,[blue,ink,orange][j%3],8,0,0,(j-2)*.16);
}

function monitor(m,on,running){
 shell(m,0,.078,0,1.45,.14,.86,.06,ink);
 shell(m,0,.178,0,1.46,.14,.85,.06,white);
 shell(m,0,.45,.06,.51,.7,.47,.08,silver);
 shell(m,0,1.19,.12,2.25,1.63,.93,.135,0xb8bfbc);
 shell(m,0,1.23,-.09,2.39,1.72,.63,.135,white);
 shell(m,0,1.31,-.408,2.14,1.27,.074,.093,0x60707a);
 shell(m,0,1.31,-.452,2.01,1.16,.053,.09,0x132b3b);
 for(let j=0;j<25;j++)m.box(0,.81+j*.042,-.481,1.91,.015,.002,0x193b48);
 for(let i=0;i<11;i++)m.box(i*.058-.97,.515,-.408,.027,.092,.02,steel);
 m.box(.89,.522,-.413,.178,.068,.034,on?mint:orange);
 stamp(m,'K-01',-.16,.572,-.415,.021,ink);
 // Pixel face.
 let tint=running?0xffe755:mint;
 for(let x of [-.29,.29]){
   if(on)m.box(x,1.43,-.495,.12,.23,.014,tint);
   else{
     m.box(x,1.45,-.496,.21,.063,.01,tint);
     m.box(x-.085,1.4,-.496,.05,.095,.01,tint);m.box(x+.085,1.4,-.496,.05,.095,.01,tint);
   }
   m.box(1.5*x,1.216,-.497,.129,.05,.016,0xff8b74);
 }
 m.box(0,1.106,-.497,.312,.067,.02,tint);
 for(const x of [-.17,.17])m.box(x,1.165,-.497,.06,.071,.02,tint);
 // Compact keyboard.
 shell(m,0,.082,-1.08,1.94,.153,.7,.055,white);
 for(let j=0;j<4;j++)for(let i=0;i<13;i++){
   if(!j&&i>3&&i<9)continue;
   m.box((i-6)*.139+(!j&&i===3?.35:0),.182,-1.302+j*.146,i===3&&!j?.82:.124,.073,.129,
   i===0&&j===3||i===12&&j===1?orange:(i<2||i>10||j===3?steel:0xf0e5cb));
 }
}
function router(m,on){
 shell(m,0,.19,0,1.22,.34,.81,.08,white);
 m.box(0,.185,-.41,1.09,.21,.03,ink);
 for(let i=0;i<5;i++)m.box(-.42+i*.088,.18,-.434,.044,.055,.022,on?mint:gold);
 m.box(.317,.18,-.438,.27,.144,.04,blue);
 m.box(.317,.18,-.468,.19,.094,.022,black);
 for(let i=0;i<13;i++)m.box(-.41+.067*i,.363,.03,.03,.02,.37,steel);
 for(let i of [-1,1]){
   m.cyl(.46*i,.68,.3,.051,.042,.93,ink,10,0,0,-.2*i);
   m.cyl(.543*i,1.104,.3,.041,.042,.08,orange,10,0,0,-.2*i);
 }
}
function socket(m){
 shell(m,0,0,0,.51,.53,.17,.068,white);
 disk(m,0,0,-.092,.185,steel);
 disk(m,0,0,-.108,.145,ink);
 for(let j of [-1,1])m.box(.063*j,0,-.132,.036,.115,.027,silver);
}
const slots={cpu:[-.27,2.03,-.135],cooler:[-.27,2.03,-.32],ram:[.47,2.02,-.16],
 ssd:[.839,.55,-.29],psu:[-.52,.53,-.36],gpu:[-.04,1.2,-.38]};
function tower(m,on,server=false){
 const frame=server?0x4a6075:0xf6ecd6;
 for(let x of [-.96,.93])m.box(x,.104,0,.35,.19,1.02,ink);
 shell(m,0,1.59,.468,2.73,2.91,.32,.062,frame);
 shell(m,0,1.62,.29,2.49,2.62,.124,.058,0x142338);
 for(let y of [.227,2.976])shell(m,0,y,0,2.84,.16,1.35,.047,frame);
 for(let x of [-1.337,1.334])shell(m,x,1.6,0,.15,2.82,1.35,.042,frame);
 // Motherboard, printed paths and PCIe contacts.
 shell(m,-.06,1.819,.179,2.214,1.939,.12,.049,0x0f4e5c);
 for(let j=0;j<10;j++){
   const x=-1.032+j*.06,y=1.5+j*.036;
   const c=j%2?0x438991:0x327680;
   m.box(x,1.29,.113,.014,.59,.01,c);
   m.line([x,1.574,.114],[x+.36,1.94,.114],.009,c);
   m.box(x+.36,2.287,.115,.015,.7,.01,c);
   m.box(.17+j*.076,1.33,.11,.02,.74,.02,c);
   m.box(-.12,2.27+j*.046,.118,1.978,.016,.019,c);
   m.box(.94,1.62+j*.079,.064,.085,.032,.092,silver);
 }
 for(let x of [-1.095,.98])for(let y of [2.71,.93])screw(m,x,y,.084);
 for(let x of [-1.332,1.33])for(let y of [.29,2.91])screw(m,x,y,-.681,.047,steel);
 for(let x of [-.793,-.65,-.5,-.35,-.2,-.05,.1,.25,.4,.55])
   m.cyl(x,2.597,.047,.051,.05,.129,silver,10,H);
 for(let j=0;j<5;j++){
   m.box(-.925,1.86+j*.134,.013,.235,.107,.19,black);
   m.box(-.925,1.86+j*.134,-.099,.19,.055,.04,steel);
 }
 shell(m,-.27,2.03,.036,.79,.77,.155,.04,silver);
 m.box(-.27,2.03,-.059,.67,.65,.063,ink);
 m.box(-.27,2.03,-.094,.537,.52,.028,0xcc9044);
 for(let j=0;j<10;j++)m.box(-.51+.053*j,2.03,-.111,.02,.51,.008,gold);
 for(let x of [.35,.57]){
   m.box(x,2.047,.039,.15,.911,.148,ink);
   m.box(x,2.047,-.05,.036,.789,.044,gold);
   for(const j of [-1,1])m.box(x,2.047+.43*j,-.04,.15,.066,.161,silver);
 }
 m.box(-.04,1.272,-.014,1.61,.168,.266,ink);
 m.box(-.04,1.272,-.16,1.49,.045,.054,gold);
 m.box(-.04,1.081,.03,1.61,.07,.18,0x688c93);
 m.box(0,.902,-.096,2.56,.078,1.05,steel);
 m.box(0,.576,.021,2.455,.56,.126,0x1c3042);
 for(let i=0;i<7;i++)m.box(.48+i*.081,.546,-.126,.047,.364,.191,steel);
 m.box(-1.135,1.203,-.183,.13,.465,.26,steel);
 for(let j=0;j<5;j++)m.box(-1.135,1.02+j*.09,-.325,.08,.05,.02,black);
 // Status rail, network jack and lit power button.
 m.box(-1.336,1.46,-.69,.133,1.59,.038,ink);
 for(let y of [.546,1.858]){
   const col=y<1?ink:blue;
   m.box(-1.33,y,-.715,.284,.234,.148,col);
   m.box(-1.33,y,-.798,.18,.136,.05,black);
   m.box(-1.33,y-.045,-.831,.161,.031,.02,gold);
 }
 m.box(.136,2.976,-.683,.489,.08,.02,ink);
 for(let i=0;i<4;i++)m.box(.012+i*.091,2.976,-.697,.05,.035,.012,on?mint:steel);
 disk(m,.987,2.97,-.689,.171,ink,.063);
 disk(m,.987,2.97,-.73,.131,on?0x16c798:orange,.048);
 m.hoop(.987,2.97,-.764,.068,.013,white,20,H);
 m.box(.987,3.032,-.783,.025,.077,.034,white);
 // Two large fans on the side.
 m.group(1.426,1.571,0,0,-H,0,o=>{
   shell(o,0,0,0,1.24,2.596,.071,.048,ink);
   for(let y of [-.62,.62])fan(o,0,y,-.065,.57,on?mint:0x739199,on);
   o.box(0,0,-.136,.987,.094,.062,frame);
 });
}
function component(m,p,installed=false){
 const {slot}=p;
 const accent=p.tf>=210?0xff53a3:p.tf>=110?0x92f842:p.tf>=40?0xc176ff:p.tf>=12?0xff7060:p.tf>=4?mint:gold;
 if(slot==='cable'){
   const power=p.id==='powerCable',color=power?ink:blue;
   for(let i=0;i<3;i++)m.hoop(0,.055,-i*.055,.354-i*.047,.041,color,24,H);
   for(const side of [-1,1]){
     curve(m,[[side*.34,.13,0],[side*.438,.025,0],[side*.45,-.209,-.05]],.039,color);
     shell(m,side*.45,-.268,-.052,.155,.195,.153,.02,color);
     m.box(side*.45,-.238,-.135,.133,.047,.018,power?gold:mint);
     if(power)for(const pin of [-1,1])m.box(side*.45+pin*.041,-.41,-.052,.031,.097,.031,silver);
     else m.box(side*.45,-.412,-.052,.115,.103,.113,white);
   }
   m.box(0,.347,-.068,.134,.218,.2,power?gold:white);
 }else if(slot==='cpu'){
   const rim=[gold,0x52b3ff,mint,0xff8051,0xba84ff,0xff729f,0x52eeed][p.tier-1];
   shell(m,0,0,0,.69,.67,.083,.032,0x187463);
   shell(m,0,0,-.053,.591,.57,.042,.057,rim);
   shell(m,0,0,-.107,.498,.479,.08,.052,0xe4e4cd);
   for(let j=-4;j<=4;j++)for(let k of [-1,1]){
     m.box(.307*k,j*.063,-.063,.069,.037,.05,gold);
     m.box(j*.063,.305*k,-.064,.038,.069,.049,gold);
   }
   stamp(m,'K'+p.tier,-.114,.087,-.152,.036,steel);
 }else if(slot==='cooler'){
   shell(m,0,0,0,.788,.788,.32,.048,silver);
   for(let j=0;j<8;j++)m.box(0,0,-.132+j*.044,.824,.825,.021,steel);
   shell(m,0,0,-.19,.835,.835,.127,.064,ink);
   fan(m,0,0,-.27,.38,p.air>300?mint:0x6ac4e5,installed);
   for(const x of [-.351,.351])for(const y of [-.351,.351])screw(m,x,y,-.272,.025);
 }else if(slot==='ssd'){
   shell(m,0,0,0,.671,.46,.144,.046,ink);
   m.box(0,0,-.077,.531,.34,.022,0xf0e3c8);
   m.box(-.179,0,-.091,.119,.344,.02,orange);
   stamp(m,'SSD',-.051,.064,-.098,.025,ink);
   for(let i=0;i<5;i++)m.box(-.32,.125-.061*i,-.011,.113,.045,.075,gold);
 }else if(slot==='psu'){
   shell(m,0,0,0,1.143,.556,.65,.057,0x35465a);
   disk(m,-.227,0,-.327,.247,black);
   for(let i=0;i<4;i++)m.hoop(-.227,0,-.35,.068+i*.049,.012,steel,18,H);
   m.box(.29,0,-.333,.418,.327,.028,silver);
   stamp(m,String(p.psu),.147,.066,-.358,.026,ink);
   m.box(.278,-.104,-.359,.379,.044,.02,gold);
   for(let j=0;j<9;j++)m.box(-.43+j*.104,.278,0,.054,.01,.505,black);
 }else if(slot==='ram'){
   const trim=p.ram>=128?0xea5a84:p.ram>=64?0x9063c2:p.ram>=32?0xb76b21:p.ram>=16?0x2665cc:0x167869;
   shell(m,0,0,0,.274,.901,.148,.024,trim);
   for(let j=0;j<5;j++)m.box(0,.33-j*.158,-.089,.182,.129,.072,ink);
   m.box(.139,0,-.04,.036,.858,.15,gold);
   m.box(-.121,0,-.114,.033,.861,.05,mint);
   m.group(0,0,-.136,0,0,Math.PI/2,o=>{
     o.box(0,0,0,.417,.139,.01,0xfff5df);
     stamp(o,String(p.ram)+'G',-.044*String(p.ram).length-.02,.043,-.011,.022,ink);
   });
 }else if(slot==='gpu'){
   shell(m,0,0,0,1.963,.456,.383,.051,ink);
   const count=p.tf>=12?3:p.tf>=4?2:1;
   m.box(0,.185,-.204,1.923,.05,.05,accent);
   for(let i=0;i<count;i++)fan(m,-.692+i*.431,-.014,-.223,.178,accent);
   stamp(m,String(p.tf)+' TF',count===3?.4:.186,.033,-.204,.023,white);
   m.box(-.987,0,0,.066,.531,.457,silver);
   for(let i=0;i<17;i++)m.box(-.827+i*.094,.209,.101,.058,.109,.05,gold);
 }
}

Object.assign(Workshop,{shell,curve,shadow,blades,materials,workshop,monitor,router,socket,tower,slots,component,stamp,ink,blue,orange,gold,mint});
})();
