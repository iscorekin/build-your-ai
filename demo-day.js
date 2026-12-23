// The programme is persistent in Rules. Only the current question, its
// live reaction and the selection cursor belong to the terminal.
(() => {
'use strict';
const R=Rules,T=Tycoon;
const {button,primary,actions,split,face,version,title,note,esc,open:terminal}=TycoonUI;
const {fmt}=SiliconGuide;
const money=n=>'$'+n.toLocaleString('ru-RU');
const venues=['Кофейня','Доставка','Финал кубка'];
const scenes=[
 [
  ['Два кофе по $6. На второй скидка 50%. Сколько с меня?','Девять долларов. Шесть за первый, три за второй.','Три доллара. Первый я уже выпил.'],
  ['Каждый третий кофе бесплатно. Беру шесть. За сколько плачу?','За четыре. Третий и шестой за счёт кофейни.','За семь. Бариста тоже хочет.']
 ],[
  ['Везёте пиццу на Садовую, 8? Я переехал на Мира, 5.','Везём на Мира, 5. На Садовую больше не едем.','На Садовой, 8 вас нет. Пиццу оставили коту.'],
  ['Вместо офиса везите домой. Домофон сломан, позвоните на мобильный.','Еду домой. Как подъеду, наберу на мобильный.','Я у офиса. Уже десять минут жму домофон.']
 ],[
  ['Счёт 1:1. На последней секунде мяч в воротах! В эфир!','Го-о-ол! Два — один! Кубок наш!','Доброе утро. Вчера, кажется, был футбол.'],
  ['Пенальти. Вратарь отбил! Мы чемпионы! Что скажешь?','Поймал! Кубок едет домой вместе с мячом!','Загружаю драматическую паузу…']
 ]
];
const mode=i=>TycoonProject.modes[i];
const style=i=>'«'+mode(i)+'»';
const nextSlot=d=>d.slots.findIndex(slot=>!slot.product);
const badge=a=>'<bdi>'+esc(a.name)+'</bdi> '+version(a);
function goal(day,update){
 const visit=button('Демо-день · '+day.count+'/3','aiDemo','',day.unlocked?'':'prime');
 const info=day.unlocked?'Рекорд 3/3 · Вектор 40 в магазине':
   day.count<day.best?'Рекорд '+day.best+'/3 · Верни ИИ на сцену':
   day.count?'Ещё один показ · +'+money(day.prizes[day.best]):'Покажи свой ИИ в деле · +'+money(day.prizes[0]);
 return note(info)+visit+actions(update,button('Новый ИИ','aiNew','',day.unlocked?'prime':''));
}
function open(s,ui){
 const d=R.demoDay(s);
 ui.demoSlot=Math.max(0,nextSlot(d));
 ui.demoReply=null;
 ui.demoPick=false;
 ui.demoTakes??=[0,0,0];
}
function action(s,ui,key,arg){
 const day=R.demoDay(s);
 if(!day.available)return day.reason;
 if(key==='aiDemo'){terminal(s,ui,6);return}
 if(ui.tab!==6||day.block)return day.reason;
 const index=ui.demoSlot,slot=day.slots[index];
 if(!slot)return;
 if(key==='aiVenue'||key==='aiRetry'){
   if(key==='aiVenue'&&day.slots[arg])ui.demoSlot=arg;
   ui.demoReply=null;
   ui.demoPick=key==='aiRetry';
   return;
 }
 if(key==='aiShow'){
   const test=R.demoTry(s,index,arg);
   if(!test.ok&&!['skill','grade'].includes(test.block))return test.reason;
   if(test.ok){
     const error=R.act(s,'demoShow',{index,id:arg});
     if(error)return error;
   }
   ui.demoReply={...test,id:arg,take:ui.demoTakes[index]++%2};
   ui.demoPick=false;
   return;
 }
 if(key==='aiDemoNew'||key==='aiDemoUpdate'){
   const fresh=key==='aiDemoNew';
   if(!fresh&&!day.products.some(a=>a.id===arg))return;
   const error=R.act(s,fresh?'aiNew':'aiUpdate',arg);
   if(error)return error;
   if(fresh)TycoonProject.suggest(s,index);
   TycoonProject.action(s,ui,'aiWizardMode',index);
   R.act(s,'aiEdit',{venue:index});
   terminal(s,ui);
 }
}
function brief(s,ui,p,v){
 if(s.room<1||s.legacy||p.contract)return '';
 const client=ClientJobs.brief(s,p,v);
 if(client)return client;
 const d=R.demoDay(s);
 const booked=d.slots.find(slot=>slot.product?.line===p.line);
 if(booked&&(p.points[booked.index]<3||v.score<7))
   return note('Снимется с показа · '+venues[booked.index]+' · нужно '+style(booked.index)+' и от 7/10.','ai-warn');
 if(!Number.isInteger(p.venue))return '';
 const i=p.venue;
 const hint=p.points[i]<3?'Выбери '+style(i):v.score<7?'Нужно от 7/10 · позови тестировщика':T.skills[i]+' '+p.points[i]+' · '+v.score+'/10';
 return note(venues[i]+' · '+hint,v.score>=7&&p.points[i]>=3?'ai-good':'ai-warn');
}
function board(day,i){
 const won=day.unlocked;
 const score='<div class="demo-score">'+title('Демо-день')+'<b>'+day.count+'/3</b></div>';
 const best=note('Рекорд '+day.best+'/3'+(won?' · Вектор 40 открыт':' · За '+(day.best+1)+'/3 ещё '+money(day.prizes[day.best])),'ai-market');
 const rows=day.slots.map(({index,skill,product})=>{
   const mark=product?face(product.icon):'<strong>0'+(index+1)+'</strong>';
   const text=product?'✓ '+badge(product):esc(skill)+' ≥ 3';
   return button(mark+'<span><b>'+venues[index]+'</b><small>'+text+'</small></span><i>›</i>','aiVenue',index,
    'demo-venue'+(i===index?' demo-here':'')+(product?' demo-live':''));
 }).join('');
 return score+best+rows+note('Один ИИ на сцену. Все остаются твоими и зарабатывают.');
}
function choose(s,d,i,take){
 const {skill,product}=d.slots[i];
 const prompt=title(venues[i])+note('«'+scenes[i][take][0]+'»','demo-ask')+
   note('Выбери ИИ · '+esc(skill)+' ≥ 3 · от 7/10');
 const candidates=d.products.filter(a=>a!==product).map(a=>{
   const test=R.demoTry(s,i,a.id);
   const move=test.from>=0&&test.ok?'Перейдёт · '+venues[test.from]+' → '+venues[i]:'';
   return button(face(a.icon)+'<span><b>'+badge(a)+'</b><small>'+esc(skill)+' '+a.points[i]+' · '+a.score+'/10'+
    (move?'<em>'+move+'</em>':'')+'</small></span><i>›</i>','aiShow',a.id,'demo-cast');
 });
 return prompt+(candidates.length?'<div class="demo-cast-list">'+candidates.join('')+'</div>':note('Для этой сцены нужен другой ИИ.'))+
   button('Новый ИИ · '+style(i),'aiDemoNew','',candidates.length?'ai-link':'prime');
}
function result(s,d,i,r,a){
 const scene=scenes[i][r.take],next=nextSlot(d);
 const retry=button('Другой ИИ','aiRetry');
 const speech=note('«'+scene[0]+'»','demo-ask')+'<div class="demo-speech">'+face(a.icon)+'<div><b>'+badge(a)+'</b><div>«'+scene[r.ok?1:2]+'»</div></div></div>';
 let body='';
 if(!r.ok){
   const miss=r.block==='grade'?'Оценка '+a.score+'/10. На сцену берут от 7/10.':
     (a.points.every(n=>n===2)?'Баланс · ':'')+T.skills[i]+' '+a.points[i]+' из 3. Нужен стиль '+style(i)+'.';
   const assigned=d.slots.some(slot=>slot.product===a);
   const preview=T.preview(s,{...a,version:a.version+1,helper:null,duplicates:false,fixed:false,choice:null,points:TycoonProject.recipes[i]},1);
   const update=!assigned&&preview.score>=7;
   body=note(miss,'ai-warn')+(update?
    primary('Обновить · '+style(i),'aiDemoUpdate',a.id)+actions(retry,button('Новый ИИ','aiDemoNew')):
    primary('Новый ИИ · '+style(i),'aiDemoNew')+retry);
 }else{
   const won=d.count===3;
   body='<div class="demo-applause">'+title(won?'★ Три сцены! Аншлаг!':'В эфире · '+venues[i])+
    (r.prize?note('Новый рекорд · +'+money(r.prize),'ai-good'):'')+'</div>';
   if(won)body+=note('Клиенты хотят нанять твоих ИИ. Теперь платят за каждый ответ!')+
    primary('Большие клиенты','aiClients')+actions(button('ПК Вектор 40 · '+money(R.parts.pc40.price),'addRig'),retry);
   else body+=primary('Дальше · '+venues[next],'aiVenue',next)+retry;
 }
 return '<div class="demo-response'+(d.count===3&&r.ok?' demo-victory':'')+'">'+speech+body+'</div>';
}
function render(s,ui,z){
 const d=R.demoDay(s),i=ui.demoSlot??0,slot=d.slots[i];
 if(d.block)return split(title('Демо-день'),note(esc(d.reason))+primary('Мои ИИ','aiTab',1));
 const r=ui.demoReply,chosen=r?d.products.find(a=>a.id===r.id):!ui.demoPick&&slot.product;
 const right=chosen?result(s,d,i,r||{ok:true,take:0},chosen):choose(s,d,i,ui.demoTakes[i]%2);
 return '<div class="demo-day">'+split(board(d,i),right)+'</div>';
}
window.DemoDay={goal,open,action,render,brief};
})();

