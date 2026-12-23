// Six little landscapes, drawn in local coordinates. No images or external fonts.
(() => {
'use strict';
const group=(x,y,v,r=0)=>'<g transform="translate('+x+' '+y+') rotate('+r+')">'+v+'</g>';
const each=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const box=(x,y,w,h,fill,r=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'"/>';
const dot=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
const path=(d,c,stroke='none',w=1)=>'<path d="'+d+'" fill="'+c+'" stroke="'+stroke+'" stroke-width="'+w+'"/>';
const line=(d,c,w=1)=>path(d,'none',c,w);
const star=(x,y,r)=>group(x,y,path('M0 -'+r+'Q0 0 '+r+' 0Q0 0 0 '+r+'Q0 0 -'+r+' 0Q0 0 0 -'+r,'#ffe999'));
const dark='#15334c',light='#fff4cf',amber='#ffc051',sky='#87f5f6';
const shelf=each(4,j=>group(0,j*26,box(0,22,66,4,'#8b4852')+
 each(9,i=>{const h=12+(i*5+j*7)%11;return box(2+7*i,22-h,6,h,['#ce5359','#e49245','#61aa96','#845676'][(i+j)%4],1)+box(3+7*i,25-h,4,2,light)})));
const pine=(x,y,r,c)=>group(x,y,path('M0 -'+r+'l'+r*.34+' '+r*.74+'h-'+r*.14+'l'+r*.23+' '+r*.26+'h-'+r*.86+'l'+r*.23+' -'+r*.26+'h-'+r*.14+'Z',c));
const peaks=(y,c)=>path('M0 '+y+'l26 -31 18 13 36 -30 51 40 28 -17 22 6 36 -24 18 11 30 -19 35 38V120H0Z',c);
const book=path('M-61 -20L0 0 61 -20V10L0 29 -61 10Z','#912c47',dark,3)+
 path('M-57 -26Q-26 -28 0 -5Q26 -28 57 -26V4Q27 2 0 21Q-27 2 -57 4Z',light,'#bc7957',2)+
 line('M0 -5V21M7 0Q33 -18 50 -17M7 8Q33 -10 50 -9M-7 1Q-33 -18 -50 -17M-7 9Q-33 -10 -50 -9','#dfae7b',2)+
 path('M27 -10l10 -3V9l-5 -2 -5 6Z','#dd3a49');
function library(){
 return box(0,0,300,112,'#4d2540')+box(72,0,156,108,'#804157')+
  each(3,i=>group(82+47*i,0,path('M0 92V25Q0 -11 41 19V92Z','#f9af53')+
   path('M4 87V26Q8 0 37 21V87Z','#ffdd8b')+line('M0 49H40M20 9V82','#d2794f',3)))+
  group(0,0,shelf)+group(234,0,shelf)+box(0,89,300,23,'#65394a')+box(0,89,300,4,'#ad5c48')+
  group(150,76,book)+group(86,19,path('M0 0L21 -6 25 10 3 21Z',light)+line('M7 4l10 -3M8 9l7 -2','#c4896f',2),-14)+
  star(129,19,10)+star(176,33,8)+star(208,19,11)+star(85,55,6);
}
function city(){
 const skyline=each(13,i=>group(i*24,0,box(0,(i*23)%51-4,25,104,['#b67975','#486185','#3c4b75','#66749a'][i%4])+
   each(4,j=>box(4,(i*23)%51+3+j*11,13,5,(i+j)%4===0?amber:'#354664'))));
 const bus=box(0,0,121,40,amber,8)+box(0,28,121,8,'#fc7043',3)+
   each(5,i=>box(5+i*23,5,19,18,dark,3)+line('M'+(13+i*23)+' 8l-5 9','#487592',3))+
   box(83,3,15,37,dark,2)+box(85,6,11,16,'#5fbed9',1)+
   [18,105].map(x=>dot(x,39,9,dark)+dot(x,39,4,'#94c5c8')).join('')+box(116,26,5,6,light);
 return box(0,0,300,112,'#ffa06a')+dot(136,16,45,'#ffdb8c')+skyline+
   box(0,69,300,43,'#223955')+box(0,69,300,5,'#6584a0')+each(9,i=>box(i*39,99,20,3,'#c3e9df'))+
   group(100,49,bus)+group(55,0,box(-4,0,8,90,dark)+box(-17,4,34,65,'#122343',8)+
    dot(0,16,8,'#805154')+dot(0,36,8,'#976245')+dot(0,56,9,'#78ffe0')+dot(0,56,5,'white'))+
   line('M250 83h30m-9 -8 9 8 -9 8','#7bfbe2',4);
}
function forest(){
 return box(0,0,300,112,'#ffe498')+dot(195,30,22,'#fff6c5')+peaks(56,'#99c8a1')+
   each(14,i=>pine(i*24,85,35+(i*9)%28,'#398578'))+
   path('M0 54Q80 89 135 67T300 48V120H0Z','#185859')+
   path('M135 70Q208 77 159 86T224 112H112Q87 102 142 87T135 70','#9cdee0')+
   [6,46,77,259,296].map((x,i)=>pine(x,112,60+(i*21)%48,'#0e3a43')).join('')+
   group(200,51,line('M-20 48L-11 0H12L21 48M-18 41L13 15M18 41L-13 15','#713040',5)+
   box(-17,-15,34,22,'#d96f43')+box(-11,-10,22,11,light)+path('M-26 -12 0 -30 26 -12Z','#9b3943')+
   line('M0 -30v-18m1 1l14 5 -14 4',dark,2))+
   line('M102 19q7 -2 10 4q5 -7 11 -5m14 -5q5 0 8 4q3 -4 8 -5',dark,2.5);
}
function reef(){
 const coral=(x,y,c)=>group(x,y,line('M0 0V-46M0 -12l-17 -12v-17M0 -19l18 -14v-25M-17 -30l-11 -8M18 -41l12 -9',c,7));
 return box(0,0,300,112,'#067b91')+path('M40 0h74l-45 108H0ZM150 0h26L91 103H68Z','#2095a3')+
   path('M0 80Q65 38 118 85T300 54V112H0Z','#0b526f')+
   each(13,i=>dot(15+(i*67)%270,4+(i*29)%83,1+i%3,'#72e2d7'))+
   coral(38,101,'#fc775c')+coral(257,96,'#e25982')+coral(288,116,'#ff9d65')+
   group(148,56,path('M-42 0Q-20 -48 25 -19L53 -32L48 -1L53 25L23 12Q-18 38 -42 0',amber,dark,3)+
    path('M-15 -23Q-24 3 -13 19L1 18Q-10 -1 0 -26ZM17 -23L11 16L24 12L28 -18Z',light)+
    dot(-28,-4,5,dark)+path('M-2 0L19 5 10 -8Z','#f86b3c'),-7)+
   path('M0 91Q55 81 99 99T210 97T300 92V120H0Z','#133457');
}
function polar(){
 return box(0,0,300,112,'#182c60')+
   each(3,i=>group(0,i*7,path('M0 17Q55 49 128 13T300 9Q212 -9 155 19T0 17',['#54e6b7','#5dc5ca','#628bbd'][i])))+
   dot(75,31,13,light)+star(157,6,4)+star(193,33,6)+star(101,17,4)+
   peaks(79,'#85cbe5')+peaks(94,'#5380bd')+box(0,74,300,38,'#365389')+
   group(146,70,box(-19,-27,41,25,'#fff2c3')+box(-28,-9,78,14,'#fffbdf')+
    box(-21,-33,45,9,'#ff7153')+box(-16,-21,35,7,dark)+line('M-13 -36v-21l19 6h-19',light,2)+
    path('M-50 -7L65 -12 45 14H-35Z','#ea4c49',dark,2)+line('M-44 1l97 -3',light,4))+
   path('M0 78l48 5 17 12 53 4 23 14H0ZM197 90l62 -12 45 3V112H135Z','#c7f3fc')+
   path('M0 86l41 9 -15 6 55 12H0ZM210 110l40 -13 30 5 20 -11v22Z','#82b7e4');
}
function stars(){
 return box(0,0,300,112,'#221d4e')+dot(181,116,97,'#403077')+dot(181,116,72,'#583d89')+
   each(45,i=>dot((i*79)%300,(i*i*13)%92,i%3?1:1.8,i%3?light:sky))+
   line('M17 39L56 16L82 36L138 18L161 40L228 17','#76c9ee',1.4)+
   star(17,39,6)+star(56,16,11)+star(82,36,6)+star(138,18,8)+star(161,40,6)+star(228,17,10)+
   peaks(115,'#131939')+group(207,87,line('M-20 19L-2 -16L20 20M-2 -16v34','#87bbc9',6)+
    group(0,-20,box(-40,-11,65,22,'#e1e4fb',4)+box(-48,-15,11,29,'#ffaf70',2)+
     box(-14,-12,11,24,'#8297d8')+box(25,-6,15,12,'#c292f3',2),32)+dot(-4,-22,9,'#665898')+dot(-4,-22,4,'#ffe7bc'));
}
const picture=[library,city,forest,reef,polar,stars].map(fn=>'<svg class="bp-scene" viewBox="0 0 300 112" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true" preserveAspectRatio="xMidYMid slice">'+fn()+'</svg>');
// Tile contents change with the draft. Icons show the actual state, labels
// keep every distinction readable without colour or animation.
const draw=(body,w=84,h=60,extra='')=>'<svg class="bp-sign" viewBox="0 0 '+w+' '+h+'" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round" '+extra+'>'+body+'</svg>';
const paint={
 page:i=>group(42,29,box(-20,-25,43,55,'#c99966',3)+box(-22,-27,43,54,light,3)+
   path('M7 -27h14v14Z','#db9955')+box(-15,-20,17,4,'#cf5551',2)+
   each(5,j=>box(-15,-9+j*7,24+((i+j)%3)*3,i===2?5:2.5,i===2?'#abb0ab':'#635367',1))+
   (i===1?path('M-13 -9Q-4 -13 0 -6Q8 -14 12 -5Q21 1 11 7Q12 19 1 12Q-8 22 -12 12Q-22 9 -16 -1Z','#29264f')+
    dot(15,15,2,'#27254b')+dot(-16,-13,3,'#27254b'):i===2?each(4,j=>line('M-20 '+(j*7-6)+'l42 2','#d4cfbc',4)):''),
    i===2?6:-6),
 book:i=>group(42,30,box(-23,-26,46,52,dark,4)+box(-22,-25,43,49,['#ac544a','#477b76','#b97a40','#733459'][i],4)+
   box(-16,-26,3,50,amber)+box(-8,-14,24,14,light,1)+each(2,j=>line('M-4 '+(-9+5*j)+'h16',dark,1.6))+
   star(4,12,6)+box(-20,20,39,4,light,2),-4+i*2),
 voice:(i,v)=>each(13,j=>{const h=5+Math.abs(Math.sin((j+1)*[1.6,.34,.7][v]))*[12,40,27][v];
   return box(j*6+4,30-h/2,4,h,['#79559b','#125d7c','#bb5132'][v],2)}),
 signal:(i,v)=>box(24,0,36,60,dark,8)+each(3,j=>dot(42,11+19*j,8,j===v?['#ff5942','#ffd645','#50f7aa'][j]:'#48576b')+
   (j===v?line('M18 '+(11+19*j)+'h-8M66 '+(11+19*j)+'h8',dark,3)+dot(40,10+19*j,2,'white'):'')),
 bus:i=>box(5,10,74,37,'#ffc450',6)+box(6,35,72,10,'#df4e49',2)+each(4,j=>box(10+16*j,14,14,18,dark,2)+
   (i===1||!j?dot(17+j*16,21,4,light)+box(11+j*16,25,12,6,light,2):''))+
   each(2,j=>dot(19+45*j,47,7,dark)+dot(19+45*j,47,3,'#a8c7ce'))+(i===2?line('M23 5l37 50M23 55L60 5','#da2b39',6):''),
 stop:i=>box(37,9,8,48,dark)+box(24,53,34,5,dark)+box(21,3,40,37,'#1d5b89',5)+
   box(25,7,32,29,light,2)+line('M31 22H52M45 15l7 7 -7 7',dark,3)+each(i+1,j=>dot(31+j*6,31,2,'#db7534')),
 seed:i=>box(14,52,56,5,'#926040',3)+line('M42 53v-'+[12,22,36,44][i],'#a86c3b',6)+
    (i<2?group(42,45-i*8,path('M0 0Q-21 0 -20 -13Q-3 -14 0 0M0 -3Q22 -6 23 -23Q3 -21 0 -3Z','#58ad64')):
    dot(28,26,15,i===2?'#167554':'#d75f37')+dot(56,24,16,i===2?'#4ab667':'#fd9844')+dot(42,15,15,i===2?'#96cc4b':'#ffd464')),
 tree:i=>box(11,51,62,6,'#98603e',3)+(i===0?line('M42 52V32','#78613f',5)+
   path('M42 42Q14 43 13 20Q42 20 42 42M42 32Q68 25 68 3Q39 4 42 32Z','#56bd51','#114e33',2):
   i===1?path('M20 48L26 21H57L63 49 51 45 43 52 28 45 12 50Z','#a5512a')+box(25,18,33,9,'#f4bc69',3)+line('M33 33v9m15 -9v12','#703410',3):
    line('M42 52V5M42 29l-17 -15M42 23l14 -9v-8M42 41l20 -12M25 15V7','#996646',5)),
 camera:(i,v)=>box(38,30,8,26,dark)+box(28,52,28,5,dark)+group(42,29,box(-11,-12,30,24,'#26445e',5)+
   box(-21,-14,11,28,'#d99244',2)+line('M-27 -7l-7 7 7 7','#246b5a',3)+dot(9,0,5,sky),v*90),
 fish:i=>(i===0?[[18,21],[32,43],[47,12],[59,30],[67,48]]:i===1?[[43,30]]:[]).map(([x,y])=>
   group(x,y,'<g transform="scale('+(i===0?.43:1.12)+')">'+path('M-27 0Q-7 -27 14 -6L27 -16V16L14 6Q-7 27 -27 0',amber,dark,2)+dot(-14,-2,3,dark)+'</g>')).join('')+
   (i===2?path('M4 34Q16 20 34 18L42 8 48 19Q60 24 79 9L76 34Q58 28 42 36T4 34','#486683')+line('M16 48h37m-8 6h28',sky,3):''),
 sonar:(i,v)=>dot(42,30,29,dark)+each(v+1,j=>line('M'+(42-(j+1)*8)+' 30a'+((j+1)*8)+' '+((j+1)*8)+' 0 1 1 '+((j+1)*16)+' 0a'+((j+1)*8)+' '+((j+1)*8)+' 0 0 1 -'+((j+1)*16)+' 0',sky,1.8))+
   line('M42 30l18 -16','#fff',3)+dot(42,30,3,light),
 coral:i=>group(43,55,'<g transform="scale('+(.92-i*.1)+')">'+line('M0 0v-49m0 37l-20 -16v-7M0 -26l20 -12v-11M0 -5l31 -16M-20 -28l-10 -8',['#f47856','#ff9841','#d74d73','#9255b4'][i],7)+'</g>')+
   line('M10 5v43l-4 -5m4 5 4 -5',dark,2),
 ice:(i,v)=>box(6,4,72,52,'#86caec',8)+line('M8 14l16 -6m30 40 20 -6M15 34l8 -3M58 12l6 2',light,3)+
   line('M45 4L35 19 50 33 34 56',dark,[2,7,15][v]),
 ship:i=>group(36,40,box(-12,-26,22,19,'#3c5474')+box(-19,-16,39,10,'#a3dfff')+
   path('M-28 -6L35 -10 25 7H-20Z','#dc4c42',dark,2)+each(i+1,j=>dot(j*8-15,0,2,light))+line('M-26 13h53','#468bbc',4)),
 compass:i=>dot(42,30,27,dark)+(i===0?dot(42,30,6,amber)+line('M30 18q-12 12 0 24m24 0q12 -12 0 -24M35 24q-7 6 0 12m14 -12q7 6 0 12',light,2):
    i===1?line('M22 30l8 -10 5 20 8 -26 6 30 9 -20 6 7',light,3):line('M42 13v17l-12 7M22 26a20 20 0 1 1 1 12m-5 -18 3 9 10 -5',light,3)),
 scope:(i,v)=>group(41,31,line('M-14 25L0 0 14 25M0 1v21',dark,4)+
    group(0,0,box(-24,-8,40,16,'#8b68bb',2)+box(-30,-10,8,20,dark,2)+box(16,-4,12,8,amber,1),15+30*v)+dot(0,1,6,dark)),
 star:i=>box(4,3,76,54,'#251d4a',6)+(i===0?star(25,32,17)+star(58,24,14):i===1?star(41,30,24):
   dot(42,30,17,'#8052a0')+dot(42,30,9,'#cd91ed')+line('M12 30H72',light,3)),
 sky:i=>{
   const edges=[57,19,71,34,57],y1=edges[i],y2=edges[i+1];
   const points=[[[14,34],[42,61],[62,18],[86,32]],[[22,12],[52,60],[65,33],[82,64]],
     [[14,45],[42,76],[57,20],[76,37]],[[25,67],[41,38],[58,47],[80,22]]][i];
   return box(0,0,100,90,'#19183f')+each(16,j=>dot((j*13+i*19)%100,(j*j*13+11)%90,1.1,sky))+
    line('M0 '+y1+'L'+points.map(a=>a.join(' ')).join(' ')+'L100 '+y2,'#69c6f5',1.7)+points.map(([x,y])=>star(x,y,8)).join('');
 }
};
const symbol=(key,state,value)=>key==='sky'?draw(paint.sky(state),100,90,'preserveAspectRatio="none"'):draw(paint[key](state,value));
window.ProjectArt={picture,symbol};
})();

