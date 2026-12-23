// The exchange has two services. A shift borrows a live bot, never its product line.
(() => {
'use strict';
const R=Rules,T=Tycoon,{money,time,fmt}=SiliconGuide;
const {button,primary,actions,esc,face,version,split}=TycoonUI;
const clients=[
 {name:'Зоя',business:'Свадьбы',color:'#ffbb9d',ink:'#542742',scenes:[
  ['План рассадки','За столиком шесть мест. Гостей пять, плюс тётя Лида. Её шляпа считается?', 'Все сели. Шляпе достался вид на сцену.', 'Шляпу посадили. Про жениха забыли.'],
  ['Меню без сюрпризов','Жениху нельзя орехи. В креме миндаль. Успеем заменить торт?', 'Торт без орехов! У тёти Лиды уже вторая порция.', 'Миндаль убрали из названия. Из крема забыли.'],
  ['Ливень через минуту','Всем срочно в шатёр! Разошли гостям схему, пока не поплыл торт.', 'Все сухие. Букет поймал курьер с тортом!', 'Схема пришла поздно. Первый танец теперь синхронное плавание.']
 ]},
 {name:'Макс',business:'Зоогостиница',color:'#a3e9b2',ink:'#173e39',scenes:[
  ['Кто такой Пончик?','У нас два Пончика. Мопс на диете, корги ждёт ужин. Сверишь карточки?', 'Миски на месте. Мопс подал апелляцию.', 'Пончики поменялись мисками. Мопс молчит.'],
  ['Побег века','Мопс прорыл ход к кухне. Срочно оповести дежурных!', 'Успели! Из вещдоков изъята одна сосиска.', 'Тревога опоздала. Улик больше нет.'],
  ['Счёт за проживание','Три ночи по $20. Внесли $15. Проверь остаток, пока мопс не съел чек.', 'В кассе ещё $45. Чек спасли и заламинировали.', 'Вместо сдачи выдали сосиску. Бухгалтер в шоке.']
 ]},
 {name:'Рита',business:'Кинокрыша',color:'#bfc5ff',ink:'#282a5e',scenes:[
  ['Перепутали зал','На крыше полный зал, а зрители всё идут в подвал. Срочно смени афишу!', 'Все на крыше! В подвале остался киномеханик.', 'Афиша обновилась к титрам. В подвале просят повтор.'],
  ['Вопрос с подвохом','Фильм идёт 90 минут. Начали в 21:10. Когда выключить свет?', 'В 22:40! Закончим как раз под звёздами.', 'Выключили свет вместе с проектором. На самом интересном!'],
  ['Субтитры к финалу','Герой Боб ищет кота Джаза. Помнишь, кто кого спасает в финале?', 'Боб спас Джаза. Зрители плачут. Кот требует гонорар.', 'Субтитры перепутали героев. Теперь Боб мяукает.']
 ]}
];
// Bespoke, circular customer portraits stay distinct from the square bot faces.
function portrait(i){
 const c=clients[i],skin=['#ffc196','#db8d60','#a96143'][i],hair=['#713340','#3c2729','#292543'][i];
 const styles=[
  '<path d="M15 32C9 13 24 5 36 10Q59 4 53 37Q46 26 32 19L15 32" fill="#813748"/><path d="M16 18Q8 2 32 6L23 19Z" fill="#ca5867"/><g fill="#fff1c3"><circle cx="46" cy="11" r="5"/><circle cx="41" cy="16" r="5"/><circle cx="50" cy="17" r="5"/></g><circle cx="46" cy="15" r="4" fill="#ff9864"/><path d="M41 56c-8-8-14 2 0 8 14-6 8-16 0-8" fill="#fff0dd"/>',
  '<path d="M15 25Q10 13 17 4L28 13H39L49 4Q56 15 51 26" fill="#257568"/><rect x="12" y="19" width="43" height="8" rx="4" fill="#45b489"/><g fill="#e4fff2"><circle cx="34" cy="24" r="2.5"/><circle cx="30" cy="21" r="1"/><circle cx="34" cy="20" r="1"/><circle cx="38" cy="21" r="1"/></g><path d="M17 38Q30 55 50 38Q45 52 33 52Q20 52 17 38" fill="#50312b"/>',
  '<g fill="#333051"><circle cx="16" cy="15" r="11"/><circle cx="45" cy="14" r="12"/><circle cx="29" cy="13" r="11"/></g><path d="M25 5h22v6H25z" fill="#ffe489"/><path d="M20 17h35l-4 10H23z" fill="#fa5471"/><path d="M22 17h14l-2 9H25z" fill="#60cfea"/><path d="M39 17h14l-2 9H38z" fill="#ff8195"/><circle cx="15" cy="40" r="4" fill="#ffc945"/>'
 ];
 return '<svg aria-hidden="true" class="shift-portrait" viewBox="0 0 68 68"><circle cx="34" cy="34" r="33" fill="'+c.color+'"/>'+
  '<rect x="13" y="8" width="42" height="44" rx="18" fill="'+hair+'"/><path d="M9 60Q32 34 59 60Q36 75 9 60" fill="'+c.ink+'"/>'+
  '<rect x="17" y="14" width="34" height="37" rx="16" fill="'+skin+'"/><g fill="#30243a"><ellipse cx="27" cy="32" rx="2.2" ry="3.1"/><ellipse cx="42" cy="32" rx="2.2" ry="3.1"/></g>'+
  '<path d="M30 40q5 5 10-1" fill="none" stroke="#542436" stroke-width="2.6" stroke-linecap="round"/>'+styles[i]+'</svg>';
}

// The returning customer commissions another chapter. skill slots rotate by one.
const returnVisits=[
 [
  ['Репетиция свадьбы','Лида теперь невеста. Она любит пионы, а её тёзка — розы. Что в букет?', 'Пионы узнала! Шляпа тоже в тон.', 'Букет вручили тёзке. А она уже замужем.'],
  ['Где кольца?','Кольца в коробке из-под торта! Срочно тормози курьера.', 'Курьер вернулся. Заодно поймал второй букет.', 'Кольца уже в пути. В свадебное путешествие.'],
  ['Тариф «Молодожёны»','За поездку $45. У Лиды скидка треть. Сколько платить курьеру?', 'Получил $30. В отпуск теперь едет торт.', 'Списали всё. Курьер купил третью шляпу.']
 ],[
  ['Пернатый постоялец','Попугай Кеша выучил лай Пончика. Срочно предупреди ночную смену!', 'Кеша в клетке. Поиски третьего мопса отменили.', 'Открыли вольер. Мопс снова на кухне.'],
  ['Номер с видом','Пять клеток в ряд. Кеша во второй справа. Куда нести завтрак, считая слева?', 'В четвёртую! Кеша впервые сказал «спасибо».', 'Завтрак достался кактусу. Кеша выучил новое слово.'],
  ['Кодовая фраза','Помнишь первое вежливое слово Кеши? Хозяин заберёт его по паролю.', 'Пароль подошёл. Теперь мопс учится говорить.', 'Хозяин лает уже час. Кеша делает вид, что не знаком.']
 ],[
  ['Хоррор на крыше','На «Марс атакует» продали 5 рядов по 8 мест. Масок 36. Сколько не хватает?', 'Ещё четыре! Все марсиане в сборе.', 'Четверо без масок. Назначили их землянами.'],
  ['Гость из космоса','Пароль на вход — название фильма. Подскажи, пока актёр не снял скафандр!', '«Марс атакует»! Даже шлем не пришлось снимать.', 'Назвал другой фильм. Касса отправила его на Луну.'],
  ['Сигнал с Марса','У нас завис летающий диск. Быстро включи запасной проектор!', 'Финал спасён. Диск оказался тарелкой с пиццей.', 'Экран погас. Зал досмотрел Марс в телескоп.']
 ]
];
// Preview the selected bot’s own words, not a generic yes/no prediction.
const replies=[
 [
  ['Пятеро и Лида. Ровно шесть.','Пять плюс одна. Шесть!'],
  ['Заменяю торт. Без орехов.','Переименую в «Кремовый».'],
  ['Всем в шатёр! Схему отправил.','Загружаю карту…']
 ],[
  ['Ужин корги. Мопсу — по диете.','Ужин второму Пончику.'],
  ['Пост на кухню! Лови мопса!','Составляю служебную записку…'],
  ['Три по $20 минус $15. Ещё $45.','Сдача с трёх ночей?']
 ],[
  ['Афиша исправлена. Все наверх!','На крышу!'],
  ['Свет выключить в 22:40.','В 21:100. То есть…'],
  ['Боб несёт Джаза домой.','Джаз уносит Боба в зубах.']
 ],[
  ['Лиде-невесте — пионы!','Пионы в букет.'],
  ['Стоп! Верните коробку!','Курьер был в сети минуту назад…'],
  ['Скидка $15. Остаётся $30.','$45 плюс треть!']
 ],[
  ['Ночной пост, лает попугай!','Лает Кеша!'],
  ['Слева четвёртая клетка.','Завтрак во вторую слева!'],
  ['Пароль «спасибо».','Попробуем «гав»?']
 ],[
  ['Нужны 40 масок. Докупи 4.','Не хватает четырёх!'],
  ['Пароль «Марс атакует».','Пароль «Луна зовёт».'],
  ['Второй проектор в эфире!','Ищу инструкцию…']
 ]
];
const contact=['к Зое','к Максу','к Рите'],coach=['Обучить для Зои','Обучить для Макса','Обучить для Риты'];
const handles=key=>['aiShifts','aiShiftJob','aiShifter','aiShiftMore','aiShift','aiShiftRisk','aiCashShift','aiStopShift','aiShiftConfirm','aiShiftKeep'].includes(key);
const amount=x=>'$'+fmt(Math.max(0,x),2);
const plus=x=>(x>=0?'+':'−')+amount(Math.abs(x));
const badge=p=>'<bdi title="'+esc(p.name)+'">'+esc(p.name)+'</bdi> '+version(p);
const match=(a,p)=>a.score>=p.min&&a.points[p.skill]>=p.points;
function open(ui){
 ui.aiShiftJob=ui.aiShifter=ui.aiShiftRisk=null;
 ui.aiShiftConfirm=ui.aiShiftNew=false;
}
function entry(s,id){
 const d=s.company.shift;
 const label=d?.stage==='running'?'На смене':d?.stage==='choice'?'Забрать '+amount(d.earned):
   d?.stage==='result'&&!id?'Итог смены':'Отправить мой ИИ';
 return button(label,'aiShifts',id||'','ai-nav shift-link');
}
function study(s,p){
 const d=s.company.shift;
 return d?.stage==='choice'&&d.studyLine===p?.line&&p?.line?d:null;
}
function brief(s,p,z){
 const d=study(s,p);
 if(!d)return '';
 const q=R.shifts(s,z).slots[d.index],skill=p.points[q.skill];
 return '<div class="shift-brief">'+clients[d.index].name+' · <b class="'+(skill>=q.points?'ai-good':'ai-warn')+'">'+T.skills[q.skill]+' '+skill+'/'+q.points+
  (skill>=q.points?' ✓':'')+'</b> · Нужно '+q.min+'/10</div>';
}
function back(s,p){
 const d=study(s,p);
 return d?primary('Вернуться '+contact[d.index]+' · '+amount(d.earned)+' ждут','aiShifts',p.id):'';
}
function option(s,ui,d){
 if(d.stage==='choice'||d.stage==='running')return d.index;
 if(Number.isInteger(ui.aiShiftJob))return ui.aiShiftJob;
 const a=d.products.find(a=>a.id===ui.aiShifter);
 if(a)return d.slots.find(q=>q.skill===a.points.indexOf(Math.max(...a.points)))?.index??0;
 return d.stage==='result'?d.index:0;
}
function action(s,ui,key,arg,z){
 if(!ClientJobs.available(s))return;
 if(key==='aiShifts'){
   TycoonUI.open(s,ui,12);ui.aiShifter=arg||null;
   ui.aiShiftNew=!!arg;return;
 }
 if(ui.tab!==12)return;
 const d=R.shifts(s,z),index=option(s,ui,d);
 if(key==='aiShiftJob'){
   if(d.stage==='running'||d.stage==='choice'||!clients[arg])return;
   ui.aiShiftNew=true;ui.aiShiftJob=arg;return;
 }
 if(key==='aiShifter'||key==='aiShiftMore'){
   if(d.stage==='running')return;
   ui.aiShiftJob=index;ui.aiShifter=arg;ui.aiShiftRisk=null;return;
 }
 if(key==='aiShiftConfirm'||key==='aiShiftKeep'){
   ui.aiShiftConfirm=key==='aiShiftConfirm';ui.aiShiftRisk=null;return;
 }
 if(key==='aiStopShift'&&(!ui.aiShiftConfirm||d.stage!=='running'))return;
 if(key==='aiShiftRisk'){
   if(d.stage!=='choice'||ui.aiShiftRisk!==arg)return;
   key='aiShift';
 }else if(key==='aiShift'&&d.stage==='choice'){
   const q=R.shiftPlan(s,index,arg,z);
   if(q.ok&&!q.success){ui.aiShiftRisk=arg;return}
 }
 const err=R.act(s,key,key==='aiShift'?{index,id:arg}:undefined);
 if(!err)open(ui);
 return err;
}
function picker(d,index){
 return '<div class="shift-pick">'+clients.map((c,i)=>button(portrait(i)+
  '<span>'+c.name+'</span>','aiShiftJob',i,'shift-client'+(i===index?' shift-selected':''),c.business)).join('')+'</div>';
}
function reply(a,index,variant,step,good){
 if(!a)return '';
 const text=replies[index+3*variant][step][good?0:1];
 return '<div class="shift-answer">'+face(a.icon)+'<span><bdi>'+esc(a.name)+'</bdi> '+text+'</span></div>';
}
function story(d,index,step,phase,variant,who,q){
 const c=clients[index],scenes=variant?returnVisits[index]:c.scenes,scene=scenes[step],past=d.history.at(-1);
 const done=phase==='result',first=phase==='idle',busy=phase==='running';
 const request=done?(d.cancelled?'Смену закрыли. Недоделанную работу не оплачиваем.':scene[d.success?2:3]):scene[1];
 const message='<div class="shift-owner">'+portrait(index)+'<span><strong>'+c.name+'</strong><small>'+c.business+((first?q.bonus:d.bonus)?' · +25%':'')+
  '</small></span><b>'+ (step+1)+'/3</b></div>'+
  '<div class="shift-quote"><b>'+scene[0]+'</b><span>'+request+'</span></div>';
 if(done)return message+'<div class="shift-reply">'+(past?badge(past)+' · ':'')+(d.cancelled?'Остановлено':d.success?'Работа принята':'Срок сорван')+'</div>';
 const strong=step?q.success:who?.points[q.skill]>=3;
 return (phase==='choice'?'<div class="shift-reply">✓ '+scenes[step-1][2]+'</div>':'')+
  message+reply(who,index,variant,step,strong)+(first?picker(d,index):
  busy?'<div class="shift-term">Можно закрыть окно. Смена продолжится.</div>':
  '<div class="shift-term">'+time(q.seconds)+' · при срыве удержат '+amount(d.risk)+'</div>');
}
function receipt(label,pay){
 return '<div class="shift-payment"><span>'+label+'</span><strong>'+amount(pay)+'</strong></div>';
}
function roster(d,p,who){
 const n=d.products.length,offset=Math.min(3*Math.floor(d.products.indexOf(who)/3),Math.max(0,n-3));
 const next=offset+3<n?offset+3:0;
 const more=n>3?button('›','aiShiftMore',d.products[next].id,'shift-more','Другие ИИ'):'';
 return '<div class="shift-crew">'+d.products.slice(offset,offset+3).map(a=>{
  const stat=a.points[p.skill]+' · '+a.score+'/10';
  return button(face(a.icon)+'<span><bdi>'+esc(a.name)+'</bdi><small>'+stat+'</small></span>',
    'aiShifter',a.id,'shift-agent'+(a.id===who.id?' shift-selected':'')+(match(a,p)?'':' shift-weak'),a.name+' · '+T.skills[p.skill]+' '+stat);
 }).join('')+more+'</div>';
}
function terms(p,first){
 return '<div class="shift-terms"><b>'+esc(T.skills[p.skill])+(p.points?' ≥ '+p.points:'')+'</b>'+
  '<span>'+(first?'Выше навык — больше платят':'Оценка от '+p.min+'/10')+'</span></div>';
}
function prepare(s,ui,d,index,first,who,p){
 if(!who)return first?primary('Создать ИИ','aiNew'):receipt('Забрать сейчас',d.earned)+primary('Забрать оплату','aiCashShift');
 if(!first&&ui.aiShiftRisk===who.id)return receipt('После удержания',d.earned-d.risk)+
  '<strong>'+badge(who)+' · '+esc(p.reason)+'</strong><span>При срыве потеряешь '+amount(d.risk)+' из '+amount(d.earned)+'.</span>'+
  actions(primary('Сменить ИИ','aiShiftKeep'),button('Всё равно отправить','aiShiftRisk',who.id,'danger'));
 const pay=first?receipt('За задание'+(p.ok?' · '+time(p.seconds):''),p.reward):
  !p.ok?receipt('Забрать сейчас',d.earned):p.success?receipt('После задания',d.earned+p.reward):receipt('Останется',d.earned-p.risk);
 const net=p.ok?'<div class="shift-net"><span>'+(p.loss>=0?'Простой −':'Экономия +')+amount(Math.abs(p.loss))+'</span><b>'+(p.net<0?'Компании':'Выгода')+' ≈'+plus(p.net)+'</b></div>':'';
 const loss=p.subscribersLost>0?'<div class="shift-warn shift-loss"><span>Через 20 с · −'+fmt(p.subscribersLost)+' подписч.</span> <b>Итог '+plus(p.net20)+'</b></div>':'';
 const weak=!first&&!match(who,p);
 const why=!p.ok||!p.success?'<div class="shift-warn">'+esc(p.reason)+(weak?' '+button(coach[index],'aiShiftStudy',who.id,'ai-link shift-coach'):'')+'</div>':'';
 const base=pay+terms(p,first)+roster(d,p,who)+net+loss+why;
 const go=first?'Отправить '+esc(who.name):p.success?'Отправить · +'+amount(p.reward):'Срыв · −'+amount(p.risk);
 const dispatch=button(go,'aiShift',who.id,first?'prime shift-send':'shift-send','',!p.ok);
 if(first)return base+(loss?'':'<small class="shift-policy">Клиенты ИИ подождут до конца смены.</small>')+dispatch;
 return base+actions(primary('Забрать '+amount(d.earned),'aiCashShift'),dispatch);
}
function running(d,ui,p){
 if(ui.aiShiftConfirm)return receipt('При остановке',d.earned-d.risk)+
  '<div>Текущий этап не оплатят.'+(d.risk?' Удержат '+amount(d.risk)+' за срыв срока.':'')+'</div>'+
  actions(primary('Продолжить','aiShiftKeep'),button('Остановить','aiStopShift'));
 return '<div class="shift-working">'+(p?face(p.icon):'')+'<b>'+(p?badge(p):esc(d.name))+'</b></div>'+
  '<div class="shift-countdown"><b>'+(d.blocked?'Пауза':'До сдачи')+'</b><strong>'+(d.blocked?'—':time(d.eta))+'</strong></div>'+
  '<div class="shift-progress"><i style="width:'+Math.min(100,100*(1-d.left/d.seconds))+'%"></i></div>'+
  (d.success?receipt('При успехе',d.earned+d.reward):receipt('При срыве',d.earned-d.risk))+
  (d.blocked||d.reason?'<div class="shift-warn">'+esc(d.blocked||d.reason)+'</div>':'<span class="shift-policy">Клиенты ждут. ИИ вернётся после задания.</span>')+
  actions(primary('Мои ИИ','aiTab',1),button('Остановить','aiShiftConfirm','','ai-link'));
}
function result(d){
 const job=d.history.at(-1),a=d.products.find(p=>p.line===job.line);
 const fail=!d.success&&!d.cancelled,full=d.success&&job.step===2;
 const reason=fail?(job.reason||d.reason||'Не успели к сроку'):'';
 const mark=d.record?'Личный рекорд':d.cancelled?'Смена остановлена':'Лучший счёт';
 return receipt('Уже в кассе',d.amount)+
  (!d.success?'<div class="shift-warn">'+esc(reason||mark)+' · удержано '+amount(job.risk)+'</div>':'')+
  '<b>'+mark+' · '+amount(d.best[d.index])+'</b>'+
  (fail&&a?button('Обновить '+esc(a.name),'aiUpdate',a.id):'')+
  '<div class="shift-terms">'+(full?'Новая история · теперь всегда +25%':'Следующая смена')+'</div>'+picker(d,d.index);
}
function render(s,ui,z){
 const d=R.shifts(s,z),index=option(s,ui,d),slot=d.slots[index];
 const phase=d.stage==='result'&&ui.aiShiftNew?'idle':d.stage;
 const step=phase==='idle'?0:phase==='result'?d.history.at(-1)?.step||0:d.step;
 const variant=phase==='idle'?slot.variant:d.variant;
 const who=phase==='running'?d.products.find(a=>a.id===d.id):
  d.products.find(a=>a.id===ui.aiShifter)||d.products.find(a=>a.line===d.studyLine)||
  (phase==='choice'&&d.products.find(a=>a.id===d.history.at(-1)?.id))||d.products.find(a=>a.points[slot.skill]>=3)||d.products[0];
 const q=phase==='running'?d:who&&phase!=='result'?R.shiftPlan(s,index,who.id,z):slot;
 const right=phase==='result'?result(d):phase==='running'?running(d,ui,who):prepare(s,ui,d,index,!step,who,q);
 return '<div class="shift-board" data-stage="'+phase+'" data-variant="'+variant+'" style="--ink-client:'+clients[index].ink+';--light-client:'+clients[index].color+'">'+
  split(story(d,index,step,phase,variant,who,q),right)+'</div>';
}
window.ShiftUI={handles,action,render,open,entry,study,brief,back};
})();
