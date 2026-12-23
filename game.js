(() => {
'use strict';
const R=Rules,W=Workshop,P=SiliconPlatform,{guide,fmt,time,money,recommend,rigName}=SiliconGuide,{button}=SiliconPanels;
const $=id=>document.getElementById(id);
const ui={area:'hall',parcels:null,size:3,held:null,panel:'',tab:0,answers:0,city:0,shelf:0,shelfPages:1,linePage:0};
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
let portrait=false,s,view,external=false,silenced=false,manual=false,awayAt=0,drag=null,goal,mark,toastTimer;
let panelHTML='',layout='',last=0,clock=0,sinceSave=0,sinceTick=0,answersAt=0,prevCash=0,nextPayment=2,frame=0;
const desktop=SiliconDesktop;
const menus=['company','computer','terminal','shop','rig','pause','resetGame','help','thanks','exam','away','result','removeRig'];
const keys={KeyT:'terminal',KeyB:'shop',KeyD:'delivery',KeyP:'grid',KeyC:'cooling',KeyH:'hall',KeyM:'pause',KeyW:'desk'};
const stationNames={computer:'Компьютер',grid:'Электрощит',cooling:'Охлаждение',delivery:'Доставка',city:'Город',demoDay:'Демо-день'};
const stationIcons={computer:'terminal',grid:'grid',cooling:'cooling',delivery:'delivery',city:'city',demoDay:'demoDay'};
const homeLabel=()=>['В гараж','В лофт','В серверную','В зал','В зал'][s.room];
const play=(sound,step)=>SFX.play(sound,step);
let paidUntil=0;
function save(force=true){
 if(!s)return;
 paidUntil=Math.max(paidUntil,awayAt||Date.now());
 P.save({state:s,at:paidUntil},force);
}
function sound(){
 SFX.mute(!s?.sound||silenced||manual||external||portrait);
 $('sound').innerHTML=icon(s?.sound?'sound':'muted');
 $('sound').setAttribute('aria-pressed',String(!!s?.sound));
}
function animate(elem,frames,duration){
 if(!reduce.matches&&elem?.animate)elem.animate(frames,{duration,easing:'ease-out'});
}
function toast(text){
 if(!text)return;
 clearTimeout(toastTimer);$('toast').hidden=false;$('toast').textContent=text;
 toastTimer=setTimeout(()=>$('toast').hidden=true,1800);
}
function burst(x,y,large=false){
 if(reduce.matches)return;
 const palette=['#ffbe1a','#ffffae','#46ffd2','#fff','#ff6f32'];
 for(let i=0;i<(large?42:12);i++){
   const particle=document.createElement('i'),k=Math.random()*6.28,size=4+Math.random()*6;
   particle.style.cssText='left:'+x+'px;top:'+y+'px;width:'+size+'px;height:'+(large?size*1.7:size)+'px;border-radius:2px;background:'+palette[i%5];
   $('fx').append(particle);
   const distance=(large?Math.min(innerWidth,innerHeight)*.73:68)*(.56+Math.random()*.88);
   const dx=Math.cos(k)*distance,dy=Math.sin(k)*distance;
   const at=(x,y,r)=>'translate('+x+'px,'+y+'px) rotate('+r+'deg)';
   const duration=large?1100:440;
   animate(particle,[{transform:at(0,0,0)},{transform:at(dx*.72,dy*.76-30,128),opacity:1,offset:.52},{transform:at(dx,dy+(large?220:23),305),opacity:0}],duration);
   setTimeout(()=>particle.remove(),duration);
 }
}
function floater(text,x,y,wallet=false){
 const el=document.createElement('b');el.textContent=text;
 el.style.left=x+'px';el.style.top=y+'px';$('fx').append(el);
 const rect=$('money').getBoundingClientRect();
 const dest=wallet?'translate('+(rect.left+rect.width/2-x)+'px,'+(rect.top+rect.height/2-y)+'px) scale(.4)':'translate(-50%,-80px)';
 el.style.translate='-50% -50%';
 animate(el,[{transform:'scale(.78)'},{transform:'translateY(-22px) scale(1.13)',opacity:1,offset:.31},{transform:dest,opacity:0}],750);
 setTimeout(()=>el.remove(),740);
}
function offline(seconds){
 if(seconds<=0)return;
 const old=s.cash;
 R.tick(s,seconds,true);
 if(seconds>45&&(s.cash-old>=1||s.progress===1||s.fault)){
   ui.elapsed=Math.min(R.awayLimit,seconds);ui.earned=s.cash-old;
   if(!ui.panel&&s.legacy)open('away');
   else if(!s.legacy&&ui.earned>=1)toast('За время отсутствия +'+money(ui.earned));
 }
}
function pauseHost(value){
 if(external===value)return;
 external=value;last=performance.now();
 if(value){awayAt=Date.now();stopDrag();save()}
 else if(awayAt&&s){
   const lapse=(Date.now()-Math.max(awayAt,paidUntil))/1000;
   awayAt=0;if(!portrait&&!manual&&lapse>1)offline(lapse);
   rebuild();save();
 }
 sound();
}
let rewardNotice='',rewardReadyAt=0;
async function requestReward(){
 if(performance.now()<rewardReadyAt||R.reason(s,'boost'))return;
 const granted=P.canReward()&&await P.ad('rewarded');
 rewardReadyAt=performance.now()+650; // Ignore the closing tap if the host passes it through.
 const earned=granted&&!R.act(s,'boost');
 if(earned||external)save(); // Preserve the new away timestamp even on cancellation under a host pause.
 rewardNotice=earned?'Обучение ×2 на 2 минуты':'Просмотр не подтверждён. Можно играть дальше';
 P.event('training_reward',{generation:s.gen+1,earned});
 if(!external)paint();
}
// Keep live buttons attached while progress, earnings and answers change.
const template=document.createElement('template');
function updateChildren(parent,next){
 const current=parent.childNodes,wanted=next.childNodes;
 for(let i=0;i<wanted.length;i++){
   const a=current[i],b=wanted[i];
   if(!a)parent.append(b.cloneNode(true));
   else if(a.nodeName!==b.nodeName)a.replaceWith(b.cloneNode(true));
   else if(a.nodeType===Node.TEXT_NODE){
     if(a.data!==b.data)a.data=b.data;
   }else{
     // The user controls disclosure widgets while income and timers refresh.
     for(const name of a.getAttributeNames()){
       if(name==='open'&&a.nodeName==='DETAILS')continue;
       if(!b.hasAttribute(name))a.removeAttribute(name);
     }
     for(const {name,value} of b.attributes)if(a.getAttribute(name)!==value)a.setAttribute(name,value);
     updateChildren(a,b);
   }
 }
 while(current.length>wanted.length)parent.lastChild.remove();
}
function showPanel(z,force=false){
 if(!ui.panel||(!force&&pressing))return;
 const app=desktop.sync(s,ui,z,homeLabel());
 if(!force&&ui.panel==='shop'&&shopPage.refresh($('panel'),s,ui))return;
 const html=app==='home'?'':app==='shipments'?desktop.shipments(s,ui):SiliconPanels.render(s,ui,z);
 if(!force&&panelHTML===html)return;
 const panel=$('panel');
 panelHTML=html;
 if(force){
   panel.innerHTML=html;
   panel.focus({preventScroll:true});
 }else{
   template.innerHTML=html;
   updateChildren(panel,template.content);
 }
 if(app)desktop.layout();
 if(app==='rig'&&force)SiliconPark.reveal();
}
function open(key,tab){
 const was=manual;
 ui.tasks=false;
 if(!s.legacy&&ui.area==='office'&&ui.panel!==key)desktop.remember(s,ui);
 if(!key)desktop.leave();
 if(key==='shipments')$('toast').hidden=true;
 if((['company','computer','terminal','shop','exam','result','shipments'].includes(key)||!s.legacy&&key==='rig')&&ui.area!=='office'){
   ui.panel='';ui.area='office';rebuild();
 }
 $('panel').className=key==='shop'?'webshop':key;
 $('veil').classList.toggle('office',ui.area==='office');
 $('veil').classList.toggle('desktop',key==='computer');
 ui.next=goal?.target;
 manual=['pause','help','thanks','resetGame'].includes(key);
 if(was!==manual){P.playing(!manual&&!portrait);sound();last=performance.now()}
 ui.panel=key;ui.tab=tab||0;
 if(key==='rig')ui.parkIndex=s.selected;
 if(key!=='shop')ui.clientKit=null;
 if(key!=='shop'||ui.tab!==0)ui.boostIds=null;
 if(key==='company')TycoonUI.open(s,ui,tab);
 ui.cancel=-1;
 if(key==='shop'&&tab===undefined){
   const slot=R.parts[recommend(s)]?.slot;
   ui.tab=shopPage.tabFor(slot);
 }
 if(key==='exam'){answersAt=clock;ui.answers=0}
 $('veil').hidden=!key;$('hud').inert=!!key;
 if(key){
   const z=R.stats(s);
   showPanel(z,true);track(z);
 }
 else{panelHTML='';$('panel').innerHTML=''}
}
function change(area){
 open('');ui.held=null;ui.area=area;
 if(area==='grid'){
   const tripped=s.tripped.indexOf(true);
   ui.linePage=Math.floor((s.fault==='breaker'?s.faultLine:tripped>=0?tripped:s.rigs[s.selected].line)/4);
 }
 if(area==='city')ui.city=Math.min(s.room+1,R.rooms.length-1);
 rebuild();
}
function rebuild(){
 ui.parcels=ui.area==='delivery'?SiliconGuide.parcels(s,ui):null;
 $('hud').dataset.area=ui.area;
 $('hud').toggleAttribute('data-company',!!s.company&&!s.legacy);
 view.build(s,ui);
 layout='';paint(true);
}
function physical(t){return t&&['take','takeBlade','plug','remove','pull'].includes(t.action)}
function targetFor(id){return view.targets.find(t=>t.id===id)}
function visualTarget(){
 if(ui.chapter?.spot&&['desk','hall'].includes(ui.area))return ui.chapter.spot;
 if(ui.area==='hall'){
   // When the company has several ways forward, point at the route offered by the visible button.
   if(!s.legacy&&!$('agenda').hidden){
     const action=$('agenda').dataset.do;
     if(action==='select')return 'machine';
     if(action==='aiDemo'&&targetFor('demoDay'))return 'demoDay';
     if(action.startsWith('ai')||action==='clientKit'||action==='cart')return 'computer';
     if(action==='movePanel')return 'city';
     if(action==='demoDay'&&targetFor('demoDay'))return 'demoDay';
     if(action==='delivery'&&targetFor('delivery'))return 'delivery';
     if(action==='desk')return 'machine';
     if(['company','loftDeal','demoDay','clients','aiContest','aiSite'].includes(action))return 'computer';
   }
   if(mark==='movePanel')return 'city';
   if(mark==='shop'||mark==='terminal')return 'computer';
   if(mark==='repair')return 'repair';
   return targetFor(mark)?mark:'machine';
 }
 if(ui.area==='grid'){
   if(goal.label==='Электрик')return 'electrician';
   const index=s.fault==='breaker'?s.faultLine:goal.line??s.tripped.indexOf(true);
   if(index>=0)return targetFor('line'+index)?'line'+index:'lines';
   if(mark==='grid')return 'connect';
   return '';
 }
 if(ui.area==='cooling'){
   if(mark!=='cooling')return '';
   if(!s.door)return 'door';
   return R.services.filter(p=>p.cooling&&p.room<=s.room).at(-1).id;
 }
 if(ui.area!=='desk')return mark;
 if(['shop','terminal'].includes(mark))return 'terminal';
 if(['delivery','movePanel','grid','cooling'].includes(mark))return 'hall';
 if(s.bag.includes(mark)&&!targetFor(mark)&&ui.shelfPages>1)return 'shelf';
 return mark;
}
function spots(){
 const container=$('spots');container.replaceChildren();
 for(const t of view.targets){
   const el=document.createElement('button');
   el.dataset.spot=t.id;el.setAttribute('aria-label',t.text);
   if(physical(t))el.dataset.physical='1';
   el.style.zIndex=t.id===mark?3:physical(t)||t.id==='power'?2:1;
   if(t.id.startsWith('box')){
     const opened=t.action==='collect';
     el.classList.toggle('opened',opened);
     el.setAttribute('aria-label',(opened?'Забрать · ':'Открыть · ')+t.text);
     el.innerHTML='<span class="caption">'+t.text+'</span>';
   }
   if(t.bench&&(t.id==='terminal'||t.id==='power')){
     el.className='bench-key';
     el.classList.toggle('next',visualTarget()===t.id);
     el.innerHTML=icon(t.id);
     if(t.id==='terminal')el.append(t.caption||stationNames.computer);
     else el.setAttribute('aria-pressed',String(!!s.rigs[s.selected].on));
   }else if(t.caption){
     const label=document.createElement('span');
     label.className='switch-label';label.textContent=t.caption;
     if(t.overload)label.style.color='#ff8374';
     el.append(label);
   }
   if(ui.area==='hall'&&stationNames[t.id]){
     el.className='station';
     el.innerHTML='<i class="stem"></i><span class="tag">'+icon(stationIcons[t.id])+icon('arrow')+stationNames[t.id]+
       (t.id==='delivery'&&s.orders.length?'<b>'+s.orders.length+'</b>':'')+'</span>';
   }
   t.el=el;container.append(el);
 }
 position();
}
function position(){
 for(const t of view.targets){
   const el=t.el;
   if(!el)continue;
   el.style.left=t.x+'px';el.style.top=t.y+'px';el.style.width=t.width+'px';el.style.height=t.height+'px';
   el.hidden=!t.pinned&&(t.x+t.width*.5<0||t.x-t.width*.5>innerWidth||t.y<0||t.y>innerHeight);
   if(el.className==='station'){
     el.hidden||=!t.pinned&&(t.x<0||t.x>innerWidth);
     if(el.hidden)continue;
     el.toggleAttribute('data-pinned',!!t.pinned);
     const dx=t.labelX-t.x,dy=t.labelY-t.y;
     el.style.setProperty('--dx',dx+'px');
     el.style.setProperty('--dy',dy+'px');
     const line=el.firstChild;
     line.style.width=Math.max(0,Math.hypot(dx,dy)-t.width*.39)+'px';
     line.style.rotate=Math.atan2(-dy,-dx)+'rad';
   }
 }
 $('left').hidden=$('right').hidden=ui.area!=='city';
 const id=visualTarget(),t=targetFor(id),arrow=$('point');
 if(ui.area==='city'){
   $('left').hidden=ui.city===0;$('right').hidden=ui.city===R.rooms.length-1;
   arrow.hidden=true;return;
 }
 const btn=id==='hall'?$('return'):id==='cooling'?$('meters').querySelector('[data-do=cooling]'):$('extra').querySelector('[data-do="'+id+'"]');
 const rect=!t&&btn&&!btn.hidden&&btn.getBoundingClientRect();
 arrow.hidden=!(t||rect)||!!ui.panel||s.legacy&&mark==='terminal'&&(s.training&&!s.fault||s.gen===R.models.length-1);
 if(ui.area==='hall'){
   // A floating arrow above the monitor points at the switchboard on small screens.
   // Use the station's own label so the cue follows it when the room rotates.
   view.hall.pointToMachine(id==='machine'&&!arrow.hidden);
   for(const v of view.targets)if(stationNames[v.id])
     v.el.lastChild.classList.toggle('next',v===t&&!arrow.hidden);
   if(id==='machine'||stationNames[id]&&!t?.el.hidden)arrow.hidden=true;
 }
 if(arrow.hidden)return;
 let x=t?t.x:rect.x+rect.width/2, y=t?t.y:rect.y+rect.height/2,dir=0;
 const margin=Math.min(51,innerHeight*.09);
 if(x<margin||x>innerWidth-margin){
   const left=x<margin;
   dir=left?90:-90;x=left?56:innerWidth-56;y=innerHeight*.5;
   arrow.className='side';
 }else{
   arrow.className=drag?.near?'near':'';
   const dy=t?t.height*.42:rect.height*.5;
   if(y-dy<margin+10){dir=180;y+=dy+margin+5}else y-=dy+3;
 }
 arrow.style.setProperty('--dir',dir+'deg');arrow.style.left=x+'px';arrow.style.top=y+'px';
}
function locationInfo(z=R.stats(s)){
 const idx=ui.city,p=R.rooms[idx],btn=$('location');
 if(ui.area!=='city'){btn.hidden=true;return}
 const phase=idx===4&&s.room===3?R.phases[s.build]:null;
 const price=phase?.price??(idx===4&&s.room===3?0:p.price);
 const sub=p.limit+(p.limit===4?' места':' мест')+' · '+fmt(p.lines.reduce((a,b)=>a+b)/1000)+' кВт';
 const current=idx===s.room,next=idx===s.room+1;
 if(idx===4&&next&&SiteUI.available(s)){
   const text=SiteUI.map(s,z);
   if(btn.dataset.value!==text&&!pressing){btn.dataset.value=text;btn.innerHTML=text}
   btn.hidden=false;return;
 }
 const info=phase?(s.build+1)+'/7 · '+phase.name:sub;
 const wait=s.buildLeft?time(s.buildLeft):'';
 const blocked=next?R.reason(s,'move'):'';
 const label=wait||((phase?'Строить':'Переехать')+(price?' · '+money(price):''));
 const active=current?button(homeLabel(),'hall'):next?button(label,'move','',blocked?'dim':''):'<span>'+(idx<s.room?'Переезд завершён':money(p.price))+'</span>';
 const offer=next&&idx===1&&s.company?.tech>=2&&!s.legacy?button('ИИ + $3 500','loftDeal','','deal-map'):'';
 const reason=offer&&s.cash<price&&!s.fault?'Без продажи ещё '+money(Math.ceil(price-s.cash)):blocked;
 const text='<div><strong>'+p.name+'</strong><small>'+info+'</small></div>'+active+offer+(reason?'<small class="reason">'+reason+'</small>':'');
 if(btn.dataset.value!==text&&!pressing){btn.dataset.value=text;btn.innerHTML=text}
 btn.hidden=false;
}
function controls(){
 const a=ui.area,here=a==='hall',home=a==='desk';
 const mini=(label,action,arg='',cls='')=>button(label,action,arg,cls+(mark===action?' mark':''));
 let extra='';
 if(here){
   extra=view.hall.focused?mini('Общий вид','overview'):mini('−','zoom','out','zoom')+mini('＋','zoom','in','zoom');
   if(s.rigs.length>1)extra+=mini('Машины','rig');
 }
 else if(a==='grid'&&view.utilities.pages>1)extra=mini('Линии '+(ui.linePage+1)+' / '+view.utilities.pages+' ›','lines');
 else if(home){
   if(ui.shelfPages>1)extra=mini('Детали '+(ui.shelf+1)+' / '+ui.shelfPages,'shelf');
 }
 if(mark==='repair'&&a!=='city')extra+=mini('К машине','repair');
 $('extra').classList.toggle('hall',here);$('extra').innerHTML=extra;
 $('return').hidden=here||a==='office';
 $('return').innerHTML=icon('back')+homeLabel();
 const r=s.rigs[s.selected],kit=R.parts[r.id];
 const assembling=home&&r.blades<4;
 $('hud').classList.toggle('rack-assembly',assembling);
 $('partLabel').hidden=!assembling||!!ui.held;
 if(assembling){
   const gain=R.spec(kit).tf/4;
   $('partLabel').textContent=r.blades+'/4 · '+(r.on?'Выключи для сборки':'Модуль за '+money(kit.bladePrice))+' · +'+fmt(gain)+' TF';
 }
}
function agenda(z){
 const btn=$('agenda');
 btn.hidden=!!ui.chapter||ui.area!=='hall'||!s.company&&s.gen<0||!!s.fault;
 if(btn.hidden||pressing)return;
 const plan=PlanUI.read(s,z);
 if(plan&&!goal.alert&&mark!=='grid'){
   btn.dataset.do=plan.action.key;btn.dataset.arg=plan.action.arg??'';btn.dataset.plan='';
   const text=plan.short+' · '+plan.progress;
   if(btn.textContent!==text)btn.textContent=text;
   btn.title=plan.action.label;
   return;
 }
 delete btn.dataset.plan;delete btn.dataset.arg;btn.title='';
 const m=R.models[s.gen+1];
 let action='terminal',text='';
 if(goal.alert||!z.tf||mark==='grid'){
   text=goal.text;
   action=['cooling','grid','shop','delivery'].includes(mark)?mark:'desk';
 }else if(s.deals.some(d=>d.failed||!d.left)){
   text='Забрать результат';action='mail';
 }else if(s.company&&(!s.legacy||s.company.archive.length||s.company.project?.stage!=='draft'&&s.company.project)){
   const c=s.company,p=c.project;
   action='company';
   if(s.orders.length){text='К доставке · '+s.orders.length;action='delivery'}
   else if(mark==='desk'||mark==='power'||mark.startsWith('remove-')||mark in R.parts){text='Открыть '+rigName(s.rigs[s.selected],s.selected);action='desk'}
   else if(p?.stage==='training')text='Разработка · '+time(z.company.eta);
   else if(p?.stage==='event')text='Событие · выбрать решение';
   else if(p?.stage==='ready')text='Проверить ответ ИИ';
   else if(p)text=c.tech<0?'Создать первый ИИ':'Настроить проект';
   else if(SiteUI.priority(s)&&ProjectUI.available(s)){text=ProjectUI.agenda(s);action='aiProjects'}
   else if(SiteUI.priority(s)){text=SiteUI.agenda(s);action='aiSite'}
   else if(FestivalUI.available(s)){text=FestivalUI.agenda(s);action='aiContest'}
   else if(ClientJobs.available(s)){text=ClientJobs.agenda(s);action='clients'}
   else if(s.room===1&&!s.legacy){text='Демо-день · '+R.demoDay(s).count+'/3';action='demoDay'}
   else if(c.tech===2&&!s.room&&s.cash>=R.rooms[1].price){text='Открыть лофт';action='movePanel'}
   else if(!s.legacy&&!s.room&&c.tech>=2){text='Лофт за ИИ и $3 500';action='loftDeal'}
   else if(s.rigs.length>1&&c.tech<2)text='Начать разработку на двух ПК';
   else if(SiliconGuide.starterVector(s,z))text='Ускорить ПК';
   else if(c.archive.length===1)text='Обновить свой ИИ';
   else if(s.rigs.length===1&&z.company.streams.length>=2)text='Собрать второй ПК';
   else text='Мои ИИ';
 }else if(s.progress===1)text='Провести экзамен';
 else if(s.orders.length){text='К доставке · '+s.orders.length;action='delivery'}
 else if(R.career.pilotReady(s)&&s.deals.length<2){text='Задание проекта · +8%';action='mail'}
 else if(s.deals.length){action='mail';text='Открыть заказы'}
 else if(mark==='shop'&&recommend(s)){
   const p=R.parts[recommend(s)];
   text=p.name+' · '+money(p.price);action='shop';
 }else if(mark==='movePanel'){
   const phase=s.room===3&&R.phases[s.build];
   action='movePanel';text=phase?phase.name:'Переезд · '+R.rooms[s.room+1].name;
 }else if(s.training){
   action='mail';text='Заказы для ускорения';
 }else if(!m){text='Испытания · '+s.stars.length+'/'+R.models.length;action='library'}
 else text=(s.progress?'Продолжить':'Обучить')+' G'+(s.gen+1)+' · '+R.career.profile(s,s.gen+1).name;
 btn.dataset.do=action;
 if(btn.textContent!==text)btn.textContent=text;
}
// The guide only points. Reading the checklist has no effect on the game.
const task=document.createElement('button'),list=document.createElement('section');
task.id='task';task.dataset.do='tasks';task.hidden=true;
task.setAttribute('aria-controls','checklist');
list.id='checklist';list.hidden=true;
let suggested;
function track(z){
 if(pressing)return;
 const os=$('veil').classList.contains('pc');
 const ch=ui.chapter=SiliconGuide.chapter(s,ui,z);
 const plan=!ch&&os&&PlanUI.read(s,z);
 const show=plan||ch&&(os||!ui.panel&&['desk','hall'].includes(ui.area));
 let target=show&&os&&ch?.selector?document.querySelector(ch.selector):null;
 if(show&&os&&ch?.action==='osMin'){
   target=document.querySelector('.ai-vector [data-do=osMin]')||target||document.querySelector('.pc-controls [data-do=osMin]');
 }
 if(target!==suggested)suggested?.classList.remove('ux-next');
 target?.classList.add('ux-next');
 suggested=target;
 task.hidden=!show;
 if(!show){ui.tasks=false;list.hidden=true;return}
 if(!os)$('status').hidden=true;
 const parent=os?$('pc-dock'):$('hud');
 if(task.parentElement!==parent){
   parent.insertBefore(task,os?$('pc-cash'):null);
   (os?$('monitor'):$('hud')).append(list);
 }
 task.classList.toggle('plan-task',!!plan);
 const count=plan?plan.progress.match(/\d+\/\d+/)?.[0]||((plan.index+1)+'/'+plan.steps.length):(ch.index+1)+'/'+ch.steps.length;
 const esc=TycoonUI.esc;
 const hint=plan?plan.short:os&&!['computer','shop'].includes(ui.panel)&&target?'Задачи':ch.goal;
 const label='<i></i><span>'+esc(hint)+'</span><strong>'+esc(count)+'</strong>';
 if(task.dataset.value!==label){task.innerHTML=label;task.dataset.value=label}
 task.title=plan?plan.title:'Задачи · '+ch.title;
 task.setAttribute('aria-expanded',String(!!ui.tasks));
 list.hidden=!ui.tasks;
 if(list.hidden)return;
 const spot=targetFor(visualTarget());
 list.classList.toggle('task-left',!!spot&&spot.x>innerWidth/2);
 const content=plan?PlanUI.checklist(plan):'<header><b>'+esc(ch.title)+'</b><button data-do="tasks" aria-label="Свернуть">×</button></header>'+
   '<ol>'+ch.steps.map((step,i)=>'<li class="'+(step.done?'passed':ch.index===i?'current':'')+'"><b>'+
     (step.done?'✓':i+1)+'</b>'+esc(step.title)+'</li>').join('')+'</ol>'+
   (ch.detail?'<p>'+esc(ch.detail)+'</p>':'');
 if(list.dataset.value!==content){list.innerHTML=content;list.dataset.value=content}
}
function paint(force=false){
 const z=R.stats(s);goal=guide(s,ui,z);
 ui.chapter=SiliconGuide.chapter(s,ui,z);
 if(ui.area==='hall'&&goal.target==='rig')goal=guide(s,{...ui,area:'desk'},z);
 mark=goal.target;
 agenda(z);
 $('balance').textContent=money(Math.floor(s.cash));$('income').textContent='+'+money(z.income)+'/с';
 const metrics=fmt(z.tf)+' TF|'+fmt(z.watts)+' Вт|'+Math.round(s.temp)+'°';
 const desk=ui.area==='desk',keyMetrics=desk+'|'+metrics;
 if($('meters').dataset.metrics!==keyMetrics){
   $('meters').dataset.metrics=keyMetrics;
   $('meters').innerHTML=metrics.split('|').map((str,i)=>{
     const value=icon(['chip','grid','heat'][i])+str;
     return desk?'<span>'+value+'</span>':button(value,['hall','grid','cooling'][i]);
   }).join('');
 }
 $('meters').classList.toggle('hot',s.temp>30);
 const traffic=desktop.queue(s,z);
 if(desk&&traffic)$('meters').dataset.traffic=traffic;
 else delete $('meters').dataset.traffic;
 let status='';
 if(s.fault||goal.alert)status=goal.text+' '+goal.value;
 else if(ui.area==='delivery'&&s.orders.length)status=goal.text+' · '+(goal.value||'Осталось '+s.orders.length);
 else if(ui.area==='desk'&&!s.legacy&&(!s.company.archive.length||mark in R.parts||mark==='slot'||mark==='power'||mark==='terminal'||/^(plug|port)\d+$/.test(mark)))status=goal.text;
 else if(ui.area==='desk'&&!ui.held&&(visualTarget()==='hall'||mark==='shop'||mark.startsWith('remove-')))status=goal.text;
 else if(ui.area==='grid')status='Электрощит · '+rigName(s.rigs[s.selected],s.selected);
 else if(ui.area==='cooling')status='Охлаждение · '+fmt(z.watts/1000,2)+' / '+fmt(z.cooling/1000,2)+' кВт';
 else if(s.deals.some(d=>d.failed||!d.left))status='Почта · есть результат';
 else if(s.deals.length)status='Заказы · до срока '+time(Math.min(...s.deals.map(d=>d.due)));
 else if(z.company?.streams.length&&['hall','desk'].includes(ui.area)){
   const a=SiliconGuide.traffic(z.company.streams);
   status=a.backlog>.05?fmt(a.served)+' отв/с · '+fmt(a.fresh)+' новых + '+fmt(a.backlog)+' из очереди':
    'Ответы '+fmt(a.fresh,0)+'/'+fmt(a.demand,0)+' в сек · очередь '+fmt(a.queue,0);
 }
 else if(s.training)status='G'+(s.gen+1)+'<div class="bar"><i style="width:'+100*s.progress+'%"></i></div>'+time(z.eta);
 else if(s.progress>=1)status='Модель готова к экзамену';
 else if(s.buildLeft)status='Стройка · '+time(s.buildLeft);
 else if(s.orders.some(o=>o.left>0))status='Доставка · '+time(s.orders.find(o=>o.left>0).left);
 else if(ui.area==='hall'){
   const booked=R.capacity(s)-s.rigs.length;
   status=R.rooms[s.room].name+' · '+s.rigs.length+' / '+R.rooms[s.room].limit+(booked?' · заказано '+booked:'');
 }
 $('status').classList.toggle('alert',!!goal.alert);$('status').hidden=!status;
 if($('status').dataset.value!==status){$('status').dataset.value=status;$('status').innerHTML=status}
 locationInfo(z);
 const key=[ui.area,mark,ui.chapter?.spot,ui.held,s.selected,s.room,s.rigs.length,s.orders.length,s.tripped.some(Boolean),s.temp>30,s.progress===1].join('|');
 if(force||key!==layout){layout=key;controls();spots()}
 else position();
 showPanel(z);
 track(z);
}
function follow(){
 const t=targetFor(visualTarget());
 if(t&&physical(t)){toast(goal.text);return}
 if(t)action(t.action,t.arg,t);
 else if(visualTarget()==='hall')action('hall');
 else if(mark==='repair'||mark==='desk')action(mark);
}
function studioAction(key,arg){
 const C=R.career;
 const back=()=>{
   if(ui.panel==='editor'&&ui.fromQuote)open('quote');
   else open('terminal',ui.origin);
 };
 switch(key){
   case 'quote':case 'trial':{
     const tier=key==='trial'?3:arg,gen=tier===3?arg:s.gen,tf=R.stats(s).tf;
     const b=C.offer(s,tier,tf,gen);
     ui.origin=ui.panel==='result'?2:ui.tab;
     ui.quote={tier,gen,model:C.best(s,b,tf)};
     open('quote');break;
   }
   case 'nextModel':case 'prevModel':
     ui.quote.model=(ui.quote.model+(key==='nextModel'?1:s.gen))%(s.gen+1);break;
   case 'edit':
     ui.fromQuote=ui.panel==='quote';
     if(!ui.fromQuote)ui.origin=ui.tab;
     ui.draft={...C.profile(s,arg),gen:arg};
     open('editor');break;
   case 'field':case 'mode':
     ui.draft.name=$('modelName').value;ui.draft[key]=arg;break;
   case 'backStudio':back();break;
   case 'keep':ui.cancel=-1;break;
   case 'cancelDeal':ui.cancel=arg;break;
   case 'contract':case 'saveModel':case 'rent':case 'lab':case 'settle':case 'abandon':{
     if(key==='contract')arg=ui.quote;
     if(key==='saveModel')arg={...ui.draft,name:$('modelName').value};
     const old=s.cash,deal=s.deals[arg],stars=s.stars.length,daily=s.daily.length,pilots=s.pilots;
     const err=R.act(s,key==='saveModel'?'profile':key,arg);
     if(err){toast(err);play('error');return true}
     save();
     if(key==='saveModel'){back();toast('Настройки сохранены')}
     if(key==='contract'){open('terminal',2);P.event('contract',{generation:arg.gen,tier:arg.tier,model:arg.model})}
     if(key==='settle'&&!deal.failed){
       toast(s.pilots>pilots?'Задание выполнено · +8% к обучению':s.stars.length>stars?'★ Доход от пользователей +1%':daily<3&&s.daily.length===3?'Все профили дня! +3 мин данных':'Заказ сдан · репутация '+s.reputation);
       P.event('delivered',{tier:deal.tier,model:deal.model});
     }
     if(key==='lab')toast(C.modules[arg].effect);
     if(key==='abandon'||key==='settle')ui.cancel=-1;
     if(s.cash>old)floater('+'+money(s.cash-old),innerWidth*.5,innerHeight*.5);
     prevCash=s.cash;
     break;
   }
   default:return false;
 }
 play(key==='settle'?'cash':key==='lab'?'upgrade':'tap');
 showPanel(R.stats(s));
 return true;
}
function action(key,arg,t,fromPlan=false){
 if(!s||external||portrait||!key)return;
 if(key==='companyFocus'){
   const err=R.act(s,key,arg);
   if(err){toast(err);return}
   save();play('tap');paint();return;
 }
 if(fromPlan){
   ui.tasks=false;
   if(key==='cart'){play('tap');open('shop',4);return}
   if(key.startsWith('ai')&&ui.panel!=='company')open('company',1);
   if(key==='aiShiftJob')TycoonUI.open(s,ui,12);
   if(key==='aiForAudience')TycoonUI.open(s,ui,11);
 }
 if(key==='tasks'){ui.tasks=!ui.tasks;play('tap');track(R.stats(s));return}
 if(key==='parkInspect'&&ui.panel==='rig'&&s.rigs[arg]){
   ui.parkIndex=arg;play('tap');paint();SiliconPark.reveal();return;
 }
 if(key==='parkLocate'&&ui.panel==='rig'&&!R.act(s,'select',arg)){
   save();play('pick');change('hall');view.hall.focus(arg);
   view.refreshHall();controls();return;
 }
 if(key==='overview'){
   play('tap');view.hall.focus(-1);view.refreshHall();controls();return;
 }
 if(key==='loftDeal'){
   if(!R.loftDeal(s).available||s.company.tech<2)return;
   ui.bidOrigin=ui.area==='city'?'city':ui.aiReport;
   play('tap');open('company',4);return;
 }
 if(key==='aiNoDeal'){
   play('tap');
   if(ui.bidOrigin==='city')change('city');
   else{
     open('company',1);
     if(ui.bidOrigin){ui.aiReport=ui.bidOrigin;paint()}
   }
   return;
 }
 if(key==='sellMove'&&(ui.panel!=='company'||ui.tab!==4||ui.aiBid!==arg))return;
 if(key==='demoDay'&&s.room>=1&&!s.legacy){play('tap');open('company',6);return}
 if(key==='clients'&&ClientJobs.available(s)){play('tap');open('company',7);return}
 if(key==='aiContest'&&ui.panel!=='company'&&FestivalUI.available(s)){play('tap');open('company',8);return}
 if(key==='aiSite'&&ui.panel!=='company'&&SiteUI.available(s)){play('tap');open('company',9);return}
 if(key==='aiProjects'&&ui.panel!=='company'&&ProjectUI.available(s)){play('tap');open('company',10);return}
 if(key==='clientKit'&&ClientJobs.available(s)&&['pc40','frame','rack400','rack1600','rack3200','rack6400'].includes(arg)){
   play('tap');ui.clientKit=arg;open('shop',2);return;
 }
 if(key.startsWith('ai')){
   if(['aiTab','aiProject','aiReport','aiUpdate','aiNew','aiPlanOrder','aiShifts','aiShiftStudy'].includes(key))desktop.remember(s,ui);
   const before=s.cash,project=s.company.project;
   const error=TycoonUI.action(s,ui,key,arg,R.stats(s));
   if(error){toast(error);play('error');return}
   if(fromPlan&&key==='aiClients'&&ui.tab===7&&Number.isInteger(arg)){
     ClientJobs.action(s,ui,'aiTerritory',Math.min(2,s.company.clients?.level||0),R.stats(s));
   }
   save(key!=='aiName');
   if(key==='aiBigSubmit'){
     const r=s.company.big.run,complete=r.step===3;
     play(r.field?'wrong':complete&&r.won?'ship':'correct');
     if(complete){
       if(r.won)burst(innerWidth*.5,innerHeight*.46,true);
       prevCash=s.cash;
     }
     paint();return;
   }
   if((key==='aiSiteCash'||key==='aiSitePartner')&&s.buildLeft>0){
     play('move');change('city');return;
   }
   if(key==='aiName')return;
   if(key==='aiStart'||key==='aiRelease'){
     P.event(key==='aiStart'?'product_started':'product_released',{
       type:project.type,topic:project.topic,audience:project.audience,update:!!project.version,
       contract:!!project.contract,seconds:Math.round(clock),release:s.company.archive.length
     });
   }
   const bid=key==='aiBidLot'&&s.company.festival?.bids[ui.aiLot];
   const prize=(key==='aiShow'||bid)&&s.cash>before;
   const cue=key==='aiRelease'?TycoonUI.releaseCue(s,s.company.archive[0]):
     prize?'ship':bid?bid.win?'correct':'wrong':key==='aiCashShift'?'cash':key==='aiStart'||key==='aiPeak'||(key==='aiShift'||key==='aiShiftRisk')&&s.company.shift?.stage==='running'?'train':key==='aiFix'?'repair':'tap';
   if(key==='aiRelease'||prize){
     if(key!=='aiRelease'||s.legacy||s.room&&!ShiftUI.study(s,s.company.archive[0])){
       if(cue==='ship')burst(innerWidth*.5,innerHeight*.45,true);
       if(s.cash>before)floater('+'+money(s.cash-before),innerWidth*.5,innerHeight*.42,true);
     }
     prevCash=s.cash;
   }
   play(cue);
   paint();
   return;
 }
 if(key==='legacy'&&s.legacy){open('terminal');return}
 if(key==='boostPC'){
   const plan=TycoonUI.boostPC(s,R.stats(s));
   if(!plan||plan.index!==Number(arg)){paint();return}
   if(!plan.cart.length){action('select',plan.index);return}
   if(R.act(s,'select',plan.index))return;
   ui.boostIds=plan.cart;
   play('tap');open('shop',0);return;
 }
 if(key==='buyPC'){
   play('tap');open('shop',2);return;
 }
 if(!s.legacy){
   if(key.startsWith('os')){
     play('tap');desktop.command(key,arg,s,ui,open,toast);return;
   }
   if(key==='terminal')key='computer';
   if(key==='delivery'){play('tap');open('shipments');return}
   if(key==='receiveAll'){
     if(ui.panel!=='shipments'||!s.orders.some(o=>!o.left))return;
     const err=R.act(s,'receiveAll');
     if(err){toast(err);play('error');return}
     ui.shelf=0;ui.held=null;
     const next=guide(s,{...ui,area:'desk'},R.stats(s)).target;
     if(s.tray.includes(next))ui.shelf=Math.floor(s.tray.indexOf(next)/W.shelfSize);
     $('toast').hidden=true;
     play('pick');save();change('desk');return;
   }
 }

 if(studioAction(key,arg))return;
 if(key==='reward'){requestReward();return}
 if(key==='boost')return; // Only the confirmed SDK callback can grant a boost.
 if(key==='close'){
   play('tap');
   if(ui.area==='office')change('hall');
   else{open('');paint()}
   return;
 }
 if(key==='tab'){play('tap');open(ui.panel,arg);return}
 if(key==='sound'){
   s.sound=!s.sound;sound();if(s.sound){SFX.unlock();play('tap')}save();paint();return;
 }
 if(key==='erase'){s=R.startCompany();paidUntil=0;R.career.calendar(s,Date.now());ui.shelf=0;sound();change('desk');save();P.event('restart');return}
 if(key==='addRig'){play('tap');open('shop',2);return}
 if(key==='movePanel'){play('tap');change('city');return}
 if(['desk','hall','delivery','grid','cooling'].includes(key)){
   play('tap');change(key);return;
 }
 if(key==='mail'){open('terminal',2);return}
 if(key==='library'){open('terminal',1);return}
 if(key==='left'||key==='right'){
   const dir=key==='left'?-1:1;
   if(ui.area==='city')view.city.focus(Math.min(4,Math.max(0,ui.city+dir)));
   else return;
   play('tap');return;
 }
 if(key==='zoom'){view.hall.zoom(arg==='in'?1.19:.84);view.refreshHall();play('tap');return}
 if(key==='shelf'){ui.shelf=(ui.shelf+1)%ui.shelfPages;play('tap');rebuild();return}
 if(key==='lines'){ui.linePage=(ui.linePage+1)%view.utilities.pages;play('tap');rebuild();return}
 if(key==='repair'){
   if(s.fault==='breaker'){change('grid');return}
   if(s.fault){R.act(s,'select',s.faultRig);change('desk');return}
 }
 if(menus.includes(key)){
   if(key==='removeRig')ui.sale=arg;
   play('tap');open(key);return;
 }

 if(['cartAdd','cartPC','cartLess','cartRemove','cartBoost'].includes(key)){
   const err=R.act(s,key,key==='cartBoost'?ui.boostIds:arg);
   if(err){toast(err);play('error');return}
   if(key==='cartBoost')ui.boostIds=null;
   save();paint();play('tap');
   animate($('panel').querySelector('.bl-cart b'),[{scale:1},{scale:1.3},{scale:1}],260);
   return;
 }
 const before=R.stats(s),oldRoom=s.room,oldFault=s.fault,oldMoney=s.cash;
 const packageCount=s.orders.length;
 const order=key==='collect'?R.parts[s.orders[arg]?.id]:null;
 const err=R.act(s,key,arg);
 if(err&&key==='checkout'){
   animate($('panel').querySelector('.bl-total'),[{scale:1},{scale:1.1},{scale:1}],270);
   play('error');return;
 }
 if(err){toast(err);play('error');rebuild();return}
 const r=s.rigs[s.selected],z=R.stats(s);
 let cue='tap';
 if(key==='fit'){
   ui.held=null;
   const total=Object.keys(r.parts).length;
   const step=R.parts[arg];
   if(t)burst(t.x,t.y);
   if(step.tf&&step.tf>1){
     play('upgrade');floater(fmt(R.spec(r).tf||step.tf)+' TF',innerWidth/2,innerHeight*.5);
   }else if(step.boost>1){
     play('upgrade');floater('×'+fmt(step.boost,2),innerWidth/2,innerHeight*.5);
   }else play('fit',total);
   if(R.spec(r).warning&&total===6)toast(R.spec(r).warning);
   cue='';
 }else if(key==='installBlade'){
   if(t)burst(t.x,t.y,r.blades===4);
   if(r.blades===1)toast('Уже можно подключить кабели');
   floater(fmt(R.spec(r).tf)+' TF',innerWidth/2,innerHeight*.41);
   play('fit',r.blades+1);cue='';
   P.event('blade',{rig:s.selected,count:r.blades});
 }else if(key==='remove'){cue='pick'}else if(key==='wire'){
   ui.held=null;cue='wire';if(t)burst(t.x,t.y);
 }else if(key==='buy'||key==='checkout'){
   const label=key==='buy'?R.parts[arg].name:'Заказ ×'+(s.orders.length-packageCount);
   cue='order';
   if(!s.legacy){ui.receipt=s.orders.slice(packageCount);play(cue);save();paint();return}
   toast(label+' · '+s.orders.at(-1).left+' с');
   open('');
 }else if(key==='open'||key==='door')cue='box';
 else if(key==='collect'){
   cue='pick';
   if(t)burst(t.x,t.y);
   if(order.slot==='kit')ui.shelf=0;
   else if(order.slot!=='cable')ui.shelf=Math.floor(s.tray.indexOf(order.id)/W.shelfSize);
   if(!s.orders.length){
     ui.area='desk';ui.held=null;
     const next=guide(s,ui,z).target;
     if(s.tray.includes(next))ui.shelf=Math.floor(s.tray.indexOf(next)/W.shelfSize);
   }
   if(s.orders.length)toast(order.name+(order.slot==='kit'?' · В зале':' · На складе'));
   else $('toast').hidden=true;
 }else if(key==='train'){
   if(s.training){cue='train';P.event('training',{generation:s.gen+1})}
 }else if(key==='ship'){
   cue='ship';open('result');burst(innerWidth*.5,innerHeight*.43,true);
   P.score(s.gen+1);P.event('shipped',{generation:s.gen,grade:s.grades[s.gen],tf:z.tf});
 }else if(key==='power'||key==='connect'){
   if(z.tf>before.tf){
     cue='boot';burst(innerWidth*.51,innerHeight*.47);
     floater('+'+fmt(z.tf-before.tf)+' TF',innerWidth*.5,innerHeight*.52);
     if(key==='connect'&&ui.panel){if(ui.area==='office')change('hall');else open('')}
     P.event('online',{tf:z.tf,machines:s.rigs.length});
   }else if(r.on&&s.tripped[r.line]){cue='alert';toast('Перегрузка линии '+(r.line+1))}
 }else if(key==='sellMove'){
   cue='move';ui.held=null;open('company',5);burst(innerWidth*.5,innerHeight*.48,true);
   P.event('moved',{room:s.room,sold:true});
 }else if(key==='move'){
   cue='move';if(oldRoom!==s.room){
     change('hall');burst(innerWidth*.5,innerHeight*.48,true);toast(R.rooms[s.room].name+' · Подключи технику');
     P.event('moved',{room:s.room});
   }else toast('Бригада начала работу');
 }else if(key==='select'){open('');ui.held=null;ui.area='desk'}
 else if(key==='sellRig'){open('shop',3)}
 else if(key==='service'){
   if(arg==='line')ui.linePage=Math.floor((s.lines.length-1)/4);
   cue='upgrade';toast(arg==='line'?'Добавлена линия №'+s.lines.length:'Установлено · '+R.services.find(v=>v.id===arg).name);
 }
 if(oldFault&&!s.fault){cue='repair';toast(s.repaired?'Успел! Ответ засчитан':'Снова в работе')}
 if(s.cash!==oldMoney)prevCash=s.cash;
 if(s.cash>oldMoney){
   cue='cash';floater('+'+money(s.cash-oldMoney),innerWidth*.5,innerHeight*.5,true);
 }
 if(cue)play(cue);
 if(['remove','disconnect','select','sellRig','power','connect','move'].includes(key))ui.held=null;
 if((key==='fit'||key==='select')&&s.company&&s.rigs.length>=2){
   const next=guide(s,ui,z).target;
   if(s.tray.includes(next))ui.shelf=Math.floor(s.tray.indexOf(next)/W.shelfSize);
 }
 if(key==='buy'||key==='checkout'){
   ui.area='delivery';
 }
 if(key==='fit'||key==='wire'||key==='power')P.event(key,{part:arg,rig:s.selected});
 save();rebuild();
 if(key==='fit')view.clickIn(R.parts[arg].slot);
 if(key==='installBlade')view.clickIn('blade'+(r.blades-1));
}

let pressing=false,canvasClick=false;
function stopDrag(redraw=true){
 const had=!!ui.held;
 ui.held=null;drag=null;pressing=false;$('hint').hidden=true;
 if(had&&redraw&&view)rebuild();
}
function startDrag(t,x,y,pointer){
 const err=t.action==='takeBlade'?R.reason(s,'installBlade'):
   t.action==='take'?R.reason(s,'fit',t.arg):t.action==='remove'?R.reason(s,'remove',t.arg):'';
 if(err){toast(err);return}
 ui.held=t.action==='take'?t.arg:t.id;
 drag={x,y,px:x,py:y,t,id:pointer,moved:false,dragging:true};
 play('pick');$('hint').hidden=true;clearTimeout(toastTimer);$('toast').hidden=true;
 rebuild();
 view.moveHand(x,y,false);
}
// Only the first two cards can land on the open motherboard. Use the
// projected slot scale, so the hit area follows camera framing and resize.
function starterDrop(t,dest,x,y){
 if(dest?.id!=='slot'||ui.area!=='desk'||s.legacy||s.room||s.rigs.length!==1||!s.company)return;
 const r=s.rigs[0];
 if(!(t.arg==='gpu1'&&!r.started&&!s.company.archive.length||
      t.arg==='gpu4'&&r.parts.gpu==='gpu1'&&s.company.archive.length))return;
 const unit=dest.width/dest.w;
 const dx=(x-dest.x)/unit,dy=(y-dest.y)/unit+dx*(dest.bench?.16:-.08);
 if(Math.abs(dx)>1.14||dy< -1.62||dy>.53)return dy>.53&&dy<1.1&&Math.abs(dx)<1.1?'low':'outside';
 return 'board';
}
function dragTo(x,y){
 const dest=view.targets.find(v=>['fit','installBlade','wire','mat'].includes(v.action));
 const d=drag;
 d.moved||=Math.hypot(d.x-x,d.y-y)>7;
 d.px=x;d.py=y;d.dest=dest;
 const lift=Math.min(21,innerHeight*.041);
 const overTable=y>=innerHeight*.68&&Math.hypot(d.x-x,d.y-y)>innerHeight*.108;
 d.board=starterDrop(d.t,dest,x,y);
 d.near=d.moved&&dest&&(d.board?d.board==='board':dest.id==='mat'?overTable:
   Math.abs(x-dest.x)<Math.max(dest.width*.62+11,28)&&Math.abs(y-dest.y-lift*.5)<Math.max(dest.height*.64+12,29));
 const snap=d.near&&dest.id!=='mat';
 view.moveHand(snap?dest.x:x,snap?dest.y:y-lift,snap);
 position();
}
function drop(x,y){
 dragTo(x,y);
 const {near,dest,t,moved,board}=drag;
 stopDrag(false);
 if(near){
   if(dest.id==='mat'){
     action(t.action==='pull'?'wire':'remove',t.arg);
     burst(x,y);
   }else action(dest.action,dest.arg,dest);
 }else{
   rebuild();
   if(board)toast(board==='low'&&t.arg==='gpu1'?'Чуть выше, к жёлтому разъёму':'Тяни карту в открытый ПК');
   else if(!moved)toast(t.action==='remove'||t.action==='pull'?'Вытяни на стол':'Перетащи к разъёму');
 }
}
function rotation(){
 const next=innerHeight>innerWidth&&(matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0||innerWidth<=640);
 if(next!==portrait){
   portrait=next;$('rotate').hidden=!portrait;
   if(portrait){stopDrag();save()}
   last=performance.now();sound();P.playing(!portrait&&!manual);
 }
}
function input(){
 document.addEventListener('contextmenu',e=>e.preventDefault());
 document.addEventListener('pointerdown',e=>{
   if(!e.isPrimary||external||portrait||e.button!==0)return;
   if(ui.tasks&&!e.target.closest('#task,#checklist')){ui.tasks=false;list.hidden=true}
   pressing=true;canvasClick=false;SFX.unlock();$('hint').hidden=true;
   const spot=e.target.closest('[data-spot]');
   const t=spot&&targetFor(spot.dataset.spot);
   if(ui.panel||e.target!==$('scene')&&!t)return;
   canvasClick=true;document.body.setPointerCapture(e.pointerId);
   if(physical(t)){
     e.preventDefault();
     startDrag(t,e.clientX,e.clientY,e.pointerId);return;
   }
   drag={x:e.clientX,y:e.clientY,px:e.clientX,py:e.clientY,t,id:e.pointerId,moved:false};
 },true);
 document.addEventListener('pointermove',e=>{
   if(!e.isPrimary||external||portrait)return;
   if(!drag){
     const spot=e.target.closest('[data-spot]');
     if(spot&&e.pointerType==='mouse'&&!ui.panel){
       const h=$('hint');h.textContent=spot.getAttribute('aria-label');h.hidden=false;
       h.style.left=Math.min(innerWidth-h.offsetWidth/2-5,Math.max(h.offsetWidth/2+5,e.clientX))+'px';
       h.style.top=Math.min(innerHeight-h.offsetHeight-5,e.clientY+19)+'px';
     }else $('hint').hidden=true;
     return;
   }
   if(drag.dragging){dragTo(e.clientX,e.clientY);return}
   const {x,y,px,py}=drag;
   if(Math.hypot(e.clientX-x,e.clientY-y)>7)drag.moved=true;
   if(!drag.moved)return;
   if(ui.area==='hall'){view.hall.drag(e.clientX-px,e.clientY-py);view.refreshHall()}
   else if(ui.area==='city')view.city.drag(e.clientX-px,e.clientY-py);
   drag.px=e.clientX;drag.py=e.clientY;
 });
 document.addEventListener('pointerup',e=>{
   if(!e.isPrimary)return;
   pressing=false;
   if(!drag)return;
   const x=e.clientX,y=e.clientY;
   if(drag.dragging){drop(x,y);return}
   const {t,moved}=drag;stopDrag();
   if(external||ui.panel||moved)return;
   if(ui.area==='city'){
     const index=view.city.pick(x,y);
     if(index>=0){view.city.focus(index);play('tap')}
     return;
   }
   if(ui.area==='hall'){
     if(t&&t.id!=='machine'){action(t.action,t.arg,t);return}
     const idx=view.hall.pick(x,y);
     if(idx===-2)action('addRig');
     else if(idx>=0||t?.id==='machine'){play('pick');action('select',idx>=0?idx:s.selected)}
     else{view.hall.focus(-1);view.refreshHall();controls()}
   }else if(t)action(t.action,t.arg,t);
 });
 document.addEventListener('pointercancel',()=>stopDrag());
 document.addEventListener('click',e=>{
   if(external||portrait||drag||(canvasClick&&e.detail))return;
   if(e.target===$('veil')){action('close');return}
   const el=e.target.closest('button');
   if(!el)return;
   if(el.dataset.spot){
     if(!e.detail){const t=targetFor(el.dataset.spot);if(t&&!physical(t))action(t.action,t.arg,t)}
     return;
   }
   const arg=el.dataset.arg||'';
   action(el.dataset.do,/^\d+$/.test(arg)?Number(arg):arg,null,el.hasAttribute('data-plan'));
 });
 $('scene').addEventListener('wheel',e=>{
   e.preventDefault();
   if(ui.area==='hall'&&!external&&!ui.panel){view.hall.zoom(e.deltaY<0?1.15:.87);view.refreshHall()}
 },{passive:false});
 document.addEventListener('input',e=>{
   if(e.target.id==='aiName')action('aiName',e.target.value);
 });
 document.addEventListener('keydown',e=>{
   if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||external||portrait)return;
   if(ui.tasks&&e.code==='Escape'){action('tasks');return}
   if(e.target.id==='aiName'){
     if(!e.isComposing&&['Enter','Escape'].includes(e.code))e.target.blur();
     return;
   }
   if(e.target.id==='modelName'){
     if(e.code==='Enter'&&!e.isComposing)action('saveModel');
     if(e.code==='Escape')e.target.blur();
     return;
   }
   SFX.unlock();
   if(drag){if(e.code==='Escape')stopDrag();return}
   if(e.code==='Escape'){
     if($('veil').classList.contains('pc')&&ui.panel!=='computer'&&!(ui.panel==='company'&&ui.tab===4))action('osMin');
     else if(ui.panel)action(ui.panel==='company'&&ui.tab===4?'aiNoDeal':['quote','editor'].includes(ui.panel)?'backStudio':'close');else if(ui.area!=='hall')action('hall');else action('pause');
   }else if(ui.panel){
     if(e.code==='KeyE'||e.code==='KeyH'&&ui.area==='office')action('close');
   }else if(keys[e.code])action(keys[e.code]);
   else if(e.code==='ArrowLeft')action('left');
   else if(e.code==='ArrowRight')action('right');
   else if(e.code==='KeyE'||e.code==='Space'&&document.activeElement===document.body){e.preventDefault();follow()}
 });
 let resizeFrame;
 window.addEventListener('resize',()=>{
   cancelAnimationFrame(resizeFrame);resizeFrame=requestAnimationFrame(()=>{stopDrag(false);rotation();view.resize();rebuild()});
 });
}

function loop(){
 const now=performance.now(),dt=ui.panel==='away'?0:Math.min(2,Math.max(0,(now-last)/1000));last=now;
 if(external||manual||portrait)return;
 if(rewardNotice){toast(rewardNotice);rewardNotice=''}
 clock+=dt;sinceTick+=dt;sinceSave+=dt;
 const hadFault=s.fault,finished=s.progress===1,building=s.buildLeft>0;
 const due=s.orders.some(o=>o.left>0&&o.left<=dt);
 const running=s.deals.filter(d=>!d.failed&&d.left);
 const stage=s.company.project?.stage,tech=s.company.tech;
 const level=s.company.clients?.level||0;
 const live=s.company.festival?.live,playing=live?.id;
 const working=s.company.shift?.stage==='running';
 const shutdown=R.tick(s,dt);
 if(working&&s.company.shift?.stage!=='running'){
   const job=R.shifts(s),more=job.stage==='choice';
   save();prevCash=s.cash;play(more?'correct':job.success?'cash':'wrong');
   const visible=ui.panel==='company'&&(ui.tab===12||more&&ui.tab===1&&!ui.aiReport)||more&&ui.panel==='computer';
   if(!visible)toast(more?'Биржа · клиент просит ещё':'Биржа · итог смены');
   paint();
 }
 if(playing&&!live.id){
   const f=Tycoon.festival(s,0).live;
   save();play(f.done?f.won?'ship':'wrong':'correct');
   if(f.done&&f.won)burst(innerWidth*.5,innerHeight*.42,true);
   if(f.reward)floater('+'+money(f.reward),innerWidth*.5,innerHeight*.45,true);
   if(ui.panel!=='company'||ui.tab!==8)toast(f.done?'Фестиваль · итоги':'Фестиваль · следующий выход');
   paint();
 }
 if(s.company.clients?.level>level){
   const d=Tycoon.clients(s,0),prize=d.tiers[level].prize;
   save();play('ship');prevCash=s.cash;
   toast(d.tiers[level].name+' · +'+money(prize));
   if(d.level===3){
     if(ui.panel==='company'&&ui.tab===7)ui.aiFinal=true;
     burst(innerWidth*.5,innerHeight*.45,true);
   }
   paint();
 }
 if(stage!==s.company.project?.stage){
   save();
   play('correct');
   if(ui.panel!=='company')toast('Проект ждёт проверки');
   paint();
 }
 if(tech<2&&s.company.tech===2){
   save();play('upgrade');toast('Два ПК в деле! Открыт переезд в лофт');
 }
 if(tech===7&&s.company.tech===8&&SiteUI.available(s)){
   save();play('upgrade');toast('Открыта гидростойка 6400!');
 }
 for(const d of running)if(!d.left||d.failed){
   toast(d.failed?'Заказ сорван · −'+money(d.loss):'Готово! Забери оплату в почте');
   play(d.failed?'error':'correct');save();
 }
 if(!hadFault&&s.fault){
   ui.held=null;stopDrag();play('alert');
   if(ui.panel==='terminal'||ui.panel==='exam'){
     open('');ui.area=s.fault==='lan'?'desk':'grid';
   }
   if(s.fault==='breaker')ui.linePage=Math.floor(s.faultLine/4);
   if(s.fault==='lan'&&ui.area==='desk'){R.act(s,'select',s.faultRig)}
   toast(s.fault==='lan'?'Отошёл синий кабель!':'Сработал автомат!');
   save();rebuild();
 }else if(!finished&&s.progress===1){
   play('correct');save();if(due)rebuild();else paint();
   if(ui.panel==='terminal'&&!ui.tab)open('exam');
 }else if(shutdown){toast('Перегрев! Техника отключена');play('alert');save();rebuild()}
 else if(due||building&&!s.buildLeft){
   if(due&&!drag?.dragging||building&&!s.buildLeft&&ui.area==='city')rebuild();
   play('box');
   if(due){
     if(ui.area!=='delivery'&&ui.panel!=='shipments')toast(s.legacy?'Посылка у ворот':'Заказ доставлен');
   }else if(ui.area!=='city'||!SiteUI.available(s))toast('Этап строительства завершён');
   save();
 }
 if(ui.panel==='exam'&&ui.answers<5&&clock-answersAt>.62){
   answersAt=clock;ui.answers++;
   play(ui.answers<='CBAS'.indexOf(R.grade(s))+2?'correct':'wrong',ui.answers);
   showPanel(R.stats(s));
 }
 if(sinceSave>2){sinceSave=0;save(false)}
 if(sinceTick>.14){
   R.career.calendar(s,Date.now());
   sinceTick=0;paint();
   if(clock>=nextPayment){
     nextPayment=clock+2;
     if(prevCash&&s.cash-prevCash>=1&&!ui.panel){
       animate($('money'),[{scale:1},{scale:1.07},{scale:1}],335);
       const rect=$('money').getBoundingClientRect();
       if(innerWidth>900)floater('+'+money(s.cash-prevCash),rect.right+98,rect.bottom+48,true);
     }
     prevCash=s.cash;
   }
 }
 if(view.draw(s,clock,dt)){
   if(drag?.dragging)dragTo(drag.px,drag.py);
   else position();
 }
 if(ui.area==='city'&&view.city.index!==ui.city){
   ui.city=view.city.index;locationInfo();position();
 }
 if(!view.pendingDesk&&frame++===2){
   $('boot').hidden=true;$('hud').hidden=false;
   P.ready();P.playing(true);
 }
}
async function start(){
 const raw=await P.init({pause:pauseHost,mute(b){silenced=b;sound()},
   // Viewing an ad is not away time. A longer host pause may continue after it.
   adClosed(){if(awayAt)awayAt=Date.now()}
 });
 if(P.incompatible(raw)){
   $('boot').querySelector('small').textContent='Сохранение другой версии. Обнови игру, чтобы продолжить.';
   P.ready();
   return;
 }
 s=R.restoreCompany(raw?.state);
 if(!s.legacy&&!s.company.archive.length&&!R.stats(s).tf)ui.area='desk';
 R.career.calendar(s,Date.now());
 view=W.createView($('scene'));
 sound();input();$('point').innerHTML=icon('arrow');rotation();
 if(Number.isFinite(raw?.at)){
   paidUntil=raw.at;
   offline(Math.max(0,(Date.now()-raw.at)/1000));
 }
 rebuild();
 if(P.freshDemo&&!s.legacy&&!ui.panel&&R.stats(s).tf)open('company',P.shiftDemo&&!s.company.project&&ClientJobs.available(s)?12:undefined);
 save(false);last=performance.now();view.loop(loop);
}
start().catch(e=>{
 console.error(e);
 $('boot').querySelector('small').textContent='Не удалось открыть мастерскую. Проверь поддержку WebGL и обнови страницу.';
});
})();
