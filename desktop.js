/* One monitor. Only the foreground app owns live controls and game actions. */
(() => {
'use strict';
const $=id=>document.getElementById(id);
const {fmt,time,money}=SiliconGuide;
const apps={
 studio:['AI Studio','#008879','#5bffcb','<path d="m6 25 8-18h4l8 18M10 20h12M16 12v4"/>'],
 models:['Мои ИИ','#3153cc','#79c8ff','<rect x="6" y="10" width="20" height="15" rx="5"/><path d="M16 6v4m-4 6v3m8-3v3"/>'],
 jobs:['Биржа','#bd4b25','#ffb643','<rect x="5" y="10" width="22" height="15" rx="3"/><path d="M11 10V7h10v3M5 15q11 6 22 0M16 16v4"/>'],
 shop:['Байтолёт','#5730c3','#c797ff','<circle cx="16" cy="16" r="9"/><path d="M6 13q-10 14 11 5T26 9M14 7l-3 5h6l-2 4"/>'],
 shipments:['Доставка','#a12d58','#ff8894','<path d="M5 11h14v12H5m14-9h5l4 5v4h-9M3 15h7m-5 4h4"/><circle cx="10" cy="24" r="2"/><circle cx="23" cy="24" r="2"/>'],
 rig:['Мои ПК','#35516a','#88bebc','<rect x="5" y="7" width="22" height="15" rx="2"/><path d="M16 22v4m-5 0h10M9 12h5"/>'],
 home:['Рабочий стол','#263448','#314861','<path d="M5 16 16 6l11 10M8 14v11h6v-7h4v7h6V14"/>']
};
const programs=Object.keys(apps).filter(k=>k!=='home');
function icon(key){
 const [,base,light,path]=apps[key];
 return '<i class="pc-icon" style="--base:'+base+';--light:'+light+'"><svg aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">'+path+'</svg></i>';
}
function shortcut(key){
 const title=key==='shop'?'Байтолёт · магазин':apps[key][0];
 return '<button data-do="osApp" data-arg="'+key+'" title="'+title+'" aria-label="'+title+'">'+icon(key)+'<span>'+title+'</span><b hidden></b></button>';
}
function control(key,text,path){
 return '<button data-do="'+key+'" title="'+text+'" aria-label="'+text+'"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7"><path d="'+path+'"/></svg></button>';
}
const controls='<div class="pc-controls">'+control('osMin','Свернуть','M4 14h12')+
 control('osMax','Изменить размер','M4 4h12v12H4z')+control('osClose','Закрыть окно','M4 4l12 12M16 4 4 16')+'</div>';
const windows=new Map();
let active='',owner,monitor,moving,restore,previous='';
const compact=matchMedia('(max-width:960px), (max-height:590px)');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const jobs=s=>s.company.archive.filter(p=>!p.contract).length>=2||!!s.company.project?.contract;
function app(ui){
 if(ui.panel==='computer')return 'home';
 if(ui.panel!=='company')return ui.panel;
 if(ui.aiReport)return 'models';
 return ui.tab===2||ui.tab===12?'jobs':ui.tab===0?'studio':'models';
}
function title(k,ui){
 if(ui.aiReport&&ui.panel==='company')return ui.aiReleased?'AI Studio':'Отчёт';
 if(k==='studio'&&ui.aiTeam)return 'AI Studio · Команда';
 if(k==='models'&&ui.tab===6)return 'Демо-день';
 if(k==='models'&&ui.tab===7)return 'Большие клиенты';
 if(k==='models'&&ui.tab===8)return 'Битва за фестиваль';
 if(k==='models'&&ui.tab===9)return 'Стройка века';
 if(k==='models'&&ui.tab===10)return 'Большие проекты';
 if(k==='models'&&ui.tab===11)return 'Подписки';
 if(k==='models'&&ui.tab===4)return 'Инвестор';
 return apps[k][0];
}
function mount(){
 monitor=document.createElement('div');monitor.id='monitor';
 monitor.innerHTML='<div id="pc-work"><div id="pc-apps">'+programs.map(k=>shortcut(k)).join('')+'</div>'+
  '<div id="pc-status"></div><button id="pc-behind" data-do="osApp" hidden></button></div>'+
  '<nav id="pc-dock">'+['home',...programs].map(k=>shortcut(k)).join('')+
  '<strong id="pc-cash"></strong><time id="pc-clock"></time><button data-do="close" id="pc-exit"></button></nav>';
 $('veil').append(monitor);
 monitor.addEventListener('pointerdown',e=>{
   if(!canDrag(e))return;
   const box=$('panel').getBoundingClientRect(),area=$('pc-work').getBoundingClientRect();
   moving={id:e.pointerId,x:box.left-area.left-e.clientX,y:box.top-area.top-e.clientY};
   monitor.setPointerCapture(e.pointerId);e.preventDefault();
 });
 monitor.addEventListener('pointermove',e=>{
   if(moving?.id!==e.pointerId)return;
   const w=windows.get(active);
   if(w){w.x=e.clientX+moving.x;w.y=e.clientY+moving.y;place()}
 });
 monitor.addEventListener('lostpointercapture',()=>moving=null);
 monitor.addEventListener('dblclick',e=>{if(canDrag(e,true))maximize()});
 new ResizeObserver(place).observe($('pc-work'));
 new ResizeObserver(place).observe($('panel'));
}
function canDrag(e,toggle=false){
 return active&&active!=='home'&&!compact.matches&&(toggle||!windows.get(active)?.max)&&
   e.button===0&&!e.target.closest('button,input')&&e.target.closest('#panel>header,#panel>.bl-browser');
}
function place(){
 const w=windows.get(active);
 if(!w||!active)return;
 const a=$('pc-work'),p=$('panel');
 monitor.classList.toggle('pc-max',!!w.max||compact.matches);
 const dx=Math.max(0,a.clientWidth-p.offsetWidth),dy=Math.max(0,a.clientHeight-p.offsetHeight);
 const x=Math.max(0,Math.min(dx,w.x??dx/2)),y=Math.max(0,Math.min(dy,w.y??dy/2));
 p.style.left=Math.round(x)+'px';p.style.top=Math.round(y)+'px';
}
function maximize(){const w=windows.get(active);if(w){w.max=!w.max;place()}}
function leave(){
 if(!active)return;
 $('veil').append($('panel'));monitor.hidden=true;
 $('veil').classList.remove('pc');
 $('panel').style.removeProperty('left');$('panel').style.removeProperty('top');
 active='';moving=null;previous='';
}
function remember(s,ui){
 const w=windows.get(active);
 if(!w)return;
 w.tab=ui.tab;w.scroll=$('panel').querySelector('article')?.scrollTop||0;
 w.project=s.company.project;w.stage=w.project?.stage;
 w.options=Object.fromEntries(Object.entries(ui).filter(([k])=>k.startsWith('ai')));
}
function launch(k,s,ui,open,toast){
 if(!apps[k])return;
 if(k==='jobs'&&!jobs(s)){toast('Биржа откроется после двух своих выпусков');return}
 if(k==='models'&&s.company.tech<0){toast('Сначала выпусти первый ИИ');return}
 if(k===active&&k!=='home')k='home';
 remember(s,ui);
 const w=windows.get(k);
 restore=w&&w.options&&!w.options.aiReleased&&w.project===s.company.project&&w.stage===s.company.project?.stage?w:null;
 if(k==='home')open('computer');
 else if(k==='jobs'){
   const shift=ClientJobs.available(s)&&(!s.company.project?.contract||s.company.shift?.stage);
   open('company',shift?12:2);
 }else if(k==='studio'||k==='models')open('company',k==='studio'?0:[3,6,7,8,9,10,11].includes(restore?.tab)?restore.tab:1);
 else open(k,k==='shop'?(ui.chapter?.app==='shop'&&ui.panel==='computer'?0:w?.tab):undefined);
 restore=null;
}
function command(key,arg,s,ui,open,toast){
 if(key==='osMax'){maximize();return}
 if(key==='osClose'){windows.delete(active);previous='';open('computer');return}
 launch(key==='osMin'?'home':arg,s,ui,open,toast);
}
function setText(el,v){if(el.textContent!==v)el.textContent=v}
function queue(s,z){
 if(s.legacy||s.room||s.rigs.length!==1||!s.rigs[0].on||s.rigs[0].parts.gpu!=='gpu4'||s.company.project)return '';
 const f=SiliconGuide.traffic(z.company.streams);
 if(f.backlog>.05)return 'Очередь убывает · затем '+money(f.income)+'/с';
 return f.demand&&!f.queue?'Вектор 4 · '+fmt(f.served)+' отв/с':'';
}
function update(s,ui,z,exit){
 const p=s.company.project,ready=s.orders.filter(o=>!o.left).length;
 const progress=p?.stage==='training'?time(z.company.eta):p?.stage==='ready'?'Готово':p?.stage==='event'?'Требуется решение':p?'Черновик':'Новый проект';
 const shift=s.company.shift;
 const counts={shipments:ready||s.orders.length,shop:s.cart.length,studio:p&&['event','ready'].includes(p.stage)?'!':'',
  jobs:!jobs(s)?'·':shift?.stage==='running'?(Number.isFinite(z.company.shift?.eta)?Math.ceil(z.company.shift.eta):'!'):shift?.stage==='choice'?'!':shift?.stage==='result'?'✓':'',models:s.company.tech<0?'·':''};
 for(const btn of monitor.querySelectorAll('#pc-apps button,#pc-dock [data-arg]')){
   const k=btn.dataset.arg,b=btn.querySelector('b'),count=counts[k];
   btn.classList.toggle('pc-locked',count==='·');btn.classList.toggle('pc-running',windows.has(k));
   btn.classList.toggle('pc-focus',active===k);b.hidden=!count||count==='·';
   b.classList.toggle('pc-ready',k==='shipments'&&!!ready||k==='jobs'&&count==='✓');
   if(count)setText(b,String(count));
 }
 setText($('pc-clock'),new Date().toTimeString().slice(0,5));
 const bench=ui.chapter?.action==='desk';
 $('pc-exit').dataset.do=bench?'desk':'close';
 setText($('pc-cash'),money(Math.floor(s.cash)));setText($('pc-exit'),'↩  '+(bench?'К верстаку':exit));
 const flow=queue(s,z);
 const plan=active==='home'&&PlanUI.read(s,z);
 const status='<small>Silicon OS</small><strong>'+fmt(z.company.tf)+' TF <em>·</em> '+money(z.income)+'/с</strong>'+
  (flow?'<div class="pc-queue">'+flow+'</div>':'')+
  (plan?PlanUI.desktop(plan):
    '<button data-do="osApp" data-arg="studio">'+icon('studio')+'<span>AI Studio<br><b>'+progress+'</b></span>›</button>'+
    (s.orders.length?'<button data-do="osApp" data-arg="shipments">'+icon('shipments')+'<span>Доставка<br><b>'+(ready?'Можно забрать · '+ready:time(Math.min(...s.orders.map(o=>o.left))))+'</b></span>›</button>':''));
 if($('pc-status').dataset.html!==status){$('pc-status').innerHTML=status;$('pc-status').dataset.html=status}
}
function sync(s,ui,z,exit){
 if(s.legacy||ui.area!=='office'||!['company','computer','shop','shipments','rig'].includes(ui.panel)){leave();return}
 if(!monitor)mount();
 if(owner!==s){windows.clear();owner=s;previous=''}
 const panel=$('panel');
 if(!active){$('veil').classList.add('pc');monitor.hidden=false;$('pc-work').append(panel)}
 if(restore&&ui.panel==='company')Object.assign(ui,restore.options);
 const k=app(ui);
 if(active!==k){
   moving=null;
   previous=windows.has(active)&&k!=='home'?active:'';
   active=k;monitor.dataset.app=k;
   if(k!=='home'&&!windows.has(k))windows.set(k,{});
   const behind=$('pc-behind');behind.hidden=!previous;
   if(previous){behind.dataset.arg=previous;behind.innerHTML=icon(previous)+apps[previous][0]}
   $('pc-status').hidden=k!=='home';
   $('pc-apps').inert=k!=='home';
   monitor.classList.toggle('pc-max',!!windows.get(k)?.max||compact.matches);
   if(!reduced.matches&&k!=='home'&&!ui.aiReleased)panel.animate([{opacity:0,transform:'translateY(14px) scale(.96)'},{opacity:1,transform:'none'}],{duration:155,easing:'ease-out'});
 }
 update(s,ui,z,exit);
 return k;
}
function layout(){
 if(!active)return;
 place();
 if(restore){const article=$('panel').querySelector('article');if(article)article.scrollTop=restore.scroll}
}
function toolbar(k,ui,nav=''){
 return '<header>'+icon(k)+'<h2 id="title">'+title(k,ui)+'</h2>'+nav+
  (k==='jobs'?'<span class="pc-address">freelance.game.local</span>':'')+controls+'</header>';
}
function studio(s){
 const {button,esc}=TycoonUI;
 return '<div class="pc-start"><div>'+icon('studio')+'<strong>AI Studio</strong>'+button('Создать ИИ','aiNew','','prime')+'</div>'+
  '<div><strong>Обновить модель</strong>'+s.company.archive.filter(p=>p.active&&!p.contract).map(p=>button(esc(p.name)+' →','aiUpdate',p.id)).join('')+'</div></div>';
}
function shipments(s,ui){
 const ready=s.orders.filter(o=>!o.left),pending=s.orders.filter(o=>o.left);
 const next=Math.ceil(Math.min(...pending.map(o=>o.left)));
 const rows=list=>{
   const items=new Map();
   for(const o of list)items.set(o.id,(items.get(o.id)||0)+1);
   return Array.from(items,([id,n])=>'<li><span>'+Rules.parts[id].name+'</span><b>× '+n+'</b></li>').join('');
 };
 const status=ready.length?'Можно забрать':pending.length?'Заказ в пути':'Нет доставок';
 const kit=s.orders.find(o=>Rules.parts[o.id].slot==='kit');
 const target=kit&&kit.id!=='case'?Rules.parts[kit.id].name:'ПК №'+(kit?s.rigs.length+1:s.selected+1);
 return toolbar('shipments',ui)+'<article><div class="pc-route">'+icon('shipments')+'<h3>'+status+'</h3>'+
  (s.orders.length?'<p>Байтолёт → '+target+'</p>':'<p>Здесь появятся покупки из магазина</p>')+
  (pending.length?'<strong>'+time(next)+'</strong>':'')+'</div><div class="pc-manifest">'+
  (ready.length?'<strong>Доставлено · '+ready.length+'</strong><ul>'+rows(ready)+'</ul>':'')+
  (pending.length?'<strong>В пути · '+pending.length+'</strong><ul>'+rows(pending)+'</ul>':'')+'</div></article>'+
  '<footer><button data-do="shop">В магазин</button>'+(ready.length?'<button class="prime" data-do="receiveAll">'+(kit?'Забрать и к сборке':'Забрать и к верстаку')+' →</button>':
   pending.length?'<button data-do="osMin">Свернуть</button>':'')+'</footer>';
}
window.SiliconDesktop={sync,layout,leave,command,remember,toolbar,controls,studio,shipments,queue};
})();
