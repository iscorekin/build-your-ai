// Read-only chapter goals. A saved preference is distinct from the current
// suggestion and from any decisions that are waiting in other applications.
(() => {
'use strict';
const R=typeof window==='undefined'?require('./rules.js'):window.Rules;
const T=typeof window==='undefined'?require('./tycoon.js'):window.Tycoon;
const money=n=>'$'+Math.ceil(n).toLocaleString('ru-RU');
function time(n){
 if(!Number.isFinite(n))return '—';
 const t=Math.ceil(n),m=Math.floor(t/60);
 return m?m+' мин'+(t%60?' '+(t%60)+' с':''):t+' с';
}
const count=(n,max)=>n+'/'+max;
const button=(label,key,arg='')=>({label,key,arg});
const projects=button('Большие проекты','aiProjects'),studio=button('К разработке','aiProject');
const hardware=button('Мои ПК','rig'),power=button('Подключить ПК','connect');
const delivery=button('К доставке','delivery'),add=button('Создать ИИ','aiNew');
const site=button('Стройка века','aiSite'),map=button('К карте','movePanel');
const demo=button('Демо-день','aiDemo'),festival=button('Битва за фестиваль','aiContest');
const shifts=button('К смене','aiShifts'),paid=button('Подписки','aiSubscriptions');
function chapter(title,progress,list){
 const steps=list.map(([title,done])=>({title,done:!!done}));
 const i=steps.findIndex(a=>!a.done);
 return {title,short:title,progress,steps,index:i<0?steps.length-1:i};
}
const advice=(obstacle,reward,action)=>({obstacle,reward,action});
function pending(s){
 const p=s.company.project,d=s.company.shift,out=[];
 if(d?.stage==='choice')out.push(button('Смена · забрать '+money(d.earned)+' или продолжить','aiShifts'));
 if(p?.stage==='ready')out.push(button(p.contract?'Сдать заказ':'Проверить ИИ','aiProject'));
 if(p?.stage==='event')out.push(button('Нужно решение · '+p.name,'aiProject'));
 if(s.orders.some(a=>!a.left))out.push(button('Заказ приехал','delivery'));
 return out;
}
function powerAction(s){
 return !R.reason(s,'connect')?power:hardware;
}
function start(s,z,live){
 const p=s.company.project,d=R.loftDeal(s),tech=s.company.tech>=2;
 const connected=T.connected(s)>=2;
 const header=chapter('Переезд в лофт',tech?'Лофт открыт':'Два ПК',[
   ['Включить два ПК',connected||tech],['Учить ИИ и отвечать',tech],
   ['Выбрать способ переезда',false]]);
 const next=(...a)=>({...header,...advice(...a)});
 if(!connected&&!tech)return next('Нужны два работающих ПК.','Они смогут отвечать и учить ИИ вместе.',powerAction(s));
 if(!live.length)return next('Нет ИИ, который отвечает пользователям.','За ответы тебе заплатят.',p?studio:add);
 if(!tech){
   const plan=T.plan(s,z.company.tf);
   const why=plan?.onlyHelper?'Единственный ИИ помогает. Верни его к ответам.':
      s.company.share===100?'Всё занято обучением. Оставь часть на ответы.':
      'На двух ПК обучай новый выпуск и отвечай пользователям.';
   return next(why,'Так откроется переезд в лофт.',p?studio:live.length===1?add:button('Обновить ИИ','aiUpdate',live[0].id));
 }
 if(p)return next('Закончи проект или отмени его перед переездом.','В лофте доступен демо-день.',studio);
 if(s.cash>=d.price)return next('Можно оставить себе все сервисы.',money(d.price)+' за лофт без продажи.',map);
 const deal=button('Сравнить условия','loftDeal');
 if(d.block==='second')return next('Для сделки нужно два действующих сервиса.','Продай один ИИ и доплати '+money(d.cost)+'.',add);
 if(d.block==='update')return next('Выполни просьбу и получи от 8/10 за обновление.','Фонд оплатит '+money(d.credit)+' за ИИ.',deal);
 return next(d.missing?'Для сделки не хватает '+money(d.missing)+'.':'Выбери ИИ для продажи или копи на полный выкуп.',
   'Один ИИ и '+money(d.cost)+' за лофт.',deal);
}
function show(s,d){
 const best=d.best;
 return {...chapter('Демо-день','Рекорд '+count(best,3),d.slots.map(a=>[a.skill,!!a.product])),
   ...advice(d.block==='project'?'Закончи текущий проект перед выступлением.':
   'Покажи трёх разных ИИ от 7/10. Нужен навык от 3.',
   'Следующий рекорд +'+money(d.prizes[best])+'.',d.block==='project'?studio:demo)};
}
const clientBtn=i=>button('К клиенту','aiClients',i);
function kit(s,id){
 const match=a=>a===id||a===id+'x4'||a===id.replace('rack','chassis');
 if(s.orders.some(o=>match(o.id)))return delivery;
 const rig=s.rigs.findIndex(r=>match(r.id)&&(!r.on||r.blades<4));
 if(rig>=0)return button('Открыть технику','select',rig);
 if(s.cart.some(match))return button('В корзину','cart');
 if(R.locked(s,R.parts[id])||R.capacity(s)>=R.rooms[s.room].limit)return hardware;
 return button(id==='frame'?'Посмотреть раму':'В магазин · '+R.parts[id].name,'clientKit',id);
}
// The kth completion is the goal only when enough clients are assigned.
// Re-use actual delivery rates. Never sum parallel ETAs or count a client
// who is still on a lower tier as a participant.
function timing(d){
 const g=d.goal,need=g.required-g.count;
 const underway=d.slots.filter(a=>a.tier===d.level&&a.progress[d.level]<g.target&&Number.isFinite(a.eta)&&a.eta>0)
   .sort((a,b)=>a.eta-b.eta);
 return {underway,eta:underway[need-1]?.eta??Infinity};
}
function comparison(s,z=R.stats(s),d=T.clients(s,z.company.tf)){
 if(!d.goal||d.level===2&&s.room<2)return null;
 const id=['pc40','frame','rack400'][d.level],part=R.parts[id];
 const before=timing(d),added=R.spec(part).tf;
 const training=z.company.trainingTF;
 const afterTF=z.company.tf+added;
 const projected=T.clients(s,afterTF),after=timing(projected);
 const stable=!training&&!z.company.shift&&!s.buildLeft;
 return {id,added,price:part.price,stable,before:before.eta,after:after.eta,
    count:before.underway.length,required:d.goal.required-d.goal.count,
    incomeBefore:d.income,incomeAfter:projected.income};
}
function clients(s,z){
 const d=T.clients(s,z.company.tf),g=d.goal,i=d.level;
 const header=chapter('Большие клиенты','Выполнено '+count(g.count,g.required),[
   ['Один клиент в городе',i>=1],['Два клиента по стране',i>=2],
   ['Переехать в серверную',s.room>=2],['Три клиента в мире',false]]);
 const next=(...a)=>({...header,...advice(...a)});
 if(i===2&&s.room===1){
   const cost=R.rooms[2].price;
   return next(s.cash<cost?'До серверной не хватает '+money(cost-s.cash)+'.':'Серверная стоит '+money(cost)+'.',
      'Откроются мировые контракты.',s.cash<cost?button('К клиентам','aiClients'):map);
 }
 const open=d.slots.filter(a=>a.progress[i]<g.target),goal='За этап +'+money(g.prize);
 const {underway,eta}=timing(d);
 const rest=open.filter(a=>!underway.includes(a));
 if(!Number.isFinite(eta)){
   const paused=rest.find(a=>a.tier===i&&a.product&&a.assisting);
   if(paused)return next(paused.name+' ждёт. Исполнитель занят.',goal,T.onShift(s.company,paused.product.id)?shifts:studio);
   if(z.company.trainingTF>=z.company.tf)return next('Обучение не оставило мощности для ответов.',goal,studio);
   const target=rest.find(a=>a.tier===i&&a.reason)||rest.find(a=>a.index===2&&i===1)||rest[0];
   if(!target)return next('Проверь, кто обслуживает этот рынок.',goal,button('Большие клиенты','aiClients'));
   const speed=target.index===2&&i===2;
   const skill=speed?4:3;
   const ok=d.products.some(a=>a.points[target.index]>=skill&&a.score>=7&&!T.onShift(s.company,a.id));
   const why=!ok?speed?'Эфир за 250 мс. Нужны скорость 4 и оценка от 7/10.':
     target.name+' · '+target.skill+' от 3 и оценка от 7/10.':
     target.name+' · ещё '+Math.ceil(g.target-target.progress[i]).toLocaleString('ru-RU')+' ответов.';
   return next(why,goal,clientBtn(target.index));
 }
 const q=comparison(s,z,d),link=kit(s,q.id);
 // Avoid recommending a second purchase for a few seconds saved. In
 // the measured route ordering and connecting one kit costs 13 seconds.
 if(q.stable&&(q.before-q.after>15&&q.after<.9*q.before||['delivery','cart','select'].includes(link.key))){
   if(link.key==='rig')return next('Для новой техники нет свободного места.','До цели ≈ '+time(eta)+' при этом спросе.',hardware);
   const prep=['С ПК «Вектор 40»','С рамой ×6','Ещё с одной стойкой'][i];
   const price=s.cash<q.price?'Не хватает '+money(q.price-s.cash):prep+' за '+money(q.price);
   const what=link.key==='cart'?'После оплаты и сборки':link.key==='delivery'?'После доставки и сборки':
       link.key==='select'?'После подключения':price;
   const active=['Город','По стране','В мире'][i]+' · '+q.count+' ИИ работают';
   const why=(q.count===1?T.regions[i]+' · работает один ИИ':active)+' · ещё ≈ '+time(q.before);
   const partial=link.key==='select'&&s.rigs[link.arg].blades<4;
   const benefit=partial?'Заверши сборку шасси.':link.key==='clientKit'&&s.cash<q.price?price:what+' · ≈ '+time(q.after);
   return next(why,benefit,link);
 }
 if(i===1&&underway.length===3)
    return next('Работают три ИИ, для цели нужны только два.','До цели ≈ '+time(eta)+' при этом спросе.',clientBtn(underway[2].index));
 return next(T.regions[i]+' · при этом спросе до цели ≈ '+time(eta)+'.',goal,clientBtn(underway[0].index));
}
function contest(s,z,live){
 const f=T.festival(s,z.company.tf),v=f.live;
 const header=chapter('Фестиваль',f.won?s.room<3?'Тендер выигран':'Эфир · '+count(v.index,3):
    'Лоты · '+count(f.wins,3),[
   ['Выиграть два лота',f.won],['Переехать в дата-центр',s.room>=3],['Взять больше 50% зрителей',v.champion]]);
 const next=(...a)=>({...header,...advice(...a)});
 if(!f.won){
   if(live.length<3)return next('На три лота нужны три разных ИИ.','Тендер откроет дата-центр.',s.company.project?studio:add);
   return next(f.finished?'Блиц взял тендер. Начни реванш бесплатно.':'Сыграй все три лота и выиграй хотя бы два.',
     'За первую победу '+money(f.advance)+' и оплата лотов.',festival);
 }
 if(s.room<3)return next('Дата-центр стоит '+money(R.rooms[3].price)+'.','Откроется эфир фестиваля.',map);
 if(s.company.shift?.stage==='running')return next('До эфира дождись окончания смены.','После эфира откроется стройка.',shifts);
 if(s.company.project)return next('Заверши проект перед эфиром.','Победа откроет стройку.',studio);
 if(!v.running&&z.company.tf<R.spec(R.parts.rack1600).tf){
   const cost=R.parts.rack1600.price;
   const link=kit(s,'rack1600');
   if(link.key!=='rig'&&(link.key!=='clientKit'||s.cash>=cost))
     return next('Гидростойка стоит '+money(cost)+'.','Для эфира ещё 51 200 ТФ.',link);
 }
 return next(v.done?'Не хватило зрителей. Попробуй снова.':v.running?'Меняй долю при наплыве зрителей.':'Нужно забрать больше половины зрителей.',
   'Победа откроет стройку в пустыне.',festival);
}
function build(s,z){
 const d=R.site(s,z),left=R.siteEstimate(s);
 const header=chapter('Стройка века',count(d.index,7),[
  ['Участок и фундамент',d.index>=2],['Собрать здание',d.index>=4],['Закончить серверный зал',d.done],['Переехать в пустыню',false]]);
 const next=(...a)=>({...header,...advice(...a)});
 if(s.company.project)return next('Перед стройкой заверши проект.','Переезд откроет аренду.',studio);
 if(d.done)return next('Все семь этапов завершены.','Откроется аренда свободных мощностей.',map);
 return next(d.phase.name+(d.running?' · осталось '+time(d.left):' · нужен навык «'+d.phase.skill+'».'),
    left?'От '+money(left)+' за остаток или отработка.':'Переезд откроет аренду.',site);
}
function desert(s,z,book,records){
 const d=R.site(s,z),n=book.completed;
 const head=n===6?chapter('Обойти Блица','Рекорды · '+count(records,6),[
   ['Первые два рекорда',records>=2],['Четыре рекорда',records>=4],['Шесть рекордов',records===6]]):
   chapter('Большие проекты',count(n,6),[
    ['Заработать в пустыне',book.available],['Сдать первый проект',n>=1],['Завершить три проекта',n>=3],['Все шесть проектов',n===6]]);
 const next=(...a)=>({...head,...advice(...a)});
 if(!book.available){
   if(d.debt)return next('Осталось отработать ≈ '+time(d.eta)+'.','Затем заработай на аренде или подписках.',button('Отработка','aiSite'));
   return next('Нужны первые деньги от аренды или подписок.','Откроются шесть больших проектов.',button('Аренда','aiSite'));
 }
 if(book.run&&book.run.step<3)return next(book.list[book.run.index].name+' · этап '+count(book.run.step+1,3),
   book.list[book.run.index].done?'Реванш ради рекорда.':'За сдачу +10% к ставке аренды.',projects);
 const missing=book.list.find(a=>a.best<=a.target);
 if(n===6){
   if(!missing)return next('Все шесть рекордов уже твои.','Можно улучшать личные результаты.',projects);
   if(z.company.tf*missing.capacity<250000&&d.unlocked&&s.cash>=R.parts.rack6400.price&&z.company.tf<250000)
     return next('Нужно обойти Блица в проекте «'+missing.name+'».','Мощность парка добавит очки.',kit(s,'rack6400'));
   return next(missing.name+' · ты '+missing.best+', Блиц '+missing.target+'.','Набери хотя бы '+(missing.target+1)+' очков.',projects);
 }
 return next(book.list[n].name+' · три задачи для твоих ИИ.','За сдачу +10% к ставке аренды.',projects);
}
function growth(s,z,live,book,records){
 if(s.room===0)return start(s,z,live);
 if(s.company.demo.best<3)return show(s,R.demoDay(s));
 if((s.company.clients?.level||0)<3)return clients(s,z);
 if(s.room<3||!(s.company.festival?.live.best>.5))return contest(s,z,live);
 return s.room===3?build(s,z):desert(s,z,book,records);
}
function audience(s,z,bests){
 const d=R.subscriptions(s,z),n=bests.filter(x=>x>.5).length;
 const header=chapter('Подписки','Рекорд доли · '+count(n,3),T.audiences.map((name,i)=>[name,bests[i]>.5]));
 const next=(...a)=>({...header,...advice(...a)});
 const slot=d.slots.find(a=>a.best<=.5);
 if(!slot)return next('В каждой аудитории уже было больше 50%.','Сравни доходы при разных ценах.',paid);
 const a=slot.product||d.products.find(p=>p.audience===slot.index);
 if(!a)return next(slot.name+' · пока нет работающего ИИ.','Для рекорда нужно больше 50%.',s.company.project?studio:button('Создать ИИ','aiForAudience',slot.index));
 const open=button('Сравнить тарифы','aiSubscriptions',a.id);
 const best='Рекорд доли '+Math.floor(slot.best*100)+'%. Цель — больше 50%.';
 if(T.onShift(s.company,a.id))return next(slot.name+' · ИИ на смене.',best,shifts);
 if(!slot.product)return next(slot.name+' · выбери ИИ и цену подписки.',best,open);
 if(slot.limited||slot.capped){
   const p=s.company.project;
   return next(slot.name+' · для роста не хватает мощности.',best,p?.stage==='training'?studio:hardware);
 }
 return next(slot.name+' · '+slot.reason,best,open);
}
function exchange(s,z,wins){
 const d=R.shifts(s,z),names=['Зоя','Макс','Рита'];
 const n=wins.filter(Boolean).length;
 const header=chapter('Биржа','Постоянные · '+count(n,3),names.map((name,i)=>[name,wins[i]]));
 const next=(...a)=>({...header,...advice(...a)});
 if(d.stage==='choice')return next(names[d.index]+' · можно забрать '+money(d.earned)+' или продолжить.',
    'При срыве потеряешь '+money(d.risk)+'.',shifts);
 if(d.stage==='running')return next(names[d.index]+' · '+(d.blocked||d.reason||'до конца шага '+time(d.eta)),
    d.success?'При успехе '+money(d.earned+d.reward)+'.':'При остановке останется '+money(d.earned-d.risk)+'.',shifts);
 const target=wins.findIndex(w=>!w);
 if(target===-1)return next('Все трое стали постоянными клиентами.','Можно побить личный рекорд.',shifts);
 return next(names[target]+' · выполни подряд три задания.','После 3/3 новые задачи с доплатой 25%.',
    button('Выбрать ИИ','aiShiftJob',target));
}
function get(s,z=R.stats(s)){
 if(!R.hasPlan(s))return {available:false,paths:[],steps:[],pending:[]};
 const c=s.company,live=c.archive.filter(a=>a.active);
 const book=R.projects(s,z),records=book.list.filter(a=>a.best>a.target).length;
 const bests=c.subscriptions?.slots.map(a=>a.best)||[0,0,0],wins=c.shift?.wins||[0,0,0];
 const subs=bests.filter(x=>x>.5).length,regular=wins.filter(Boolean).length;
 const paths=[
   {id:'growth',title:'Развитие',progress:count(records,6),done:records===6,action:projects},
   {id:'subscriptions',title:'Подписки',progress:count(subs,3),done:subs===3,action:paid},
   {id:'shifts',title:'Биржа',progress:count(regular,3),done:regular===3,action:shifts}
 ];
 for(const path of paths)path.available=R.canFocus(s,path.id);
 const selected=R.canFocus(s,c.focus)?c.focus:'growth';
 const first=paths.find(p=>p.available&&!p.done);
 const focus=paths.find(p=>p.id===selected&&!p.done)?.id||first?.id||selected;
 const free=!first;
 const plan=focus==='subscriptions'?audience(s,z,bests):focus==='shifts'?exchange(s,z,wins):growth(s,z,live,book,records);
 if(free)Object.assign(plan,{title:'Свободная игра',short:'Свободная игра',progress:'3/3',
   obstacle:'Все три цели достигнуты.',reward:'Улучшай личные результаты.',
   steps:paths.map(p=>({title:p.title,done:true})),index:2});
 else if(!z.company.tf&&!(focus==='shifts'&&c.shift?.stage==='choice'))
   Object.assign(plan,advice('Парк отключён. Верни питание.','ИИ снова смогут отвечать.',powerAction(s)));
 else if(!live.length&&!(focus==='shifts'&&c.shift?.stage==='choice'))
   Object.assign(plan,advice('Нет работающих сервисов.','Выпусти ИИ для следующего шага.',c.project?studio:add));
 return {...plan,selected,focus,free,available:true,paths,pending:pending(s)};
}
const api={get,comparison};
if(typeof window!=='undefined')window.CompanyPlan=api;
if(typeof module!=='undefined')module.exports=api;
})();
