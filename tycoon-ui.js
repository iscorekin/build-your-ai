(() => {
'use strict';
const T=Tycoon,{money,time,fmt}=SiliconGuide;
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const button=(label,key,arg='',cls='',hint='',disabled=false)=>'<button'+(disabled?' disabled':'')+' class="'+cls+'" data-do="'+key+'" data-arg="'+esc(arg)+'"'+(hint?' aria-label="'+esc(hint)+'"':'')+'>'+label+'</button>';
const primary=(text,key,arg)=>button(text,key,arg,'prime');
const note=(text,cls='')=>'<div class="ai-note '+cls+'">'+text+'</div>';
const actions=(...buttons)=>'<div class="ai-buttons">'+buttons.join('')+'</div>';
const split=(a,b)=>'<div class="ai-pair"><div class="ai-monitor">'+a+'</div><div class="ai-control">'+b+'</div></div>';
const title=name=>'<strong class="ai-title">'+name+'</strong>';
const version=p=>T.version(p);
const arch=p=>!p.arch?'':'<span class="ai-arch">'+(p.arch==='facts'?'Проверка фактов':'Долгая память')+(p.compressed?' · сжата':'')+'</span>';
const latency=ms=>ms>=1000?fmt(ms/1000)+' с':fmt(ms)+' мс';
const term=p=>[T.types[p.type],T.topics[p.topic],T.audiences[p.audience]].map(esc).join(' · ');
const color=['#57eacb','#ffad61','#c9acff','#7bd9ff'];
// A recognisable face follows the product from its first test to the archive.
function face(i){
 const ears=[
  '<path d="M28 18V6h8v12M4 29h8v16H4zm48 0h8v16h-8Z"/><circle cx="32" cy="7" r="5"/>',
  '<path d="M9 24V6l19 12M55 24V6L36 18"/>',
  '<path d="M20 18L9 6m35 12L55 6" stroke-width="6"/><circle cx="9" cy="6" r="4"/><circle cx="55" cy="6" r="4"/>',
  '<path d="M7 31C7-2 57-2 57 31M1 27h10v20H1zm52 0h10v20H53Z"/>'
 ];
 const eyes=[
  '<path d="M23 32v5m18-5v5m-12 5q3 3 6 0"/>',
  '<path d="m18 36 5-4 4 4m10 0 4-4 5 4m-17 5q3 5 6 0"/>',
  '<path d="m19 33 7 3-7 3m18-3h8"/>',
  '<path d="M19 35h7m13-3v6m-10 4h6"/>'
 ];
 return '<svg class="ai-face" viewBox="0 0 64 64" aria-hidden="true"><g fill="'+color[i]+'" stroke="#14263c" stroke-width="3" stroke-linejoin="round">'+ears[i]+'<rect x="7" y="15" width="50" height="41" rx="13"/></g><path d="M18 21h21" stroke="white" opacity=".7" stroke-width="3" stroke-linecap="round"/><rect x="13" y="26" width="38" height="22" rx="9" fill="#112a43"/><g fill="none" stroke="'+color[i]+'" stroke-width="3.3" stroke-linecap="round" stroke-linejoin="round">'+eyes[i]+'</g></svg>';
}
function product(p,extra=''){
 return '<div class="ai-id">'+face(p.icon)+'<div>'+title(esc(p.name)+' · '+version(p))+note(term(p))+arch(p)+'</div>'+extra+'</div>';
}
const choice=(list,index,key)=>actions(...list.map((x,i)=>button(esc(x),key,i,i===index?'ai-on':'')));
function allocation(p){
 return T.skills.map((skill,i)=>'<div class="ai-dial"><b>'+esc(skill)+'</b><div>'+
  [1,2,3,4].map(n=>button('', 'aiPoint', i*10+n, n<=p.points[i]?'ai-filled':'',skill+' '+n)).join('')+
  '</div><strong>'+p.points[i]+'</strong></div>').join('');
}
const power=(s,z)=>s.legacy&&z.tf&&s.legacyShare===2?button('Разделить мощность','aiLegacyShare',1):button('Включить компьютер','desk');
// Training suspends the helper's service, but its share of the PC can go
// to other products. Compare the whole company's income at the same load.
function teamEffect(team,report=false){
 const {before:a,after:b,helper:h}=team;
 if(h.index===0){
  const score=a.score===b.score?b.score+'/10':a.score+' → '+b.score+'/10';
  const fixed=a.defect&&!b.defect;
  if(report)return (fixed?'«Нашёл ошибку!»':'«Всё проверил!»')+' · '+score;
  return (fixed?'Без ошибки · ':a.score===b.score?'Уже максимум · ':'Оценка · ')+score;
 }
 if(h.index===1){
  const extra=b.users-a.users;
  return (report?'«Рассказал всем!» · ':'')+'Аудитория '+(report?'':'≈ ')+'+'+extra;
 }
 if(report)return '«Уже готово!» · −35% работы';
 if(!Number.isFinite(a.eta)||fmt(a.eta)===fmt(b.eta))return '−35% работы';
 return 'Обучение · '+fmt(a.eta)+' → '+fmt(b.eta)+' с';
}
function roleSource(a,role){
 const i=role.index,top=a.points[i];
 const tied=a.points.filter(n=>n===top).length>1;
 const byAudience=a.rolePolicy===36&&a.points[a.audience]===top;
 const why=tied?(top===2?'Баланс':'Поровну')+' · '+(byAudience?T.audiences[a.audience]:T.skills[i]):
   T.skills[i]+' '+top+'/4';
 return '<span class="ai-role-source">'+esc(why)+' → '+esc(role.role)+'</span>';
}
const shares=[25,50,75,100];
const duration=q=>Number.isFinite(q.eta)?fmt(Math.max(.1,q.eta))+' с':'—';
function shareButtons(s,plans){
 return '<div class="ai-shares">'+shares.map((n,i)=>{
   const q=plans?.[i];
   const detail=q?'<span class="ai-eta">'+duration(q)+'</span><span class="ai-rate">'+earnings(q)+'</span>':'';
   return button(n+'%'+detail,'aiShare',n,(s.company.share===n?'ai-on ':'')+(q?.late?'ai-late':''));
 }).join('')+'</div>';
}
function powerNote(q,plans){
 if(!q.trainingTF)return q.connected?'Нет свободной мощности':'Включи ПК для обучения';
 if(q.due!==null){
   const fastest=plans?.find(k=>!k.late);
   if(q.due&&plans&&!fastest)return 'Даже 100% не хватит до срока';
   if(fastest?.share===100)return 'Только на 100% успеем до срока';
   if(fastest&&q.late)return 'До срока нужно хотя бы '+fastest.share+'% на обучение';
   if(q.share===100&&q.demand)return 'Всё на заказ. Клиенты ждут';
 }
 if(!q.demand)return 'Нет активных сервисов';
 if(q.loft==='helper')return 'Для переезда в следующий раз обучай без помощника';
 if(q.onlyHelper)return 'Единственный ИИ помогает. Клиенты ждут';
 if(q.loft==='share')return 'Для переезда выбери 75% — остальное на ответы';
 if(q.loft==='ready')return 'Ответы на двух ПК откроют переезд в лофт';
 if(q.share===100)return 'Всё на обучение. Выбери 50% для ответов';
 if(q.loft==='done'&&plans)return 'Переезд открыт · на ответы '+(100-q.share)+'%';
 return 'На ответы '+(100-q.share)+'% · '+fmt(q.served)+' отв/с';
}
function roster(s,p,z){
 const tf=Rules.projectTF(s,z),list=T.helpers(s,tf);
 const plan=id=>T.plan(s,tf,s.company.share,id);
 const base=plan(0);
 const deadline=p.contract?'<b class="ai-deadline">'+(p.contract.limit&&!p.due?'Срок истёк':
   'Нужно '+p.contract.min+'/10'+(p.contract.limit?(p.planning?' · после старта ':' · осталось ')+'<span>'+time(p.due)+'</span>':' · без срока'))+'</b>':'';
 const pay=q=>{
   if(!q)return '—';
   const change=money(q.income)===money(base.income)?'':money(base.income)+' → ';
   const eta=duration(q)+(q.late?' · поздно':'');
   return '<b>'+change+earnings(q)+'</b>'+note(eta,'ai-eta'+(q.late?' ai-late':''));
 };
 return '<div class="ai-roster">'+
  '<div class="ai-team-head"><div class="ai-team-tune">'+title('На обучение')+shareButtons(s)+deadline+
    button('Назад','aiProject')+'</div>'+
    note('Оценка не влияет на бонус роли. Клиенты помощника ждут. Справа — доход компании на старте обучения.')+'</div>'+
  '<div class="ai-candidate">'+icon('terminal')+'<div><b>Без помощника</b>'+
    note(powerNote(base),'ai-power-note')+'</div><div class="ai-team-pay">'+pay(base)+'</div>'+
    button(p.helper?'Снять':'Оставить','aiHelper',0,p.helper?'':'ai-on')+'</div>'+
  list.map(h=>{
   const selected=h.id===p.helper;
   const team=T.team(s,p,tf,h.id),q=plan(h.id);
   const pick=button(selected?'В команде':'Выбрать','aiHelper',h.id,selected?'ai-on':'','',!q);
   const release=s.company.archive.find(a=>a.id===h.id);
   return '<div class="ai-candidate">'+face(h.icon)+'<div><b><bdi>'+esc(h.name)+'</bdi> '+version(h)+'</b> · '+roleSource(release,h)+
    note(q?(h.index===2?'−35% работы':teamEffect(team)):esc(h.warning),q?'ai-good':'ai-warn')+'</div>'+
    '<div class="ai-team-pay">'+pay(q)+'</div>'+pick+'</div>';
  }).join('')+(list.length?'':note('Выпусти свой ИИ, чтобы взять его в команду.'))+'</div>';
}
// One sample per role is enough to preview the effect. The player picks a
// specific release from the list, including one with a lower revenue cost.
function invitation(s,p,tf){
 const jobs=new Set();
 let example;
 for(const a of s.company.archive){
  if(!a.active||T.onShift(s.company,a.id))continue;
  const {index}=T.profession(a);
  if(jobs.has(index))continue;
  jobs.add(index);
  const team=T.team(s,p,tf,a.id);
  if(!team.helper)continue;
  if(!example)example=team;
  if(index!==0||team.after.score!==team.before.score||team.before.defect){example=team;break}
 }
 if(!example)return jobs.size?button(icon('terminal')+'<span>Свои ИИ<small>Маркетологи не берут заказы</small></span>','aiTeam','','ai-team'):'';
 const effect=!p.contract&&example.helper.index===0?'Ищет ошибки':teamEffect(example);
 return button(face(example.helper.icon)+'<span>Позвать ИИ в команду<small><bdi>'+esc(example.helper.name)+'</bdi> · '+
   effect+'</small></span>','aiTeam','','ai-team');
}
function teammate(s,p,z){
 const draft=p.stage==='draft'&&!p.revising;
 const tf=draft?Rules.projectTF(s,z):z.company.tf;
 if(!p.helper)return draft&&s.company.count>=2?invitation(s,p,tf):'';
 const team=T.team(s,p,tf),h=team.helper;
 if(!h)return '';
 const who='<bdi>'+esc(h.name)+'</bdi> '+version(h);
 if(draft)return button(face(h.icon)+'<span><b>Помогает '+who+'</b><small>'+(!p.contract&&h.index===0?'Ищет ошибки':teamEffect(team))+'</small></span>','aiTeam','','ai-team ai-helper');
 const stream=z.company.streams.find(k=>k.id===h.id);
 const working=p.stage==='training'&&stream?.assisting;
 const result=working?'Сервис на паузе · Очередь '+fmt(stream.queue,0):teamEffect(team,!!p.id);
 return '<div class="ai-helper">'+face(h.icon)+'<div><b>'+who+'</b> · '+esc(h.role)+note(result)+'</div></div>';
}
const own=c=>c.archive.filter(p=>!p.contract);
const live=c=>own(c).filter(p=>p.active);
const unlocked=c=>own(c).length>=2;
const rate=p=>T.rates[p.audience];
const earnings=q=>money(q.income)+'/с';
const name=p=>esc(p.name)+' '+version(p);
const chip=(p,text,detail=term(p))=>'<div class="ai-mascot">'+face(p.icon)+'<div>'+title(text)+note(detail)+'</div></div>';
function clearing(streams){
 const a=SiliconGuide.traffic(streams);
 if(a.backlog<=.05)return;
 return {flow:fmt(a.served)+' отв/с · '+fmt(a.fresh)+' новых + '+fmt(a.backlog)+' из очереди',
   rest:'В очереди '+fmt(a.queue,0)+' · затем ≈'+money(a.income)+'/с'};
}
function sales(p,q,multiple){
 if(q.client){
   const a=q.client;
   return '<div class="ai-sales"><strong>'+earnings(q)+'</strong>'+note('Доход этого ИИ')+'</div>'+
    '<div class="ai-flow">'+note('Пользователи · '+money(q.publicIncome)+'/с'+(q.queue?' · очередь '+fmt(q.queue,0):''))+
    note(esc(ClientJobs.names[a.index])+' · '+earnings(a),'ai-good')+
    note(q.building?'На стройке · клиенты ждут':q.assisting?'Помогает в проекте. Клиенты ждут.':fmt(a.served)+' из '+fmt(a.demand)+' отв/с')+'</div>';
 }
 const flow=q.demand-q.served,drain=clearing([q]);
 const caughtUp=!q.assisting&&q.demand>0&&!q.queue&&Math.abs(flow)<.05;
 const message=q.building?'На стройке · клиенты ждут':q.assisting?'Помогает в разработке. Запросы ждут.':
  drain?drain.flow:caughtUp?'Отвечаем всем · '+fmt(q.served)+' отв/с':'ПК отвечает на '+fmt(Math.min(q.served,q.demand))+' из '+fmt(q.demand)+' запросов/с'+(flow>.05?'. Остальные ждут.':'');
 return '<div class="ai-sales"><strong>'+earnings(q)+(drain?'<small>временно</small>':'')+'</strong>'+note((multiple?'<b>Этот ИИ</b> · ':'')+esc(T.audiences[p.audience])+' платят $'+fmt(rate(p),3)+' за каждый ответ.')+'</div>'+
  '<div class="ai-flow">'+note(message)+
  '<div class="ai-bar"><i style="width:'+Math.min(100,100*q.served/(q.demand||1))+'%"></i></div>'+
  note(drain?drain.rest:caughtUp?'Для роста нужны новые пользователи.':'В очереди '+fmt(q.queue,0)+(flow>.05&&q.queue<3000?' · +'+fmt(flow)+'/с':''),drain?'ai-good':q.queue?'ai-warn':'')+'</div>';
}
function upgrade(s,z){
 if(s.legacy||s.room||s.rigs.length!==1||s.rigs[0].parts.gpu!=='gpu1')return '';
 const gpu=Rules.parts.gpu4;
 if(s.orders.length)return primary(s.legacy?'Забрать заказ у ворот':'К доставке','delivery');
 if(s.bag.includes(gpu.id))return primary('Установить «Вектор 4»','desk');
 const plan=SiliconGuide.starterVector(s,z);
 if(!plan)return '';
 const {old,after,before,faster}=plan;
 const count=a=>fmt(a.streams.reduce((n,k)=>n+k.served,0));
 const gain=before?'Обновление · '+time(before)+' → '+time(faster):count(old)+' → '+count(after)+' отв/с';
 const sales=before?'Доход при текущем спросе не изменится.':
   (old.streams.length>1?'Все ИИ сейчас':'При текущем спросе')+' · <b>'+earnings(old)+' → '+earnings(after)+'</b>';
 return '<div class="ai-next ai-vector">'+note('<b>Вектор 4</b> · '+money(gpu.price)+' · '+gain)+
   note(sales)+note('Открой «Байтолёт · магазин» и выбери видеокарту.')+
   primary('Рабочий стол','osMin')+'</div>';
}
// Price just one working machine. Compare paid replies at today's demand,
// ignoring the transient backlog after training and any paused endpoints.
function boostPC(s,z){
 const loft=Rules.rooms[1].price;
 if(s.room||s.cash>=loft||s.cart.length||s.orders.length||s.company.project||s.temp>30||
    z.company.streams.length<2||!z.company.streams.some(q=>q.demand>q.served+.05))return;
 const pcs=s.rigs.map((r,index)=>({r,index,tf:Rules.spec(r).tf}))
  .filter(({r})=>r.type==='pc'&&r.on&&r.wires.every(Boolean)&&!s.tripped[r.line]).sort((a,b)=>a.tf-b.tf);
 if(pcs.length<2)return;
 const steady={...s,company:{...s.company,archive:s.company.archive.map(a=>a.queue?{...a,queue:0}:a)}};
 const now=Rules.stats(steady);
 for(const {r,index} of pcs){
  const ids=SiliconGuide.boostParts(s,r);
  if(!ids.length)continue;
  const cart=ids.filter(id=>!s.bag.includes(id));
  const quote=Rules.cartSummary({...s,cart});
  if(cart.length&&quote.problem)continue;
  const parts={...r.parts};
  for(const id of ids)parts[Rules.parts[id].slot]=id;
  const rigs=s.rigs.slice();
  rigs[index]={...r,parts};
  const after=Rules.stats({...steady,rigs});
  if(after.loads[r.line]>s.lines[r.line]||after.watts>after.cooling||after.company.income<=now.company.income)continue;
  // Reaching the loft sooner by saving up is a better goal than buying.
  if((loft-s.cash+quote.total)/after.income+quote.seconds>=(loft-s.cash)/now.income)continue;
  return {index,ids,cart,price:quote.total,tf:after.tf,from:earnings(now.company),to:earnings(after.company)};
 }
}
const gearName=boost=>boost.ids.map(id=>id==='gpu8'?'Вектор 8':'ОЗУ '+Rules.parts[id].ram+' ГБ').join(' + ');
const dollars=n=>'$'+Math.ceil(n).toLocaleString('ru-RU');
const canDeal=s=>!s.room&&!s.legacy&&s.company.tech>=2;
const updateName=p=>'<span class="ai-update-name">Обновить <bdi>«'+esc(p.name)+'»</bdi></span>';
function dealGoal(s,z,p,update,alternatives,boost,actionable){
 const d=Rules.loftDeal(s),needNew=d.block==='second',needUpdate=d.block==='update';
 const invitation='Лофт за ИИ и '+dollars(d.cost);
 const cash='Ещё '+dollars(d.missing);
 const label=needNew?'Выпусти ещё один ИИ. Один останется у тебя.':
   needUpdate?'Выполни просьбу · нужно от 8/10.':
   d.missing?'ИИ подходит! Выпусти ещё один, чтобы быстрее накопить.':
   'Инвестор внесёт '+dollars(d.credit)+' за один твой ИИ.';
 const progress='<div class="ai-goal">'+note(label)+
   (d.missing?'<div><span class="ai-bar"><i style="width:'+100*s.cash/d.cost+'%"></i></span><b>'+cash+'</b></div>':'')+'</div>';
 const dealButton=button(invitation,'loftDeal');
 let controls;
 if(needNew)controls=primary('Выпустить второй ИИ','aiNew')+actions(dealButton,update);
 else if(needUpdate)controls=(actionable?'':update||note('Нажми «Обновить» рядом с нужным ИИ.'))+actions(dealButton,button('Новый ИИ','aiNew'));
 else if(d.missing)controls=primary('Создать ещё ИИ','aiNew')+actions(dealButton,update);
 else controls=primary(invitation,'loftDeal')+alternatives;
 const gear=boost?button('ПК №'+(boost.index+1)+' · '+gearName(boost)+(boost.price?' за '+dollars(boost.price):' · Установить')+
   '<small>При текущем спросе '+boost.from+' → '+boost.to+'</small>','boostPC',boost.index,'ai-link ai-upgrade'):'';
 return progress+controls+gear;
}
function deal(s,ui,z){
 const d=Rules.loftDeal(s),selected=d.products.find(a=>a.id===ui.aiBid);
 const streams=new Map(z.company.streams.map(q=>[q.id,q]));
 const candidates=d.products.map(a=>button(face(a.icon)+'<span><b>'+name(a)+'</b><small>'+fmt(a.score)+'/10 · '+esc(T.audiences[a.audience])+'</small></span>'+
   '<strong>'+earnings(streams.get(a.id))+'<small>'+(a===selected?'Выбран':'Выбрать')+'</small></strong>','aiBid',a.id,'ai-product'+(a===selected?' ai-picked':''))).join('');
 const keep=live(s.company).filter(a=>a!==selected);
 const left=title('Какой ИИ продашь?')+(candidates?'<div class="ai-bids">'+candidates+'</div>':
   note('Выполни просьбу пользователя и выпусти обновление с оценкой от 8/10.'))+
   (selected?note('Оставшиеся ИИ · '+keep.slice(0,2).map(a=>esc(a.name)).join(', ')+(keep.length>2?' +'+(keep.length-2):''),'ai-market'):note('Здесь показан текущий доход за ответы.'));
 const cancel=button('Отказаться','aiNoDeal');
 const price=title('Лофт за '+dollars(d.price))+
   '<div class="ai-terms"><span>Фонд «Из гаража» <b>'+dollars(d.credit)+'</b></span><span>Твоя доплата <b>'+dollars(d.cost)+'</b></span></div>';
 const caution=selected?note('«'+esc(selected.name)+'» навсегда уйдёт фонду со всеми версиями. Сейчас приносит '+earnings(streams.get(selected.id))+'. Мощность получат другие ИИ.','ai-warn'):
   note('«Заберём один ИИ. И заодно решим вопрос с офисом».');
 const problem=d.block?note(d.missing&&d.block==='cash'?'Накопи ещё '+dollars(d.missing):esc(d.reason),'ai-warn'):'';
 const ok=selected&&!d.block?primary('Продать ИИ и переехать','sellMove',selected.id):'';
 const cash=button('Без продажи · '+dollars(d.price),'movePanel');
 return '<div class="ai-deal">'+split(left,price+caution+problem+ok+actions(cancel,cash))+'</div>';
}
function welcome(s){
 const sold=own(s.company).find(a=>a.sold);
 const left=title('Добро пожаловать в лофт!')+chip(sold,'«'+esc(sold.name)+'» продан')+
   note('Фонд оплатил '+dollars(Rules.loftDeal(s).credit)+'. Твоя доплата — '+dollars(Rules.loftDeal(s).cost)+'.','ai-market');
 const right=title('Офис есть. Где розетка?')+note('При переезде ПК отключились. Подключи их, чтобы снова зарабатывать на ответах.')+
   primary('Подключить ПК',Rules.reason(s,'connect')?'grid':'connect');
 return '<div class="ai-deal">'+split(left,right)+'</div>';
}
const secondPCPrice=s=>Rules.pcRecipe(s).reduce((n,id)=>n+Rules.parts[id].price,0);
function goal(s,z,p,home=false,actionable=false){
 const c=s.company;
 const update=p&&!home&&!actionable?button(updateName(p),'aiUpdate',p.id,'','Обновить «'+p.name+'»'):'';
 const alternatives=actions(update,button('Новый ИИ','aiNew'));

 if(c.project){
  const job=c.project;
  if(job.ideaId===-1)return note('Для нового ИИ можно выбрать задачу или придумать свою.')+primary('Выбрать идею','aiProject')+update;
  if(job.planning)return note('Оценка заказа · '+esc(job.contract.client)+' · без таймера')+
    primary('Вернуться к расчёту','aiProject')+actions(button('К заказам','aiCancel'),update);
  const stage=job.stage==='training'?'Обучение · '+time(z.company.eta):job.stage==='ready'?'Проверить ответ':'Продолжить проект';
  return note((job.contract?'Заказ клиента · ':'В разработке · ')+name(job))+
    (actionable&&p.line===job.line?'':primary(stage,'aiProject'))+(p&&job.line!==p.line?update:'');
 }
 if(s.room&&!z.tf&&!Rules.reason(s,'connect'))return note('Чтобы ИИ снова отвечали, подключи ПК.')+primary('Подключить ПК','connect')+update;
 if(!s.orders.length&&SiteUI.priority(s))return SiteUI.goal(s,z,update);
 if(ClientJobs.available(s)&&!s.orders.length)return ClientJobs.goal(s,z,update,home,p);
 if(s.room===1&&!s.legacy&&z.tf&&!s.orders.length){
   const day=Rules.demoDay(s);
   if(day.available&&!day.block)return DemoDay.goal(day,update);
 }
 if(!p)return primary('Создать свой ИИ','aiNew');
 if(home&&s.orders.length)return primary(s.legacy?'Забрать заказ у ворот':'К доставке','delivery')+update;
 const unfinished=s.rigs.findIndex(r=>r.type==='pc'&&!r.on&&(!r.started||Rules.spec(r).error));
 if(home&&unfinished>=0)return primary('Открыть ПК №'+(unfinished+1),'select',unfinished)+update;
 const single=!unlocked(c),power=upgrade(s,z);
 if(power)return power+(!home&&single&&actionable?'':alternatives);
 if(single&&(!home||s.rigs.length<2)){
  if(actionable)return primary('Создать другой ИИ','aiNew');
  const request=home&&T.request(s,p);
  return (request?note('<b>'+esc(request.name)+'</b> '+esc(request.text)):'')+
   (home?note('Нажми «Обновить» рядом с нужным ИИ.'):primary(updateName(p),'aiUpdate',p.id))+button('Создать другой ИИ','aiNew','','ai-link');
 }
 if(s.room===0&&c.tech===2&&s.cash>=Rules.rooms[1].price)return primary('Переехать в лофт за '+money(Rules.rooms[1].price),'movePanel')+alternatives;
 const boost=boostPC(s,z);
 if(canDeal(s))return dealGoal(s,z,p,update,alternatives,boost,actionable);
 if(boost){
  const gear=gearName(boost);
  const label=(boost.price?'В магазин · ПК №':'Установить в ПК №')+(boost.index+1)+(boost.price?' за '+money(boost.price):'');
  return note(gear+' · <b>'+fmt(z.tf)+' → '+fmt(boost.tf)+' TF</b>')+
    note('При текущем спросе '+boost.from+' → '+boost.to)+primary(label,'boostPC',boost.index)+alternatives;
 }
 if(s.rigs.length===1&&!s.orders.length&&live(c).length>=2){
  const price=secondPCPrice(s);
  if(price>s.cash&&!s.cart.length){
   const missing=price-s.cash<1?'&lt; $1':dollars(price-s.cash);
   const progress='<div class="ai-saving">'+note('Второй ПК · '+money(price)+' · не хватает '+missing)+
     '<div class="ai-bar"><i style="width:'+Math.floor(100*s.cash/price)+'%"></i></div></div>';
   return note('Второй ПК оставит больше мощности на ответы во время обучения.')+progress+
     alternatives;
  }
  return note('Собери второй ПК. У твоих ИИ останется больше мощности во время обучения.')+
   (price&&!s.cart.length?primary('В магазин · второй ПК за '+money(price),'buyPC'):primary('В магазин · второй ПК','addRig'))+alternatives;
 }
 const hint=s.rigs.length<2?'Запусти ещё один ИИ. Первый продолжит работать и зарабатывать.':
   c.tech<2?'Начни обучение на двух ПК и оставь мощность на ответы. Это откроет лофт.':
   s.room===0?'Цель — лофт за $25 000. Не хватает '+money(Math.max(0,Rules.rooms[1].price-s.cash)):'В лофте есть место для новых машин.';
 return (home?note(hint):'')+
  primary('Создать ещё ИИ','aiNew')+update;
}
const previous=(c,p)=>p.version&&c.archive.find(a=>!a.contract&&a.line===p.line&&a.version===p.version-1);
function releaseCue(s,p,prior=previous(s.company,p),feedback=p.version&&T.feedback(s,p)){
 if(p.contract)return p.payout?'ship':'wrong';
 if(p.score<=6)return 'wrong';
 return prior&&p.users<prior.users&&!feedback?.met?'tap':'ship';
}
function report(s,ui,z,p){
 const c=s.company,q=z.company.streams.find(k=>k.id===p.id);
 const latest=!p.contract&&p===own(c).find(x=>x.line===p.line);
 const record=p.version?Math.max(...own(c).filter(a=>a.line===p.line).map(a=>a.score)):0;
 const firstLive=q&&!p.version&&(s.legacy||c.count===1);
 const who='<bdi class="'+(firstLive?'ai-release-name':'ai-version-name')+'" title="'+esc(p.name)+'">'+
  (firstLive?'«'+esc(p.name)+'»':esc(p.name))+'</bdi>';
 const heading=p.contract?'Заказ · '+esc(p.contract.client):firstLive?
   'Твой ИИ '+who+' '+(q.assisting?'в команде':q.served?'работает!':'на паузе'):who+(q&&!p.version?'':' '+version(p));
 const request=!p.sold&&p.edition===32&&T.request(s,p),feedback=p.version&&T.feedback(s,p);
 const prior=previous(c,p),cue=releaseCue(s,p,prior,feedback);
 const impact=feedback?.bonus?'+'+feedback.bonus+' по рекомендации':
   prior&&p.users<prior.users?'Пользователи · '+prior.users+' → '+p.users:'';
 const [first,second]=T.reviews(s,p);
 const reaction='<div'+(feedback?' class="ai-reaction" data-met="'+(feedback.met?'yes':'no')+'"':'')+'><b>'+esc(first.name)+'</b> '+
   esc(first.text)+(feedback&&impact?'<strong>'+impact+'</strong>':'')+'</div>';
 const continuing=c.project?.line===p.line;
 const actionable=request&&q&&latest&&(!continuing||c.project.stage==='draft');
 const line='<b>'+esc(second.name)+'</b> <span class="ai-message">'+esc(second.text)+'</span>';
 const reward=request?.reward?'<span class="ai-reward">Награда +'+request.reward+' чел.</span>':'';
 const next=actionable?button(line+'<span class="ai-revise"><strong>'+(continuing?'Продолжить':'Обновить до '+version({...p,version:p.version+1}))+' →</strong>'+reward+'</span>',
   'aiUpdate',p.id,'ai-request'):'<div>'+line+'</div>';
 const score='<div class="ai-score"><strong>'+fmt(p.score)+'<small>/10</small></strong>'+
  (record?'Рекорд '+record+'/10':'Отзывы')+'</div>';
 const reviews='<div class="ai-reviews">'+reaction+next+'</div>';
 const bonus=!p.contract&&p.payout?note('+'+money(p.payout)+' за первый выпуск','ai-market'):'';
 const role=T.profession(p),changed=role&&prior&&role.index!==T.profession(prior).index;
 const benefit=role&&['Проверит новый ИИ · +1 балл до 10','Новому ИИ +40% пользователей','Ускорит обучение ИИ · −35% работы'][role.index];
 const status=q&&p.version?q.assisting?'В команде':q.served?'Работает':'На паузе':version(p);
 const detail=role?(q?.served&&p.version&&p.helper?'':status+' · ')+esc(T.audiences[p.audience]):term(p);
 const award=role&&p.active?'<div class="ai-profession"><div><b>«<bdi title="'+esc(p.name)+'">'+esc(p.name)+'</bdi>» в твоей команде</b>'+
    (changed?'<small>Новая роль</small>':'')+'</div>'+roleSource(p,role)+note(benefit)+
    '<small>'+(c.count<2?'После двух выпусков позови в проект':'Позови в проект')+'</small></div>':'';
 const firstReport=firstLive&&!s.legacy&&c.count===1;
 const team=firstReport&&award?'<details class="ai-later"><summary>Как поможет в следующем проекте</summary>'+award+'</details>':award;
 const left='<div class="ai-result">'+chip(p,heading,arch(p)||detail)+score+'</div>'+bonus+reviews+team+teammate(s,p,z);
 let right;
 if(p.contract){
  right=title(p.payout?'Заказ принят':'Заказ не принят')+(p.payout?
    note('Разовая выплата +'+money(p.payout),'ai-good'):note(p.contract.limit&&!p.due?'Срок истёк':'Нужно '+p.contract.min+'/10','ai-warn'))+
   note('ИИ остался у клиента. Постоянного дохода нет.')+primary('Мои ИИ','aiTab',1);
 }else if(p.sold)right=title('Продан фонду «Из гаража»')+note('Все версии переданы инвестору. Этот ИИ больше не приносит тебе доход.')+primary('История версий','aiTab',3);
 else if(q){
   const tech=ClientJobs.available(s)&&latest&&(!c.project||continuing&&c.project.stage==='draft');
   const launch=tech?button('<span>Новое </span><span>Поколение</span> '+((p.major||1)+1)+'.0 ›','aiTechnology',p.id,'ai-next-gen'):'';
   const another=!s.legacy&&z.company.streams.length>1&&!c.project;
   const total=another?'<div class="ai-port-result">'+note('Вся компания сейчас')+'<b>'+money(z.income)+'/с</b></div>':'';
   const next=another&&actionable&&!s.room&&!s.orders.length&&s.rigs.length===1&&!upgrade(s,z)?
    note(T.lesson(s,p,z.company.tf).why,'wb-why')+button('Создать ещё ИИ','aiNew','','ai-link'):
    ShiftUI.back(s,p)||goal(s,z,p,false,actionable);
   right=(ClientJobs.available(s)?SubscriptionsUI.sales(p,q,launch):sales(p,q,z.company.streams.length>1))+total+next;
 }
 else right=title('В архиве')+note('Эта версия больше не отвечает пользователям.')+
  (latest&&!c.project?primary('Выпустить обновление','aiUpdate',p.id):primary('Мои ИИ','aiTab',1));
 const tone=cue==='wrong'?' ai-poor':cue==='tap'?' ai-calm':ui.aiReleased===p.id?' ai-released':'';
 return '<div class="ai-launch'+tone+'">'+split(left,right)+'</div>';
}
function mail(s,z){
 const c=s.company,tf=Rules.projectTF(s,z,true);
 const offers=c.board.map(o=>{
   const terms=note('От '+o.min+'/10 · '+(o.limit?time(o.limit):'без срока'));
   const offer='<div class="ai-bid">'+title(esc(o.client))+'<b>'+money(o.payout)+'</b></div>';
   return '<div>'+offer+note(esc(o.task),'ai-task')+terms+
    (c.project?note(term(o)):TycoonProject.estimate(s,o,tf))+
    (c.project?button('К проекту','aiProject'):button('Оценить заказ','aiPlanOrder',o.id))+
    (c.project?.contract?.id===o.id?note(c.project.planning?'Расчёт':'В работе'):c.refresh>0?note('Замена через '+time(c.refresh)):button('Заменить','aiReroll',o.id,'ai-link'))+'</div>';
 }).join('');
 const history=c.archive.filter(o=>o.contract);
 return '<div class="ai-brief">'+title('Заказы клиентов · '+fmt(tf)+' TF')+note('Клиент платит один раз и забирает ИИ.')+
  note(c.project?.planning?'Заказ ещё не принят.':c.project?'Сначала заверши свой проект.':'Срок пойдёт с начала обучения.')+'</div><div class="ai-jobs">'+offers+'</div>'+
  (history.length?'<details class="ai-history"><summary>Сданные заказы</summary>'+history.map(p=>'<div class="ai-record">'+
   esc(p.contract.client)+' · '+esc(p.contract.task)+' · '+money(p.payout)+button('Отчёт','aiReport',p.id)+'</div>').join('')+'</details>':'');
}
function archive(s,ui,z){
 const c=s.company;
 return (s.legacy?'<div class="ai-legacy">'+button('Старая кампания','legacy')+note(fmt(z.legacyTF)+' TF')+
  actions(...[0,1,2].map(i=>button(i*50+'%','aiLegacyShare',i,i===s.legacyShare?'ai-on':'')))+'</div>':'')+
  (s.legacy&&s.grades.length?'<details class="ai-history"><summary>Классические модели · '+s.grades.length+'</summary>'+
   s.grades.map((grade,i)=>note('G'+i+' · '+esc(Rules.career.profile(s,i).name)+' · '+grade+(s.stars.includes(i)?' ★':''))).join('')+'</details>':'')+
  '<div class="ai-legacy">'+title('История версий')+button('Мои ИИ','aiTab',1)+'</div>'+
  own(c).map(p=>'<div class="ai-record">'+product(p)+note(p.sold?'Продан':p.active?'Работает':'Снят')+
   actions(button(fmt(p.score)+'/10 · Отчёт','aiReport',p.id),p.active?
    ui.aiStop===p.id?button('Да, снять','aiClose',p.id,'danger'):button('Снять','aiStop',p.id,'ai-link'):'')+'</div>').join('');
}
function home(s,ui,z){
 const c=s.company,items=live(c),streams=new Map(z.company.streams.map(q=>[q.id,q]));
 const products=items.map(p=>{
  const q=streams.get(p.id);
  const current=c.project?.line===p.line;
  const who=esc(T.audiences[p.audience])+' · '+esc(T.topics[p.topic]);
  const label=current?'Продолжить':'Обновить';
  const card=button(face(p.icon)+'<span><b><bdi>'+esc(p.name)+'</bdi> '+version(p)+'</b>'+
   '<small>'+(q.shifting?'На смене · клиенты ждут':q.building?'На стройке · клиенты ждут':q.assisting?'Помогает · клиенты ждут':who)+'</small></span><strong>'+earnings(q)+'<small>Отчёт ›</small></strong>',
   'aiReport',p.id,'ai-product','Отчёт · '+p.name+' '+version(p));
  return '<div class="ai-line">'+card+button(label,'aiUpdate',p.id,'ai-direct',label+' «'+p.name+'»')+'</div>';
 }).join('');
 const rent=z.company.site?.rentIncome;
 const drain=!rent&&!c.project&&!z.company.festival&&clearing(z.company.streams);
 // Compare the displayed tenths, leaving actual earnings untouched.
 const rounded=z.company.streams.reduce((n,q)=>n+Number(q.income.toFixed(1)),0);
 const approximate=items.length>1&&fmt(rounded)!==fmt(z.company.income);
 const paid=ClientJobs.available(s);
 const plan=PlanUI.read(s,z);
 const heading=paid&&!plan?'<div class="sub-header">'+title('Мои ИИ')+SubscriptionsUI.entry()+'</div>':title('Мои ИИ');
 const total=rent||paid&&z.company.streams.some(k=>k.subscription);
 const sum=heading+'<div class="ai-total">'+note(rent?'С арендой':z.company.festival?'С фестивалем':drain?'Временный доход':total?'С подписками':paid?'Доход ИИ':'Доход от ответов')+'<strong>'+(approximate&&!z.company.festival&&!rent?'≈':'')+earnings(total?z:z.company)+'</strong></div>';
 const portfolio=sum+(products||note('Здесь появятся твои работающие ИИ.'))+button('История версий','aiTab',3,'ai-link');
 if(plan)return '<div class="ai-home ai-planned">'+split(portfolio,PlanUI.render(s,ui,plan))+'</div>';
 const head=items[0],first=s.rigs[0];
 const upgraded=!c.project&&first.parts.gpu==='gpu4'&&first.on&&s.rigs.length===1&&(drain||own(c).length===1);
 const status=title(upgraded?'Вектор 4 работает!':c.project?'Текущий проект':'Следующий шаг')+
   (drain?note(drain.flow+'<br>'+drain.rest,'ai-good'):
    upgraded&&!z.company.streams.some(q=>q.queue)?note('Все запросы обработаны. Очереди нет.','ai-good'):'');
 const controls=status+goal(s,z,head,true)+
   '<div class="ai-tools">'+button('Мои ПК','rig','','ai-link')+(ClientJobs.available(s)?button('Демо-день','aiDemo','','ai-link'):'')+
    (c.tech>=0&&unlocked(c)&&items.length<2?button('Добавить ПК','addRig','','ai-link'):'')+
    (s.legacy?button('Старая кампания','legacy','','ai-link'):'')+'</div>';
 return '<div class="ai-home">'+split(portfolio,controls)+'</div>';
}
function open(s,ui,tab){
 ui.aiOther=false;
 ui.tab=tab??(s.company.project?0:1);
 if(tab===6)DemoDay.open(s,ui);
 if(tab===7)ClientJobs.open(s,ui);
 if(tab===8)FestivalUI.open(s,ui);
 if(tab===9)ui.siteBuilder=ui.siteIndex=null;
 if(tab===10)ui.bpWho=null;
 if(tab===11)ui.aiSubscriber=ui.aiPrice=null;
 if(tab===12)ShiftUI.open(ui);
 ui.aiStudySwitch=ui.aiReport=ui.aiReleased=ui.aiStop=ui.aiBid=ui.aiSwitch=ui.aiRequestSwitch=null;
 ui.aiChecking=ui.aiIdeas=false;
 ui.aiPrevious=ui.aiDetails=ui.aiManual=ui.aiConcept=ui.aiCancel=ui.aiTeam=ui.aiTechnology=false;
 if(!ui.tab&&s.company.project)window.TycoonProject?.open?.(s,ui);
}
function action(s,ui,key,arg,z){
 const p=s.company.project;
 let reset=true;
 if(ShiftUI.handles(key))return ShiftUI.action(s,ui,key,arg,z);
 if(SubscriptionsUI.handles(key))return SubscriptionsUI.action(s,ui,key,arg,z);
 if(key==='aiProjects'||key.startsWith('aiBig'))return ProjectUI.action(s,ui,key,arg,z);
 if(SiteUI.handles(key))return SiteUI.action(s,ui,key,arg,z);
 if(FestivalUI.handles(key))return FestivalUI.action(s,ui,key,arg,z);
 if(['aiClients','aiAccount','aiTerritory','aiCandidates','aiCandidate','aiClient','aiFinal','aiClientNew'].includes(key))
   return ClientJobs.action(s,ui,key,arg,z);
 if(['aiDemo','aiShow','aiRetry','aiVenue','aiDemoNew','aiDemoUpdate'].includes(key)){
   const error=DemoDay.action(s,ui,key,arg);
   document.querySelector('#panel article')?.scrollTo(0,0);
   return error;
 }
 switch(key){
  case 'aiOther':ui.aiOther=!ui.aiOther;break;
  case 'aiTechnology':{
   if(!ClientJobs.available(s))return;
   if(arg){
     const a=s.company.archive.find(a=>a.active&&a.id===arg);
     if(!a||p&&p.line!==a.line)return;
     const err=action(s,ui,'aiUpdate',arg,z);
     if(err)return err;
   }
   const job=s.company.project;
   if(job?.stage==='draft'&&job.version&&!job.contract){
     ui.aiPrevious=ui.aiDetails=ui.aiConcept=false;
     ui.aiTechnology=true;
   }
   break;
  }
  case 'aiGeneration':
   if(ui.aiTechnology){ui.aiPrevious=false;return Rules.act(s,key,arg)}
   return;
  case 'aiCompress':
   ui.aiPrevious=ui.aiDetails=false;
   return Rules.act(s,key,!!arg);
  case 'aiTab':
   if(arg===2&&p?.planning)return action(s,ui,'aiCancel',null,z);
   open(s,ui,arg);break;
  case 'aiBid':
   if(ui.tab===4&&Rules.loftDeal(s).products.some(a=>a.id===arg))ui.aiBid=arg;
   return;
  case 'aiProject':open(s,ui);ui.aiChecking=p?.stage==='ready'||p?.stage==='event';break;
  case 'aiCheck':ui.aiChecking=true;break;
  case 'aiIdeas':case 'aiIdea':case 'aiCustom':{
   if(!p||!T.ideas(s,p,Rules.projectTF(s,z)).length)return;
   if(key==='aiIdeas'){ui.aiIdeas=true;ui.aiConcept=false;ui.aiManual=false;break}
   const next=key==='aiCustom'?{ideaId:3}:TycoonProject.selection(s,p,z,arg);
   if(!next)return;
   const err=Rules.act(s,'aiEdit',next);
   if(err)return err;
   open(s,ui);
   ui.aiConcept=key==='aiCustom';
   break;
  }
  case 'aiTeam':ui.aiTeam=true;break;
  case 'aiConcept':ui.aiConcept=true;break;
  case 'aiReport':ui.aiReleased=null;ui.aiReport=arg;break;
  case 'aiKeep':ui.aiCancel=false;ui.aiStudySwitch=ui.aiSwitch=ui.aiRequestSwitch=null;return;
  case 'aiConfirm':ui.aiCancel=true;return;
  case 'aiStop':ui.aiStop=arg;return;
  case 'aiReroll':return Rules.act(s,key,arg);
  case 'aiLegacyShare':return Rules.act(s,'legacyShare',arg);
  case 'aiPoint':{
   ui.aiPrevious=false;
   const i=Math.floor(arg/10),points=p.points.slice();
   const n=arg%10,delta=(points[i]===n?n-1:n)-points[i];
   const step=Math.sign(delta);
   for(let t=0;t<Math.abs(delta);t++){
    const a=(i+1)%3,b=(i+2)%3;
    const j=step*(points[a]-points[b])>0?a:b;
    points[j]-=step;
    points[i]+=step;
   }
   return Rules.act(s,'aiEdit',{points});
  }
  case 'aiName':case 'aiIcon':case 'aiType':case 'aiTopic':case 'aiAudience':
   return Rules.act(s,'aiEdit',{[key.slice(2).toLowerCase()]:arg});
  default:{
   // Only the review shortcut opens the previous reply. Leave the draft untouched.
   const compare=key==='aiSwitch'?ui.aiRequestSwitch===arg:key==='aiUpdate'&&ui.aiReport===arg&&
     !!T.request(s,s.company.archive.find(a=>a.id===arg&&a.active&&a.edition===32));
   if((key==='aiUpdate'||key==='aiShiftStudy')&&p){
    const target=s.company.archive.find(a=>a.id===arg&&a.active&&!a.contract);
    if(!target)return;
    if(key==='aiShiftStudy'&&target.line===p.line){
     const err=Rules.act(s,key,arg);
     if(err)return err;
    }
    open(s,ui);
    if(target.line!==p.line){ui.aiCancel=true;ui.aiSwitch=target.id;if(key==='aiShiftStudy')ui.aiStudySwitch=arg;if(compare)ui.aiRequestSwitch=arg}
    else if(compare&&p.stage==='draft')ui.aiPrevious=true;
    break;
   }
   if(key==='aiSwitch'){
    if(!p||!ui.aiCancel||arg!==ui.aiSwitch||!s.company.archive.some(a=>a.id===arg&&a.active&&!a.contract))return;
    const err=Rules.act(s,'aiCancel');
    if(err)return err;
    key=ui.aiStudySwitch===arg?'aiShiftStudy':'aiUpdate';
   }
   if(key.startsWith('aiWizard'))return TycoonProject.action(s,ui,key,arg,z);
   const err=Rules.act(s,key,arg);
   if(err)return err;
   if(['aiNew','aiSign','aiPlanOrder','aiUpdate','aiShiftStudy','aiCancel','aiRelease','aiStart','aiFix','aiEvent','aiHelper','aiRevise'].includes(key)){
    open(s,ui,key==='aiCancel'&&p?.planning?2:undefined);
    if(key==='aiRelease')ui.aiReleased=ui.aiReport=s.company.archive[0].id;
    if(key==='aiUpdate'&&compare)ui.aiPrevious=true;
    if(key==='aiNew'&&s.company.project.ideaId!==-1){TycoonProject.suggest(s);ui.aiConcept=true}
   }else reset=false;
  }
 }
 if(reset)document.querySelector('#panel article')?.scrollTo(0,0);
}
function timeline(p,ui,release,s){
 const step=release?3:p.stage==='draft'?0:p.stage==='ready'&&ui.aiChecking?2:1;
 return '<div class="wb-stages">'+['Замысел','Обучение','Проверка','Выпуск'].map((name,i)=>
  '<span class="'+(i===step?'now':i<step?'done':'')+'">'+name+'</span>').join('')+'</div>';
}
function render(s,ui,z){
 const c=s.company,p=c.project,focus=c.archive.find(x=>x.id===ui.aiReport);
 const first=!s.legacy&&c.tech<0;
 const jobs=unlocked(c)||p?.contract||s.legacy&&s.gen>=0;
 const atHome=!focus&&!first&&ui.tab===1;
 const planned=atHome&&PlanUI.read(s,z);
 // Never show a rounded-up price while its purchase is still unavailable.
 const nearPrice=atHome&&!p&&s.rigs.length===1&&z.company.streams.length>1&&!s.cart.length&&!s.orders.length&&
   !Number.isInteger(s.cash)&&Math.ceil(s.cash)===secondPCPrice(s);
 const nearEvent=p?.stage==='event'&&Number(s.cash.toFixed(1))>s.cash&&
   T.event(s,z.company.tf).options.some(o=>!o.available&&o.price-s.cash<1);
 const balance=nearPrice||nearEvent?'$'+fmt(Math.floor(s.cash*100)/100,2):money(s.cash);
 const shifts=ClientJobs.available(s);
 const body=ui.tab===12&&shifts?ShiftUI.render(s,ui,z):
  ui.tab===11&&shifts?SubscriptionsUI.render(s,ui,z):
  ui.tab===10&&ProjectUI.available(s)?ProjectUI.render(s,ui,z):
  ui.tab===9&&SiteUI.available(s)?SiteUI.render(s,ui,z):
  ui.tab===8&&FestivalUI.available(s)?FestivalUI.render(s,ui,z):
  ui.tab===7&&ClientJobs.available(s)?ClientJobs.render(s,ui,z):
  ui.tab===6&&s.room>=1&&!s.legacy?DemoDay.render(s,ui,z):
  ui.tab===4&&canDeal(s)?deal(s,ui,z):ui.tab===5&&s.room===1&&own(c).some(a=>a.sold)?welcome(s):
  focus?report(s,ui,z,focus):ui.tab===2&&jobs?mail(s,z):ui.tab===3?archive(s,ui,z):
  p&&ui.tab===0?TycoonProject.render(s,ui,z):home(s,ui,z);
 const nav=first?'':planned?
   (!p?button('+ Новый ИИ','aiNew','','ai-nav'):planned.action.key==='aiProject'||planned.pending.some(a=>a.key==='aiProject')?'':button('К проекту','aiProject','','ai-nav'))+button(ui.aiOther?'План компании':'Другие дела','aiOther','','ai-nav'):
   (!atHome?button('Мои ИИ','aiTab',1,'ai-nav'):'')+
   (shifts&&(atHome||focus?.active&&!ShiftUI.study(s,focus)||ui.tab===2)?ShiftUI.entry(s,focus?.id):'')+
   (shifts&&ui.tab===12?button('Разовые заказы','aiTab',2,'ai-nav'):'')+
   (ui.tab===10?button('Пустыня','aiSite','','ai-nav'):'')+
   (ui.tab===8||ui.tab===9?button('Клиенты','aiClients','','ai-nav'):'')+
   (ui.tab===9?button('Фестиваль','aiContest','','ai-nav'):'')+
   (atHome&&FestivalUI.available(s)&&(p||s.orders.length||!z.tf)?button('Фестиваль','aiContest','','ai-nav'):'')+
   (atHome&&jobs?button(ClientJobs.available(s)?'Разовые заказы':'Заказы клиентов','aiTab',2,'ai-nav'):'')+
   (atHome&&ClientJobs.available(s)&&(p||s.orders.length||!z.tf)?button('Большие клиенты','aiClients','','ai-nav'):'');
 if(!s.legacy&&window.SiliconDesktop){
   const app=focus?'models':ui.tab===0?'studio':ui.tab===2||ui.tab===12?'jobs':'models';
   const flow=focus?ui.aiReleased&&!focus.contract:app==='studio'&&p&&!p.contract;
   const links=flow?timeline(focus||p,ui,!!focus,s)+nav:planned?nav:nav+button(icon('shop'),'shop','','ai-store','Магазин');
   return SiliconDesktop.toolbar(app,ui,links)+'<article>'+
     (app==='studio'&&!p?SiliconDesktop.studio(s):body)+'</article>';
 }
 return '<header><h2 id="title">AI Tycoon</h2>'+nav+
  (first?'<span class="ai-spacer"></span>':'<small>'+balance+'</small>'+button(icon('shop'),'shop','','ai-store','Магазин'))+
  button(icon('close'),'close','','close',s.room?'В зал':'В гараж')+'</header><article>'+body+'</article>';
}
window.TycoonUI={render,boostPC,action,open,releaseCue,button,primary,note,actions,split,title,version,latency,term,face,product,esc,choice,allocation,power,roster,teammate,shares,shareButtons,powerNote,duration};
})();
