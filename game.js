(() => {
'use strict';
const R=Rules,W=Workshop,P=SiliconPlatform,{guide,fmt,time,money,recommend,rigName}=SiliconGuide,{button}=SiliconPanels;
const $=id=>document.getElementById(id);
const ui={area:'hall',page:0,size:3,held:null,panel:'',tab:0,answers:0,city:0,inspect:false,shelf:0,shelfPages:1,linePage:0};
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
let portrait=false,s,view,external=false,silenced=false,manual=false,awayAt=0,drag=null,goal,mark,toastTimer;
let panelHTML='',layout='',last=0,clock=0,sinceSave=0,sinceTick=0,answersAt=0,prevCash=0,nextPayment=2,frame=0;
const menus=['computer','terminal','shop','rig','pause','resetGame','help','thanks','exam','away','result','removeRig'];
const keys={KeyT:'terminal',KeyB:'shop',KeyD:'delivery',KeyP:'grid',KeyC:'cooling',KeyH:'hall',KeyM:'pause',KeyW:'desk'};
const stationNames={computer:'Компьютер',grid:'Электрощит',cooling:'Охлаждение',delivery:'Доставка',city:'Город'};
const stationIcons={computer:'terminal',grid:'grid',cooling:'cooling',delivery:'delivery',city:'city'};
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
   if(!ui.panel)open('away');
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
     for(const name of a.getAttributeNames())if(!b.hasAttribute(name))a.removeAttribute(name);
     for(const {name,value} of b.attributes)if(a.getAttribute(name)!==value)a.setAttribute(name,value);
     updateChildren(a,b);
   }
 }
 while(current.length>wanted.length)parent.lastChild.remove();
}
function showPanel(z,force=false){
 if(!ui.panel||(!force&&pressing))return;
 if(!force&&ui.panel==='shop'&&shopPage.refresh($('panel'),s,ui))return;
 const html=SiliconPanels.render(s,ui,z);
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
}
function open(key,tab){
 const was=manual;
 if(['computer','terminal','shop','exam','result'].includes(key)&&ui.area!=='office'){
   ui.panel='';ui.area='office';ui.inspect=false;rebuild();
 }
 $('panel').className=key==='shop'?'webshop':key;
 $('veil').classList.toggle('office',ui.area==='office');
 $('veil').classList.toggle('desktop',key==='computer');
 ui.next=goal?.target;
 manual=['pause','help','thanks','resetGame'].includes(key);
 if(was!==manual){P.playing(!manual&&!portrait);sound();last=performance.now()}
 ui.panel=key;ui.tab=tab||0;
 ui.cancel=-1;
 if(key==='shop'&&tab===undefined){
   const slot=R.parts[recommend(s)]?.slot;
   ui.tab=slot==='kit'?2:slot&&slot!=='gpu'?1:0;
 }
 if(key==='exam'){answersAt=clock;ui.answers=0}
 $('veil').hidden=!key;$('hud').inert=!!key;
 if(key)showPanel(R.stats(s),true);
 else{panelHTML='';$('panel').innerHTML=''}
}
function change(area){
 open('');ui.held=null;ui.inspect=false;ui.area=area;ui.page=0;if(area==='desk')view.look(0);
 if(area==='grid'){
   const tripped=s.tripped.indexOf(true);
   ui.linePage=Math.floor((s.fault==='breaker'?s.faultLine:tripped>=0?tripped:s.rigs[s.selected].line)/4);
 }
 if(area==='city')ui.city=Math.min(s.room+1,R.rooms.length-1);
 if(area==='delivery'){
   const idx=s.orders.findIndex(o=>o.left<=0);
   if(idx>0)ui.page=Math.floor(idx/ui.size);
 }
 rebuild();
}
function rebuild(){
 ui.size=view.perPage;
 ui.page=Math.max(0,Math.min(ui.page,Math.ceil(s.orders.length/ui.size)-1));
 $('hud').dataset.area=ui.area;
 view.build(s,ui);
 layout='';paint(true);
}
function physical(t){return t&&['take','takeBlade','plug','remove','pull'].includes(t.action)}
function targetFor(id){return view.targets.find(t=>t.id===id)}
function visualTarget(){
 if(ui.area==='hall'){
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
 if(ui.inspect&&!targetFor(mark)&&!s.bag.includes(mark))return 'desk';
 if(['shop','terminal'].includes(mark))return 'terminal';
 if(mark==='movePanel')return 'city';
 if(s.bag.includes(mark)&&!targetFor(mark))return ui.shelfPages>1?'shelf':'chassis';
 return mark;
}
function spots(){
 const container=$('spots');container.replaceChildren();
 for(const t of view.targets){
   const el=document.createElement('button');
   el.dataset.spot=t.id;el.setAttribute('aria-label',t.text);
   if(physical(t))el.dataset.physical='1';
   el.style.zIndex=t.id==='chassis'?0:t.id===mark?3:physical(t)||t.id==='power'?2:1;
   if(t.id.startsWith('box'))el.innerHTML='<span class="caption">'+t.text+'</span>';
   if(t.caption){
     const label=document.createElement('span');
     label.className='switch-label';label.textContent=t.caption;el.append(label);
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
   el.hidden=t.x+t.width*.5<0||t.x-t.width*.5>innerWidth||t.y<0||t.y>innerHeight;
   if(el.className==='station'){
     el.hidden||=t.x<0||t.x>innerWidth;
     if(el.hidden)continue;
     const dx=t.labelX-t.x,dy=t.labelY-t.y;
     el.style.setProperty('--dx',dx+'px');
     el.style.setProperty('--dy',dy+'px');
     const line=el.firstChild;
     line.style.width=Math.max(0,Math.hypot(dx,dy)-t.width*.39)+'px';
     line.style.rotate=Math.atan2(-dy,-dx)+'rad';
   }
 }
 const canTurn=ui.area==='desk'&&!ui.inspect&&!ui.held;
 $('left').hidden=!canTurn||view.focus< -3.42;
 $('right').hidden=!canTurn||view.focus>6.301;
 const id=visualTarget(),t=targetFor(id),arrow=$('point');
 if(ui.area==='city'){
   $('left').hidden=ui.city===0;$('right').hidden=ui.city===R.rooms.length-1;
   arrow.hidden=true;return;
 }
 const btn=id==='desk'?$('return'):id==='cooling'?$('meters').querySelector('[data-do=cooling]'):$('extra').querySelector('[data-do="'+id+'"]');
 const rect=!t&&btn&&!btn.hidden&&btn.getBoundingClientRect();
 arrow.hidden=!(t||rect)||!!ui.panel||mark==='terminal'&&(s.training&&!s.fault||s.gen===R.models.length-1);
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
   const dy=t?(t.action==='inspect'?t.height*.18:t.height*.42):rect.height*.5;
   if(y-dy<margin+10){dir=180;y+=dy+margin+5}else y-=dy+3;
 }
 arrow.style.setProperty('--dir',dir+'deg');arrow.style.left=x+'px';arrow.style.top=y+'px';
}
function locationInfo(){
 const idx=ui.city,p=R.rooms[idx],btn=$('location');
 if(ui.area!=='city'){btn.hidden=true;return}
 const phase=idx===4&&s.room===3?R.phases[s.build]:null;
 const price=phase?.price??(idx===4&&s.room===3?0:p.price);
 const sub=p.limit+(p.limit===4?' места':' мест')+' · '+fmt(p.lines.reduce((a,b)=>a+b)/1000)+' кВт';
 const current=idx===s.room,next=idx===s.room+1;
 const info=phase?(s.build+1)+'/7 · '+phase.name:sub;
 const wait=s.buildLeft?time(s.buildLeft):'';
 const blocked=next?R.reason(s,'move'):'';
 const label=wait||((phase?'Строить':'Переехать')+(price?' · '+money(price):''));
 const active=current?button(homeLabel(),'hall'):next?button(label,'move','',blocked?'dim':''):'<span>'+(idx<s.room?'Переезд завершён':money(p.price))+'</span>';
 const text='<div><strong>'+p.name+'</strong><small>'+info+'</small></div>'+active+(blocked?'<small class="reason">'+blocked+'</small>':'');
 if(btn.dataset.value!==text&&!pressing){btn.dataset.value=text;btn.innerHTML=text}
 btn.hidden=false;
}
function controls(){
 const a=ui.area,here=a==='hall',home=a==='desk';
 const mini=(label,action,arg='',cls='')=>button(label,action,arg,cls+(mark===action?' mark':''));
 let extra='';
 if(here){
   extra=mini('−','zoom','out','zoom')+mini('＋','zoom','in','zoom');
   if(s.rigs.length>1)extra+=mini('Машины','rig');
 }else if(a==='delivery'){
   const arrived=s.orders.filter(o=>!o.left).length;
   if(s.orders.length>ui.size)extra=mini('Ещё посылки ›','page');
   if(s.door&&arrived)extra+=mini('Забрать всё · '+arrived,'collectAll');
 }
 else if(a==='grid'&&view.utilities.pages>1)extra=mini('Линии '+(ui.linePage+1)+' / '+view.utilities.pages+' ›','lines');
 else if(home){
   if(ui.shelfPages>1)extra=mini('Детали '+(ui.shelf+1)+' / '+ui.shelfPages,'shelf');
   if(ui.inspect)extra+=mini('Отойти','desk');
 }
 if(mark==='repair'&&a!=='city')extra+=mini('К машине','repair');
 $('extra').classList.toggle('hall',here);$('extra').innerHTML=extra;
 $('return').hidden=here||a==='office';
 $('return').innerHTML=icon('back')+homeLabel();
 const r=s.rigs[s.selected],kit=R.parts[r.id];
 const assembling=home&&r.blades<4;
 $('hud').classList.toggle('rack-assembly',assembling);
 $('partLabel').hidden=(!ui.inspect&&!assembling)||!!ui.held;
 if(assembling){
   const gain=R.spec(kit).tf/4;
   $('partLabel').textContent=r.blades+'/4 · '+(r.on?'Выключи для сборки':'Модуль за '+money(kit.bladePrice))+' · +'+fmt(gain)+' TF';
 }else if(ui.inspect){
   const info=R.spec(r);
   $('partLabel').textContent=rigName(r,s.selected)+' · '+fmt(info.tf)+' TF · '+fmt(info.watts)+' Вт'+(r.type!=='pc'?' · '+r.units+' GPU':'');
 }
}
function agenda(z){
 const btn=$('agenda');
 btn.hidden=ui.area!=='hall'||s.gen<0||!!s.fault;
 if(btn.hidden||pressing)return;
 const m=R.models[s.gen+1];
 let action='terminal',text='';
 if(goal.alert||!z.tf||mark==='grid'){
   text=goal.text;
   action=['cooling','grid','shop','delivery'].includes(mark)?mark:'desk';
 }else if(s.deals.some(d=>d.failed||!d.left)){
   text='Забрать результат';action='mail';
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
function paint(force=false){
 const z=R.stats(s);goal=guide(s,ui,z);
 if(ui.area==='hall'&&goal.target==='rig')goal=guide(s,{...ui,area:'desk'},z);
 mark=goal.target;
 agenda(z);
 $('balance').textContent=money(Math.floor(s.cash));$('income').textContent='+'+money(z.income)+'/с';
 const metrics=fmt(z.tf)+' TF|'+fmt(z.watts)+' Вт|'+Math.round(s.temp)+'°';
 if($('meters').dataset.metrics!==metrics){
   $('meters').dataset.metrics=metrics;
   $('meters').innerHTML=metrics.split('|').map((str,i)=>button(icon(['chip','grid','heat'][i])+str,['hall','grid','cooling'][i])).join('');
 }
 $('meters').classList.toggle('hot',s.temp>30);
 let status='';
 if(s.fault||goal.alert)status=goal.text+' '+goal.value;
 else if(ui.area==='grid')status='Электрощит · '+rigName(s.rigs[s.selected],s.selected);
 else if(ui.area==='cooling')status='Охлаждение · '+fmt(z.watts/1000,2)+' / '+fmt(z.cooling/1000,2)+' кВт';
 else if(s.deals.some(d=>d.failed||!d.left))status='Почта · есть результат';
 else if(s.deals.length)status='Заказы · до срока '+time(Math.min(...s.deals.map(d=>d.due)));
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
 locationInfo();
 const key=[ui.area,mark,ui.held,ui.inspect,s.selected,s.room,s.rigs.length,s.orders.length,s.tripped.some(Boolean),s.temp>30,s.progress===1].join('|');
 if(force||key!==layout){layout=key;controls();spots()}
 else position();
 showPanel(z);
}
function follow(){
 const t=targetFor(visualTarget());
 if(t&&physical(t)){toast(goal.text);return}
 if(t)action(t.action,t.arg,t);
 else if(mark==='repair'||mark==='desk'||mark==='page')action(mark);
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
function action(key,arg,t){
 if(!s||external||portrait||!key)return;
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
 if(key==='erase'){s=R.newGame();paidUntil=0;R.career.calendar(s,Date.now());ui.shelf=0;sound();change('hall');save();P.event('restart');return}
 if(key==='addRig'){play('tap');open('shop',2);return}
 if(key==='movePanel'){play('tap');change('city');return}
 if(['desk','hall','delivery','grid','cooling'].includes(key)){
   play('tap');change(key);return;
 }
 if(key==='inspect'){
   open('');ui.area='desk';ui.inspect=true;
   play('pick');rebuild();return;
 }
 if(key==='mail'){open('terminal',2);return}
 if(key==='library'){open('terminal',1);return}
 if(key==='left'||key==='right'){
   const dir=key==='left'?-1:1;
   if(ui.area==='city')view.city.focus(Math.min(4,Math.max(0,ui.city+dir)));
   else if(ui.area==='desk'&&!ui.inspect)view.turn(dir);
   else return;
   play('tap');return;
 }
 if(key==='zoom'){view.hall.zoom(arg==='in'?1.19:.84);view.refreshHall();play('tap');return}
 if(key==='page'){ui.page=(ui.page+1)%Math.ceil(s.orders.length/ui.size);play('tap');rebuild();return}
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

 if(['cartAdd','cartPC','cartLess','cartRemove'].includes(key)){
   const err=R.act(s,key,arg);
   if(err){toast(err);play('error');return}
   save();paint();play('tap');
   animate($('panel').querySelector('.bl-cart b'),[{scale:1},{scale:1.3},{scale:1}],260);
   return;
 }
 const before=R.stats(s),oldRoom=s.room,oldFault=s.fault,oldMoney=s.cash;
 const packageCount=s.orders.length;
 const order=key==='collect'?s.orders[arg]?.id:null;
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
   cue='order';toast(label+' · '+s.orders.at(-1).left+' с');
   open('');
 }else if(key==='open'||key==='door')cue='box';
 else if(key==='collectAll'){
   ui.area='desk';ui.inspect=false;ui.held=null;ui.shelf=0;cue='pick';
   toast('Получено посылок · '+(packageCount-s.orders.length));
 }
 else if(key==='collect'){
   ui.area='desk';ui.inspect=false;ui.held=null;cue='pick';
   if(R.parts[order].slot!=='kit')ui.shelf=Math.floor(s.tray.indexOf(order)/4);
   if(R.parts[order].count>1)toast('Доставлено · '+R.parts[order].count+' стойки');
 }else if(key==='train'){
   if(s.training){cue='train';P.event('training',{generation:s.gen+1})}
 }else if(key==='ship'){
   cue='ship';open('result');burst(innerWidth*.5,innerHeight*.43,true);
   P.score(s.gen+1);P.event('shipped',{generation:s.gen,grade:s.grades[s.gen],tf:z.tf});
 }else if(key==='power'||key==='connect'){
   if(z.tf>before.tf){
     cue='boot';burst(innerWidth*.51,innerHeight*.47);
     floater('+'+fmt(z.tf-before.tf)+' TF',innerWidth*.5,innerHeight*.52);
     if(key==='connect'&&ui.panel)open('');
     P.event('online',{tf:z.tf,machines:s.rigs.length});
   }else if(r.on&&s.tripped[r.line]){cue='alert';toast('Перегрузка линии '+(r.line+1))}
 }else if(key==='move'){
   cue='move';if(oldRoom!==s.room){
     change('hall');burst(innerWidth*.5,innerHeight*.48,true);toast(R.rooms[s.room].name+' · Подключи технику');
     P.event('moved',{room:s.room});
   }else toast('Бригада начала работу');
 }else if(key==='select'){open('');ui.held=null;ui.area='desk';ui.inspect=false;view.look(0)}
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
 if(key==='buy'||key==='checkout'){
   ui.inspect=false;ui.area='delivery';ui.page=Math.floor(packageCount/ui.size);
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
 play('pick');$('hint').hidden=true;
 rebuild();
 const slot=view.targets.find(v=>['fit','installBlade','wire'].includes(v.action));
 if(slot&&(slot.x<48||slot.x>innerWidth-48))view.look(0);
 view.moveHand(x,y,false);
}
function dragTo(x,y){
 const dest=view.targets.find(v=>['fit','installBlade','wire','mat'].includes(v.action));
 const d=drag;
 d.moved||=Math.hypot(d.x-x,d.y-y)>7;
 d.px=x;d.py=y;d.dest=dest;
 const lift=Math.min(21,innerHeight*.041);
 const overTable=y>=innerHeight*.68&&Math.hypot(d.x-x,d.y-y)>innerHeight*.108;
 d.near=d.moved&&dest&&(dest.id==='mat'?overTable:
   Math.abs(x-dest.x)<Math.max(dest.width*.62+11,28)&&Math.abs(y-dest.y-lift*.5)<Math.max(dest.height*.64+12,29));
 const snap=d.near&&dest.id!=='mat';
 view.moveHand(snap?dest.x:x,snap?dest.y:y-lift,snap);
 position();
}
function drop(x,y){
 dragTo(x,y);
 const {near,dest,t,moved}=drag;
 stopDrag(false);
 if(near){
   if(dest.id==='mat'){
     action(t.action==='pull'?'wire':'remove',t.arg);
     burst(x,y);
   }else action(dest.action,dest.arg,dest);
 }else{
   rebuild();
   if(!moved)toast(t.action==='remove'||t.action==='pull'?'Вытяни на стол':'Перетащи к разъёму');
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
   else if(!ui.inspect)view.pan(e.clientX-px);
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
     else{view.hall.focus(-1);view.refreshHall()}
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
   action(el.dataset.do,/^\d+$/.test(arg)?Number(arg):arg);
 });
 $('scene').addEventListener('wheel',e=>{
   e.preventDefault();
   if(ui.area==='hall'&&!external&&!ui.panel){view.hall.zoom(e.deltaY<0?1.15:.87);view.refreshHall()}
 },{passive:false});
 document.addEventListener('keydown',e=>{
   if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||external||portrait)return;
   if(e.target.id==='modelName'){
     if(e.code==='Enter'&&!e.isComposing)action('saveModel');
     if(e.code==='Escape')e.target.blur();
     return;
   }
   SFX.unlock();
   if(drag){if(e.code==='Escape')stopDrag();return}
   if(e.code==='Escape'){
     if(ui.panel)action(['quote','editor'].includes(ui.panel)?'backStudio':'close');else if(ui.inspect)action('desk');else if(ui.area!=='hall')action('hall');else action('pause');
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
 const shutdown=R.tick(s,dt);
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
   if(s.fault==='lan'&&ui.area==='desk'){R.act(s,'select',s.faultRig);view.look(0)}
   toast(s.fault==='lan'?'Отошёл синий кабель!':'Сработал автомат!');
   save();rebuild();
 }else if(!finished&&s.progress===1){
   play('correct');save();paint();
   if(ui.panel==='terminal'&&!ui.tab)open('exam');
 }else if(shutdown){toast('Перегрев! Техника отключена');play('alert');save();rebuild()}
 else if(due||building&&!s.buildLeft){
   if(due&&!drag?.dragging||building&&!s.buildLeft&&ui.area==='city')rebuild();
   play('box');toast(due?'Посылка у ворот':'Этап строительства завершён');save();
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
 if(frame++===2){
   $('boot').hidden=true;$('hud').hidden=false;
   P.ready();P.playing(true);
 }
}
async function start(){
 const raw=await P.init({pause:pauseHost,mute(b){silenced=b;sound()},
   // Viewing an ad is not away time. A longer host pause may continue after it.
   adClosed(){if(awayAt)awayAt=Date.now()}
 });
 s=R.restore(raw?.state);
 R.career.calendar(s,Date.now());
 view=W.createView($('scene'));
 sound();input();$('point').innerHTML=icon('arrow');rotation();
 if(Number.isFinite(raw?.at)){
   paidUntil=raw.at;
   offline(Math.max(0,(Date.now()-raw.at)/1000));
 }
 rebuild();save(false);last=performance.now();view.loop(loop);
}
start().catch(e=>{
 console.error(e);
 $('boot').querySelector('small').textContent='Не удалось открыть мастерскую. Проверь поддержку WebGL и обнови страницу.';
});
})();
