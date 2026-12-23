// The same construction record drives the desktop, hall and city map.
(() => {
'use strict';
const R=Rules,{fmt,money,time}=SiliconGuide;
const {esc,button,primary,actions,face,version,split,title,note,open:terminal}=TycoonUI;
const available=s=>!s.legacy&&s.room>=3&&s.company?.festival?.live?.best>.5;
const priority=s=>available(s)&&!s.company.festival.live.id;
const handles=k=>['aiSite','aiBuilder','aiSiteCash','aiSitePartner'].includes(k);
const name=p=>'<bdi title="'+esc(p.name)+'">'+esc(p.name)+'</bdi>';
const rate=n=>money(n)+'/с';
const clock=n=>n>0&&n<60?fmt(Math.max(.1,n),1)+' с':time(n);
const connect=s=>R.reason(s,'connect')?primary('К технике','hall'):primary('Подключить парк','connect');
const pair=(a,b)=>'<div class="site-row"><span>'+a+'</span><b>'+b+'</b></div>';
const meter=n=>'<div class="site-meter"><i style="width:'+Math.min(100,100*n)+'%"></i></div>';
const caption=[
 ['Найти участок у дороги. Дёшево предлагают только надувную дюну.',
  'Пришлю туда геолога. И якорь.','Перенесём въезд на твёрдый грунт.','Нашёл скалу у трассы. Дорогу уже оплатили!'],
 ['Залить бетон до жары. Вчера он застыл по дороге.',
  'Получилась очень прочная бетономешалка.','Поставлю вторую смену до рассвета.','Все миксеры у ворот. Солнце пока спит.'],
 ['Поднять каркас. В двух чертежах север с разных сторон.',
  'Так вот зачем нам вторая крыша!','Сверю чертежи с геодезистом.','Совместил оси. Лишнюю сталь вернули.'],
 ['Рассчитать панели. В проекте есть стены, но нет дверей.',
  'Выпилим вход. Буквально.','Заменю две панели воротами.','Сложил обрезки в ворота. Сдачи не надо.'],
 ['Принять нагрузку по очереди. В прошлый раз мигнул весь район.',
  'Соседи уже зажгли свечи.','Запущу стойки двумя группами.','Распределил пуск по секундам. Свет на месте.'],
 ['Найти трассу кабеля. На старой карте здесь был оазис.',
  'Нашёл воду. Кабель ищем.','Пришлю бригаду с новым планом.','Нашёл пустой канал у бывшего фонтана!'],
 ['Разместить стойки так, чтобы не грели друг друга.',
  'Крайний ряд заказал себе веер.','Оставлю проход для холодного воздуха.','Развернул ряды попарно. Кондиционеры отдыхают.']
];
function agenda(s){
 if(s.room===4)return s.company.site?.debt?'Пустыня · отработка':'Пустыня · аренда';
 if(s.build===7)return 'Переехать в пустыню';
 if(s.buildLeft)return 'Стройка · '+time(s.buildLeft);
 return s.build?'Стройка · этап '+(s.build+1)+'/7':'Стройка века · в пустыню';
}
function goal(s,z,update){
 const d=R.site(s,z);
 const tip=d.desert?d.debt?'До аренды · '+time(d.eta):d.subscriptionIncome?'Аренда · '+rate(d.rentIncome):'Партнёр платит '+rate(d.rentIncome):
   d.done?'Серверный зал готов!':d.running?d.phase.name+' · ИИ на стройке':
   d.index?'Готово '+d.index+'/7 · '+d.phase.name:'Построй свой комплекс в пустыне за 7 этапов.';
 return note(tip)+(ProjectUI.available(s)?primary(ProjectUI.agenda(s),'aiProjects')+button(agenda(s),'aiSite'):primary(agenda(s),'aiSite'))+
   actions(button('Фестиваль','aiContest','','site-back'),button('Клиенты','aiClients'),update||button('Новый ИИ','aiNew'));
}
function map(s,z){
 const d=R.site(s,z),step=d.phase,reason=d.done?R.reason(s,'move'):'';
 const waiting=d.running&&!z.company.tf;
 const text=d.done?'7/7 · комплекс готов':(d.index+1)+'/7 · '+step.name;
 const link=d.done?button('Переехать','move','',reason?'dim':''):button(waiting?'Нет питания':d.running?'На стройке · '+time(d.left):'Выбрать ИИ','aiSite');
 return '<div><strong>'+R.rooms[4].name+'</strong><small>'+text+'</small></div>'+link+
    (reason?'<small class="reason">'+esc(reason)+'</small>':d.running?'<small class="reason site-worker">'+name(d.product||d.history[d.index])+meter(1-d.left/step.seconds)+'</small>':'');
}
function action(s,ui,key,arg,z){
 if(!available(s))return;
 if(key==='aiSite'){terminal(s,ui,9);return}
 if(ui.tab!==9||ui.siteIndex!==s.build||s.buildLeft)return;
 if(key==='aiBuilder'){
   if(R.sitePlan(s,arg,z).ok)ui.siteBuilder=arg;
   return;
 }
 if(ui.siteBuilder===arg)return R.act(s,'siteStart',{index:ui.siteIndex,id:arg,partner:key==='aiSitePartner'});
}
function header(d){
 const label=d.done?'Комплекс готов':'Стройка века';
 return pair(label,d.index+'/7')+
   '<div class="site-steps">'+d.phases.map((p,i)=>'<i class="'+(i<d.index?'built':i===d.index?'next':'')+'"></i>').join('')+'</div>';
}
function plan(s,ui,z,d){
 const ph=d.phase;
 if(d.reason){
   const back=s.company.project?primary('К проекту','aiProject'):s.company.festival.live.id?primary('В эфир','aiContest'):
     !z.tf?connect(s):primary('Новый ИИ','aiNew');
   return split(header(d)+title(ph.name),note(esc(d.reason))+back);
 }
 const list=d.products.map(a=>({a,q:R.sitePlan(s,a.id,z)})).sort((x,y)=>x.q.cost-y.q.cost||y.q.income-x.q.income);
 if(ui.siteIndex!==d.index||!list.some(b=>b.a.id===ui.siteBuilder)){
   ui.siteIndex=d.index;ui.siteBuilder=list[0].a.id;
 }
 const {a,q}=list.find(b=>b.a.id===ui.siteBuilder);
 const bots=list.map(({a:p,q:b})=>button(face(p.icon)+'<span>'+name(p)+'<small>'+ph.skill+' '+b.skill+'/4 · '+p.score+'/10</small></span>'+
   '<b>'+money(b.cost)+'</b>','aiBuilder',p.id,'site-bot'+(p===a?' ai-on':''))).join('');
 const task=caption[d.index];
 const left=header(d)+title('Кого отправим?')+'<div class="site-roster">'+bots+'</div>';
 const charge=button('Заплатить '+money(q.cost),'aiSiteCash',q.id,'site-pay','',!q.affordable);
 const credit=button('Отработать '+clock(q.extraEta),'aiSitePartner',q.id,'site-credit');
 const cost=!q.affordable?'До оплаты не хватает '+money(q.cost-s.cash)+' · ':'';
 const full=d.debt?' Всего ≈ '+clock(q.eta)+'.':'';
 const right=title((d.index+1)+'. '+ph.name)+note(task[0])+
   '<div class="site-answer">'+name(a)+'<span>'+task[q.quality+1]+'</span></div>'+
   pair('Простой · '+time(q.seconds),rate(q.before)+' → '+rate(q.income))+
   actions(charge,credit)+note(cost+'Партнёр платит сейчас. После переезда временно получит 25% мощности.'+full,'site-cost');
 return split(left,right);
}
function status(s,d,z){
 const last=d.history.at(-1),ph=d.phase;
 const brief=d.running?title(ph.name)+note('На стройке · '+name(last)+' '+version(last))+
    meter(1-d.left/ph.seconds)+pair('Осталось',time(d.left)):title('Пора переезжать!');
 if(d.running&&!z.company.tf)return split(header(d)+brief,title('Стройка на паузе')+note('Включи технику, чтобы ИИ продолжил работу.')+connect(s));
 const right=d.done?title('Свой комплекс в пустыне')+note('На новом месте подключи технику. Партнёр будет покупать свободную мощность.'):
   title(last.partner?'Взнос покрыл партнёр':'Оплачено · '+money(last.cost))+
   note(caption[d.index][last.quality+1])+note('После работы ИИ сам вернётся к ответам.');
 const reason=d.done&&R.reason(s,'move');
 return split(header(d)+brief,right+(d.debt?note(Number.isFinite(d.eta)?'Отработка после переезда · ≈ '+time(d.eta):'Отработка начнётся после подключения техники.'):'')+
   (reason?note(esc(reason))+primary('Мои ИИ','aiTab',1):d.done?primary('Переехать в пустыню','move'):primary('Смотреть стройку','movePanel')));
}
function desert(s,z,d){
 const debt=d.debt>0;
 const left=title('Пустыня')+
  (debt?pair('Отработка · 25%',Number.isFinite(d.eta)?time(d.eta):'Пауза')+meter(1-d.debt/d.history.reduce((n,a)=>n+(a.partner?a.work:0),0))+
    note('После отработки партнёр начнёт покупать свободную мощность.'):
    pair('Аренда',rate(d.rentIncome))+note(fmt(d.rentTF)+' TF · '+rate(d.rentRate)+' за 1 TF'))+
   (!debt&&d.subscriptionIncome?pair('Подписки',rate(d.subscriptionIncome)):'')+
   pair('Аренда и подписки',money(d.earned))+meter(d.earned/d.goal)+
   note(d.unlocked?'Открыта гидростойка 6400!':'После отработки · '+money(d.goal)+' для гидростойки 6400');
 const purchased=id=>s.orders.some(o=>o.id===id||o.id===id+'x4')||s.rigs.some(r=>r.parts.gpu==='gpu'+id.slice(4));
 const next=d.unlocked&&(d.rig!=='rack1600'||s.cash>=R.parts.rack6400.price||purchased('rack6400'));
 const id=next?'rack6400':'rack3200',kit=R.parts[id];
 let right;
 if(!z.tf)right=title('Запусти комплекс')+note('Подключи парк, чтобы ИИ снова отвечали.')+
   connect(s);
 else if(d.rig===id){
   const rest=Math.max(0,d.goal-d.earned);
   const income=d.rentIncome+(d.subscriptionIncome||0);
   right=title(d.unlocked?'Пустыня зарабатывает!':'Мощность на продажу')+
     note(d.unlocked?'Партнёр покупает до '+fmt(d.rentLimit)+' TF. Проверь эту стойку на фестивале.':'Ещё '+money(rest)+' от аренды или подписок'+(income?' · ≈ '+time(rest/income):''))+
     (d.unlocked?primary('На фестиваль','aiContest'):primary('Подписки','aiSubscriptions'));
 }else{
   const q=R.siteUpgrade(s,id,z);
   const reserved=s.orders.some(o=>o.id===id||o.id===id+'x4');
   const target=s.rigs.findIndex(r=>r.parts.gpu==='gpu'+id.slice(4)&&!r.on);
   const link=reserved?primary('К доставке','delivery'):target>=0?
      R.reason(s,'connect')?primary('Подключить стойку','select',target):connect(s):
      primary('В магазин · '+money(kit.price),'clientKit',id);
   const base=debt?R.stats({...s,company:{...s.company,site:{...s.company.site,debt:0}}}):z;
   const lack=Math.max(0,kit.price-s.cash),delay=debt?Math.min(d.eta,lack/z.income):0;
   const wait=delay+Math.max(0,lack-delay*z.income)/base.income;
   const hint=reserved||target>=0?note('Подключи стойку, чтобы поднять тариф.'):
     lack?note('Ещё '+money(lack)+(Number.isFinite(wait)?' · ≈ '+time(wait)+' при этом доходе':'')):
     note('После доставки подключи стойку, чтобы поднять тариф.');
   const paid=base.company.streams.some(k=>k.subscription);
   right=title(kit.name)+
     (q.ok?(debt?pair('Отработка',time(d.eta)+' → '+time(q.eta)):'')+
        (paid?pair(debt?'Потом весь доход':'Вся компания',rate(base.income)+' → '+rate(q.companyIncome)):
         pair(debt?'Потом аренда':'Аренда',rate(base.company.site.rentIncome)+' → '+rate(q.rentIncome))):note(esc(q.reason)))+
     hint+link;
 }
 return split(left,right+(ProjectUI.available(s)?button('Большие проекты','aiProjects'):''));
}
function render(s,ui,z){
 const d=R.site(s,z);
 const cls=d.desert?'desert':d.done?'ready':d.running?'running':'plan';
 return '<div class="site-board site-'+cls+'">'+(d.desert?desert(s,z,d):d.done||d.running?status(s,d,z):plan(s,ui,z,d))+'</div>';
}
window.SiteUI={available,priority,agenda,goal,map,handles,action,render};
})();

