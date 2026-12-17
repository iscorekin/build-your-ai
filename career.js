// Shared by the browser and the ad-free economy runner. No wall clock in the simulation.
(() => {
'use strict';
function createCareer(models){
 const fields=['Текст','Зрение','Код'];
 const modes=[
   {name:'Точно',speed:.8,quality:12},
   {name:'Баланс',speed:1,quality:0},
   {name:'Быстро',speed:1.3,quality:-12}
 ];
 const projects=[
   ['Живая библиотека','Восстанови и озвучь редкие книги',['Сканер','Архивариус','Рассказчик']],
   ['Город без пробок','Согласуй движение автобусов и светофоров',['Поток','Диспетчер','Маршрут']],
   ['Лесной дозор','Соедини снимки леса в карту изменений',['Следопыт','Крона','Лесник']],
   ['Риф','Открой подводную станцию наблюдения',['Сонар','Водолаз','Океанограф']],
   ['Полярная ночь','Проложи путь через дрейфующие льды',['Полюс','Ледокол','Штурман']],
   ['Дальний свет','Отправь атлас неба на орбиту',['Зенит','Пульсар','Галактика']]
 ].map(([name,goal,names],i)=>({name,goal,names,start:10+i*3}));
 const trials=[
   [0,'Подобрать подсказки для клавиатуры'],[0,'Ответить гостям отеля'],[1,'Прочесть тетради школьников'],
   [2,'Проверить код калькулятора'],[2,'Найти ошибки в отчётах'],[0,'Составить расписание встреч'],
   [1,'Разметить снимки кристаллов'],[1,'Собрать панораму города'],[2,'Согласовать работу роботов'],[0,'Написать путеводитель по науке'],
   [1,'Очистить сканы от пятен'],[2,'Свести дубликаты в каталоге'],[0,'Озвучить старые сказки'],
   [1,'Сосчитать машины на развязках'],[0,'Объявить пересадки'],[2,'Перенастроить светофоры'],
   [0,'Разобрать записи натуралистов'],[1,'Отметить молодые деревья'],[2,'Сшить карту лесов'],
   [2,'Отфильтровать шум эхолота'],[1,'Найти новые кораллы'],[0,'Составить атлас рифа'],
   [1,'Измерить трещины на снимках'],[2,'Рассчитать путь судна'],[0,'Составить ледовую сводку'],
   [2,'Откалибровать телескопы'],[0,'Сверить названия созвездий'],[1,'Склеить карту звёздного неба']
 ];
 for(const project of projects)for(const name of project.names){
   const i=models.length-10;
   models.push({name,rate:100+i*12,cap:30000000,work:3000000*(720+120*i),room:4});
 }
 const campaigns=[
   ['Разобрать письма','Перевести меню','Сверить субтитры','Подписать экспонаты','Сократить лекции','Озвучить объявления'],
   ['Прочесть ценники','Проверить швы','Разобрать фотоархив','Измерить облачность','Разметить стадион','Сосчитать птиц'],
   ['Сверить счета','Сжать архив','Проверить расписание','Ускорить поиск','Распределить посылки','Составить график поездов']
 ];
 const tiers=[
   {name:'Практика',seconds:22,limit:45,min:55,rep:0,fee:1.45,xp:2,data:20},
   {name:'Стандарт',seconds:38,limit:54,min:73,rep:0,fee:1.95,xp:4,data:45},
   {name:'Экспресс',seconds:48,limit:44,min:85,rep:60,fee:2.45,xp:6,data:75},
   {name:'Испытание',seconds:54,limit:75,min:78,rep:0,fee:1.95,xp:4,data:60},
   {name:'Проект',seconds:48,limit:55,min:78,rep:0,fee:1.8,xp:4,data:45}
 ];
 const samples=[
   ['Описать повреждённые страницы','Найти страницы без полей','Сверить номера томов'],
   ['Разобрать жалобы пассажиров','Прочесть номера автобусов','Симулировать час пик'],
   ['Собрать дневник наблюдений','Распознать следы животных','Сверить координаты камер'],
   ['Расшифровать записи экипажа','Выделить стаи рыб','Очистить сигнал датчиков'],
   ['Свести ледовые журналы','Найти разводья во льдах','Смоделировать дрейф буёв'],
   ['Разобрать архив обсерватории','Найти двойные звёзды','Проверить орбиту спутника']
 ];
 const pilotReady=s=>s.gen>=9&&s.gen<models.length-1&&s.pilots<3&&s.progress<1&&
   s.progress>=s.pilots/3&&(s.training||s.progress>0)&&!s.deals.some(d=>d.tier===4);
 const modules=[
   {name:'Шина данных',effect:'+10% к скорости исследований'},
   {name:'Поисковый индекс',effect:'+8% к доходу от пользователей'},
   {name:'Облачный шлюз',effect:'+8% к аренде и заказам'}
 ];
 const valid=(n,max)=>Number.isInteger(n)&&n>=0&&n<=max;
 const clamp=(n,max,fallback=0)=>Number.isFinite(n)?Math.max(0,Math.min(n,max)):fallback;
 const count=n=>valid(n,1e9)?n:0;
 const text=v=>typeof v==='string'?Array.from(v.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,'').trim().replace(/\s+/g,' ')).slice(0,24).join(''):'';
 const profile=(s,i)=>s.profiles[i]||{name:models[i].name,field:trials[i][0],mode:1,wins:0};
 function quality(s,i){
   const p=profile(s,i);
   return 78+['C','B','A','S'].indexOf(s.grades[i]||'S')*2+modes[p.mode].quality+Math.min(5,p.wins);
 }
 function state(){
   return {profiles:[],deals:[],reputation:50,wins:[0,0,0],failed:0,stars:[],rent:0,pilots:0,
     labs:[0,0,0],day:-1,daily:[],dataLeft:0,boostLeft:0,boostGen:-1};
 }
 function calendar(s,now){
   const day=Math.floor(now/86400000);
   if(valid(day,1e7)&&day>s.day){s.day=day;s.daily=[]}
 }
 function moduleInfo(s,i){
   const level=s.labs[i],gen=9+level*3;
   return {...modules[i],level,gen,price:Math.round(95e9*(1+level)**1.75)};
 }
 const cloudBonus=s=>1+s.labs[2]*.08;
 const rentRate=s=>s.gen<0?0:models[s.gen].rate*.78*cloudBonus(s);
 const boardScale=[1,4,12,64,720,18000,52000,500000,1600000,4000000];
 // A quote is frozen when accepted. Changes in available TF affect duration only.
 function brief(gen,tier,serial,volume,cloud){
   const trial=tier===3, t=tiers[tier],field=trial?trials[gen][0]:(tier+serial+gen)%3;
   const name=trial?trials[gen][1]:tier===4?samples[Math.floor((gen-9)/3)][field]:
     campaigns[field][(Math.floor(serial/3)+tier+gen)%campaigns[field].length];
   const constraints=tier===4?[{min:68,limit:40},{min:87,limit:66},{min:78,limit:52}][(serial+gen)%3]:{};
   const price=Math.round(t.fee*models[gen].rate*t.seconds*volume*(1+.08*cloud));
   return {gen,tier,serial,volume,cloud,field,price,fine:tier===0?0:Math.ceil(.12*price),...t,...constraints,task:name};
 }
 function offer(s,tier,tf,gen=s.gen){
   const scale=boardScale[Math.min(gen,9)];
   const lower=[0,.15,.27,0,0][tier]*scale;
   const volume=Math.max(.25,lower,Math.min(tf*.25,models[gen].cap*.25));
   return brief(gen,tier,tier===4?s.pilots:s.wins[tier]||0,volume,s.labs[2]);
 }
 function forecast(s,b,i,tf){
   const p=profile(s,i),match=p.field===b.field;
   const affinity=trials[i][0]===b.field;
   const accuracy=quality(s,i)-(match?0:32)-Math.min(Math.max(b.gen-i,0),5)+(affinity?3:0);
   const speed=modes[p.mode].speed*(match?1:.55)*(affinity?1.15:1);
   const load=Math.min(tf*.25,b.volume);
   const rate=speed*load/b.volume;
   const eta=rate?(b.left??b.seconds)/rate:Infinity;
   const warning=accuracy<b.min?'Не хватит точности':!rate?'Нет мощности':eta>(b.due??b.limit)+1e-7?'Не успеет к сроку':'';
   return {accuracy,load,rate,eta,warning};
 }
 function best(s,b,tf){
   if(b.tier===3)return b.gen;
   let best=-1,cost=Infinity;
   for(let i=0;i<=s.gen;i++){
     if(s.deals.some(d=>d.model===i&&d.left>0&&!d.failed))continue;
     const z=forecast(s,b,i,tf);
     const score=(z.accuracy<b.min?1e7:0)+Math.min(1e6,z.eta)-z.accuracy*.01;
     if(score<cost){cost=score;best=i}
   }
   return best<0?s.gen:best;
 }
 function penalty(s,d){
   if(d.failed)return;
   d.failed=true;
   d.loss=Math.min(d.fine,Math.floor(s.cash));
   s.cash-=d.loss;
   if(d.tier!==0)s.reputation=Math.max(0,s.reputation-5);
   s.failed++;
 }
 const payout=(s,d)=>s.daily.includes(d.field)?d.price:Math.round(d.price*1.25);
 function settle(s,i){
   const [d]=s.deals.splice(i,1);
   if(d.failed)return;
   s.cash+=payout(s,d);
   if(!s.daily.includes(d.field)){
     s.daily.push(d.field);
     if(s.daily.length===3)s.dataLeft+=180;
   }
   s.reputation=Math.min(100,s.reputation+d.xp);
   if(d.tier===4){
     if(d.gen===s.gen&&s.progress<1&&s.pilots===d.serial){
       s.pilots++;
       s.progress=Math.min(1,s.progress+.08);
     }
   }else if(d.tier===3)s.stars.push(d.gen);
   else s.wins[d.tier]++;
   const p=profile(s,d.model);
   s.profiles[d.model]={...p,wins:p.wins+1};
   s.dataLeft=Math.min(900,s.dataLeft+d.data);
 }
 function reason(s,action,arg,tf){
   switch(action){
     case 'profile': {
       if(!valid(arg?.gen,Math.min(s.gen+1,models.length-1))||!valid(arg.field,2)||!valid(arg.mode,2))return 'Проверь параметры модели';
       if(s.deals.some(d=>d.model===arg.gen&&d.left>0&&!d.failed))return 'Дождись завершения заказа';
       return '';
     }
     case 'rent':return s.gen<0?'Выпусти первый ИИ':valid(arg,3)?'':'Выбери долю';
     case 'lab': {
       if(!valid(arg,2))return 'Нет модуля';
       const {level,gen,price}=moduleInfo(s,arg);
       return level>=6?'Максимум':s.gen<gen?'Выпусти G'+gen:s.cash<price?'Не хватает денег':'';
     }
     case 'boost':
       return s.gen<2||!s.training||s.fault||!tf?'Запусти обучение с G3':s.boostLeft||s.boostGen===s.gen?'Ускорение уже получено':'';
     case 'contract': {
       if(!valid(arg?.tier,4)||!valid(arg.model,s.gen)||!valid(arg.gen,s.gen))return 'Выбери выпущенную модель';
       if(s.jobs.length+s.deals.length>=2)return 'Оба места заняты';
       if(!tf)return 'Включи ПК';
       if(arg.tier!==3&&arg.gen!==s.gen)return 'Обнови почту';
       if(arg.tier===4&&!pilotReady(s))return 'Задание проекта недоступно';
       if(s.reputation<tiers[arg.tier].rep)return 'Нужна репутация '+tiers[arg.tier].rep;
       if(arg.tier===3&&arg.model!==arg.gen)return 'Это испытание для G'+arg.gen;
       if(arg.tier===3&&s.stars.includes(arg.gen))return 'Испытание уже пройдено';
       if(s.deals.some(d=>d.tier===arg.tier&&(arg.tier!==3||arg.gen===d.gen)))return 'Заказ уже принят';
       if(s.deals.some(d=>d.model===arg.model&&d.left>0&&!d.failed))return 'Модель занята';
       return '';
     }
     case 'settle':case 'abandon': {
       const d=valid(arg,1)&&s.deals[arg];
       if(!d)return 'Нет такого заказа';
       const running=d.left>0&&!d.failed;
       return action==='settle'&&running?'Заказ ещё в работе':action==='abandon'&&!running?'Заказ завершён':'';
     }
     default:return 'Неизвестная команда';
   }
 }
 function act(s,action,arg,tf){
   switch(action){
     case 'profile':
       s.profiles[arg.gen]={name:text(arg.name)||models[arg.gen].name,field:arg.field,mode:arg.mode,wins:profile(s,arg.gen).wins};
       break;
     case 'boost':s.boostGen=s.gen;s.boostLeft=120;break;
     case 'rent':s.rent=arg;break;
     case 'lab':s.cash-=moduleInfo(s,arg).price;s.labs[arg]++;break;
     case 'contract':{
       const b=offer(s,arg.tier,tf,arg.gen);
       s.deals.push({...b,model:arg.model,left:b.seconds,due:b.limit,failed:false,loss:0});
       break;
     }
     case 'settle':settle(s,arg);break;
     case 'abandon':s.deals[arg].abandoned=true;penalty(s,s.deals[arg]);break;
   }
 }
 function restore(s,raw){
   for(let i=0;i<=Math.min(s.gen+1,models.length-1);i++){
     const p=raw.profiles?.[i];
     if(p&&valid(p.field,2)&&valid(p.mode,2))
       s.profiles[i]={field:p.field,mode:p.mode,name:text(p.name)||models[i].name,wins:count(p.wins)};
   }
   s.rent=s.gen>=0&&valid(raw.rent,3)?raw.rent:0;
   s.reputation=valid(raw.reputation,100)?raw.reputation:50;
   s.wins=s.wins.map((_,i)=>count(raw.wins?.[i]));
   s.failed=count(raw.failed);
   const unlocked=Math.max(0,Math.min(6,Math.floor((s.gen-6)/3)));
   s.labs=s.labs.map((_,i)=>Math.min(unlocked,count(raw.labs?.[i])));
   s.dataLeft=clamp(raw.dataLeft,900);
   if(valid(raw.boostGen,s.gen)&&raw.boostGen>=2){
     s.boostLeft=clamp(raw.boostLeft,120);
     s.boostGen=raw.boostGen;
   }
   if(valid(raw.day,1e7))s.day=raw.day;
   const unique=(list,max)=>Array.isArray(list)?[...new Set(list.filter(i=>valid(i,max)))]:[];
   s.daily=unique(raw.daily,2);
   s.stars=unique(raw.stars,s.gen);
   s.pilots=s.gen>=9&&valid(raw.pilots,3)?raw.pilots:0;
   for(const d of Array.isArray(raw.deals)?raw.deals.slice(0,2-s.jobs.length):[]){
     if(!valid(d?.gen,s.gen)||!valid(d.tier,4)||!valid(d.model,s.gen)||!valid(d.cloud,s.labs[2]))continue;
     if(d.tier===4&&(d.gen<9||d.gen>=models.length-1||!valid(d.serial,2)))continue;
     if(d.tier===3&&s.stars.includes(d.gen)||s.deals.some(x=>x.tier===d.tier&&(d.tier!==3||x.gen===d.gen)))continue;
     const b=brief(d.gen,d.tier,count(d.serial),Math.max(.25,clamp(d.volume,models[d.gen].cap*.25)),d.cloud);
     s.deals.push({...b,model:d.model,left:clamp(d.left,b.seconds,b.seconds),due:clamp(d.due,b.limit,b.limit),
       failed:!!d.failed,loss:clamp(d.loss,b.fine),...(d.abandoned&&d.failed?{abandoned:true}:{})});
   }
 }
 return {fields,modes,projects,trials,tiers,modules,state,profile,quality,calendar,moduleInfo,rentRate,offer,forecast,best,payout,penalty,pilotReady,reason,act,restore};
}
if(typeof window!=='undefined')window.createCareer=createCareer;
if(typeof module!=='undefined')module.exports=createCareer;
})();
