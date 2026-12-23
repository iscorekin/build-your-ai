// The OS uses the same row-major order and selection IDs as physical picking.
(() => {
'use strict';
const {fmt,rigName}=SiliconGuide;
const isLive=(s,r)=>r.on&&!s.tripped[r.line]&&r.wires.every(Boolean);
const picture=r=>'<img alt="" draggable="false" src="hardware/'+shopPage.systemPhoto(r)+'.webp">';
function render(s,ui){
 const index=s.rigs[ui.parkIndex]?ui.parkIndex:s.selected;
 const r=s.rigs[index],room=Rules.rooms[s.room],columns=Workshop.rowLength(s.room);
 const count=s.rigs.length,booked=Rules.capacity(s),stats=Rules.spec(r);
 const offline=s.rigs.reduce((n,r)=>n+!isLive(s,r),0);
 const row=Math.floor(index/columns)+1,active=isLive(s,r);
 const state=(r,i)=>s.tripped[r.line]?'Линия отключена':s.fault==='lan'&&i===s.faultRig?'Нет сети':
    !r.wires.every(Boolean)?'Нужно подключить':isLive(s,r)?'Работает':'Выключено';
 const cells=Array.from({length:room.limit},(_,i)=>{
  const item=s.rigs[i];
  if(item){
   const name=rigName(item,i)+', '+state(item,i);
   return '<button class="park-node" data-live="'+Number(isLive(s,item))+'" data-do="parkInspect" data-arg="'+i+
    '" title="'+name+'" aria-label="'+name+'" aria-pressed="'+(i===index)+'">'+
    (room.limit<=20?picture(item):'')+'<b><i></i>'+(i+1)+'</b></button>';
  }
  if(i===booked)return '<button class="park-add" data-do="addRig" aria-label="Добавить технику">+</button>';
  if(i<booked)return '<button class="park-reserved" data-do="delivery" aria-label="Доставка">'+icon('delivery')+'</button>';
  return '<span aria-hidden="true"></span>';
 });
 let rows='';
 for(let i=0;i<room.limit;i+=columns){
  rows+='<div class="park-row"><small>'+(i/columns+1)+'</small>'+cells.slice(i,i+columns).join('')+'</div>';
 }
 const next=s.rigs.findIndex((_,j)=>!isLive(s,s.rigs[(j+index+1)%count]));
 const find=offline?'<button class="park-find" data-do="parkInspect" data-arg="'+((next+index+1)%count)+'">Не работают · '+offline+' ›</button>':
   '<span class="park-healthy">Все работают</span>';
 const plan='<div class="park-plan"><div class="park-top"><strong>'+room.name+' · '+count+' / '+room.limit+'</strong>'+find+'</div>'+
  '<div class="park-map" data-limit="'+room.limit+'" style="--cols:'+columns+';--rows:'+(room.limit/columns)+'" tabindex="0">'+rows+'</div></div>';
 const draw=r.on&&!s.tripped[r.line]?stats.watts:0;
 const detail='<div class="park-detail">'+picture(r)+'<small>Ряд '+row+' · Линия '+(r.line+1)+'</small><strong>'+rigName(r,index)+'</strong>'+
   '<div class="park-state" data-live="'+Number(active)+'"><i></i>'+state(r,index)+'</div>'+
   '<div class="park-spec"><span>'+fmt(stats.tf)+' TF</span> · <span>'+fmt(draw)+' Вт</span>'+(r.blades<4?' · '+r.blades+'/4':'')+'</div>'+
   '<div class="park-actions"><button class="prime" data-do="select" data-arg="'+index+'">К машине</button>'+
   '<button data-do="parkLocate" data-arg="'+index+'">Показать в зале</button></div></div>';
 return SiliconDesktop.toolbar('rig',ui)+'<article class="park">'+plan+detail+'</article>';
}
function reveal(){
 const node=document.querySelector('.park-node[aria-pressed=true]');
 if(!node)return;
 const panel=node.closest('.park-map'),a=panel.getBoundingClientRect(),b=node.getBoundingClientRect();
 if(b.bottom>a.bottom||b.top<a.top)panel.scrollTop+=b.top-a.top-(a.height-b.height)/2;
}
window.SiliconPark={render,reveal};
})();
