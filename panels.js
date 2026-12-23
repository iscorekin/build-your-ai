(() => {
'use strict';
const R=Rules,W=Workshop,{time,fmt,money,rigName,recommend}=SiliconGuide;
const button=(text,action,arg='',cls='')=>'<button class="'+cls+'" data-do="'+action+'" data-arg="'+arg+'">'+text+'</button>';
const row=(title,sub,controls='',cls='')=>'<div class="row '+cls+'"><div><b>'+title+'</b><small>'+sub+'</small></div>'+controls+'</div>';
const bar=(value,cls='')=>'<div class="bar '+cls+'"><i style="width:'+Math.min(100,Math.max(0,value*100))+'%"></i></div>';
const hint=text=>'<p>'+text+'</p>';
const names={editor:'Параметры модели',quote:'Новый заказ',pause:'Пауза',shop:'Магазин',rig:'Оборудование',terminal:'Терминал',result:'Модель выпущена',exam:'Экзамен модели',away:'С возвращением!',help:'Как играть',removeRig:'Продажа',resetGame:'Новая игра',thanks:'Об игре'};
const tabs={terminal:['Обучение','Модели','Почта','Аренда','Карьера']};
const C=R.career;
const esc=value=>value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const title=(s,i)=>esc(C.profile(s,i).name);
function allocation(s,z){
 const shares=[['Запросы',z.serving],['Обучение',z.trainingTF],['Заказы',z.contractTF],['Аренда',z.rented],['Свободно',z.spare]].map(([name,v],i)=>({name,v,i})).filter(o=>o.v>0);
 return '<div class="load"><div>'+shares.map(o=>'<i class="wire'+o.i+'" style="width:'+o.v/z.tf*100+'%"></i>').join('')+'</div>'+
   shares.map(o=>'<span><i class="wire'+o.i+'"></i>'+o.name+' '+fmt(o.v,2)+' TF</span>').join('')+'</div>';
}
const questions=[
 ['Продолжи ряд: 1, 2, 3…','4','9'],['Противоположность ночи?','День','Зима'],['Цвет травы?','Зелёный','Серый'],['Сколько сторон у квадрата?','4','6'],['Что после среды?','Четверг','Март'],
 ['Что сказать при встрече?','Привет!','До завтра!'],['Чем измеряют время?','Часами','Линейкой'],['Назови спутник Земли','Луна','Юпитер'],['Кто пишет музыку?','Композитор','Курьер'],['Переведи «кот»','Cat','Hat'],
 ['Корень из 81?','9','8'],['Сколько минут в сутках?','1440','2400'],['Самый большой океан?','Тихий','Индийский'],['Сумма углов треугольника?','180°','90°'],['Формула воды?','H₂O','O₂'],
 ['Сколько бит в байте?','8','10'],['Что вернёт 17 % 5?','2','3'],['Двоичное число 101?','5','3'],['Первое простое число?','2','1'],['Число π до сотых?','3,14','3,04'],
 ['Следующее число: 3, 5, 8, 13…','21','15'],['Площадь круга?','πr²','2πr'],['Сколько пар у 8 команд?','28','56'],['Среднее 4, 8 и 12?','8','7'],['Сколько граней у куба?','6','8']
];
const exams=[
 [['Как называется список книг?','Каталог','Слог'],['Прочти римское VII','7','5'],['Чем сканируют текст?','Сканером','Динамиком'],['Восстанови слово «кн_га»','И','Ю'],['Как назвать копию файла?','Дубликат','Запрос']],
 [['Сколько минут в ¼ часа?','15','25'],['Где ждут автобус?','На остановке','В тоннеле'],['Что показывает навигатор?','Маршрут','Температуру'],['Два рейса по 40 мест','80','60'],['Что после 12:59?','13:00','12:60']],
 [['Что даёт годовые кольца?','Дерево','Папоротник'],['Отпечаток лапы','След','Лист'],['Что растёт на сосне?','Шишки','Жёлуди'],['Какой снимок нужен для карты?','Сверху','В профиль'],['Три ряда по шесть сосен','18','12']],
 [['Коралл относится к…','Животным','Камням'],['Прибор для поиска глубины','Эхолот','Телескоп'],['У осьминога рук…','8','10'],['Сигнал туда и обратно 60 м. Глубина?','30 м','120 м'],['Чем дышит рыба?','Жабрами','Плавниками']],
 [['При какой температуре тает лёд?','0 °C','20 °C'],['Куда плывёт льдина при дрейфе?','По течению','На берег'],['Чем измерить холод?','Термометром','Таймером'],['Где живут белые медведи?','В Арктике','В Антарктиде'],['4 мили в час за 3 часа','12 миль','7 миль']],
 [['Ближайшая к Земле звезда','Солнце','Сириус'],['Путь спутника вокруг Земли','Орбита','Горизонт'],['Чем наблюдают звёзды?','Телескопом','Сонаром'],['Что больше, планета или её материк?','Планета','Материк'],['Сколько градусов в полном обороте?','360°','180°']]
];
function question(n,i){
 return n<10?questions[(n*5+i)%questions.length]:exams[Math.floor((n-10)/3)][(i+n)%5];
}
function exam(s,ui){
 const hits='CBAS'.indexOf(R.grade(s))+2;
 let html='<div class="screen"><h3>'+title(s,s.gen+1)+' · '+ui.answers+' / 5</h3>';
 for(let i=0;i<5;i++){
   const [q,ok,bad]=question(s.gen+1,i),done=i<ui.answers;
   html+='<div class="question">'+(i+1)+'. '+q+' <b class="'+(i<hits?'':'bad')+'">'+(done?(i<hits?'✓ '+ok:'✕ '+bad):'…')+'</b></div>';
 }
 return html+'</div>'+ (ui.answers===5?button('Выпустить ИИ · '+R.grade(s),'ship','','prime wide'):hint('Модель отвечает сама…'));
}
function training(s,z,ui){
 const n=s.gen+1,m=R.models[n],active=R.models[s.gen],ready=s.progress>=1;
 if(ui.tab===1)return library(s);
 if(ui.tab===2)return mail(s,z,ui);
 if(ui.tab===3)return rental(s,z);
 if(ui.tab===4)return roadmap(s,z);
 const current=active?row('G'+s.gen+' · '+title(s,s.gen),'Оценка '+s.grades[s.gen]+' ×'+R.factors[s.grades[s.gen]]+' · '+fmt(z.serving)+' из '+fmt(active.cap)+' TF','<b class="profit">+'+money(z.servingIncome)+'/с</b>'):'';
 if(!m)return '<div class="screen"><h3>Все '+R.models.length+' поколений готовы!</h3>Испытания моделей · '+s.stars.length+' / '+R.models.length+'</div>'+current+
   button('К испытаниям','tab',1,'prime wide')+button('Посмотреть дата-центр','hall','','wide');
 const predict=s.training||ready?z:R.stats({...s,training:true});
 const p=C.profile(s,n),project=C.projects.find(v=>n>=v.start&&n<v.start+3);
 const caption=s.fault?'Устрани сбой':ready?'Обучение завершено':!z.tf?'Нет мощности':(s.training?'Осталось ':'До экзамена ')+time(predict.eta);
 const q=question(n,Math.floor(s.progress*14)%5);
 const feed=s.training&&!s.fault?'<div class="feed">'+(project?C.trials[n][1]:'&gt; '+q[0]+' <b>'+q[1]+'</b>')+'</div>':'';
 const top='<div class="screen"><h3>G'+n+' · '+title(s,n)+'<b>'+Math.floor(s.progress*100)+'%</b></h3>'+bar(s.progress)+caption+' · '+fmt(predict.trainingTF,2)+' TF'+feed+'</div>';
 const start=ready?button('Провести экзамен','exam','','prime wide'):s.fault?button('Устранить сбой','repair','','danger wide'):
   s.room<m.room?button('Открыть · '+R.rooms[m.room].name,'movePanel','','prime wide'):
   !z.tf?button('К оборудованию','desk','','wide'):button(s.training?'Приостановить':s.progress?'Продолжить обучение':'Начать обучение','train','','wide '+(s.training?'':'prime'));
 const reward=!R.reason(s,'boost')&&SiliconPlatform.canReward()?button('×2 на 2 мин за рекламу','reward','','wide reward'):'';
 const boosts=[s.boostLeft?'×2 за рекламу · '+time(s.boostLeft):'',s.dataLeft?'×1,5 за заказы · '+time(s.dataLeft):''].filter(Boolean);
 const item=recommend(s);
 const pilot=project&&s.training&&s.pilots<3&&!s.deals.some(d=>d.tier===4)?
   (C.pilotReady(s)?button('Задание · +8% к G'+n,'mail','','wide prime'):
     hint('Следующее задание при '+Math.ceil(s.pilots*100/3)+'%')):'';
 return '<div class="studio"><div>'+top+start+reward+'</div><div>'+
   row(C.fields[p.field]+' · '+C.modes[p.mode].name,'Профиль для заказов',button('Имя и настройки','edit',n))+
   (boosts.length?hint(boosts.join('<br>')):'')+
   (project?row(project.name,project.goal,button('Проект','tab',4)):hint('После выпуска до '+money(m.rate*1.2)+'/с за TF. '+(s.gen<0?'Откроются заказы в почте.':'Заказы дают данные для ускорения обучения.')))+
   pilot+'</div></div>'+current+(s.gen>=0?allocation(s,z):'')+
   (s.training&&item&&!s.orders.length?row(R.parts[item].name,'Можно улучшить ПК во время обучения',button('В магазин','shop')):'')+
   (s.gen>=9?button('К залу','hall','','wide'):'');
}
function library(s){
 const released=s.grades.map((grade,i)=>{
   const p=C.profile(s,i);
   const badge=s.stars.includes(i)?'<b class="profit">★ Пройдено</b>':button('Испытание','trial',i);
   return row('G'+i+' · '+title(s,i)+' <em>'+grade+'</em>',C.fields[p.field]+' · '+C.modes[p.mode].name+' · выполнено '+p.wins,button('Настроить','edit',i)+badge);
 }).reverse();
 return '<div class="screen"><h3>Мои модели <b>'+released.length+' / '+R.models.length+'</b></h3>За каждое первое испытание +1% к доходу от пользователей. Сейчас +'+s.stars.length+'%.</div>'+
   (released.join('')||button('Обучить первый ИИ','tab',0,'wide prime'))+
   R.models.slice(s.gen+1).map((m,k)=>row('G'+(s.gen+1+k)+' · '+m.name,money(m.rate)+'/с за TF · спрос '+fmt(m.cap)+' TF',
     k?'<small>'+R.rooms[m.room].name+'</small>':button('Обучение','tab',0),'future')).join('');
}
function editor(s,ui){
 const p=ui.draft,n=p.gen,skill=C.trials[n][0],preset=C.modes[p.mode];
 const pick=(values,key)=>'<div class="switches">'+values.map((v,i)=>button(v,key,i,p[key]===i?'active':'')).join('')+'</div>';
 const grade=s.grades[n],accuracy=C.quality({...s,profiles:{[n]:p}},n);
 return '<div class="editor-grid"><div><label>Имя модели G'+n+'<input id="modelName" value="'+esc(p.name)+'" placeholder="'+esc(R.models[n].name)+'" maxlength="24" autocomplete="off" spellcheck="false"></label>'+
   '<h4>Специализация</h4>'+pick(C.fields,'field')+'<h4>Режим ответа</h4>'+pick(C.modes.map(m=>m.name),'mode')+'</div>'+
   '<div><div class="screen"><h3>На заказах</h3>Скорость ×'+fmt(preset.speed)+'<br>Точность '+accuracy+(grade?'':' при оценке S')+'<div class="feed">Талант · '+C.fields[skill]+'<br>+15% к скорости и +3 к точности</div></div>'+
   button('Сохранить','saveModel','','wide prime')+'</div></div>'+
   hint('На чужих задачах скорость ниже на 45%, точность падает на 32. Каждая из первых пяти работ даёт +1 к точности. Перенастройка бесплатна, пока модель свободна.');
}
const risk=(d)=>d.fine?'Штраф до '+money(d.fine)+' и −5 репутации':'Без штрафа и потери репутации';
function quote(s,z,ui){
 const {tier,gen,model}=ui.quote,b=C.offer(s,tier,z.tf,gen),q=C.forecast(s,b,model,z.tf),p=C.profile(s,model);
 const problem=R.reason(s,'contract',ui.quote);
 const choice=tier===3||s.gen===0?'':button('‹','prevModel')+button('›','nextModel');
 const result=q.warning||'Успеет при этой нагрузке';
 const suggestion=q.warning&&[1,2,0].map(mode=>{
   const profile={...p,field:b.field,mode};
   const preview=C.forecast({...s,profiles:{[model]:profile}},b,model,z.tf);
   return preview.warning?'':C.fields[b.field]+' · '+C.modes[mode].name+' за '+time(preview.eta);
 }).find(Boolean);
 const help=!q.warning?'':suggestion?'Подойдёт режим «'+suggestion+'». ':
   q.load<b.volume?'Для полной скорости нужно '+fmt(b.volume*4,2)+' TF. ':'Попробуй другую модель с подходящим талантом. ';
 return '<div class="studio"><div><div class="screen"><h3>'+b.task+'</h3>'+C.fields[b.field]+' · срок '+b.limit+' с · точность от '+b.min+
   '<div class="feed">Оплата <b>'+money(b.price)+'</b>'+(s.daily.includes(b.field)?'':' +25% за первую сдачу')+'<br>'+risk(b)+'</div></div>'+
   '<div class="model-picker">'+choice+'<b>G'+model+' · '+title(s,model)+'</b></div>'+
   '<div class="muted">'+C.fields[p.field]+' · '+C.modes[p.mode].name+' · '+fmt(q.load,2)+' TF</div></div>'+
   '<div><div class="forecast '+(q.warning?'unsafe':'')+'"><b>'+result+'</b><br>Нужно '+time(q.eta)+' · точность '+q.accuracy+'</div>'+
   button(problem|| (q.warning?'Принять с риском':'Взять заказ'),'contract','',problem?'wide dim':q.warning?'wide danger':'wide prime')+
   button('Настроить G'+model,'edit',model,'wide')+'</div></div>'+
   hint(help+'Заказ займёт до 25% мощности. При отключении машин срок продолжит идти. Вне игры работа и срок остановятся.');
}
function mail(s,z,ui){
 if(s.gen<0)return hint('Первое письмо придёт после выпуска G0.')+button('К обучению','tab',0,'prime wide');
 const legacy=s.jobs.map((job,i)=>{
   const j=R.jobs[job.id];
   return row(j.name,job.left?(job.active?time(job.left):'Ждёт мощности')+' · '+fmt(j.tf)+' TF'+bar(1-job.left/j.seconds):'Готово',job.left?button('Забрать '+money(Math.floor((1-job.left/j.seconds)*j.price)),'cancel',i):button('Получить '+money(j.price),'claim',i,'prime'),'lit');
 }).join('');
 const current=s.deals.map((d,i)=>{
   const q=z.work[i],who='G'+d.model+' · '+title(s,d.model);
   if(d.failed)return row(d.task,who+' · '+(d.abandoned?'Отказ от заказа':d.left?'Срок истёк':'Низкая точность')+(d.tier?' · −'+money(d.loss)+' · −5 репутации':' · без штрафа'),button('Понятно','settle',i),'failed');
   if(!d.left)return row(d.task,who+' · Готово! +'+d.xp+' репутации',button('Получить '+money(C.payout(s,d)),'settle',i,'prime'),'lit');
   const cancel=ui.cancel===i;
   return row(d.task,who+' · '+(q.warning||'Нужно '+time(q.eta))+' · срок '+time(d.due)+bar(1-d.left/d.seconds,q.warning?'red':'')+
     (cancel?risk(d):''),cancel?button('Оставить','keep')+button('Отказаться','abandon',i,'danger'):button('Отменить','cancelDeal',i),'lit');
 }).join('');
 const available=(C.pilotReady(s)?[4,0,1,2]:[0,1,2]).filter(i=>!s.deals.some(d=>d.tier===i)).map(i=>{
   const b=C.offer(s,i,z.tf);
   const locked=s.reputation<b.rep;
   return row(b.task,(i===4?'До выпуска G'+(s.gen+1)+' · +8% обучения':b.name)+' · '+C.fields[b.field]+' · '+b.limit+' с · '+money(C.payout(s,b)),locked?'<small>Репутация от '+b.rep+'</small>':button('Выбрать ИИ','quote',i),i===4?'lit':'');
 }).join('');
 const next=s.gen;
 return '<div class="screen"><h3>Репутация '+s.reputation+' / 100<b>В работе '+(s.deals.length+s.jobs.length)+' / 2</b></h3>'+
   'Сегодня · '+C.fields.map((field,i)=>s.daily.includes(i)?'<b>✓ '+field+'</b>':field).join('　')+'</div>'+
   current+legacy+(s.deals.length+s.jobs.length<2?available+
   (s.stars.includes(next)||s.deals.some(d=>d.gen===next&&d.tier===3)?'':row(C.trials[next][1],'Личное испытание G'+next+' · +1% к доходу от пользователей',button('Проверить','trial',next))):'')+
   hint('Первая работа дня в каждом профиле приносит ещё 25%. Собери все три до 00:00 UTC и получи 3 минуты обучения ×1,5. Практика без штрафов всегда открыта.')+
   hint('Заказы дают от 20 до 75 секунд обучения ×1,5. В запасе '+time(s.dataLeft)+' из 15 мин. Срывы · '+s.failed+'.');
}
function offline(s){
 if(s.legacy)return hint('За первые 8 часов начисляется 5% дохода от пользователей и 12% аренды. Сроки заказов на паузе.');
 return hint('За первые 8 часов вне игры ты получаешь 5% выручки от пользователей и больших клиентов. Сроки заказов и цели клиентов на паузе.')+
   hint('Подписки, стройка, отработка и аренда в пустыне идут только в игре.');
}
function rental(s,z){
 if(s.gen<0)return hint('Аренда откроется после первого выпуска.')+button('К обучению','tab',0,'wide prime');
 return '<div class="screen"><h3>Сдаётся '+fmt(z.rented,2)+' TF<b>+'+money(z.rentIncome)+'/с</b></h3>'+allocation(s,z)+'</div>'+
   '<h4>Доля после заказов</h4><div class="switches">'+['Выкл.','Излишек','25%','50%'].map((v,i)=>button(v,'rent',i,s.rent===i?'active':'')).join('')+'</div>'+
   row('Общий доход', 'Офлайн +'+money(R.stats(s,true).income)+'/с','<b class="profit">+'+money(z.income)+'/с</b>')+
   hint('Аренда приносит '+money(C.rentRate(s))+'/с за TF. Можно сдавать только остаток после обслуживания пользователей или выделить долю заранее. Тогда на обучение останется меньше мощности.')+
   hint('Пока тебя нет, начисляется 12% аренды и 5% дохода от пользователей за первые 8 часов.');
}
function roadmap(s,z){
 const n=s.gen+1,m=R.models[n],room=R.rooms[s.room+1],phase=s.room===3&&R.phases[s.build];
 const target=phase||room;
 const next=room?row('Переезд · '+room.name,(phase?'Этап '+(s.build+1)+' / 7 · '+phase.name+' · ':'')+'от G'+room.gen+' · '+
   (s.buildLeft?time(s.buildLeft):s.room===3&&!phase?'Зал готов':'осталось '+money(Math.max(0,target.price-s.cash))),button('На карту','movePanel')):'';
 const upgrades=C.modules.map((_,i)=>{
   const u=C.moduleInfo(s,i),problem=R.reason(s,'lab',i);
   return row(u.name+' · '+u.level+' / 6',u.effect,problem&&problem!=='Не хватает денег'?'<small>'+problem+'</small>':button('Улучшить · '+money(u.price),'lab',i,problem?'dim':''));
 }).join('');
 const stages=C.projects.map((v,i)=>{
   const count=Math.max(0,Math.min(3,n-v.start)),active=n>=v.start&&count<3;
   return row(v.name,v.goal+' · G'+v.start+'–'+(v.start+2),'<span class="steps">'+v.names.map((_,k)=>'<i class="'+(k<count?'lit':'')+'">'+(k<count?'✓':k+1)+'</i>').join('')+'</span>',active?'lit':'');
 }).join('');
 return '<div class="screen"><h3>Выпущено '+n+' / '+R.models.length+'<b>★ '+s.stars.length+' / '+R.models.length+'</b></h3>'+bar(n/R.models.length)+
   (m?'Дальше · G'+n+' '+title(s,n):'Все проекты запущены!')+'</div>'+
   next+row('Испытания моделей','Постоянный бонус к доходу от пользователей +'+s.stars.length+'%',button('К моделям','tab',1))+
   (s.gen>=9?'<h4>Лаборатория</h4>'+upgrades+row('Узлы подготовки · '+Math.min(z.nodes,4)+' / 4','Каждый включённый ПК с К4, 64 ГБ и картой 110 TF или лучше без перегрева даёт +5% к исследованиям.',button('Сборка','addRig')):'')+
   '<h4>Проекты в пустыне</h4>'+stages+hint('С G10 обучение идёт в фоне на четверти скорости. Закрывай заказы для ускорения и улучшай лабораторию.');
}
function computer(s,z,ui){
 const next=ui.next;
 const app=(name,label,art=name)=>button(icon(art)+'<span>'+label+'</span>',name,'',next===name?'lead':'');
 return '<header><h2 id="title">Рабочий стол</h2><small>'+money(s.cash)+'</small>'+button(icon('close'),'close','','close')+'</header>'+
 '<article><div class="apps">'+app('company','AI Tycoon','chip')+app('terminal','Терминал')+app('shop','Магазин')+app('mail','Почта','delivery')+app('desk','Мастерская','rig')+app('hall',R.rooms[s.room].name,'hall')+
 '</div><div class="os-info">'+(s.gen<0?'Модели пока не выпущены':title(s,s.gen)+' · +'+money(z.income)+'/с')+
 (s.training?bar(s.progress):'')+'</div></article>';
}
function rig(s,ui){
 return s.rigs.map((r,i)=>row(rigName(r,i),(r.on&&!s.tripped[r.line]&&r.wires.every(Boolean)?'Работает':'Отключён')+' · '+fmt(R.spec(r).tf)+' TF · Линия '+(r.line+1),button('К машине','select',i),s.selected===i?'lit':'')).join('');
}
function render(s,ui,z){
 let key=ui.panel,t=tabs[key],heading=names[key],text='';
 if(key==='company')return TycoonUI.render(s,ui,z);
 if(key==='computer')return computer(s,z,ui);
 if(key==='pause')text=button('Продолжить','close','','wide prime')+button(s.sound?'Звук включён':'Звук выключен','sound','','wide')+button('Управление','help','','wide')+button('Об игре','thanks','','wide')+button('Начать заново','resetGame','','wide quiet');
 if(key==='resetGame')text=hint('Весь прогресс этой партии будет удалён. Начать заново?')+button('Сохранить партию','close','','wide prime')+button('Удалить и начать','erase','','wide danger');
 if(key==='help')text=hint('Перетащи видеокарту в ПК и включи питание. Выбери стиль ответа и нажми «Обучить». Проверь результат и выпусти ИИ. В «Моих ИИ» видно, сколько приносит каждый сервис.')+
   hint('После выпуска сравни спрос и число ответов. Если очередь растёт, добавь скорости в обновлении или купи видеокарту. Пока идёт разработка, дели мощность с работающими сервисами.')+
   hint('После двух своих выпусков можно брать заказы. Клиенты платят один раз и забирают ИИ себе.')+
   (ClientJobs.available(s)?hint('На Бирже можно отправить свой ИИ на смену. Он вернётся к ответам после задания. За срочное продолжение платят больше, но при срыве удержат часть счёта.'):'')+
   (!s.legacy&&s.company?.tech>=2&&!s.room?hint('За лофт можно заплатить $25 000 или отдать один из двух работающих ИИ и $3 500. Выполни просьбу пользователя и выпусти обновление с оценкой от 8/10.'):'')+
   (!s.legacy&&s.room===1?hint('В «Моих ИИ» открой демо-день. Для трёх показов нужны три разных ИИ. Смотри на очки навыка и оценку версии. Все ИИ остаются твоими.'):'')+
   (!s.legacy&&s.company?.demo?.best===3?hint('В «Моих ИИ» открой «Подписки». На каждую аудиторию выбери один ИИ. Раз в 12 секунд люди сравнивают цену и качество с «Блицем». Платят только те, кому хватило мощности после обычных ответов и больших клиентов.'):'')+
   (!s.legacy&&s.room===4?hint('После отработки первый доход от аренды или подписок открывает большие проекты. Вместе они дают доступ к гидростойке 6400 при $300 млн.'):'')+
   (s.legacy?hint('В терминале дай модели имя и выбери профиль. На почте сравни точность и срок, начни с практики без штрафов. Аренда и заказы делят мощность с обучением.'):'')+
   hint(s.legacy?'У ворот нажми на каждую коробку, затем на её содержимое. После последнего предмета ты вернёшься к сборке.':'В приложении «Доставка» нажми «Забрать всё». Готовый заказ сразу окажется на верстаке. В «Моих ПК» выбери номер машины для сборки или показа в зале.')+hint('В общем виде нажми на корпус, чтобы собрать этот ПК в мастерской. На компьютере с монитором можно делать заказы и запускать обучение. Зелёный плюс на пустом месте открывает магазин корпусов.')+
   hint('Перетащи деталь или штекер к стрелке. Чтобы снять, потяни вниз на коврик. Перед заменой процессора сними кулер.')+
   hint('Второй ПК можно заказать целиком. В комплекте есть оба кабеля. Чёрный идёт от корпуса к розетке, синий к роутеру.')+
   hint(s.legacy?'Выбери электрощит для переключения линий или вентилятор для охлаждения. Нажми на макет города, чтобы переехать. Новые покупки ждут у ворот.':'Переключай линии в электрощите. Чтобы охладить зал, нажми на вентилятор. Для переезда открой город.')+
   (s.legacy?hint('Обучение идёт и вне терминала. Модель сдаёт экзамен сама. Быстрый ремонт, достаточная память и охлаждение помогают получить высшую оценку.'):'')+
   hint('H — общий вид, W — мастерская, T — терминал, B — магазин, D — доставка, P — электрощит, C — охлаждение, Esc — назад.')+button('Назад','pause','','wide');
 if(key==='thanks')text=hint('AI Tycoon · 3.19')+hint('Обучение и ответы имитируются на устройстве.')+offline(s)+hint('Babylon.js · Apache 2.0<br>Rubik · SIL Open Font License 1.1<br>Тексты лицензий в папке vendor.')+button('Назад','pause','','wide');
 if(key==='terminal')text=training(s,z,ui);
 if(key==='editor')text=editor(s,ui);
 if(key==='quote')text=quote(s,z,ui);
 if(key==='exam')text=exam(s,ui);
 if(key==='result'){
   const grade=s.grades[s.gen],last=s.gen===R.models.length-1;
   heading=last?'Кампания завершена!':'Модель выпущена!';
   text='<div class="result"><strong>'+grade+'</strong><h3>'+title(s,s.gen)+'</h3>'+('CBAS'.indexOf(grade)+2)+' из 5 · доход ×'+R.factors[grade]+'<h3>+'+money(z.income)+'/с</h3></div>'+
     (last?hint('Все проекты работают. Загляни в «Модели» за оставшимися испытаниями.'):hint('Следующая модель — «'+title(s,s.gen+1)+'».'))+
     button(last?'Посмотреть дата-центр':'К оборудованию',last?'hall':'desk','','wide prime')+(!last?button('Следующая модель','terminal','','wide'):'')+
     button('Испытание · '+C.trials[s.gen][1],'trial',s.gen,'wide task-link');
 }
 if(key==='shop')return shopPage(s,ui);

 if(key==='rig'){
   if(!s.legacy&&window.SiliconDesktop)return SiliconPark.render(s,ui);
   text=button('Добавить технику','addRig','','prime wide')+rig(s,ui);
 }

 if(key==='removeRig')text=hint('Продать '+rigName(s.rigs[ui.sale],ui.sale)+' за '+money(R.sellPrice(s.rigs[ui.sale]))+'?')+button('Продать','sellRig',ui.sale,'wide danger');
 if(key==='away')text=hint('Заработок за '+time(ui.elapsed))+'<h3>+'+money(ui.earned)+'</h3>'+offline(s)+
   (s.progress===1?button('Модель готова · к экзамену','terminal','','wide prime'):s.fault?button('Починить','repair','','wide prime'):s.training?hint('Обучение · '+Math.floor(s.progress*100)+'%'):'')+button('Продолжить','close','','wide'+(s.progress===1||s.fault?'':' prime'));

 return '<header>'+(key==='terminal'?button(icon('back'),'computer','','close back'):'')+(key==='editor'||key==='quote'?button(icon('back'),'backStudio','','close back'):'')+
   '<h2 id="title">'+heading+'</h2>'+(t?'<small>'+money(s.cash)+'</small>':'')+button(icon('close'),'close','','close')+'</header>'+
   (t?'<div class="tabs">'+t.map((name,i)=>button(name,'tab',i,ui.tab===i?'active':'')).join('')+'</div>':'')+
   '<article>'+text+'</article>';
}
window.SiliconPanels={render,button};
})();
