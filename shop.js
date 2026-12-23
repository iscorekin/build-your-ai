// In-world catalogue. Illustrations and the address bar are entirely local.
(() => {
'use strict';
const R=Rules,{recommend,fmt,money,rigName}=SiliconGuide;
const categories=['Видеокарты','Детали','Системы','Продажа','Корзина','Кабели'];
const tabFor=slot=>slot==='kit'?2:slot==='cable'?5:slot&&slot!=='gpu'?1:0;
const routes=['gpu','parts','systems','trade-in','cart','cables'];
const inventory=Object.values(R.parts).filter(p=>!p.internal&&!p.legacy);
const buttons={
  back:'<path d="m9 5-7 7 7 7M3 12h17"/>',
  close:'<path d="m6 6 12 12M18 6 6 18"/>',
  secure:'<rect x="5" y="10" width="14" height="11" rx="3"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>',
  wallet:'<path d="M20 8H5a2 2 0 0 1-.3-4L16 2v6M3 6v12q0 3 3 3h14v-5"/><path d="M21 11h-5a2.5 2.5 0 0 0 0 5h5z"/>',
  truck:'<path d="M3 16V5h11v11M14 9h4l4 4v3h-2m-5 0H9"/><circle cx="6" cy="17" r="2.4"/><circle cx="18" cy="17" r="2.4"/>',
  cart:'<path d="M2 4h3l3 12h11l3-9H6"/><circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/>',
  buy:'<path d="M2 4h3l3 12h11l3-9H6"/><circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/><path d="M11 11h5m-2.5-2.5v5"/>',
  swap:'<path d="m15 4 5 5H3m6 11-5-5h17"/>',
  bolt:'<path fill="currentColor" stroke="none" d="M14 1 3 14h8l-1 9 11-14h-8z"/>',
  check:'<path d="m4 12 5 5L20 6"/>'
};
const glyph=name=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+buttons[name]+'</svg>';
const logo='<svg viewBox="0 0 48 40" aria-hidden="true"><path fill="#532dff" d="M4 9h21L35 1h11l-5 17-21 19H6l11-13H5l-5-6h21l4-4H9z"/><path fill="#92e51d" d="m36 25-3 13H22z"/><circle fill="#fff" cx="35" cy="11" r="3"/></svg>';
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const use=(id,transform='')=>'<use href="#bl-'+id+'" transform="'+transform+'"/>';
const path=(d,c)=>'<path d="'+d+'" fill="'+c+'"/>';
const rect=(x,y,w,h,c,r=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'"/>';
const circ=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
const group=(matrix,body)=>'<g transform="'+matrix+'">'+body+'</g>';
const ink='#121a30',steel='#3c5069',foil='#e4f1ff',metal='#a8bdd6',gold='#ffc850',aqua='#55fadd';
const paints=['#178c86','#724ae9','#2468cf','#bf4333','#146655','#bd6a12','#7f399f','#17253a',
 '#ad2468','#365493','#084a59','#944726','#7c3042','#33375e','#202230'];
const leds=[aqua,'#ac97ff','#59caff','#ff7346','#9afb6e',gold,'#ff85ed','#e6faff',
 '#ff6f9b','#a7eaff','#6dfaff','#ffa16a','#ff4353','#837bff','#d0ff3e'];
const variant=p=>Math.max(0,inventory.filter(q=>q.slot===p.slot).indexOf(p))%paints.length;
const imprint=(x,y,text,color,size)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" fill="'+color+'" font-size="'+size+'" font-weight="780">'+text+'</text>';
const fan=circ(0,0,36,'#090f25')+circ(0,0,33,'currentColor')+circ(0,0,31,ink)+
 repeat(9,i=>group('rotate('+i*40+')',path('M-5-5Q-16-9-14-22L-7-28Q7-23 4-5Z','#425675')+
 path('M-13-22-7-28Q5-24 4-10Q0-21-13-22','#8292ac')))+
 circ(0,0,10,'#0b1529')+circ(0,0,8,steel)+path('M0-6-5 1H0L-1 6 6-2H1L2-6Z','currentColor');
const rotor=(x,y,r,c)=>'<g color="'+c+'">'+use('fan','translate('+x+' '+y+') scale('+(r/36)+')')+'</g>';
const screws=(w,h)=>[4,w-4].map(x=>[4,h-4].map(y=>circ(x,y,1.6,ink)+circ(x-.4,y-.4,.6,metal)).join('')).join('');
const stripes=(x,y,n,w,h,c,d=6)=>path(repeat(n,i=>'M'+(x+i*d)+' '+y+'h'+w+'v'+h+'h-'+w+'Z'),c);
function card(p) {
 const n=p.tf<4?1:p.tf<12?2:3,w=n===1?151:212;
 const i=variant(p),c=leds[i],caseColor=p.tf>=40?'#21bfb0':n===3?'#396cee':n===2?'#ff9b16':'#fa5131';
 const side=path('M0 0 25-19H'+(w+25)+'L'+w+' 0Z',metal)+
   path('M'+w+' 0l25-19v79l-25 19z','#455779')+
   group('translate('+w+' 0) skewY(-37)',rect(5,8,15,65,ink,2)+stripes(6,10,4,2,60,steel,4))+
   rect(3,2,w-5,81,'#15243b',4)+rect(37,83,w-76,7,gold)+stripes(39,83,(w-79)/4|0,1,7,'#ad6312',4)+
   group('translate(23 -15) skewX(-53)',rect(0,0,w-13,11,'#26304d',1)+stripes(3,1,Math.floor((w-25)/5),2,9,'#73839c',5)+rect(10,2,42,7,c));
 const body=rect(0,0,w,79,caseColor,5)+screws(w,79)+
   path('M5 14 20 3H'+(w-11)+'L'+(w-5)+' 14V64L'+(w-18)+' 76H15L5 62Z',ink)+
   repeat(n,i=>rotor(n===1?48:w*(i+.5)/n,39,n===3?31:34,c))+
  (n===1?group('translate(102 13) skewX(-15)',stripes(0,0,5,5,53,c,8)):
    path('M0 67 28 79H0ZM'+w+' 14l-26-14h26Z',c)+path('M2 48 21 68H2Z',steel))+
   rect(-7,-1,7,91,metal,1)+rect(-9,-5,11,6,foil,1)+stripes(-6,14,1,4,40,ink);
 return group('translate('+(n===1?40:10)+' 21) skewY(10)',side+body);
}
function chip(p){
 const c=paints[variant(p)];
 const pcb=rect(0,0,114,114,c,4)+rect(4,4,106,106,ink,2)+
  repeat(4,i=>group('rotate('+90*i+' 57 57)',stripes(12,5,15,3,8,gold,6)))+
  rect(15,15,84,84,ink,6)+rect(18,18,78,78,metal,5)+rect(21,20,72,72,foil,4)+
  path('M21 20h72L21 92Z','#fff')+rect(21,20,72,17,c)+
  imprint(57,65,'×'+fmt(p.boost||1,2),c,21)+stripes(36,75,12,1.5,9,steel,3.5);
 return group('matrix(1 .5 -.78 .6 119 12)',rect(7,8,114,114,ink,5)+rect(4,5,114,114,'#177369')+pcb);
}
function memory(p) {
 const c=paints[variant(p)];
 return group('matrix(1 -.17 0 1 18 67)',rect(-1,-5,221,55,metal)+rect(0,0,224,60,c,3)+
  stripes(2,52,54,3,8,gold,4)+rect(106,50,7,10,ink)+
  repeat(8,i=>rect(10+26*i,9,21,33,ink,2)+rect(13+26*i,13,10,2,steel))+
  rect(84,6,56,36,foil,2)+imprint(112,29,p.ram,c,22)+rect(90,33,44,4,c));
}
function drive(){
 return group('matrix(1 .22 -.3 1 68 12)',rect(0,10,166,97,ink,7)+rect(1,2,166,97,steel,7)+
   rect(0,0,166,97,'#293953',7)+screws(166,97)+rect(17,12,132,73,'#eff6ff',4)+
   path('M17 12H99L58 85H17Z','#6139fb')+path('M50 21 28 52H48L39 75 66 42H46Z',aqua)+
   stripes(93,27,11,2,23,ink,4)+rect(93,58,46,4,steel)+rect(93,67,33,3,metal));
}
function cube(p){
 const cool=p.slot==='cooler',c=cool?(p.air>300?aqua:'#77c5ff'):p.psu>=550?'#ffc752':'#c8d4e8';
 const face=rect(0,0,118,103,cool?metal:'#36445e',3)+screws(118,103)+rotor(59,51,48,c)+
   (cool?'':repeat(4,i=>'<circle cx="59" cy="51" r="'+(14+i*9)+'" stroke="#8898af" stroke-width="1.6" fill="none"/>'));
 return group('matrix(1 .16 0 1 39 23)',path('M0 0 56-26H174L118 0Z',cool?foil:steel)+
  group('translate(118 0) skewY(-25)',rect(0,0,56,103,'#1f2b40')+
   (cool?repeat(17,i=>rect(0,i*6,54,3,metal)):rect(7,17,42,68,ink,3)+rect(8,21,40,12,c)+stripes(12,47,8,2,31,steel,4)))+
  (cool?repeat(6,i=>circ(35+16*i,-14,5,'#ca7f49')+circ(35+16*i,-16,4,'#ffbf77')):'')+face);
}
function cable(p){
 const power=p.id==='powerCable',body=power?'#263852':'#2368d8',light=power?'#637692':'#63b8ff';
 const loop='M49 90C43 16 145 1 174 39C218 95 112 142 78 94C48 50 136 11 165 54C195 102 92 121 93 76C93 48 135 45 148 63C167 92 207 73 209 94';
 const plug=(x,angle)=>group('translate('+x+' 88) rotate('+angle+')',
  (power?rect(-9,39,5,20,metal,2)+rect(4,39,5,20,metal,2):
    rect(-12,33,24,22,'#b5e1fe',2)+stripes(-9,43,6,2,10,gold,3))+
  rect(-9,-5,18,24,body,4)+rect(-16,9,32,32,ink,5)+rect(-14,8,28,28,body,4)+
  rect(-11,12,22,4,power?gold:aqua,1)+repeat(3,i=>rect(-8,21+i*4,16,2,light,1)));
 return '<g fill="none" stroke-linecap="round">'+
  '<path d="'+loop+'" stroke="'+ink+'" stroke-width="15"/><path d="'+loop+'" stroke="'+body+'" stroke-width="12"/>'+
  '<path d="'+loop+'" stroke="'+light+'" stroke-width="3" transform="translate(0 -3)"/></g>'+
  group('rotate(-9 112 39)',rect(100,10,22,54,foil,5)+rect(104,20,14,34,power?gold:aqua,2))+
  plug(49,-20)+plug(209,18);
}
function hardware(p){
 switch(p.slot){
   case 'cable':return cable(p);
   case 'gpu':return card(p);
   case 'psu':case 'cooler':return cube(p);
   case 'ram':return memory(p);
   case 'ssd':return drive();
   case 'cpu':return chip(p);
 }
}
const art=new Map();
function figures(ids){
 let defs='<g id="bl-fan">'+fan+'</g>';
 for(const id of ids){
   if(R.parts[id].slot==='kit')continue;
   if(!art.has(id))art.set(id,'<g id="bl-'+id+'">'+hardware(R.parts[id])+'</g>');
   defs+=art.get(id);
 }
 return '<svg class="bl-defs" aria-hidden="true"><defs>'+defs+'</defs></svg>';
}
// Match the assembled machine, including the actual number of occupied bays.
function systemPhoto(r){
 const id=r.id.replace(/x4$/,'');
 if(r.type==='pc')return !r.parts?.gpu?'case':Number(r.parts.gpu.slice(3))>=40?'pc40':'pc4';
 if(id.startsWith('chassis')&&r.blades){
   return r.blades===4?id.replace('chassis','rack'):id+'-'+r.blades;
 }
 return id;
}
function illustration(p,rig){
 if(p.slot!=='kit')return '<svg class="bl-item" aria-hidden="true" viewBox="0 0 260 160">'+use(p.id)+'</svg>';
 const photo='<img decoding="async" draggable="false" alt="" src="hardware/'+(rig?systemPhoto(rig):p.id.replace(/x4$/,''))+'.webp">';
 return '<span class="bl-item bl-system'+(p.count===4?' bl-bundle':'')+'" aria-hidden="true">'+photo.repeat(p.count)+'</span>';
}
const watts=x=>x>=1000?fmt(x/1000,2)+' кВт':x+' Вт';
function detail(p) {
 if(p.slot==='cable')return p.id==='powerCable'?'От ПК к розетке':'От ПК к роутеру';
 if(p.slot==='kit'){
   if(p.id==='case')return 'Понадобятся 6 деталей и 2 кабеля. Продаются отдельно.';
   if(p.id==='pc40')return 'Готовый ПК · 40 TF · оба кабеля в комплекте';
   const z=R.spec(p);
   if(p.bladePrice)return 'Модули по '+money(p.bladePrice)+' при установке. От 1 до 4, до '+fmt(z.tf)+' TF.';
   return fmt(z.tf*p.count)+' TF · '+watts(z.watts*p.count)+' · '+p.units*p.count+' GPU';
 }
 if(p.slot==='gpu')return p.tf+' TF · '+watts(p.watts)+' · от '+p.need+' ГБ';
 if(p.slot==='cpu')return 'Скорость ×'+fmt(p.boost||1,2)+' · '+watts(p.watts);
 if(p.slot==='ram')return p.ram+' ГБ ОЗУ · '+watts(p.watts);
 if(p.slot==='cooler')return 'Охлаждение до '+watts(p.air);
 if(p.slot==='psu')return 'Мощность до '+watts(p.psu);
 return (p.slot==='ssd'?'Загрузочный диск':'Для платы ПК')+' · '+watts(p.watts);
}
function label(s,p){
 const r=s.rigs[s.selected];
 const requirement=R.locked(s,p);
 if(requirement)return requirement;
 if(s.orders.some(o=>o.id===p.id))return 'В заказе';
 if(p.slot==='cable'){
   const stock=s.bag.filter(id=>id===p.id).length;
   if(stock)return 'На складе × '+stock;
   return r.type!=='pc'?'В комплекте':R.hasCable(s,r,R.cables.indexOf(p.id))?'Подключён':'Нужен для сборки';
 }
 if(s.bag.includes(p.id))return 'На столе';
 if(r.parts[p.slot]===p.id)return 'Установлено';
 if(r.type==='pc'&&p.slot!=='kit'){
   const z=R.spec({...r,parts:{...r.parts,[p.slot]:p.id}});
   if(z.psu&&z.watts>z.psu)return 'Нужен БП от '+z.watts+' Вт';
   if(z.ram&&z.ram<z.need&&(p.slot==='ram'||p.slot==='gpu'))return 'Нужно '+z.need+' ГБ ОЗУ';
   const cooler=p.slot==='cooler'?p:R.parts[r.parts.cooler];
   if(cooler&&z.watts>cooler.air)return 'Нужен кулер от '+z.watts+' Вт';
   if(p.slot==='cpu'&&r.parts.cpu&&cooler)return 'Перед заменой сними кулер';
 }
 if(p.slot==='kit'&&R.reason(s,'buy',p.id)==='Нет места для техники')return 'Нет места для техники';
 if(p.bladePrice)return 'Ручная сборка · экономия 20%';
 return '';
}
function orderButton(s,p,hero=false){
 const reason=R.reason(s,'cartAdd',p.id);
 const locked=R.technology(s)<p.gen||s.room<p.room;
 const n=s.cart.filter(id=>id===p.id).length;
 const add='<button data-do="cartAdd" data-arg="'+p.id+'" class="bl-buy'+(reason?' bl-off':'')+'" aria-label="В корзину · '+p.name+'">'+
   glyph(locked?'secure':'buy')+(hero?'В корзину':'')+(n?' ×'+n:'')+'</button>';
 if(!s.legacy&&s.company&&!s.room&&p.id==='gpu4'&&s.rigs.length===1&&s.rigs[0].parts.gpu!=='gpu4'){
   if(s.orders.some(o=>o.id===p.id))return '<button data-do="delivery" class="bl-buy">К доставке</button>';
   if(s.bag.includes(p.id))return '<button data-do="desk" class="bl-buy">К верстаку</button>';
   if(n)return '<button data-do="tab" data-arg="4" class="bl-buy">К корзине</button>';
 }
 if(!hero||locked||n||!s.legacy&&s.company&&(!s.room||s.cart.length))return add;
 return add+'<button data-do="buy" data-arg="'+p.id+'" class="bl-now" aria-label="Купить сразу · '+p.name+'">'+glyph('bolt')+'Купить</button>';
}
function feature(s,p,best) {
 const note=label(s,p),r=s.rigs[s.selected];
 const old=r.parts[p.slot];
 const tf=r.type==='pc'&&old?R.spec({...r,parts:{...r.parts,[p.slot]:p.id}}).tf:0;
 const current=R.spec(r).tf;
 const gain=tf>current&&current>0?fmt(current)+' → '+fmt(tf)+' TF':'';
 const v=p.id==='gpu4'&&!note&&SiliconGuide.vectorPreview(s);
 const info=v?'Обучение обновления · '+fmt(v.before)+' → '+fmt(v.faster)+' с':detail(p);
 const replies=k=>fmt(SiliconGuide.traffic(k.streams).fresh);
 const caption=v?'Ответы в секунду · '+replies(v.old)+' → '+replies(v.after):note||gain||(p.id==='case'?'Собери ещё один ПК':p.id===best?'Рекомендуем':p.id==='gpu4'?'Для первого ПК':'Доставка за '+R.deliverySeconds(p)+' с');
 return '<div class="bl-hero"><div class="bl-copy"><div class="bl-kicker">'+glyph('bolt')+caption+'</div>'+
   '<div class="bl-headline">'+p.name+'</div><div class="bl-spec">'+info+'</div>'+
   '<div class="bl-amount"><b>'+money(p.price)+'</b>'+orderButton(s,p,true)+'</div></div>'+
   '<div class="bl-art">'+illustration(p)+'</div></div>';
}
function product(s,p){
 const status=label(s,p),locked=p.gen>R.technology(s)||p.room>s.room;
 return '<div class="bl-product"><div class="bl-photo">'+illustration(p)+'</div>'+
  '<div class="bl-name">'+p.name+'</div><div class="bl-description">'+detail(p)+'</div>'+
  '<div class="bl-note'+(locked?' bl-locked':'')+'">'+status+'</div>'+
  '<div class="bl-amount"><b>'+money(p.price)+'</b>'+orderButton(s,p)+'</div></div>';
}
function places(s){
 const room=R.rooms[s.room],used=s.rigs.length;
 const taken=R.capacity(s),reserved=taken-used,free=room.limit-taken;
 let tip=s.legacy?'У ворот открой коробки и забери каждый предмет.':'Весь заказ можно забрать одним нажатием.';
 let action='';
 if(reserved){
   tip=s.legacy?'Нажми на коробку, затем на предмет.':'Заказ появится в доставке.';
   action='<button data-do="delivery">'+glyph('truck')+'К доставке</button>';
 }else if(!free){
   const last=s.room===R.rooms.length-1;
   tip=last?'Освободи место во вкладке «Продажа».':'Все места заняты. Выбери помещение побольше.';
   action=last?'<button data-do="tab" data-arg="3">К продаже</button>':'<button data-do="movePanel">На карту города</button>';
 }else if(s.company&&!s.legacy&&s.cart.includes('case')){
   tip='Проверь комплект перед оплатой.';
   action='<button data-do="tab" data-arg="4">К корзине</button>';
 }else if(!R.reason(s,'cartPC')){
   const cost=R.pcRecipe(s).reduce((sum,id)=>sum+R.parts[id].price,0);
   tip='Ещё один ПК как №'+(s.selected+1)+' · корпус, 6 деталей и 2 кабеля';
   action='<button data-do="cartPC" aria-label="Добавить комплект для сборки за '+money(cost)+'">'+glyph('buy')+'В корзину · '+money(cost)+'</button>';
 }else if(R.cartSummary(s).seats>=free){
   tip='Техника в корзине займёт все свободные места.';
   action='<button data-do="tab" data-arg="4">К заказу</button>';
 }
 return '<div class="bl-places"><div class="bl-counts"><b>'+room.name+'</b>'+
   '<span>Занято '+used+'/'+room.limit+'</span><span>Свободно '+free+'</span><span>В заказах '+reserved+'</span></div>'+
   '<div class="bl-tip">'+tip+'</div>'+action+'</div>';
}
function boost(s,ids){
 if(!ids||R.reason(s,'cartBoost',ids))return '';
 const cost=ids.reduce((sum,id)=>sum+R.parts[id].price,0);
 return '<div class="bl-places bl-boost"><b>Улучшение ПК №'+(s.selected+1)+'</b>'+
   '<div class="bl-tip">'+ids.map(id=>R.parts[id].name).join(' + ')+'</div>'+
   '<button data-do="cartBoost">'+glyph('buy')+'В корзину · '+money(cost)+'</button></div>';
}
function catalogue(s,tab,ids,spotlight){
 const items=inventory.filter(p=>tabFor(p.slot)===tab);
 const showcase=tab===2&&s.room>=1&&!s.legacy&&R.demoDay(s).unlocked;
 if(showcase)items.push(R.parts.pc40);
 items.forEach(p=>ids.add(p.id));
 const best=recommend(s);
 if(tab===5)return '<div class="bl-heading bl-cable-heading"><b>Для ПК нужны оба кабеля</b><span>'+glyph('truck')+ 'Доставка за '+R.deliverySeconds(items[0])+' с</span></div><div class="bl-cables">'+items.map(p=>feature(s,p,best)).join('')+'</div>';
 const show=showcase?items.find(p=>p.id===spotlight)||R.parts.pc40:items.find(p=>p.id===best)||items.find(p=>p.id==='gpu4'||p.id==='case')||
  items.find(p=>!R.reason(s,'buy',p.id)&&!label(s,p))||items[0];
 return (tab===2?places(s):'')+feature(s,show,best)+
  '<div class="bl-heading"><b>'+categories[tab]+'</b><span>'+glyph('truck')+ 'Доставка за '+R.deliverySeconds(show)+' с</span></div>'+
  '<div class="bl-products">'+items.filter(p=>p!==show).map(p=>product(s,p)).join('')+'</div>';
}
function resale(s,ids){
 const row=(p,title,sub,price,reason,action,arg,rig)=>{
   ids.add(p.id);
   return '<div class="bl-row">'+illustration(p,rig)+'<div class="bl-row-name"><b>'+title+'</b>'+
    '<small>'+(reason||sub)+'</small></div><button class="bl-buy'+(reason?' bl-off':'')+'" data-do="'+action+'" data-arg="'+arg+'">Продать · '+money(price)+'</button></div>';
 };
 const loose=[...new Set(s.bag)].map(id=>row(R.parts[id],R.parts[id].name,
   'На складе × '+s.bag.filter(x=>x===id).length,R.sellPrice(id),R.reason(s,'sell',id),'sell',id));
 const rigs=s.rigs.map((r,i)=>i?row(R.parts[r.id.replace(/x4$/,'')],rigName(r,i)+' · '+fmt(R.spec(r).tf)+' TF',
   'Готово к продаже',R.sellPrice(r),R.reason(s,'sellRig',i),'removeRig',i,r):'');
 return '<div class="bl-exchange">'+glyph('swap')+'<div><b>Верни 75% цены</b>'+
  '<span>Сними деталь или отсоедини все кабели от машины.</span></div></div>'+
  (loose.length||rigs.length>1?loose.join('')+rigs.join(''):'<div class="bl-empty">На столе пока нет свободных деталей.</div>');
}
const exact=amount=>'$'+amount.toLocaleString('ru-RU');
function cart(s,ids,bill,receipt){
 if(!s.cart.length&&s.company&&!s.legacy&&s.orders.length){
   const paid=receipt?.length&&receipt.every(o=>s.orders.includes(o))?receipt:s.orders;
   const title=paid.length===1&&paid[0].id==='gpu4'?'Вектор 4 заказан':'Заказ оплачен';
   const cost=paid.reduce((sum,o)=>sum+R.parts[o.id].price,0);
   return '<div class="bl-places bl-receipt"><b>'+title+' · −'+exact(cost)+'</b>'+
     '<div class="bl-tip">'+(paid.some(o=>!o.left)?'Можно забрать':'Заказ в пути')+'</div>'+
     '<button data-do="delivery">'+glyph('truck')+'К доставке</button></div>';
 }
 const header='<div class="bl-heading"><b>Корзина</b><button data-do="tab" data-arg="0">'+glyph('back')+'К покупкам</button></div>';
 if(!s.cart.length)return header+'<div class="bl-empty">Здесь пока пусто. Добавь товары для общей доставки.</div>';
 const rows=[];
 for(const [id,n] of bill.quantities){
   ids.add(id);
   const p=R.parts[id];
   const control=(key,label,content)=>'<button data-do="'+key+'" data-arg="'+id+'" aria-label="'+label+' · '+p.name+'">'+content+'</button>';
   rows.push('<div class="bl-row">'+illustration(p)+'<div class="bl-row-name"><b>'+p.name+'</b><small>'+exact(p.price)+' за шт.'+
     (p.count?' · в зале ×'+p.count*n:'')+'</small></div><div class="bl-qty">'+
     control('cartLess','Убавить','−')+'<b>'+n+'</b>'+control('cartAdd','Добавить','+')+'</div>'+
     '<strong>'+exact(n*p.price)+'</strong>'+control('cartRemove','Убрать из корзины',glyph('close'))+'</div>');
 }
 return '<div class="bl-cart-list">'+header+rows.join('')+'</div>';
}
function checkout(s,bill){
 if(!s.cart.length)return '';
 const {problem,total,free,seats,seconds}=bill;
 const info='Весь заказ за '+seconds+' с'+(seats?' · места '+seats+' из '+free:'');
 return '<div class="bl-bill"><div>'+glyph('truck')+'<span>'+info+'</span></div>'+
   '<div class="bl-total"><b>Итого '+exact(total)+'</b><small>'+shortage(s,bill)+'</small></div>'+
   '<button data-do="checkout" class="bl-buy'+(problem?' bl-off':'')+'">Оплатить</button></div>';
}
function shortage(s,bill){
 return bill.problem==='Не хватает денег'?'Не хватает '+exact(Math.ceil(bill.total-s.cash)):bill.problem;
}
// An income tick usually changes only the wallet. Keep live scroll momentum,
// focus and SVG nodes until stock or button availability actually changes.
function stamp(s,tab){
 return JSON.stringify([tab,s.selected,s.room,R.technology(s),recommend(s),s.bag,s.cart,tab===4&&R.reason(s,'checkout'),
    s.orders.map(o=>[o.id,o.left===0]),s.fault,s.faultRig,
    s.rigs.map(r=>[r.id,r.parts,r.on||r.wires.some(Boolean)]),
    inventory.map(p=>p.price<=s.cash)]);
}
let lastStamp='';
window.shopPage=(s,ui)=>{
 const tab=ui.tab||0,ids=new Set(),bill=R.cartSummary(s);
 const content=tab===4?cart(s,ids,bill,ui.receipt):tab===3?resale(s,ids):(tab===0?boost(s,ui.boostIds):'')+catalogue(s,tab,ids,ui.clientKit);
 lastStamp=stamp(s,tab);
 const due=s.orders.filter(o=>!o.left).length;
 const count=due||s.orders.length;
 const delivery=due?(s.legacy?'У ворот':'Готово'):count?'В пути':'Доставка';
 const tabs=[0,1,5,2,3].map(i=>'<button data-do="tab" data-arg="'+i+'" aria-pressed="'+(tab===i)+'">'+categories[i]+'</button>').join('');
 return figures(ids)+
  '<div class="bl-browser"><button data-do="computer" aria-label="На рабочий стол">'+glyph('back')+'<span>Рабочий стол</span></button>'+
  '<div class="bl-address">'+glyph('secure')+'bytelot.game.local<span>/'+routes[tab]+'</span></div>'+
  (s.legacy?'<button data-do="close" aria-label="Закрыть магазин">'+glyph('close')+'</button>':SiliconDesktop.controls)+'</div>'+
  '<div class="bl-head"><h2 id="title">'+logo+'Байтолёт</h2><div class="bl-nav">'+tabs+'</div>'+
  '<button class="bl-orders" data-do="delivery" aria-label="'+delivery+' · '+count+'">'+glyph('truck')+'<span>'+delivery+'</span>'+
  (count?'<b>'+count+'</b>':'')+'</button><div class="bl-balance">'+glyph('wallet')+'<span>'+money(Math.floor(s.cash))+'</span></div>'+
  '<button class="bl-cart" data-do="tab" data-arg="4" aria-pressed="'+(tab===4)+'" aria-label="Корзина · '+s.cart.length+'">'+
    glyph('cart')+'<span>Корзина</span><b>'+s.cart.length+'</b></button></div>'+
  '<article>'+content+'</article>'+(tab===4?checkout(s,bill):'');
};
window.shopPage.tabFor=tabFor;
window.shopPage.systemPhoto=systemPhoto;
window.shopPage.refresh=(panel,s,ui)=>{
 const balance=panel.querySelector('.bl-balance span');
 if(!balance)return false;
 const text=money(Math.floor(s.cash));
 if(balance.textContent!==text)balance.textContent=text;
 if(ui.tab===4){
   const label=panel.querySelector('.bl-total small');
   const note=shortage(s,R.cartSummary(s));
   if(label&&label.textContent!==note)label.textContent=note;
 }
 return lastStamp===stamp(s,ui.tab||0);
};
})();
