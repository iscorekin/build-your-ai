// Each hint refers to a physical hotspot or a visible control. It never spends money.
(() => {
'use strict';
const R=Rules,W=Workshop;
function fmt(x,digits=1){
 if(!Number.isFinite(x))return '—';
 const i=Math.max(0,Math.min(4,Math.floor(Math.log10(Math.max(1,x))/3)));
 return Number((x/(1000**i)).toFixed(i?2:digits)).toLocaleString('ru-RU')+['',' тыс.',' млн',' млрд',' трлн'][i];
}
const money=x=>'$'+fmt(x);
function time(x){
 if(!Number.isFinite(x))return '—';
 const seconds=Math.ceil(x);
 if(seconds<60)return seconds+' с';
 if(seconds<3600)return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
 const minutes=Math.ceil(seconds/60);
 return Math.floor(minutes/60)+' ч'+(minutes%60?' '+minutes%60+' мин':'');
}
const rigName=(r,i)=>({pc:'ПК',frame:'Рама',rack:'Стойка',liquid:'Гидростойка'})[r.type]+' №'+(i+1);
const verbs=['процессор','кулер','накопитель','блок питания','память','видеокарту'];
const portNames=['Питание в корпус','Вилку в розетку','Кабель в сетевой порт','Кабель в роутер','Подключи подачу','Подключи отвод'];
const missingSlot=r=>r.type==='pc'?W.order.findIndex(k=>!r.parts[k]):-1;
const enoughPower=(p,gpu=p.gpu)=>R.parts[p.psu]?.psu>=35+(R.parts[p.cpu]?.watts||65)+(R.parts[gpu]?.watts||0);
const supplyFor=p=>['psu300','psu550','psu850'].find(psu=>enoughPower({...p,psu}));
const pending=(s,slot)=>s.orders.some(o=>R.parts[o.id].slot===slot);
function inBag(s,slot){
 // Pulling an old card puts it back in the same inventory as the new one.
 // Prefer the strongest compatible option, even after a reload mid-swap.
 const p=s.rigs[s.selected].parts;
 const items=s.bag.filter(id=>R.parts[id].slot===slot)
   .sort((a,b)=>R.parts[b].price-R.parts[a].price);
 if(slot==='gpu')return items.find(id=>enoughPower(p,id))||items[0];
 if(slot==='cpu')return items.find(cpu=>enoughPower({...p,cpu}))||items[0];
 return items[0];
}
// Bulk power-up chooses the first available circuit. When none can take even
// one more unit, the same panel also offers the electrician.
function needsLine(s,z){
 let waiting=false;
 for(const r of s.rigs){
   if(!R.canReconnect(s,r)||r.on&&r.wires.every(Boolean))continue;
   const spec=R.spec(r);
   if(spec.error)continue;
   if(r.on||s.lines.some((limit,i)=>z.loads[i]+spec.watts<=limit))return false;
   waiting=true;
 }
 return waiting;
}
function recommend(s){
 const g=R.technology(s),r=s.rigs[s.selected],p=r.parts;
 // The store follows the selected machine, including a newly unpacked empty case.
 const missing=missingSlot(r);
 if(missing>=0){
   const slot=W.order[missing];
   if(inBag(s,slot)||pending(s,slot))return '';
   return slot==='psu'&&p.gpu?supplyFor(p):R.first[missing];
 }
 if(r.type==='pc'&&!enoughPower(p))return supplyFor(p);
 const cable=R.missingCable(s,r);
 if(cable)return s.orders.some(o=>o.id===cable)?'':cable;
 if(g<0&&!s.training)return '';
 if(g<2&&s.company&&!s.legacy&&s.rigs.length===1&&p.gpu==='gpu1')
   return starterVector(s,R.stats(s))?'gpu4':'';
 if(g<2)return R.parts[p.gpu]?.tf<4?'gpu4':'';
 const path=['psu550','cooler2','ram16','gpu12','ram32','gpu40','ram64','gpu110'];
 if(!s.room||(s.room===1&&g<3)){
   const next=path.find(id=>{
     const item=R.parts[id],old=R.parts[p[item.slot]];
     return g>=item.gen&&(!old||old.price<item.price);
   })||'';
   if(next&&R.parts[next].slot==='gpu'&&!enoughPower(p,next))return supplyFor({...p,gpu:next});
   return next;
 }
 // Count reservations as well as occupied bays. Never direct the player
 // towards a locked or impossible expansion instead of starting training.
 const free=R.rooms[s.room].limit-R.capacity(s);
 if(free<=0)return '';
 if(s.room===1)return !s.rigs.some(m=>m.type==='frame')?'frame':'';
 const racks=s.rigs.filter(m=>m.type==='rack').length;
 const wet=s.rigs.filter(m=>m.type==='liquid').length;
 if(s.room===2)return !racks?'chassis400':racks<9&&free>=4?'rack400x4':'';
 if(s.room===3)return !wet?'chassis1600':wet<32&&free>=4?'rack1600x4':'';
 if(g<9&&free>=4){
   if(g>=8&&!s.rigs.some(r=>r.parts.gpu==='gpu6400'))return 'rack6400x4';
   if(!s.rigs.some(r=>r.parts.gpu==='gpu3200'))return 'rack3200x4';
 }
 return '';
}
// Keep a gap after pickup so the remaining boxes stay in place.
function parcels(s,ui){
 const row=ui.parcels?.map(o=>s.orders.includes(o)?o:null);
 if(row?.some(Boolean))return row;
 return s.orders.filter(o=>!o.left).slice(0,ui.size);
}
// Share the required installation order between the quote and the bench.
// The bag, orders and installed parts are sufficient to recover mid-upgrade.
function boostParts(s,r){
 if(r.type!=='pc'||!r.started||!r.parts.gpu||!r.parts.ram)return [];
 const gpu=R.parts.gpu8;
 if(R.parts[r.parts.gpu].tf>gpu.tf)return [];
 const needsRam=R.parts[r.parts.ram].ram<gpu.need;
 const ram=needsRam?s.bag.find(id=>R.parts[id].ram>=gpu.need)||'ram12':r.parts.ram;
 const spec=R.spec({...r,parts:{...r.parts,ram,gpu:gpu.id}});
 if(spec.warning)return [];
 return [needsRam&&ram,r.parts.gpu!==gpu.id&&gpu.id].filter(Boolean);
}
// Use the same buying decision at the bench, in the garage and on the
// monitor. Ignore transient queue catch-up when comparing recurring sales.
function starterVector(s,z){
 const c=s.company,gpu=R.parts.gpu4,r=s.rigs[0];
 if(!c||s.legacy||s.room||s.rigs.length!==1||c.tech<0||c.project||s.orders.length||s.cart.length||
    !r.on||r.parts.gpu!=='gpu1'||s.temp>30||!z.company.tf||!z.company.streams.length||
    s.bag.some(id=>R.parts[id].tf>=gpu.tf)||R.reason(s,'buy',gpu.id))return;
 const q=vectorPreview(s);
 if(q&&(q.after.income>q.old.income+.01||q.before>=20&&q.faster<q.before/2))
   return q.after.income>q.old.income+.01?{old:q.old,after:q.after}:q;
}
function vectorPreview(s){
 const c=s.company,gpu=R.parts.gpu4,r=s.rigs[0];
 if(!c||s.legacy||s.room||s.rigs.length!==1||c.tech<0||c.project||!r.on||r.parts.gpu!=='gpu1')return;
 const rig={...r,parts:{...r.parts,gpu:gpu.id}};
 if(R.spec(rig).warning)return;
 const steady={...s,company:{...c,archive:c.archive.map(a=>a.queue?{...a,queue:0}:a)}};
 const old=R.stats(steady).company,next=R.stats({...steady,rigs:[rig]});
 if(next.loads[r.line]>s.lines[r.line]||next.watts>next.cooling||next.company.tf<=old.tf)return;
 const after=next.company;

 // At low demand the card may still remove a long wait for an update.
 const active=c.archive.find(a=>a.active);
 if(!active||!window.Tycoon)return;
 const sample={...active,stage:'draft',version:active.version+1,helper:null};
 const duration=tf=>window.Tycoon.preview(s,sample,tf).eta;
 const before=duration(old.tf),faster=duration(after.tf);
 return {old,after,before,faster};
}
// Work out the split per service. A paused helper can queue new requests
// while a different service is catching up on its backlog.
function traffic(streams){
 const a={served:0,fresh:0,demand:0,queue:0,income:0};
 for(const q of streams){
   const fresh=Math.min(q.served,q.demand);
   a.served+=q.served;a.fresh+=fresh;a.demand+=q.demand;a.queue+=q.queue;
   if(q.served)a.income+=(q.publicIncome??q.income)*fresh/q.served;
   if(q.subscription)a.income+=q.subscription.income;
   if(q.client){
     a.income+=q.client.income;a.fresh+=q.client.served;
     a.served+=q.client.served;a.demand+=q.client.demand;
   }
 }
 return {...a,backlog:a.served-a.fresh};
}
function guide(s,ui,z){
 const r=s.rigs[s.selected],p=r.parts,n=s.gen+1,m=R.models[n],a=ui.area;
 const {held}=ui;
 const goal=(label,text,target,done=0,total=0,value='',alert=false)=>({label,text,target,done,total,value,alert});
 const desk=()=>goal('Мастерская','Вернись к сборке','desk');
 const grid=()=>needsLine(s,z)?goal('Электрик','Добавь линию питания','grid'):goal('Подключение','Запусти все машины','grid');
 const swap=(slot,label='Улучшение')=>{
   if(slot==='cpu'&&p.cooler)slot='cooler';
   return goal(label,'Вытяни '+verbs[W.order.indexOf(slot)]+' на стол','remove-'+slot);
 };
 if(held?.startsWith('remove-')||held?.startsWith('pull'))return goal('Разборка','Вытяни на стол','mat');
 if(s.fault==='breaker')return goal('Сбой питания','Включи автомат №'+(s.faultLine+1),'grid',0,0,time(s.deadline),true);
 if(s.fault==='lan'&&(s.selected!==s.faultRig||a!=='desk'||held&&held!=='plug2'))return goal('Нет сети','Проверь '+rigName(s.rigs[s.faultRig],s.faultRig),'repair',0,0,time(s.deadline),true);
 if(a==='hall'){
   if(!z.tf&&!R.reason(s,'connect'))return grid();
   if(s.company&&!s.legacy&&!s.orders.length&&!r.on&&
      (missingSlot(r)>=0||!r.started))return goal('Сборка ПК','Открой '+rigName(r,s.selected)+' для сборки','desk');
   if(!s.company&&m&&m.room>s.room)return goal('Переезд','Открой карту города','movePanel');
   return goal(R.rooms[s.room].name,'Выбери машину','rig',0,0,s.rigs.length+' / '+R.rooms[s.room].limit);
 }
 const missing=missingSlot(r);
 const count=Object.keys(p).length;
 const assembly=(text,target)=>goal('Сборка ПК',text,target,count,6);
 if(a==='delivery'){
   if(!s.orders.length)return desk();
   if(!s.door)return goal('Доставка','Открой ворота','door');
   const row=parcels(s,ui);
   const o=row.find(o=>o&&!o.open)||row.find(Boolean);
   if(!o)return goal('Доставка','Заказ в пути','wait',0,0,time(Math.min(...s.orders.map(o=>o.left))));
   return goal(R.parts[o.id].name,o.open?'Забери предмет':'Открой коробку','box'+s.orders.indexOf(o));
 }
 if(held&&R.parts[held])return assembly(p[R.parts[held].slot]?'Замени '+verbs[W.order.indexOf(R.parts[held].slot)]:'Установи '+verbs[W.order.indexOf(R.parts[held].slot)],'slot');
 const connected=r.wires.filter(Boolean).length,wire=r.wires.indexOf(false);
 if(!s.fault&&r.blades<4&&!r.on){
   if(held==='blade')return goal('Модуль','Вставь модуль в шасси','bay',r.blades,4);
   const price=R.parts[r.id].bladePrice;
   // One blade is enough to boot. Prefer the cables over waiting for another.
   if(!held&&(!r.blades||(!connected||r.started)&&s.cash>=price)){
     if(!z.tf&&s.cash<price&&!R.reason(s,'connect'))return grid();
     return goal('Сборка стойки','Перетащи модуль в шасси','blade',r.blades,4,money(price));
   }
 }
 const cpuUpgrade=r.type==='pc'&&p.cpu&&s.bag.find(cpu=>R.parts[cpu].boost>R.parts[p.cpu].boost&&enoughPower({...p,cpu}));
 if(!s.fault&&cpuUpgrade&&!p.cooler)return swap('cpu');
 if(missing>=0&&!s.fault){
   const slot=W.order[missing],id=inBag(s,slot);
   if(id&&s.company&&!s.legacy){
     if(ui.shelfPages>1&&ui.shelf!==Math.floor(s.tray.indexOf(id)/W.shelfSize))
       return assembly('Нажми «Детали» · найди '+verbs[missing],id);
     if(!s.company.archive.length&&id==='gpu1')return assembly('Перетащи видеокарту в ПК',id);
   }
   if(id)return assembly('Перетащи '+verbs[missing],id);
   if(pending(s,slot))return assembly('Забери '+verbs[missing],'delivery');
   return assembly('Купи '+verbs[missing],'shop');
 }
 // A high-draw card can be fitted before its power supply. Reuse available
 // hardware before asking for money, especially when the only PC is offline.
 const spec=R.spec(r);
 if(spec.error&&!s.fault){
   const supply=s.bag.find(id=>R.parts[id].psu>=spec.watts);
   if(supply)return swap('psu','Питание');
   if(pending(s,'psu'))return goal('Питание','Забери блок питания','delivery');
   const replacement=s.bag.filter(id=>R.parts[id].slot==='gpu'&&enoughPower(p,id))
     .sort((a,b)=>R.parts[b].tf-R.parts[a].tf)[0];
   if(R.reason(s,'buy',supplyFor(p))){
     if(replacement)return swap('gpu','Питание');
     if(s.bag.some(cpu=>R.parts[cpu].slot==='cpu'&&enoughPower({...p,cpu})))return swap('cpu','Питание');
   }
   return goal('Питание',spec.error,'shop',0,0,'',true);
 }
 const tripped=s.tripped.indexOf(true);
 if(!s.fault&&tripped>=0){
   if(R.reason(s,'reset',tripped)){
     const line=s.lines.findIndex((limit,i)=>!s.tripped[i]&&z.loads[i]+spec.watts<=limit);
     if(line<0)return goal('Электрик','Добавь линию питания','grid',0,0,'',true);
     return {...goal('Питание','Перенеси машину на линию '+(line+1),'grid',0,0,'',true),line};
   }
   return goal('Линия №'+(tripped+1),'Включи автомат','grid',0,0,'',true);
 }
 if(!s.fault&&!held&&wire>=0&&!R.hasCable(s,r,wire>>1)){
   const id=R.cables[wire>>1],ordered=s.orders.some(o=>o.id===id);
   return goal('Подключение',(ordered?'Забери ':'Купи ')+R.parts[id].name.toLowerCase(),ordered?'delivery':'shop');
 }
 if(!s.fault&&!held&&!connected&&R.canReconnect(s,r)&&!R.reason(s,'connect'))return grid();
 if(s.fault==='lan'||wire>=0){
   const i=held?.startsWith('plug')?Number(held.slice(4)):s.fault?2:wire;
   if(s.fault)return goal('Нет сети',held?'Вставь штекер в ПК':'Перетащи синий кабель',held?'port2':'plug2',0,0,time(s.deadline),true);
   return goal('Подключение',held?portNames[i]:['Перетащи чёрный кабель','Перетащи вилку в розетку','Перетащи синий кабель','Перетащи конец в роутер','Перетащи шланг подачи','Перетащи второй шланг'][i],held?'port'+i:'plug'+i,connected,r.wires.length);
 }
 if(z.watts>z.cooling||s.temp>=45)return goal('Перегрев',s.door?'Усиль охлаждение':s.company&&!s.legacy?'Открой жалюзи':'Открой ворота','cooling',0,0,Math.round(s.temp)+'°',true);
 if(s.company&&!s.orders.length&&s.rigs.length>=2&&!s.fault){
   const required=boostParts(s,r);
   if(required.length&&required.every(id=>s.bag.includes(id))){
     const id=required[0];
     const step=required.length===2?'Сначала замени ОЗУ, затем видеокарту':
       id==='gpu8'?'Перетащи Вектор 8 на видеокарту':'Перетащи память на старую ОЗУ';
     return goal(rigName(r,s.selected),step,id);
   }
 }
 if(!r.on){
   const swapped=s.company&&!s.legacy&&r.started&&(p.gpu==='gpu4'&&s.bag.includes('gpu1')||p.gpu==='gpu8');
   return goal(rigName(r,s.selected),swapped?'Новая карта на месте. Снова включи ПК':'Включи питание','power');
 }
 if(s.progress>=1)return goal('Модель готова','Проведи экзамен','terminal',1,1,'100%');
 if(s.orders.length)return goal('Доставка',s.orders.some(o=>!o.left)?'Забери заказ':'Заказ в пути','delivery',0,0,s.orders[0].left?time(s.orders[0].left):'');
 const best=s.bag.find(id=>{
   const part=R.parts[id],old=R.parts[p[part.slot]];
   return r.type==='pc'&&old&&old.price<part.price&&(part.slot!=='gpu'||enoughPower(p,id))&&
     (part.slot!=='cpu'||id===cpuUpgrade);
 });
 if(best){
   if(s.company&&R.parts[best].slot==='gpu')return goal('Улучшение',best==='gpu4'&&p.gpu==='gpu1'?'Перетащи Вектор 4 на старую видеокарту':'Замени видеокарту',best);
   return swap(R.parts[best].slot);
 }
 if(s.rigs.length>1&&!R.reason(s,'connect'))return grid();
 if(s.company&&(!s.legacy||s.company.project||s.company.archive.length)){
   const project=s.company.project;
   if(!project&&!s.legacy){
     const own=s.company.archive.filter(x=>!x.contract);
     const text=!own.some(x=>x.active)?'На монитор · выпусти ИИ для дохода':
       s.company.festival?.live?.best>.5&&!s.company.festival.live.id?(s.room===4?s.company.site?.earned>0||s.company.site?.subscriptionEarned>0?'На монитор · большие проекты':'На монитор · пустыня':'На монитор · стройка века'):
       s.company.clients?.level===3?'На монитор · фестиваль':
       s.room>=1&&s.company.demo?.best===3?'На монитор · большие клиенты':
       s.room===1?'На монитор · демо-день '+R.demoDay(s).count+'/3':
       s.company.tech>=2&&!s.room?'На монитор · сделка за лофт':
       starterVector(s,z)?'На монитор · купи Вектор 4':
       own.length===1?'На монитор · обнови ИИ до 1.1':
       own.filter(x=>x.active).length===1?'На монитор · запусти второй сервис':
       s.rigs.length===1?'На монитор · собери второй ПК':'На монитор · начни разработку';
     return goal('AI Tycoon',text,'terminal',0,0,money(z.income)+'/с');
   }
   const text=project?.stage==='ready'?'Проверь ответ ИИ':project?.stage==='event'?'Прими решение':
     project?.stage==='training'?'Идёт разработка':project?'Настрой свой ИИ':
     s.company.archive.length?'Открой отчёт':'Создай первый ИИ';
   return goal('AI Tycoon',text,'terminal');
 }
 if(!m)return goal('Выпущены все модели','Испытай свои модели','terminal',1,1,s.grades[s.gen]);
 const next=recommend(s),buy=next&&R.parts[next],canBuy=buy&&!R.reason(s,'buy',next);
 if(s.training){
   if(!z.speed)return goal('Нет мощности','Проверь питание','grid');
   if(canBuy&&s.gen<1)return goal('Обучение', 'Закажи '+buy.name,'shop',s.progress,1,time(z.eta));
   return goal(R.career.profile(s,n).name,canBuy&&z.eta>12?'Закажи '+buy.name:'Идёт обучение',canBuy&&z.eta>12?'shop':'terminal',s.progress,1,time(z.eta));
 }
 if(buy&&(canBuy||m.room>s.room||n>=3&&s.room<2)){
   const value=money(buy.price);
   return goal('Улучшение','Закажи '+buy.name,'shop',Math.min(s.cash/buy.price,1),1,value);
 }
 if(s.room<m.room){
   const b=s.room===3?R.phases[s.build]:R.rooms[s.room+1];
   if(s.buildLeft>0)return goal('Стройка',b.name,'movePanel',1-s.buildLeft/b.seconds,1,time(s.buildLeft));
   return goal(s.room===3?'Стройка':'Переезд',b?.name||'Переезжай в пустыню','movePanel',b?Math.min(1,s.cash/b.price):0,1,b?money(b.price):'');
 }
 return goal('Поколение '+n,s.progress?'Продолжи обучение':'Обучи ИИ G'+n,'terminal',s.progress,1,Math.floor(s.progress*100)+'%');
}
// Derive the garage checklist from the installed parts, shipments and releases.
// No counters to migrate, no UI event can complete a step on its own.
function chapter(s,ui,z=R.stats(s)){
 const c=s.company;
 if(!c||s.legacy||s.room||c.tech>=2)return null;
 const p=c.project,rig=s.rigs[0],live=c.archive.filter(a=>a.active&&!a.contract);
 const vector=s.rigs.some(r=>R.parts[r.parts.gpu]?.tf>=4);
 const done=[rig.started,!!live.length,vector,live.some(a=>a.version>0),live.length>1,s.rigs.filter(r=>r.on).length>=2];
 if(done[5])return null;
 const steps=['Включить первый ПК','Выпустить свой ИИ','Ускорить ответы','Обновить ИИ','Выпустить второй ИИ','Включить второй ПК']
   .map((title,i)=>({title,done:!!done[i]}));
 const ch={title:'Компания в гараже',steps,index:steps.findIndex(t=>!t.done),goal:'',detail:'',action:'',arg:'',spot:'',selector:'',app:''};
 const point=(goal,detail='',action='',arg='',selector='')=>Object.assign(ch,{goal,detail,action,arg,
   selector:selector||(action?'[data-do="'+action+'"]'+(arg!==''?'[data-arg="'+arg+'"]':''):'')});
 const physical=(goal,spot,detail='')=>Object.assign(ch,{goal,spot,detail,selector:'[data-spot="'+spot+'"]'});
 const company=ui.panel==='company',shop=ui.panel==='shop';
 const inside=ui.area==='office'||company||shop||ui.panel==='shipments'||ui.panel==='computer';
 const to=(app,goal,detail='')=>{
   ch.app=app;
   if(!inside)return physical('Открой компьютер',ui.area==='hall'?'computer':'terminal',goal);
   if(ui.panel==='computer')return point(goal,detail,'osApp',app,'#pc-apps [data-do="osApp"][data-arg="'+app+'"]');
   return point('На рабочий стол',goal,'osMin','',company&&app==='shop'&&ch.index===2?'.ai-vector [data-do="osMin"]':'');
 };
 const bench=()=>{
   if(inside)return point('К верстаку','Продолжи сборку ПК.','desk','','#pc-exit');
   if(ui.area==='hall')return physical('Открой ПК №'+(s.selected+1),'machine');
   const g=guide(s,ui,z);
   return physical(g.text,s.bag.includes(g.target)&&ui.shelfPages>1&&Math.floor(s.tray.indexOf(g.target)/W.shelfSize)!==ui.shelf?'shelf':g.target);
 };
 if(s.fault||s.temp>=45||s.tripped.some(Boolean))return null;
 const needsBench=s.rigs[s.selected];
 if(!done[0]||ui.held||!needsBench.on&&(!needsBench.started||!z.tf)&&!s.orders.length){
   ch.index=s.selected?5:done[0]&&done[1]?2:0;
   return bench();
 }
 if(s.orders.length){
   if(s.orders.some(o=>o.id==='case'))ch.index=5;
   if(shop)return point('Открой доставку','Заказ уже оплачен.','delivery','',ui.tab===4&&!s.cart.length?'.bl-receipt [data-do=delivery]':'.bl-orders');
   if(company&&ui.tab===1&&!p)return point('Открой доставку','Заказ уже оплачен.','delivery');
   if(ui.panel!=='shipments')return to('shipments','Открой доставку');
   return s.orders.some(o=>!o.left)?point('Забери заказ','Детали появятся на верстаке.','receiveAll'):
     point('Заказ в пути','До доставки '+time(Math.min(...s.orders.map(o=>o.left))));
 }
 if(s.rigs.length===1&&s.bag.includes('gpu4')&&!vector){ch.index=2;return bench()}
 if(p){
   ch.index=!live.length?1:Math.max(ch.index,p.version?3:4);
   if(!company||ui.tab!==0){
     if(company&&ui.tab===1)return point('Открой проект','','aiProject');
     return to('studio','Открой AI Studio');
   }
   if(ui.aiCancel||ui.aiTeam||p.contract)return point('Открыт проект','Заверши работу или вернись к своему ИИ.');
   if(p.stage==='training')return point('ИИ учится','До проверки '+time(z.company.eta));
   if(p.stage==='event')return point('Выбери решение','Сравни время и результат.','','','.wb-event .ai-control');
   if(p.stage==='ready'){
     if(!ui.aiChecking)return point('Проверь ответ','','aiCheck');
     if(window.Tycoon?.preview(s,p,z.company.tf).defect)return point('Исправь ошибку','Правка займёт немного времени.','aiFix');
     return point('Выпусти ИИ','За каждый ответ тебе будут платить.','aiRelease');
   }
   if(p.ideaId===-1||ui.aiIdeas)return point('Выбери идею','Сравни три задачи или предложи свою.','','','.wb-cards');
   if(ui.aiConcept)return point('Выбери идею','Определи, кому будет помогать ИИ.','aiProject');
   if(c.tech<0&&!p.styleChosen)return point('Выбери стиль','Сравни два ответа.','','','.wb-style-choices');
   if(p.version&&!p.styleChosen&&!ui.aiManual&&window.Tycoon?.feedback(s,p))return point('Что исправляем?','Сравни стили с просьбой пользователя.','','','.wb-modes');
   return point('Начни обучение',p.version?'Сравни ответ с просьбой пользователя.':'Стиль можно поменять до старта.','aiStart');
 }
 if(s.cart.length){
   if(s.cart.includes('case'))ch.index=5;
   if(!shop)return to('shop','Открой Байтолёт','Проверь товары в корзине.');
   if(ui.tab!==4)return point('Проверь корзину','','tab',4,'.bl-cart');
   const bill=R.cartSummary(s);
   return bill.problem?point('Проверь заказ',bill.problem):point('Оплати заказ','Итого '+money(bill.total),'checkout');
 }
 if(live.length&&(!vector||live.length>=2)){
   const pc=vector;
   ch.index=pc?5:2;
   if(pc&&s.rigs.length>1)return bench();
   if(shop){
     const tab=pc?2:0;
     if(ui.tab!==tab)return point(pc?'Открой «Системы»':'Открой видеокарты','','tab',tab);
     return pc?point('Добавь комплект','Детали для второго ПК попадут в корзину.','cartPC'):
       point('В корзину · Вектор 4','Платишь только при оформлении.','cartAdd','gpu4');
   }
   if(pc&&company){
     const cost=R.pcRecipe(s).reduce((n,id)=>n+R.parts[id].price,0);
     if(cost>s.cash)return point('Копим на второй ПК','Осталось заработать '+money(cost-s.cash));
     return point('Выбери второй ПК','В магазине проверь состав комплекта.','buyPC');
   }
   return to('shop','Открой Байтолёт',pc?'В магазине выбери комплект ПК.':'В магазине выбери Вектор 4.');
 }
 if(!company||![1,3].includes(ui.tab))return to('models','Открой «Мои ИИ»');
 if(!done[3]&&live.length)return point('Обнови ИИ','Попробуй выполнить просьбу пользователя.','aiUpdate',live[0].id);
 return point('Создай ещё ИИ','Выбери другую задачу.','aiNew');
}
window.SiliconGuide={guide,chapter,vectorPreview,starterVector,traffic,boostParts,parcels,fmt,money,time,rigName,recommend};
})();