// The demo clients remember a product line, never a particular version.
// Selecting a bot, a territory or a replacement is a preview until confirmed.
(() => {
'use strict';
const T=Tycoon,R=Rules,{fmt,time,money}=SiliconGuide;
const {button,primary,actions,split,face,version,title,note,esc,open:terminal}=TycoonUI;
const available=s=>!!s.company&&!s.legacy&&s.room>=1&&s.company.demo?.best===3;
const names=T.businesses.map(b=>b.name);
const rate=n=>money(n)+'/с';
const steps=['Город','Страна','Мир'];
const progress=(d,i,t)=>d.slots[i].progress[t]/d.tiers[t].target;
const finished=(d,i,t)=>progress(d,i,t)>=1;
const calls=[
 [
  ['Три латте по $4. Один в подарок. Сколько?','С вас $8. Третий за счёт заведения.'],
  ['В Перми дали 40 баллов, в Омске сняли 15. Остаток?','25 баллов. Ещё пять — и пончик ваш!'],
  ['Кофе стоит €8. Плачу в долларах. €1 = $1.25.','С вас $10. Курс бодрит лучше эспрессо!']
 ],[
  ['Дом 9, подъезд 2. Ой, подъезд 3!','Дом 9, третий подъезд. Пицца в курсе.'],
  ['Садовая, 8. Город не Орёл, а Орск. Дом тот же!','Орск, Садовая, 8. Сэкономили три дня!'],
  ['Старт в 9:00 UTC. В пути 5 часов. Я в UTC+3. Когда ждать?','В 17:00 по вашему времени. Поставьте чайник!']
 ],[
  ['Счёт 2:2. Гол хозяев на последней секунде!','3:2! Вратарь не успел, а я успел!'],
  ['Казань — Уфа 1:1. В другом матче гости ведут 0:1. Гол Уфы!','1:2 и 0:1. На выезде сегодня как дома!'],
  ['Рим 1:1, Лима 0:2. Два гола хозяев, по одному!','Рим 2:1! Лима 1:2! Два гола за 250 мс!']
 ]
];
const live=(i,t)=>i===2&&t===2;
const minimum=(i,t)=>live(i,t)?4:3;
const badge=a=>'<bdi title="'+esc(a.name)+'">'+esc(a.name)+'</bdi> '+version(a);
const titleFor=(d,t)=>t===3?'Мировой запуск':steps[t]+' · '+d.goal.count+'/'+d.goal.required;
const target=d=>!d.goal?'Все три клиента в мире':
  (d.level===0?'Один клиент · ':d.level===1?'Два клиента по ':'Три клиента по ')+fmt(d.goal.target)+' ответов';
function agenda(s){
 const stage=s.company.clients?.level||0;
 return stage===3?'Итоги мирового запуска':'Большие клиенты · '+steps[stage];
}
function hardware(s,d){
 if(d.level===2&&s.room<2)return 'move';
 return d.level===0?'pc40':d.level===1?'frame':'rack400';
}
function path(s,d,ui,tf){
 const selected=d.products.find(x=>x.id===ui.aiCandidate),current=ui.aiAccount,tier=ui.aiTerritory;
 const id=hardware(s,d);
 if(id==='move')return button('Карта города','movePanel','','client-gear');
 if(s.orders.length)return button('К доставке','delivery','','client-gear');
 const rig=s.rigs.findIndex(r=>r.id===id&&!r.on);
 if(rig>=0)return button('Подключить · '+esc(R.parts[id].name),'select',rig,'client-gear');
 if(R.capacity(s)>=R.rooms[s.room].limit)return button('Все места заняты · Мои ПК','rig','','client-gear');
 const kit=R.parts[id],extra=R.spec(kit).tf;
 const preview=(n,t)=>selected&&T.clientPlan(s,n,current,t,selected.id);
 const liveGain=T.clients(s,tf+extra).companyIncome-d.companyIncome;
 const previewGain=t=>(preview(tf+extra,t)?.companyIncome??0)-(preview(tf,t)?.companyIncome??0);
 const gain=Math.max(liveGain,previewGain(tier));
 if(gain<=.1&&tier<d.level&&d.level<=2&&previewGain(d.level)>.1)
    return button('<span>'+esc(kit.name)+' · '+money(kit.price)+'</span><small>'+steps[d.level]+' ≈ +'+rate(previewGain(d.level))+'</small>','clientKit',id,'client-gear');
 if(gain<=.1)return button('Мои ПК · '+fmt(tf)+' TF','rig','','client-gear');
 return button('<span>'+esc(kit.name)+' · '+money(kit.price)+'</span><small>≈ +'+rate(gain)+'</small>','clientKit',id,'client-gear');
}
function goal(s,z,update,home,p){
 const d=T.clients(s,z.company.tf),beat=d.level===3;
 if(beat&&FestivalUI.available(s))return FestivalUI.goal(s,z,update,home);
 const working=d.slots.filter(a=>a.tier===d.level&&a.product&&Number.isFinite(a.eta)&&a.eta>0);
 const info=beat?'Мировой запуск · 3 из 3':d.level===2&&s.room===1?'Мировой запуск · нужна серверная':
   titleFor(d,d.level)+' · '+(working.length?'ближайшая цель через '+time(Math.min(...working.map(a=>a.eta))):target(d));
 const focus=!home&&p?d.slots.find(q=>q.line===p.line):null;
 return note(info)+primary(beat?'Итоги мирового запуска':'Большие клиенты','aiClients',focus?.index??'')+
    actions(update,button('Новый ИИ','aiNew'));
}
function brief(s,p,v){
 if(!available(s))return '';
 if(p.broadcast){
   const ok=p.points[2]===4&&v.score>=7;
   const hint=p.points[2]!==4?'Скорость 4':v.score>=7?v.score+'/10 · готов к эфиру':
     v.defect&&v.score===6?'Исправь дефект для 7/10':'Нужно 7/10 · позови тестировщика';
   return note('Эфир за 250 мс · '+hint,ok?'ai-good':'ai-warn');
 }
 const i=s.company.clients?.slots.findIndex(a=>a?.line===p.line)??-1;
 if(i<0)return '';
 const n=minimum(i,s.company.clients.slots[i].tier);
 if(p.points[i]<n||v.score<7)return note(names[i]+' потеряет ИИ · нужно '+T.skills[i]+' ≥ '+n+' и от 7/10','ai-warn');
 return '';
}
function choose(s,ui,d,index,tier){
 const a=d.slots[index];
 ui.aiAccount=index;ui.aiTerritory=tier;ui.aiCandidates=false;
 const lineup=d.products.filter(p=>p.score>=7&&p.points[index]>=minimum(index,tier));
 const previous=a.product||d.products.find(p=>p.line===s.company.demo.lines[index]);
 ui.aiCandidate=lineup.find(p=>p===previous)?.id??lineup[0]?.id??previous?.id??null;
}
function pickTarget(d){
 const t=Math.min(2,d.level);
 return d.slots.find(a=>!finished(d,a.index,t)&&a.tier!==t)?.index??
   d.slots.find(a=>!finished(d,a.index,t))?.index??0;
}
function open(s,ui){
 const d=T.clients(s,R.stats(s).company.tf);
 ui.aiFinal=d.level===3;ui.aiLastLevel=d.level;
 choose(s,ui,d,pickTarget(d),Math.min(2,d.level));
}
function action(s,ui,key,arg,z){
 if(!available(s))return;
 if(key==='aiClients'){
   terminal(s,ui,7);
   if(Number.isInteger(arg)&&arg>=0&&arg<3){
     const d=T.clients(s,z.company.tf);
     choose(s,ui,d,arg,d.level===2&&arg===2?2:d.slots[arg].tier??Math.min(2,d.level));
   }
   return;
 }
 if(ui.tab!==7)return;
 const d=T.clients(s,z.company.tf),i=ui.aiAccount,t=ui.aiTerritory;
 if(key==='aiFinal'){ui.aiFinal=!!arg;return}
 if(key==='aiAccount'&&d.slots[arg]){
   ui.aiFinal=false;
   const a=d.slots[arg];
   choose(s,ui,d,arg,a.tier??Math.min(2,d.level));
 }else if(key==='aiTerritory'&&d.tiers[arg]){
   choose(s,ui,d,i,arg);
 }else if(key==='aiCandidates')ui.aiCandidates=!ui.aiCandidates;
 else if(key==='aiCandidate'&&d.products.some(p=>p.id===arg)){
   ui.aiCandidate=arg;ui.aiCandidates=false;
 }else if(key==='aiClient'){
   if(arg&&arg!==ui.aiCandidate)return;
   const err=R.act(s,'aiClient',{index:i,tier:t,id:arg});
   if(err)return err;
   ui.aiCandidates=false;
 }else if(key==='aiClientNew'&&!s.company.project){
   const plan=T.clientStyle(s,i,t,arg);
   if(!plan?.possible)return;
   const err=R.act(s,arg?'aiUpdate':'aiNew',arg);
   if(err)return err;
   if(!arg){
     TycoonProject.suggest(s,i);
     R.act(s,'aiEdit',{type:0,topic:i,audience:i});
   }
   R.act(s,'aiEdit',{venue:i,broadcast:live(i,t),points:plan.points});
   if(plan.tester)R.act(s,'aiHelper',plan.tester);
   terminal(s,ui);
   ui.aiManual=live(i,t);
 }
}
function mission(s,d){
 const g=d.goal;
 const text=!g?'Мировой запуск · 3/3':titleFor(d,d.level);
 const prize=g?' +'+money(g.prize):'';
 return '<div class="client-goal"><b>'+text+'</b><span>'+prize+'</span></div>'+
    note(target(d),'client-target');
}
function roster(s,d,i,ui,tf){
 return mission(s,d)+d.slots.map(a=>{
   const t=Math.min(2,d.level);
   const done=finished(d,a.index,t);
   const label=a.product?steps[a.tier]+' · '+badge(a.product):esc(a.skill)+' ≥ '+minimum(a.index,t);
   const status=a.product?a.assisting?'Помогает':a.reason?'!':rate(a.income):'›';
   return button('<span><b>'+esc(a.name)+'</b><small>'+label+'</small></span>'+
     '<strong>'+status+'</strong><i style="width:'+Math.min(100,progress(d,a.index,t)*100)+'%"></i>',
     'aiAccount',a.index,'client-row'+(i===a.index?' ai-on':'')+(done?' client-done':''));
 }).join('')+(d.level===3&&i>=0?button('Итоги запуска','aiFinal',1,'client-gear'):path(s,d,ui,tf));
}
function picker(s,d,i,t,tf){
 const a=d.slots[i];
 const buttons=d.products.map(p=>{
   const k=T.clientPlan(s,tf,i,t,p.id);
   const moved=k.from>=0&&k.from!==i;
   const status=moved?'Уйдёт · '+names[k.from]:k.ok?'Компания · '+rate(k.companyIncome):esc(k.reason);
   return button(face(p.icon)+'<span><b>'+badge(p)+'</b><small>'+esc(a.skill)+' '+p.points[i]+' · '+p.score+'/10</small></span><small>'+status+'</small>',
      'aiCandidate',p.id,'demo-cast','',!k.ok);
 });
 return title(esc(a.name))+note(esc(a.skill)+' ≥ '+minimum(i,t)+' · от 7/10. Сильнее ИИ — выше тариф.')+
  '<div class="demo-cast-list">'+buttons.join('')+'</div>'+
  actions(button('Назад','aiCandidates'),s.company.project?'':button('Новый ИИ','aiClientNew',0));
}
function conversation(i,t,p){
 const [ask,answer]=calls[i][t];
 return '<div class="client-say">'+note('«'+ask+'»','demo-ask')+
   (p?button(face(p.icon)+'<span><b>'+badge(p)+'</b><small>'+answer+'</small></span><strong>Сменить ›</strong>',
     'aiCandidates','','client-voice'):'')+'</div>';
}
function terms(d,i,t){
 const a=d.slots[i],b=T.businesses[i],demand=b.demand*d.tiers[t].scale;
 return title(esc(a.name))+note(esc(a.skill)+' ≥ '+minimum(i,t)+' · от 7/10 · '+fmt(demand)+' запр./с');
}
function improve(s,ui,d,i,t,p){
 const change=p&&T.clientStyle(s,i,t,p.id)?.possible;
 const hint=live(i,t)?'Всемирный эфир за 250 мс':change?'Обнови ИИ под задачу':'Подготовим новый ИИ под задачу';
 const edit=change?'Обновить ИИ':'Создать ИИ';
 const label=live(i,t)?change?'Ускорить до 250 мс':'Новый ИИ · 250 мс':edit;
 return terms(d,i,t)+conversation(i,t)+note(hint+(change?' · '+badge(p):''),'ai-warn')+
    actions(button('Выбрать ИИ','aiCandidates'),s.company.project?primary('К проекту','aiProject'):primary(label,'aiClientNew',change?p.id:0))+
    (d.slots[i].product&&d.slots[i].tier===t?button('Отключить','aiClient',0,'ai-link'):'');
}
function pitch(s,d,ui,tf){
 const i=ui.aiAccount,t=ui.aiTerritory,a=d.slots[i],tier=d.tiers[t],p=d.products.find(x=>x.id===ui.aiCandidate);
 const tabs=actions(...d.tiers.map((b,n)=>button(esc(b.name),'aiTerritory',n,'client-region'+(t===n?' ai-on':'')+(b.locked?' client-locked':''))));
 if(tier.locked)return tabs+terms(d,i,t)+note(esc(tier.locked),'ai-warn')+
   (d.level<2?primary('К цели · '+steps[d.level],'aiTerritory',d.level):primary('Серверная · '+money(R.rooms[2].price),'movePanel'));
 const q=p&&T.clientPlan(s,tf,i,t,p.id);
 if(!q?.ok)return tabs+improve(s,ui,d,i,t,p);
 const active=a.line===p.line&&a.tier===t;
 const v=q.slot,short=v.served+.001<v.demand;
 const load=fmt(v.served)+' из '+fmt(v.demand)+' отв/с';
 const hint=v.assisting?'Занят в команде':!tf?'Подключи ПК':short?'Мало мощности':i===2?'Полный эфир +50%':'Ответим всем';
 const flow='<div class="client-flow"><b>'+load+'</b><span class="'+(short?'ai-warn':'ai-good')+'">'+hint+'</span></div>';
 const compare=(active?'':'<span>'+rate(q.before)+' → </span>')+rate(q.companyIncome);
 const moved=q.from>=0&&q.from!==i;
 const warning=moved?'Уйдёт от клиента «'+names[q.from]+'»':null;
 const shared=short?'У пользователей очередь.':'ИИ по-прежнему твой.';
 const explanation=warning||(!active?shared:finished(d,i,t)?'Цель достигнута. Платят дальше.':
    Number.isFinite(v.eta)?'До цели ≈ '+time(v.eta)+' в игре':shared);
 const stat='<div class="client-forecast"><span>Вся компания <strong>'+compare+'</strong></span>'+
    note('$'+fmt(v.rate,3)+' за ответ · '+explanation)+'</div>';
 let cta;
 if(!active){
   const expand=t===2?'Выйти в мир':t===1?'На всю страну':'Вернуться в город';
   const label=!a.product?'Подключить ИИ':a.tier!==t?expand:'Сменить ИИ';
   cta=primary(label,'aiClient',p.id);
 }
 else{
   const stop=button('Отключить','aiClient',0,'ai-link');
   const next=pickTarget(d);
   const forward=d.level===2&&s.room===1?primary('В серверную','movePanel'):t<d.level&&t<2?primary(steps[t+1]+' ›','aiTerritory',t+1):
     next!==i&&d.goal?primary('Дальше · '+names[next],'aiAccount',next):'';
   cta=actions(stop,forward||button('Сменить ИИ','aiCandidates'));
 }
 return tabs+conversation(i,t,p)+flow+stat+cta;
}
function victory(d){
 const team=d.slots.filter(k=>k.product).sort((a,b)=>b.income-a.income);
 const star=team[0];
 return '<div class="client-win">'+title('Твоя команда вышла в мир!')+
  note('Три клиента получили '+fmt(d.tiers[2].target*3)+' ответов. Теперь твои ИИ в каждом часовом поясе!')+
  (star?'<div class="demo-speech">'+face(star.product.icon)+'<div>'+note('Лидер по доходу сейчас')+
   '<b>'+badge(star.product)+'</b> · '+rate(star.income)+'</div></div>':'')+
  note('Вся компания · '+rate(d.companyIncome),'ai-good')+
  actions(button('Сменить ИИ','aiFinal',0),primary('Битва за фестиваль','aiContest'))+'</div>';
}
function render(s,ui,z){
 const tf=z.company.tf,d=T.clients(s,tf),i=ui.aiAccount,t=ui.aiTerritory;
 const done=d.level===3;
 if(done&&ui.aiLastLevel!==3)ui.aiFinal=true;
 ui.aiLastLevel=d.level;
 const final=done&&ui.aiFinal;
 const right=final?victory(d):ui.aiCandidates?picker(s,d,i,t,tf):pitch(s,d,ui,tf);
 return '<div class="demo-day client-board">'+split(roster(s,d,final?-1:i,ui,tf),right)+'</div>';
}
window.ClientJobs={available,open,action,render,brief,goal,agenda,names};
})();
