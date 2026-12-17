// Scenery beyond the worktop on wide screens.
(() => {
'use strict';
const W=Workshop,{shell,ink}=W;
function surroundings(m){
 m.box(0,-2.33,-.8,60,.13,30,0x577a88);
 for(let i=-16;i<=16;i++)m.box(i*1.06,-2.26,-.8,.024,.014,24,0x385565);
 m.box(15,2.68,2.34,14.5,11,.46,0x326f7d);
 m.box(-14,2.68,2.41,15,11,.44,0x326f7d);
 for(let side of [-1,1]){
   const edge=side===1?9.83:-9;
   for(let i=0;i<9;i++)m.box(edge,4.52-i*.76,2.069,5.5,.035,.051,0x194958);
   m.box(edge+side*1.865,2.16,-4,.18,12,13,0x245268);
   for(let i of [-1,1])m.box(edge+i*1.42,1,1.061,.134,8,.247,ink);
   for(let j=0;j<4;j++){
     const y=-1.22+j*1.573;
     m.box(edge,y,1.359,3.28,.172,1.36,0xcc8747);
     for(let k=0;k<2;k++){
       const x=edge-.657+k*1.314,col=[0x295367,0xb86c38,0x518487][(k+j)%3];
       shell(m,x,y+.634,1.333,1.21,1.084,1.1,.043,col);
       m.box(x,y+.66,.77,.64,.237,.04,0xffe5c1);
       m.box(x,y+.665,.731,.386,.045,.057,ink);
       m.box(x,y+1.098,1.332,1.233,.118,1.158,ink);
     }
   }
 }
 for(let i=0;i<8;i++)m.box(-6.64,i*.74,1.32,1.2,.703,1,0x236372);
 m.box(8.5,-1.131,-.31,4,2.12,4.602,0x325c6d);
 m.box(8.57,-.135,-.396,3.4,.201,4.582,0xd78f50);
 for(let j=0;j<3;j++){
   const x=8.29+j*.77;
   m.box(x,.013,-1.72,.52,.31,.23,0x263c49);
   m.cyl(x,.63,-1.72,.318,.086,1.163,0xff672e);
   m.cyl(x,.68,-1.72,.23,.177,.21,0xfff0c4);
 }
}
W.surroundings=surroundings;
})();
