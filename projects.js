// Instant projects. Restore puzzle choices and references to immutable
// editions. Labels, feedback and previews are rebuilt for the active language.
(() => {
'use strict';
function createProjects(career,skills,stats){
 const goals=[230,250,265,280,295,316];
 const rows=[
  [
   ['page','pick',0,'Чистые сканы','Оставь только чёткие страницы без пятен','Чернила снова читаются','Стр.', ['Чётко','Пятно','Размыто']],
   ['book','sort',1,'Каталог','Расставь книги от самой старой к новой','Книги встали по годам',['Маяк','Луна','Исток','Парус'],[1780,29,'']],
   ['voice','tune',2,'Озвучка','Подбери голос каждому герою по образцу','Книги заговорили',['Призрак','Моряк','Гном'],['Шёпот','Бас','Тенор']]
  ],[
   ['signal','tune',0,'Светофоры','Выставь цвет по команде диспетчера','Зелёная волна запущена',['Вокзал','Мост','Рынок'],['Красный','Жёлтый','Зелёный']],
   ['bus','pick',2,'Час пик','Оставь рейсы со свободными местами','Пассажирам хватило мест','Рейс',['Есть места','Полон','Отменён']],
   ['stop','sort',1,'Пересадки','Расставь остановки от ранней к поздней','Последний автобус успел',['Музей','Театр','Метро','Парк'],[6,2,':00']]
  ],[
   ['seed','sort',1,'Дневник леса','Разложи снимки от ранней весны до осени','На снимках вырос лес',['Сосна','Кедр','Дуб','Клён'],['Март','Май','Август','Октябрь']],
   ['tree','pick',0,'Новые деревья','Отметь только молодые деревья','Саженцы попали на карту','Участок',['Росток','Пень','Сухостой']],
   ['camera','tune',2,'Камеры','Разверни камеры по стрелкам на карте','Лес виден без белых пятен',['Опушка','Овраг','Ручей'],['←','↑','→']]
  ],[
   ['fish','pick',1,'Стаи рыб','Выбери только снимки со стаей рыб','Мы нашли путь миграции','Кадр',['Стая','Одна рыба','Тень']],
   ['sonar','tune',2,'Сонар','Настрой частоту по сигналу каждого буя','Помехи пропали',['Буй А','Буй Б','Буй В'],['20 кГц','40 кГц','80 кГц']],
   ['coral','sort',0,'Карта рифа','Собери разрез от мелководья до глубины','Станция видит весь риф',['Лагуна','Стена','Склон','Арка'],[2,7,' м']]
  ],[
   ['ice','tune',1,'Ледовые датчики','Отметь ширину трещин по снимкам','Карта льда обновлена',['Мыс','Пролив','Бухта'],['1 м','3 м','8 м']],
   ['ship','sort',0,'Путь ледокола','Поставь точки по расстоянию от порта','Ледокол провёл караван',['Север','Маяк','Остров','Шельф'],[5,15,' км']],
   ['compass','pick',2,'Сводка','Передай только свежие сводки без помех','Капитан вывел судно к причалу','Пост',['Свежая','Помехи','Вчера']]
  ],[
   ['scope','tune',2,'Телескопы','Наведи телескопы на заданные углы','Звёзды попали в фокус',['Зенит','Пульсар','Орбита'],['15°','45°','75°']],
   ['star','pick',1,'Двойные звёзды','Оставь только пары звёзд','Новые пары попали в атлас','Сектор',['Пара','Одна звезда','Блик']],
   ['sky','sort',0,'Карта неба','Собери панораму слева направо от 0° до 360°','Атлас передан на орбиту',['Лев','Лира','Лебедь','Дракон'],[0,90,'°']]
  ]
 ];
 const list=rows.map((stages,index)=>{
   const {name,goal}=career.projects[index];
   return {index,name,goal,target:goals[index],capacity:index===4?.5:1,stages:stages.map(([icon,kind,skillIndex,title,rule,result])=>
     ({icon,kind,skillIndex,skill:skills[skillIndex],title,rule,result}))};
 });
 const int=(n,cap)=>Number.isInteger(n)&&n>=0&&n<=cap;
 const available=s=>!!(s.room===4&&!s.legacy&&(s.company?.site?.earned>0||s.company?.site?.subscriptionEarned>0));
 const bonus=s=>(s.company?.big?.best.length||0)/10;
 function makeBoard(run,errors){
   const [icon,kind,,,,,labels,info]=rows[run.index][run.step];
   let seed=(run.round*31337+run.index*97+run.step*503)>>>0;
   function mix(items){
     for(let i=items.length-1;i>0;i--){
       seed=(Math.imul(seed,1664525)+1013904223)>>>0;
       const j=Math.floor((seed/4294967296)*(i+1));
       [items[i],items[j]]=[items[j],items[i]];
     }
     return items;
   }
   const pick=kind==='pick',sort=kind==='sort';
   const count=(run.round+run.index)%3;
   const states=mix(pick?[0,0,count>0?0:2,count>1?0:1,1,2]:sort?[0,1,2,3]:[0,1,2]);
   const names=pick?null:mix(labels.slice());
   const items=states.map((state,i)=>{
     const label=pick?labels+' '+(1+(i+run.round*7)%90):names[i];
     const step=info[1];
     const detail=sort&&typeof step==='number'?
       (info[0]+step*state+(icon==='sky'?0:run.round%step))+info[2]:info[state];
     return {icon,state,label,detail,...(!pick&&!sort?{variants:info.slice()}:{})};
   });
   const values=items.map((a,i)=>pick?a.state===0:sort?states.indexOf(i):a.state);
   const order=mix(items.map((_,i)=>i));
   for(let i=0;i<errors;i++){
     const n=order[i];
     if(pick)values[n]=!values[n];
     else if(sort)[values[n],values[order[i+1]]]=[values[order[i+1]],values[n]];
     else values[n]=(values[n]+1+(i+run.round)%2)%3;
   }
   return {items,kind,values,selected:-1,moves:0};
 }
 function mistake(field){
   const {kind,items,values}=field;
   const k=values.findIndex((v,i)=>kind==='pick'?v!==(items[i].state===0):kind==='sort'?items[v].state!==i:v!==items[i].state);
   if(k<0)return '';
   const a=items[kind==='sort'?values[k]:k];
   if(kind==='pick')return (values[k]?'Убери ':'Добавь ')+a.label+' · '+a.detail;
   if(kind==='sort')return 'Не на месте · '+a.label+' · '+a.detail;
   return a.label+' · '+'Нужно '+a.detail;
 }
 function estimate(run,a,tf,failed){
   const stage=list[run.index].stages[run.step],skill=a.points[stage.skillIndex],score=a.score;
   const errors=skill>=3&&score>=8?1:skill>=2&&score>=6?2:3;
   const usableTF=tf*list[run.index].capacity;
   const hardware=usableTF>=250000?12:usableTF>=150000?6:0,clean=failed?0:3;
   const team=run.step&&!run.results.some(t=>t.line===a.line)?8:0;
   const points=30+8*skill+3*score+hardware+team+clean;
   return {ok:true,reason:'',id:a.id,line:a.line,name:a.name,version:a.version,...(a.major?{major:a.major,offset:a.offset}:{}),skill,score,tf,
     errors,hardware,usableTF,team,clean,points,prize:points*200000,result:stage.result};
 }
 const block=s=>!available(s)?'Получи первый доход от аренды':'';
 function projects(s,z=stats(s)){
   const {run=null,best=[]}=s.company?.big||{},products=available(s)?s.company.archive.filter(a=>a.active):[];
   const reason=block(s)||(!z.company.tf?'Включи ПК':!products.length?'Выпусти свой ИИ':'');
   return {available:available(s),reason,products,completed:best.length,next:best.length,bonus:bonus(s),run,
     list:list.map((p,i)=>({...p,best:best[i]||0,done:i<best.length,unlocked:available(s)&&i<=best.length}))};
 }
 function projectPlan(s,id,z=stats(s)){
   const {run,products,reason}=projects(s,z),a=products.find(x=>x.id===id);
   if(reason||!run||run.step===3||run.field||!a)
     return {ok:false,reason:reason||(!a?'Выбери работающий ИИ':'Сначала выбери этап')};
   return estimate(run,a,z.company.tf,false);
 }
 function fresh(index,round){
   return {index,round,step:0,score:0,results:[],field:null,prize:0,won:false};
 }
 function finish(run,q){
   run.results.push(q);run.score+=q.points;run.field=null;run.step++;
   run.won=run.step===3&&run.score>goals[run.index];
 }
 function act(s,key,arg){
   if(!available(s))return block(s);
   const c=s.company,book=c.big||{best:[],round:0,run:null},r=book.run;
   if(key==='bigStart'){
     if(!int(arg,Math.min(book.best.length,5)))return 'Проект пока закрыт';
     book.round=book.round%10000000+1;
     book.run=fresh(arg,book.round);c.big=book;
     return '';
   }
   if(!r)return 'Открой проект';
   if(key==='bigReset'){book.run=null;return ''}
   if(key==='bigAssign'){
     const plan=projectPlan(s,arg);
     if(!plan.ok)return plan.reason;
     r.field={...makeBoard(r,plan.errors),id:arg,plan,feedback:''};
     return '';
   }
   const f=r.field;
   if(!f)return 'Выбери работающий ИИ';
   if(key==='bigTap'){
     if(!int(arg,f.items.length-1))return 'Выбери фрагмент';
     const v=f.values;
     if(f.kind==='sort'){
       if(f.selected<0){f.selected=arg;return ''}
       const i=f.selected;f.selected=-1;
       if(i===arg)return '';
       [v[i],v[arg]]=[v[arg],v[i]];
     }else if(f.kind==='pick')v[arg]=!v[arg];
     else v[arg]=(v[arg]+1)%3;
     f.moves++;f.feedback='';
     return '';
   }
   if(key!=='bigSubmit')return 'Выбери действие';
   f.feedback=mistake(f);
   if(f.feedback){
     if(f.plan.clean){
       f.plan.points-=f.plan.clean;f.plan.clean=0;f.plan.prize=f.plan.points*200000;
     }
     return '';
   }
   finish(r,f.plan);
   if(r.step===3){
     if(r.index===book.best.length){
       r.prize=40000000+r.score*200000;
       s.cash+=r.prize;
     }
     book.best[r.index]=Math.max(book.best[r.index]||0,r.score);
   }
   return '';
 }
 function restore(s,raw){
   if(!available(s)||!raw||!Array.isArray(raw.best)||!int(raw.round,10000000)||!raw.round)return;
   const best=[];
   for(const n of raw.best.slice(0,6)){
     if(!int(n,337)||n<99)break;
     best.push(n);
   }
   const book=s.company.big={best,round:raw.round,run:null},r=raw.run;
   if(!r||!int(r.index,Math.min(best.length,5))||!Array.isArray(r.results)||r.results.length>3)return;
   const run=fresh(r.index,book.round);
   function rebuild(q){
     const a=q&&s.company.archive.find(t=>t.id===q.id&&!t.contract&&!t.sold);
     if(!a||!(q.tf>0&&Number.isFinite(q.tf)))return null;
     return estimate(run,a,q.tf,q.clean!==3);
   }
   for(const old of r.results){
     const q=rebuild(old);
     if(!q)return;
     finish(run,q);
   }
   if(run.step===3){
     if(!best[run.index]||best[run.index]<run.score)return;
     if(r.prize===40000000+run.score*200000)run.prize=r.prize;
   }else if(r.field){
     const plan=rebuild(r.field.plan);
     if(!plan)return;
     const field=makeBoard(run,plan.errors),v=r.field.values;
     if(!Array.isArray(v)||v.length!==field.items.length)return;
     if(field.kind==='pick'?!v.every(x=>typeof x==='boolean'):!v.every(x=>int(x,v.length-1)))return;
     if(field.kind==='sort'&&new Set(v).size!==v.length)return;
     field.values=v.slice();
     if(field.kind==='sort'&&int(r.field.selected,3))field.selected=r.field.selected;
     if(int(r.field.moves,1e9))field.moves=r.field.moves;
     run.field={...field,id:plan.id,plan,feedback:!plan.clean&&r.field.feedback?mistake(field):''};
   }
   book.run=run;
 }
 return {projects,projectPlan,bonus,restore,act};
}
if(typeof window!=='undefined')window.BigProjects=createProjects;
if(typeof module!=='undefined')module.exports=createProjects;
})();
