// The hall uses the same bay coordinates for tap targets, labels and mesh placement.
// Long rows are batched. The detailed chassis is reserved for the four garage bays.
(() => {
'use strict';
const W=Workshop, {model,shell,blades,stamp,monitor,ink,blue,mint,gold,orange}=W;
const black=0x0d1826,slate=0x34465f,steel=0x546e85,ice=0xacc2ce,snow=0xe4e9e9,oak=0xcf8147;
const H=Math.PI/2;
const themes=[
 {wall:0x697981,trim:0x243849,floor:0x859296,accent:0xff9e30,sky:0x98d4ed,ground:0x31455b},
 {wall:0x934836,trim:0x242f3a,floor:0xa76b48,accent:0xe88549,sky:0xef9772,ground:0x4c4052},
 {wall:0x597487,trim:0x20334a,floor:0x657b8d,accent:0x60d4dd,sky:0x37789f,ground:0x2b465b},
 {wall:0x30435f,trim:0x101c30,floor:0x30425e,accent:0x4d9eff,sky:0x1e3f79,ground:0x182640},
 {wall:0xcd9868,trim:0x354452,floor:0x958473,accent:0xff7437,sky:0xfec68a,ground:0x684638}
];
function placed(m,name,x,y,z,scale,ry=0){
 m.group(x,y,z,0,ry,0,o=>model(o,name,scale));
}
function resize(m,scale,draw){
 const start=m.pos.length;draw(m);
 for(let i=start;i<m.pos.length;i++)m.pos[i]*=scale;
}
function desk(L,x,z,width,h,depth){
 const {m}=L;
 L.shade(x,.015,z,width+.71,depth+.693,.71);
 m.box(x,h-.136,z,width-.061,.103,depth-.028,ink);
 m.box(x,h-.066,z,width,.132,depth,oak);
 for(const sign of [-1,1]){
   const X=x+sign*(width/2-.53);
   m.box(X,h*.429,z,.87,h*.86,depth-.14,slate);
   for(let i=0;i<3;i++){
     m.box(X,.163+i*.234,z-depth*.5+.063,.832,.219,.073,steel);
     m.box(X,.206+i*.234,z-depth*.5+.016,.348,.037,.055,ink);
   }
   L.shade(X,.019,z-.106,1.41,depth+.46,.72);
 }
}
function cityWindow(L,x,y,z,w,h,t,night){
 const {m}=L;
 m.box(x,y,z,w+.18,h+.218,.13,black);
 L.lit(x,y,z-.081,w,h,.03,t.sky);
 const num=Math.ceil(w/.45);
 for(let i=0;i<num;i++){
   const width=w/num,X=x-w/2+(i+.5)*width,height=h*(.18+.41*Math.abs(Math.sin(i*1.92+.41)));
   const Y=y-h/2;
   m.box(X,Y+height/2,z-.11,width*.94,height,.052,night?0x294463:i%2?0x7397ac:0x9eb5bd);
   m.box(X,Y+height,z-.11,width*.95,.039,.068,snow);
   if(i%2)m.box(X,Y+height+.07,z-.1,width*.37,.115,.036,steel);
   for(let j=0;j<height/.192-1;j++)L.lit(X,Y+.164+.192*j,z-.141,width*.65,.058,.021,(j+i)%3?night?0x44729e:0x527b92:0xffd397);
 }
 for(let i=0;i<=4;i++)m.box(x+(i/4-.5)*w,y,z-.198,.067,h+.181,.146,ink);
 m.box(x,y+.203*h,z-.19,w,.069,.163,ink);
 m.box(x,y-h*.5,z-.164,w+.283,.121,.393,ice);
}
function shellRoom(L,p,t){
 const {m}=L,{w,d,h,width,depth,room}=p;
 m.box(0,-.244,0,width+.23,.47,depth+.23,ink);
 m.box(0,-.209,-d-.09,width+.202,.048,.087,steel);
 for(const sign of [-1,1])for(let i=0;i<3;i++)m.box(sign*(w-.29-i*.153),-.223,-d-.14,.078,.21,.018,t.accent,0,0,-.38);
 m.box(0,-.037,0,width,.074,depth,t.floor);
 const rows=Math.ceil(depth/(room===1?.43:1.33)),cols=Math.ceil(width/(room===1?3.06:1.34));
 for(let j=1;j<rows;j++)m.box(0,.002,-d+j*depth/rows,width,.004,.014,slate);
 for(let i=1;i<cols;i++)m.box(-w+i*width/cols,.003,0,.013,.004,depth,slate);
 for(const [x,z,W,D] of [[0,d,width+.233,.233],[-w,0,.233,depth+.233]]){
   m.box(x,h/2,z,W,h,D,t.wall);
   m.box(x,h,z,W+.07,.146,D+.07,t.trim);
   m.box(x,.33,z,W+.038,.66,D+.038,t.trim);
   m.box(x,.659,z,W+.051,.053,D+.051,t.accent);
 }
 for(let i=0;i<4;i++)m.box(-w+.138,.87+i*.109,.07,.05,.061,depth-.14,steel);
 m.box(-w+.145,h-.167,-d+.071,.096,.113,depth*.08,t.accent);
 L.shade(0,.007,d-.09,width*1.7,1.28,.64);
 L.shade(-w+.01,.008,0,1.22,depth*1.7,.64);
 if(room===1)for(let i=0;i<14;i++)m.box(0,.72+i*.212,d-.121,width,.018,.012,0xbc7c5d);
 const span=width-3.42;
 const n=room<2?2:4;
 for(let i=0;i<n;i++){
   const pitch=span/n,X=-w+pitch*(i+.5)+.218;
   if(room===0&&i===0){
     m.box(X,2.215,d-.151,pitch-.16,2.439,.142,slate);
     for(let j=0;j<9;j++)m.box(X,1.285+j*.238,d-.231,pitch-.302,.019,.016,ink);
     placed(m,'tools',X+1.45,.54,d-1.359,.554);
     m.box(X,3.561,d-.37,pitch-.1,.142,.439,ink);
     L.lit(X,3.49,d-.542,pitch-.292,.049,.084,0xffdea2);
   }else cityWindow(L,X,2.354,d-.169,pitch-.322,2.124,t,room===3);
 }
 if(!p.desk){
   for(const sign of [-1,1]){
     const X=sign*(w-.65);
     for(let j=0;j<3;j++){
       m.cyl(X+j*.183,h*.5,d-.427,.074,.074,h-.173,j===0?t.accent:steel);
       m.box(X+j*.183,h-.39,d-.51,.203,.173,.155,ink);
     }
   }
   for(const [i,slot] of p.slots.entries()){
     const {x,z}=slot;
     m.box(x,.052,z,1.12,.098,1.45,ink);
     for(const sign of [-1,1])m.box(x+sign*.506,.106,z,.04,.016,1.373,steel);
     if(i%p.cols===0){
       m.box(0,.017,z-.828,p.span,.024,.041,t.accent);
       for(let j=0;j<p.cols;j++)m.box(-p.span*.5+j*1.13,.022,z-.925,.65,.026,.052,ice);
     }
   }
 }else{
   for(let row=0;row<p.rows;row++){
     const {z}=p.slots[row*p.cols];
     desk(L,0,z,p.span+.397,.889,1.61);
     for(const slot of p.slots.slice(row*p.cols,row*p.cols+p.cols)){
       m.box(slot.x,.897,z,1.318,.017,1.389,0x174349);
       for(let k=0;k<9;k++)m.box(slot.x+(k-4)*.127,.908,z-.626,.016,.006,k%2?.054:.09,0x83b9b6);
       m.box(slot.x,.9,z+.673,1.11,.073,.074,ink);
     }
   }
   placed(m,'plant',-w+1.556,0,d-.939,.886);
   placed(m,'lamp',-2.87,.884,p.slots[0].z+.55,.45);
   placed(m,'plant',w-2.01,0,.113,.649);
   const rack=-w+1.39;
   for(let j=0;j<2;j++){
     m.box(rack,.215+j*.416,d-1.716,.956,.406,.707,j?slate:oak);
     m.box(rack,.24+j*.416,d-2.071,.412,.113,.021,snow);
   }
 }
}
function stations(L,p,s,pos,t){
 const {m}=L;
 const [cx,,cz]=pos.computer;
 desk(L,cx,cz,2.46,.89,1.58);
 m.group(cx,.899,cz+.32,0,-.18,0,o=>resize(o,.568,o=>monitor(o,false)));
 placed(m,'keyboard',cx-.02,.9,cz-.42,.537,-.09);
 placed(m,'mug',cx+.875,.89,cz-.133,.49);
 placed(m,'plant',cx-.945,.89,cz+.257,.429);
 for(const [id,isAC] of [['grid',false],['cooling',true]]){
   const [x,y,z]=pos[id];
   for(const side of [-1,1]){
     const a=z+side*.273;
     m.line([-p.w+.232,.063,a],[-p.w+.232,y,a],.061,steel);
     m.line([-p.w+.232,y,a],[x,y,a],.097,steel);
     m.cyl(-p.w+.232,.746,a,.078,.078,.141,ink);
   }
   m.group(x,y,z,0,-1.07,0,o=>{
     const w=isAC?1.919:1.615;
     shell(o,0,0,.07,w,1.387,.499,.092,ink);
     shell(o,0,0,-.162,w-.088,1.304,.154,.047,isAC?snow:gold);
     if(isAC){
       o.cyl(.275,0,-.244,.547,.547,.041,black,24,H);
       blades(o,.275,0,-.287,.514,mint);
       for(let j=0;j<5;j++)o.box(-.552,.003-j*.093,-.243,.474,.047,.025,steel);
       o.box(-.548,.311,-.246,.465,.367,.052,ink);
       stamp(o,String(s.coolers+1),-.611,.41,-.284,.052,mint);
     }else{
       o.box(0,.324,-.233,1.245,.365,.066,ink);
       for(let j=0;j<6;j++)o.box(-.471+.187*j,.322,-.277,.103,.138,.04,s.tripped.some(Boolean)?orange:mint);
       const n=Math.min(6,s.lines.length);
       for(let j=0;j<n;j++){
         const dx=1.266/n,X=(j-(n-1)*.5)*dx;
         o.box(X,-.236,-.255,dx*.927,.656,.058,slate);
         o.box(X,-.233,-.29,dx*.559,.441,.049,black);
         o.box(X,s.tripped[j]?-.358:-.123,-.367,dx*.655,.171,.144,s.tripped[j]?orange:snow);
       }
     }
   });
 }
 const [x,,z]=pos.delivery;
 const open=s.door;
 m.box(x,1.667,z+.105,2.943,3.336,.281,black);
 for(let j=open?8:0;j<10;j++){
   m.box(x,.176+j*.304,z-.04,2.696,.299,.126,steel);
   m.box(x,.29+j*.304,z-.11,2.672,.024,.024,ice);
   if(j===5)for(let k=-1;k<2;k++)L.lit(x+k*.819,1.679,z-.116,.718,.164,.04,0x90d0ef);
 }
 for(let i=0;i<12;i++)m.box(x+(i-5.5)*.218,.011,z-.205,.135,.013,.33,i%2?ink:gold);
 for(const sign of [-1,1]){
   m.box(x+sign*1.418,1.601,z-.093,.14,3.206,.248,ink);
   m.box(x+sign*1.418,.582,z-.193,.171,1.16,.167,orange);
 }
 shell(m,x,3.227,z-.103,3.032,.366,.413,.059,ink);
 L.lit(x,3.239,z-.324,2.464,.106,.023,open?mint:0xffd184);
 const ready=s.orders.filter(o=>o.left<=0).length;
 for(let j=0;j<Math.min(4,1+ready);j++){
   const X=x+.682-(j%2)*.775,Y=.298+.59*Math.floor(j/2),Z=z-.764;
   m.box(X,Y,Z,.701,.576,.657,0xd48d50);
   m.box(X,Y,Z,.147,.583,.661,0xfadba3);
   m.box(X-.167,Y+.066,Z-.331,.151,.116,.014,snow);
   if(!j)L.shade(X,.011,Z,1.329,1.184,.62);
 }
 const [X,,Z]=pos.city;
 L.shade(X,.013,Z,3.24,2.39,.78);
 shell(m,X,.373,Z,1.87,.747,1.263,.096,slate);
 shell(m,X,.738,Z,2.407,.146,1.694,.048,black);
 m.box(X,.822,Z,2.307,.029,1.617,0x286479);
 L.lit(X,.745,Z-.856,1.706,.054,.04,t.accent);
 for(let i=0;i<5;i++){
   const x=X+(i-2)*.428,h=[.285,.492,.75,1.051,.625][i],z=Z+.142*Math.sin(i*1.67);
   m.box(x,.836+h*.5,z,.334,h,.463,i===s.room?t.accent:0x7db9ca);
   for(let j=1;j<h/.154;j++)m.box(x,.84+.154*j,z-.239,.261,.07,.021,slate);
 }
 for(let i=-4;i<=4;i++)m.box(X+i*.224,.844,Z-.578,.168,.023,.047,snow);
}
function interior(L,p,s,pos){
 const theme=themes[p.room];
 shellRoom(L,p,theme);stations(L,p,s,pos,theme);
 return theme.ground;
}
function garagePC(L,slot,r){
 const {m}=L,{x,y,z}=slot;
 L.shade(x,y+.015,z,1.49,1.376,.72);
 m.group(x,y,z,0,.074,0,o=>resize(o,.397,o=>{
   W.tower(o,false,false,r.parts,null);
   for(const [k,id] of Object.entries(r.parts)){
     if(!id||k==='cpu'&&r.parts.cooler||!W.slots[k])continue;
     o.group(...W.slots[k],0,0,0,v=>W.component(v,Rules.parts[id],false));
   }
 }));
 L.lit(x+.299,y+1.223,z-.38,.161,.056,.039,r.on?mint:gold,r.on);
 return {x,y,z,w:1.197,h:1.273,d:.711};
}
Object.assign(W,{interior,garagePC});
})();
