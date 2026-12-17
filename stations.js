// Physical navigation points on either side of the workbench.
(() => {
'use strict';
const W=Workshop,{shell,stamp,ink,mint,orange,gold}=W;
function stations(m,s){
 // Breaker cabinet to the left of the monitor.
 const tripped=s.tripped.includes(true);
 m.group(-5.329,1.37,.86,0,-.17,0,o=>{
   shell(o,0,0,0,1.32,2.62,.44,.075,0xc4ced2);
   shell(o,0,.11,-.25,1.16,1.83,.12,.06,ink);
   for(let j=0;j<3;j++){
     const x=j*.325-.325;
     shell(o,x,.19,-.33,.27,.91,.14,.03,0xf3ebcf);
     o.box(x,.17,-.408,.171,.62,.066,ink);
     o.box(x,tripped?-.02:.36,-.542,.223,.18,.3,tripped?orange:mint);
   }
   stamp(o,'220 V',-.4,.919,-.327,.043,gold);
   o.box(0,-.545,-.339,.844,.177,.08,tripped?orange:mint);
   for(let i=0;i<10;i++)o.box(i*.102-.462,-.974,-.227,.05,.186,.03,ink);
 });
 // A small relief map of the current building and the surrounding district.
 m.group(4.48,.15,.63,0,.17,0,o=>{
   shell(o,0,.09,0,1.734,.238,1.15,.055,ink);
   o.box(0,.221,0,1.603,.081,1.07,0x7abd78);
   o.box(0,.266,-.316,1.606,.022,.121,0x54637a);
   for(let j=0;j<10;j++)o.box(-.733+j*.16,.286,-.31,.078,.012,.017,0xfff6d2);
   for(let j=0;j<6;j++){
     const x=j*.254-.63,h=.246+Math.abs(Math.cos(j*7.34))*.614;
     o.box(x,.28+h*.5,.146,.211,h,.25,[0xf8c265,0x479cb8,0x528ac3][j%3]);
     for(let i=0;i<h-.15;i+=.114)o.box(x,.417+i,.011,.17,.054,.02,0xffedb0);
   }
   o.ball(0,1.463,0,.235,.235,.145,orange,16,8);
   o.cyl(0,1.241,0,.013,.183,.322,orange);
   o.cyl(0,1.465,-.134,.091,.091,.035,0xffeedb,14,Math.PI/2);
   stamp(o,'CITY',-.244,.161,-.587,.032,mint);
 });
 // Garage exit. A yellow threshold leads to the van.
 m.group(6.643,2.018,1.4,0,.259,0,o=>{
   shell(o,0,0,0,2.853,4.764,.34,.082,0x243848);
   for(let j=0;j<9;j++){
     o.box(0,-1.8+j*.416,-.21,2.442,.409,.08,0x7796b3);
     o.box(0,-1.64+j*.416,-.259,2.442,.027,.036,0xabccdb);
   }
   for(let i of [-1,1])for(let j=0;j<12;j++)o.box(i*1.313,-1.916+j*.33,-.236,.16,.183,.033,gold,0,0,.43);
   o.box(0,2.01,-.217,2.27,.21,.018,0xffeda4);
   o.box(0,.707,-.274,2.09,.629,.074,ink);
   stamp(o,'DELIVERY',-.805,.84,-.321,.053,gold);
   o.box(0,-.337,-.331,.79,.188,.193,ink);
   o.box(0,-.337,-.432,.56,.113,.107,gold);
   if(s.orders.some(o=>o.left<=0)){
     o.box(0,-1.41,-.853,1.16,1.167,1.002,0xe19543);
     o.box(0,-1.387,-.852,.228,1.182,1.042,0xffdd93);
     o.box(-.244,-1.368,-1.38,.543,.398,.01,0xfff5cb);
     for(let j=0;j<11;j++)o.box(j*.041-.45,-1.31,-1.39,j%2?.023:.01,.197,.024,ink);
   }
 });
 // Continue the workshop outside the opening view, even on ultra-wide screens.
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
W.stations=stations;
})();
