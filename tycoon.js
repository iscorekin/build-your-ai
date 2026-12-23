(() => {
'use strict';
const D=typeof window==='undefined'?require('./tycoon-data.js'):window.TycoonData;
const int=(n,max=1e9)=>Number.isInteger(n)&&n>=0&&n<=max;
const limit=(n,max=1e9)=>Number.isFinite(n)?Math.max(0,Math.min(n,max)):0;
const clean=v=>typeof v==='string'?Array.from(v.replace(/[<>\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,'').trim().replace(/\s+/g,' ')).slice(0,24).join(''):'';
const validPoints=a=>Array.isArray(a)&&a.length===3&&a.every(n=>int(n,4))&&a[0]+a[1]+a[2]===6;
const current=p=>!p.contract&&(!p.id||p.edition===32);
const sampleOf=(p,offset=0)=>Math.max(0,p.version+offset-1)%3;
function example(p){
 const i=p.type*3+p.topic;
 if(!current(p))return D.examples[i];
 const sample=sampleOf(p);
 if(!sample&&i!==0){
   const row=D.examples[i].slice();
   row[3]=D.concise[i];
   return row;
 }
 const row=sample?D.followups[i][sample-1]:D.fractions;
 return [D.examples[i][0],...row,D.examples[i][5]];
}
const attempts=[
 [['Сравнить знаменатели','Привести к общим долям'],['Разделить пиццу на дольки','Посчитать дольки в половине'],['Взять две пятых','Перевести в десятые']],
 [['Вспомнить лес эльфа','Поискать кольцо у дуба'],['Найти следы у дуба','Проследить путь эльфа'],['Найти место у реки','Выбрать снасть для кольца']],
 [['Найти номер заказа','Уточнить время доставки'],['Проверить способ доставки','Уточнить квартиру соседа'],['Найти пункт самовывоза','Подсказать дорогу']],
 [['Выяснить границы цикла','Посчитать шаги с нуля'],['Посчитать имена в списке','Найти последний индекс'],['Проверить порядок имён','Найти лишний шаг']],
 [['Проверить кеш текстур','Сравнить деревья в лесу'],['Отобрать дальние деревья','Упростить форму кроны'],['Проверить тени вблизи','Подобрать размер карты теней']],
 [['Сравнить номера чеков','Различить две кассы'],['Сверить номер и кассу','Проверить повторную отправку'],['Сверить даты продаж','Различить чеки разных дней']],
];
// Authored training goals, not assertions that the model got them right.
function milestones(p){
 const q=attempts[p.type*3+p.topic][current(p)?sampleOf(p):0];
 const [logic,context,speed]=p.points;
 const style=p.arch==='facts'?'Проверить вывод':p.arch==='memory'?'Учесть прошлый разговор':
   speed>Math.max(logic,context)?'Ответить одной фразой':context>logic?'Сохранить важные детали':
   logic>context?'Объяснить по шагам':'Сократить объяснение';
 return [...q,style];
}
const shares=[25,50,75,100];
const rates=[.08,.115,.14];
const seconds=(work,tf)=>work?(tf?work/tf:Infinity):0;
const recent=(c,p)=>c.archive.find(a=>!a.contract&&a.line===p.line);
function market(s){
 const phase=Math.floor(s.company.clock/120),topic=phase%2;
 return {topic,name:D.trends[topic],left:120*(phase+1)-s.company.clock};
}
function offer(id,slot,card,terms=2){
 const topic=card%3,type=Math.floor(card/3),audience=slot===0?topic:slot===1?2:1;
 return {id,slot,card,topic,type,audience,client:D.clients[slot][card],task:D.tasks[card],
   terms,min:[6,terms===1?8:9,9][slot],limit:[0,65,32][slot],work:[14,34,84][slot],payout:[terms===1?135:75,320,630][slot]};
}
function replace(c,slot){
 c.seed=(Math.imul(c.seed,1664525)+1013904223)>>>0;
 const pool=[0,1,2,3,4,5].filter(i=>!c.board.some(b=>b.card===i));
 const fresh=pool.filter(i=>!c.history.includes(slot*6+i)),choices=fresh.length?fresh:pool;
 const card=choices[Math.floor(c.seed/4294967296*choices.length)];
 c.history.push(slot*6+card);
 c.history=c.history.slice(-5);
 c.board[slot]=offer(++c.serial,slot,card);
}
function defaultName(c,p){
 const base=D.examples[p.type*3+p.topic][0];
 const used=new Set(c.archive.filter(a=>!a.contract).map(a=>a.name.toLowerCase()));
 let name=base;
 for(let i=2;used.has(name.toLowerCase());i++)name=base+' '+i;
 return name;
}
// A major release uses a fixed market budget. Installing more hardware
// shortens a run without increasing the amount of data or the license fee.
const scopes=[
 ['Демо-день',250,80],['Город',8000,5000],['Серверная',300000,48000],
 ['Мир',4000000,160000],['Дата-центр',10000000,480000],['Пустыня',140000000,1200000],
 ['Большие проекты',600000000,3000000]
];
const generationTier=s=>s.room===4?(s.company.big?.best.length===6?6:5):s.room===3?4:
 s.room===2?(s.company.clients?.level===3?3:2):s.company.clients?.level?1:0;
const version=p=>(p.major||1)+'.'+(p.version-(p.offset||0));
const edition=a=>a?.major?{major:a.major,offset:a.offset}:{};
const inherit=a=>a?.arch?{...edition(a),arch:a.arch,compressed:a.compressed}:{};
const load=p=>(p.arch==='facts'?1.25:p.arch==='memory'?1.5:1)*(p.compressed?.6:1);
const useMemory=p=>p?.arch==='memory'?1.35:1;
const canUpgrade=(s,p,prev)=>!!(clientOpen(s)&&p?.version&&!p.id&&!p.revising&&!p.contract&&prev?.active&&!prev.sold&&prev.version===p.version-1);
function chooseArchitecture(s,p,prev,kind){
 const out={...p};
 for(const k of ['upgrade','arch','major','offset','scopeId','compressed','cost','baseWork'])delete out[k];
 return Object.assign(out,kind==='minor'?inherit(prev):{
   upgrade:true,arch:kind,major:(prev.major||1)+1,offset:p.version,scopeId:generationTier(s),compressed:false});
}
function generation(s,p,tf){
 const c=s.company,prev=p?.version&&recent(c,p);
 const active=!!p?.upgrade,available=canUpgrade(s,p,prev),drafting=p?.stage==='draft';
 const current=generationTier(s),tier=active&&!drafting?p.scopeId:current;
 const [scope,price,units]=scopes[tier];
 const stale=active&&drafting&&p.scopeId!==tier;
 const cost=active?price:0;
 const reason=stale?'Масштаб изменился · выбери технологию заново':
   drafting&&s.cash<cost?'Не хватает денег':drafting&&!tf?'Включи ПК':'';
 const summary={available,active,kind:active?p.arch:'minor',major:p?.major||1,
   minor:(p?.version||0)-(p?.offset||0),compressed:!!p?.compressed,load:p?load(p):1,
   cost,baseWork:active?units:0,tier,scope,stale,affordable:!drafting||cost<=s.cash,reason,
   eta:p?preview(s,p,tf).eta:0,options:[],minorOption:null};
 if(!available||!drafting)return summary;
 const estimate=units*scale(c,p)*100/c.share;
 const rack=s.company.tech===8?6:5;
 const [model,extra]=[['Вектор 40',40],['Рама ×6',660],['Стойка 400',6400],
   ['Стойка 400',6400],['Гидростойка 1600',51200],['Гидростойка 3200',102400],
   ['Гидростойка 6400',204800]][tier>=5?rack:tier];
 summary.hint=!tf?'Включи ПК':estimate/tf>=60?'Сейчас '+Math.ceil(estimate/tf)+' с · '+model+' → '+Math.ceil(estimate/(tf+extra))+' с':'';
 const option=(kind,name,effect)=>{
   const test=chooseArchitecture(s,p,prev,kind),q=forecast(s,test,tf);
   const cost=kind==='minor'?0:price;
   return {...q.after,before:q.before,after:q.after,kind,name,effect,cost,scope,tier,
     version:version(test),load:load(test),affordable:cost<=s.cash,eta:preview(s,test,tf).eta};
 };
 summary.minorOption=option('minor','Обновление','Сохраняет технологию');
 summary.options=[option('facts','Проверка фактов','Без дефектов · +2 балла до 10'),
   option('memory','Долгая память','Больше пользователей и подписчиков')];
 return summary;
}

function draft(c,contract=null,prev=null){
 const {type,topic,audience}=contract||prev||{type:0,topic:0,audience:0};
 return {type,topic,audience,contract,...(contract?{}:{rolePolicy:36}),
   ...inherit(prev),name:prev?.name||D.examples[type*3+topic][0],icon:prev?.icon??0,
   line:prev?.line??c.count+1,version:prev?prev.version+1:0,points:prev?prev.points.slice():[2,2,2],
   stage:'draft',styleChosen:false,helper:null,left:0,total:0,fixed:false,duplicates:false,choice:null,due:contract?.limit||0};
}
function create(s){
 const c={tech:s.gen>=0?0:-1,clock:0,share:50,seed:1973,board:[],history:[],serial:0,
   refresh:0,count:0,archive:[],project:null,demo:{best:0,lines:[null,null,null]}};
 for(let i=0;i<3;i++)replace(c,i);
 if(c.tech<0)c.project=draft(c);
 return c;
}
function demoBlock(a,index){
 if(!a?.active||a.sold||a.contract)return 'product';
 return a.score<7?'grade':a.points[index]<3?'skill':'';
}
// Unlike a helper credit, a live demo follows a service across updates.
// Once lost, a spot requires another show, even if this line later reopens.
function reconcileDemo(c,raw=c.demo){
 const best=int(raw?.best,3)?raw.best:0,used=new Set();
 const lines=D.skills.map((_,i)=>{
   const line=raw?.lines?.[i];
   if(!int(line)||used.has(line)||used.size>=best)return null;
   if(demoBlock(c.archive.find(a=>a.active&&a.line===line),i))return null;
   used.add(line);
   return line;
 });
 c.demo={best,lines};
}
// A release ID pins the role and its credit, even if the service later retires.
// New designs prefer the audience's skill on ties. Untagged 3.5 projects
// and helpers keep the editor order, including when rebuilding old grades.
function roleOf(a){
 const top=Math.max(...a.points);
 return a.rolePolicy===36&&a.points[a.audience]===top?a.audience:a.points.indexOf(top);
}
const assigned=(c,p)=>p?.helper?c.archive.find(a=>a.id===p.helper&&!a.contract):null;
const role=(c,p)=>{const a=assigned(c,p);return a?roleOf(a):-1};
const scale=(c,p)=>role(c,p)===2?.65:1;
function profession(p){
 if(!p||p.contract)return null;
 const index=roleOf(p);
 return {index,...D.roles[index]};
}
const details=a=>({id:a.id,name:a.name,version:a.version,...edition(a),icon:a.icon,...profession(a)});
const conflict=(a,p)=>p.contract&&roleOf(a)===1?'Только для своих продуктов':'';
function helper(p,s){
 const a=assigned(s.company,p);
 return a?details(a):null;
}
function helpers(s,tf){
 const c=s.company,p=c.project;
 if(c.count<2||p?.stage!=='draft')return [];
 const z=stats(s,tf);
 return c.archive.filter(a=>a.active).map((a,i)=>{
   const {income,demand}=z.streams[i];
   const eta=seconds(work(c,{...p,helper:a.id},s),tf*c.share/100);
   return {...details(a),warning:onShift(c,a.id)?shiftBusy:conflict(a,p),income,demand,eta};
 });
}
// Each audience has a preference. The benchmark shifts a point if it
// needs a different skill. Speed is also useful independently of the score.
function targetFor(p,key){
 const target=[[3,2,1],[2,3,1],[2,1,3]][p.audience].slice();
 if(target[key]<3){
   const donor=target[key]===1?target.indexOf(2):p.audience;
   target[donor]--;
   target[key]++;
 }
 return target;
}
function evaluate(c,p,question=p){
 const tested=role(c,p)===0;
 const [,prompt,bad,short,good,key]=example(question);
 const target=targetFor(p,key);
 const gap=p.points.map((v,i)=>target[i]-v),missing=gap.reduce((sum,n)=>sum+Math.max(0,n),0);
 const defect=p.fixed||tested||p.arch==='facts'?'':p.duplicates?'Дубли в данных':p.points[1]<2?'Теряет детали запроса':'';
 const ms=[4200,2300,1200,580,250][p.points[2]];
 const bonus=p.choice==='rush'?-1:p.choice==='polish'||p.choice==='expert'?1:0;
 const grade=Math.min(10,10-2*missing-(defect?1:0)+bonus+(tested?1:0)+(p.arch==='facts'?2:0));
 const score=Math.max(1,grade-(p.compressed?1:0));
 // Match the benchmark to this brief. Two points can be the requested
 // level in one market and fall short in another.
 const full=current(p)?p.points[2]<2||score>=9&&!matches(p,3):score>=9||gap[key]<=0&&score>=8;
 const reply=score<=6?0:current(p)&&matches(p,1)?3:full?2:1;
 let answer=reply===0?bad:reply===3?D.contextAnswers[p.type*3+p.topic][sampleOf(question)]:full?good:short;
 const insight=D.audiences[p.audience]+' '+D.discoveries[target.indexOf(Math.max(...target))]+' · '+D.topics[p.topic];
 if(current(p)||p.contract){
   const task=p.type*3+p.topic,scene=D.scenes[task][p.contract?0:sampleOf(question)];
   const client=p.contract&&D.clientNotes[task];
   let text=client&&reply===1?client[0]:scene.reply[reply];
   if(p.arch&&D.upgradeAnswers){
     const ask=D.upgradeAnswers[task][sampleOf(question)],i=p.arch==='facts'?0:1;
     if(reply>0){answer=ask[i];text=ask[i+2]}
   }
   const last=!client?scene.end:p.contract.limit&&!p.due?client[3]:
     score<p.contract.min?client[2]:reply===0?client[4]:client[1];
   return {prompt,answer,ms,score,insight,defect,reviews:[text,last]};
 }
 // Pre-3.2 personal releases still use the original questions and reviews.
 const weak=gap.indexOf(Math.max(...gap));
 const strong=missing?gap.indexOf(Math.min(...gap)):p.points.indexOf(Math.max(...p.points));
 const praise=answer===bad&&strong!==2?'Ответа нет, зато мем отличный.':D.praise[strong];
 const reviews=[praise,defect?defect+'. Нужна проверка.':missing&&score<10?D.criticism[weak]:
   p.points[2]<2?'Ответ огонь, но чайник успел вскипеть.':'Беру. Где отменить подписку на конкурента?'];
 return {prompt,answer,ms,score,insight,defect,reviews};
}
const modes=[[3,2,1],[2,3,1],[2,1,3],[2,2,2]];
const matches=(p,i)=>modes[i].every((n,k)=>p.points[k]===n);
// A reader asks for one reachable experiment. Only competent, defect-free
// releases count as tried. An old report never consults its successors.
function request(s,p){
 if(!p||p.contract)return null;
 const c=s.company,v=evaluate(c,p),task=p.type*3+p.topic;
 const tried=i=>c.archive.some(a=>!a.contract&&a.line===p.line&&a.version<p.version&&
   matches(a,i)&&a.score>=7&&!evaluate(c,a).defect);
 const choices=[3,0,1,2].filter(i=>!matches(p,i)).map(i=>{
   const test={...p,points:modes[i],fixed:true,choice:null,helper:null};
   return {mode:i,score:evaluate(c,test).score};
 }).filter(x=>x.score>=8).sort((a,b)=>b.score-a.score);
 const fresh=choices.find(x=>!tried(x.mode));
 if(!choices.length||!fresh&&!v.defect&&v.score>=7)return null;
 const mode=(fresh||choices[0]).mode;
 const next=sampleOf(p,1);
 let text=D.scenes[task][next].wishes[mode];
 if(!task&&!p.audience&&p.version===0){
   if(mode===3&&matches(p,0))text='До пары минута. Можно короче, но с решением?';
   if(mode===0&&matches(p,3))text='А как ты получил 9/12?';
 }
 if(v.defect)text=(p.duplicates?'Без дублей. ':'Будь точнее. ')+text;
 return {name:D.readers[p.audience][(p.line+p.version+1)%3],text,mode,reward:fresh?12:0};
}
function feedback(s,p){
 if(!p?.version||!current(p))return null;
 const c=s.company;
 const old=c.archive.find(a=>!a.contract&&a.line===p.line&&a.version===p.version-1);
 const ask=request(s,old);
 if(!ask)return null;
 const v=evaluate(c,p),i=ask.mode,poor=v.score<=6;
 const met=matches(p,i)&&!v.defect&&!poor;
 const advice=['Покажи ход решения.','Сохрани детали вопроса.','Ответь быстрее.','Попробуй баланс.'];
 const scene=D.scenes[p.type*3+p.topic][sampleOf(p)];
 const revise=['Хочу разбор по шагам.','Хочу больше деталей.','Можно побыстрее?','А если покороче?'];
 const reaction=poor||met?v.reviews[0]:scene.topic+' '+(v.defect?
   p.duplicates?'Только зачем дважды?':'Но детали теряются.':revise[i]);
 const hint=met?reaction:poor&&v.ms<evaluate(c,old).ms?'Стало быстрее, но смысл потерялся.':
   matches(p,i)&&v.defect?'Исправь дефект перед выпуском.':advice[i];
 return {...ask,met,hint,reaction,bonus:met?ask.reward:0};
}
// Line + version identifies the next reader without consulting later releases.
// The same reader is the first speaker when this request is answered.
function reviews(s,p){
 const readers=D.readers[p.audience],n=p.line+p.version;
 const text=p.id?p.reviews:reviewsFor(s,p,evaluate(s.company,p));
 return [{name:readers[n%3],text:text[0]},
   {name:p.contract?.client||readers[(n+1)%3],text:text[1]}];
}
function reviewsFor(s,a,result){
 if(!current(a))return result.reviews;
 return [a.arch?result.reviews[0]:feedback(s,a)?.reaction||result.reviews[0],request(s,a)?.text||result.reviews[1]];
}
// Only a new second project gets the short first iteration. An older save
// can already be partway through the original full-sized job.
const shortJob=(c,p)=>c.count===1&&!p.contract&&p.total<=15;
const cleanup=(c,p)=>(shortJob(c,p)?4:8)*scale(c,p);
// The serial keeps a pending event stable through restore, rerolls and delays.
function eventInfo(c,p){
 const tested=role(c,p)===0,context=p.points[1]<2;
 switch(c.count%6){
   case 3:return {
     title:'Блогер зовёт на стрим',
     description:tested?'В чате один мем на сто сообщений. Тестировщик уберёт повторы.':'Блогер просит научить ИИ мему из чата. Там сто копий одной шутки.',
     options:[
       {key:'sponsor',text:'Заказать обзор',price:120},
       {key:'viral',text:'Пустить мем'},
       {key:'skip',text:'Без рекламы'}
     ]};
   case 5:return {
     title:'Созвон уже сегодня?!',
     description:'Обещали показать бота через неделю. Это было неделю назад.',
     options:[
       {key:'polish',text:'Отшлифовать'},
       {key:'rush',text:'Показать пораньше'},
       {key:'skip',text:'Идти по плану'}
     ]};
   default:return {
     title:'Бота заело!',
     description:context?'В данных дубли и пропуски контекста.':'Бот выучил все ответы дважды. Дважды.',
     options:[
       {key:'clean',text:'Очистить самим'},
       {key:'buy',text:'Отдать эксперту',price:45},
       {key:'skip',text:'Оставить дубли'}
     ]};
 }
}
// The button key stays stable. Older paid choices were cleanup only and
// must not earn an extra point when their saved score is reconstructed.
function eventChoice(s,{key,price=0}){
 const c=s.company,p=c.project;
 let left=p.left;
 if(key==='clean')left+=cleanup(c,p);
 if(key==='rush')left*=.6;
 if(key==='polish')left*=1.3;
 const change={choice:key==='buy'?'expert':key,stage:'training',left,total:left,
   fixed:p.fixed||key==='clean'||key==='buy',duplicates:key==='viral'||key==='skip'&&c.count%6===1};
 return {change,price,reason:s.cash<price?'Нужно $'+price:''};
}
function event(s,tf){
 const c=s.company,p=c.project;
 if(p?.stage!=='event')return null;
 const info=eventInfo(c,p);
 info.options=info.options.map(option=>{
   const {change,price,reason}=eventChoice(s,option);
   const project={...p,...change};
   const {eta,score,defect}=preview(s,project,tf);
   const users=launchUsers(s,project,score,recent(c,p));
   const ask=feedback(s,project);
   return {...option,price,available:!reason,reason,eta,score,users,defect,met:ask?.met??null,bonus:ask?.bonus||0};
 });
 return info;
}
function work(c,p,s){
 if(p.upgrade)return (p.baseWork||scopes[generationTier(s)][2])*scale(c,p);
 if(p.contract)return p.contract.work*scale(c,p);
 if(c.tech<0)return 9;
 if(c.count===1)return p.version?7:p.type?11:9;
 return ((p.version?16:24)+(p.type?12:0)+Math.min(40,4*c.count))*scale(c,p);
}
function preview(s,p,tf){
 const c=s.company,result=evaluate(c,p),budget=tf*(c.tech<0?1:c.share/100);
 const eta=seconds(p.stage==='draft'?work(c,p,s):p.left,budget);
 const b=p.contract;
 const warning=!tf?'Включи ПК':b?.limit&&p.due<=eta?'Не успеем в срок':
   b&&result.score<b.min?'Не хватает баллов':'';
 const known=c.archive.find(a=>a.topic===p.topic&&a.type===p.type&&a.audience===p.audience);
 return {...result,reviews:p.id&&p.reviews?p.reviews.slice():result.reviews,
   insight:known?.insight||'',fixTime:seconds(cleanup(c,p),budget),eta,warning};
}
function quote(s,b,tf){
 return orderPlan(s,draft(s.company,b),tf);
}
const handover=4;
function acceptance(b,score,due,eta){
 const meets=score>=b.min,margin=b.limit?due-eta:null;
 const late=margin!==null&&margin<=0,ok=meets&&!late&&Number.isFinite(eta);
 return {meets,margin,late,ok,tight:ok&&margin!==null&&margin<=handover};
}
// A client accepts a passing score even if a defect remains. A second
// pass costs time and a separate button press. Do not assume either.
function orderPlan(s,p,tf,share=s.company.share,helperId=p?.helper){
 if(!p?.contract||p.id||!shares.includes(share))return null;
 const c=s.company,b=p.contract,draft=p.stage==='draft',due=b.limit?p.due:null;
 const id=helperId||null,project={...p,helper:id};
 if(!draft&&id!==p.helper)return null;
 if(draft&&id){
   const a=assigned(c,project);
   if(c.count<2||!a?.active||onShift(c,a.id)||conflict(a,p))return null;
 }
 const helpers=[id],chosen=assigned(c,project);
 // At most two representatives matter to a client. Avoid searching a
 // long product history again for each style and allocation.
 const team={...c,archive:chosen?[chosen]:[]};
 if(draft&&c.count>=2){
   const roles=new Set([role(team,project)]);
   if(id)helpers.push(null);
   for(const a of c.archive){
     if(!a.active||onShift(c,a.id)||conflict(a,p)||roles.has(roleOf(a)))continue;
     roles.add(roleOf(a));
     team.archive.push(a);
     helpers.push(a.id);
     if(roles.has(0)&&roles.has(2))break;
   }
 }
 function result(candidate,repair=false){
   const {score,defect}=evaluate(team,repair?{...candidate,fixed:true}:candidate);
   const units=(draft?work(team,candidate):candidate.left)+(repair?cleanup(team,candidate):0);
   return {score,defect,units};
 }
 function assess({score,defect,units},portion){
   const eta=seconds(units,tf*portion/100);
   return {score,defect,eta,due,...acceptance(b,score,due,eta)};
 }
 const q=assess(result(project),share);
 q.fix=q.defect?assess(result(project,true),share):null;
 q.warning=!Number.isFinite(q.eta)?'Включи ПК':q.late?'Не успеем в срок':
   !q.meets?'Не хватает баллов':q.tight?'Мало времени на сдачу':'';
 q.suggestion=null;
 const engineer=draft&&helpers.find(helper=>helper&&role(team,{helper})===2);
 q.minHelperId=draft?engineer||null:id;
 const units=draft?work(team,{...p,helper:q.minHelperId}):p.left;
 q.minTF=!units?0:due===null?1:due<=handover?Infinity:Math.floor(units/(due-handover))+1;
 if(q.ok&&!q.tight||!tf||due===0)return q;
 // Keep the current recipe if possible. Only one helper per role can
 // change the outcome. Reuse the benchmark for non-preset tasks.
 const styles=[p.points];
 if(draft){
   for(const points of [...modes,targetFor(p,example(p)[5])]){
     if(!styles.some(a=>a.every((n,i)=>n===points[i])))styles.push(points);
   }
 }
 let best=Infinity;
 for(const helper of helpers)for(const points of styles){
   const candidate={...p,helper,points};
   let outcome=result(candidate);
   const repair=outcome.score<b.min&&!!outcome.defect;
   if(repair)outcome=result(candidate,true);
   if(outcome.score<b.min)continue;
   const mode=modes.findIndex((_,i)=>matches(candidate,i));
   for(const portion of shares){
     if(portion<share)continue;
     const row=assess(outcome,portion);
     if(!row.ok||row.tight&&q.ok)continue;
     // Prefer a safe margin, then fewer changes. Break ties in favour
     // of keeping the helper, preset styles and avoiding a second pass.
     const changes=(helper!==id)+(points!==p.points)+(portion!==share)+Number(repair);
     const cost=(row.tight?1000:0)+changes*100+(helper!==id?20:0)+
       (mode<0&&points!==p.points?10:0)+(repair?5:0)+(portion-share)/25;
     if(cost>=best)continue;
     best=cost;
     q.suggestion={...row,mode,points:points.slice(),helperId:helper,share:portion,repair};
   }
 }
 return q;
}
// Client work competes with the public services for the same park.
// A live request has no backlog: only answers delivered now are billed.
const territories=[
 {scale:1,target:50000,required:1,prize:50000},
 {scale:15,target:900000,required:2,prize:680000},
 {scale:160,target:7500000,required:3,prize:5000000}
];
const clientOpen=s=>!s.legacy&&s.room>=1&&s.company?.demo?.best===3;
const emptyBook=()=>({level:0,slots:[null,null,null],progress:territories.map(()=>[0,0,0])});
function tierLock(s,level,tier){
 if(!clientOpen(s))return 'Покажи три ИИ на демо-дне';
 if(level<tier)return tier===1?'Заверши городской заказ':'Выполни два заказа по стране';
 return tier===2&&s.room<2?'Переезжай в серверную':'';
}
const liveBroadcast=(index,tier)=>index===2&&tier===2;
function eligible(a,index,tier){
 if(!a?.active||a.contract||a.sold)return 'Выбери работающий ИИ';
 if(liveBroadcast(index,tier)&&a.points[index]<4)return 'Нужно 250 мс · скорость 4';
 return a.score<7?'Нужно от 7/10':a.points[index]<3?D.skills[index]+' · нужно от 3':'';
}
// Use the actual release rubric, with a repair if needed. In a 250 ms
// broadcast the two remaining points are always optimal split 1+1.
function clientStyle(s,index,tier,id){
 const c=s.company;
 if(!int(index,2)||!int(tier,2)||!int(id))return null;
 const a=id&&c.archive.find(a=>a.active&&a.id===id);
 if(id&&!a)return null;
 const p=draft(c,null,a||null);
 if(!a)p.topic=p.audience=index;
 const points=liveBroadcast(index,tier)?[1,1,4]:targetFor(p,example(p)[5]);
 while(points[index]<3){
   const donor=points.findIndex((n,i)=>i!==index&&n===Math.max(...points.filter((_,j)=>j!==index)));
   points[donor]--;points[index]++;
 }
 const score=evaluate(c,{...p,points,fixed:true}).score;
 const tester=score===6?c.archive.find(a=>a.active&&roleOf(a)===0)?.id||0:0;
 return {points,score,tester,possible:score>=7||!!tester};
}
function loadFor(a,index,tier){
 const b=D.businesses[index];
 const demand=b.demand*territories[tier].scale,baseRate=b.rates[tier];
 const quality=1+(a.score-7)*.05+(a.points[index]-3)*.1;
 return {index,tier,demand,need:demand/b.speed,baseRate,quality};
}
function countDone(book,tier){
 return book.progress.filter(row=>row[tier]>=territories[tier].target).length;
}
function clients(s,tf){
 const c=s.company,book=c.clients||emptyBook(),level=book.level;
 const z=stats(s,tf),available=clientOpen(s);
 const products=c.archive.filter(a=>a.active&&!a.contract&&!a.sold);
 const tiers=territories.map((t,i)=>({...t,name:D.regions[i],locked:tierLock(s,level,i)}));
 const slots=D.businesses.map((b,index)=>{
   const entry=book.slots[index],line=entry?.line??null,tier=entry?.tier??null;
   const product=products.find(a=>a.line===line)||null;
   const q=product&&z.streams.find(a=>a.id===product.id);
   const progress=book.progress[index].slice(),served=q?.client?.served||0;
   const eta=entry?seconds(tiers[tier].target-progress[tier],served):Infinity;
   return {index,name:b.name,skill:D.skills[index],line,tier,product,progress,eta,
     reason:entry?eligible(product,index,tier):'',assisting:!!q?.assisting,
     demand:0,served:0,need:0,rate:0,baseRate:0,quality:0,income:0,tf:0,speedBonus:false,...q?.client};
 });
 const goal=level>=3?null:{...tiers[level],tier:level,count:countDone(book,level),done:false};
 return {available,level,slots,tiers,products,goal,income:slots.reduce((n,a)=>n+a.income,0),
   companyIncome:z.income,serving:z.serving};
}
function assignment(s,index,tier,id){
 const c=s.company,book=c.clients||emptyBook();
 if(!clientOpen(s)||!int(index,2)||!int(id)||id&&!int(tier,2))return {reason:'Клиент недоступен'};
 const a=id&&c.archive.find(a=>a.id===id);
 const reason=id?onShift(c,id)?shiftBusy:tierLock(s,book.level,tier)||eligible(a,index,tier):'';
 if(reason)return {reason};
 const slots=book.slots.slice(),from=id?slots.findIndex(t=>t?.line===a.line):-1;
 if(from>=0)slots[from]=null;
 slots[index]=id?{line:a.line,tier}:null;
 return {reason,from,book:{...book,slots}};
}
function clientPlan(s,tf,index,tier,id){
 const {reason,book,from}=assignment(s,index,tier,id);
 const before=stats(s,tf).income;
 if(reason)return {ok:false,reason,from:-1,before,companyIncome:before,slot:null};
 const after=clients({...s,company:{...s.company,clients:book}},tf);
 return {ok:true,reason,from,before,companyIncome:after.companyIncome,slot:after.slots[index]};
}
function serveClients(s,z,dt){
 const c=s.company,book=c.clients;
 for(const {client} of z.streams)if(client?.served){
   const {index,tier,served}=client,cap=territories[tier].target;
   const n=book.progress[index][tier]+served*dt;
   book.progress[index][tier]=n>=cap-1e-6?cap:n;
 }
 const t=territories[book.level];
 if(t&&countDone(book,book.level)>=t.required){
   book.level++;
   c.tech=Math.max(c.tech,Math.min(4,book.level+2));
   s.cash+=t.prize;
 }
}
function restoreClients(s,c,raw){
 if(!raw||!clientOpen({...s,company:c}))return;
 const book=emptyBook(),used=new Set();
 for(const [tier,t] of territories.entries()){
   if(tier>book.level||tier===2&&s.room<2)break;
   for(let i=0;i<3;i++)book.progress[i][tier]=limit(raw.progress?.[i]?.[tier],t.target);
   // Historical milestones never credit the wallet on load.
   if(countDone(book,tier)>=t.required)book.level++;
 }
 c.tech=Math.max(c.tech,Math.min(4,book.level+2));
 for(let i=0;i<3;i++){
   const slot=raw.slots?.[i];
   if(!slot||!int(slot.tier,2)||tierLock({...s,company:c},book.level,slot.tier)||used.has(slot.line))continue;
   if(c.archive.some(a=>a.active&&!a.contract&&!a.sold&&a.line===slot.line)){
     used.add(slot.line);
     book.slots[i]={line:slot.line,tier:slot.tier};
   }
 }
 c.clients=book;
}
// A paid subscription is a live service. It only uses TF left after
// ordinary answers, clients, training, the Festival and queue catch-up.
// One global settlement every 12 active seconds, never while offline.
const cycleSeconds=12;
const territoriesPaid=[
 ['Город',120,[.18,.33,.54]],
 ['Страна',1800,[.36,.68,1.12]],
 ['Мир',38000,[2,4,7]],
 ['Дата-центр',230000,[5,9,15]],
 ['Пустыня',2600000,[11,23,38]]
];
const tierFor=s=>s.room===4&&!s.company?.site?.debt?4:s.room>=3?3:s.room>=2?2:s.company?.clients?.level>=1?1:0;
const emptySubscriber=(best=0,seen=false)=>({line:0,price:1,users:0,seen,best,credit:0,reach:0,online:0});
const emptySubscriptions=()=>({left:cycleSeconds,round:0,slots:D.audiences.map(()=>emptySubscriber())});
function rateCard(s,index,entry){
 const [,market,prices]=territoriesPaid[tierFor(s)],{price,users,best}=entry;
 return {index,name:D.audiences[index],skillIndex:index,market,prices,price,rate:prices[price],product:null,
   users,served:0,share:0,blitz:market,best,skill:0,score:0,tf:0,need:0,income:0,limited:false,next:0,
   delta:0,counter:false,reason:''};
}
function paidTraffic(s,streams,live,budget,offline){
 const book=s.company.subscriptions,items=[];
 let requested=0,tf=0,income=0;
 for(const [i,q] of streams.entries()){
   const a=live[i],index=a.audience,entry=book.slots[index];
   if(entry.line!==a.line)continue;
   const b=rateCard(s,index,entry);
   b.product=a;b.skill=a.points[index];b.score=a.score;
   b.speed=(10+2*a.points[2])/load(a);
   b.need=b.users/b.speed;
   if(!q.assisting)requested+=b.need;
   q.subscription=b;
   items.push({q,b,entry});
 }
 const ratio=requested&&!offline?Math.min(1,Math.max(0,budget)/requested):0;
 let floorTF=0,growthTF=0;
 for(const {q,b,entry} of items){
   const {index,market,price,rate,score,skill,users}=b;
   b.served=q.assisting?0:Math.floor(users*ratio+1e-8);
   b.limited=b.served<users;
   b.share=b.served/market;
   b.blitz=market-b.served;
   // A partly processed last request occupies its share of capacity but
   // does not pay. Never resell this fraction as spare rental capacity.
   b.tf=q.assisting?0:b.need*ratio;
   b.income=b.served*rate;
   tf+=b.tf;income+=b.income;q.tf+=b.tf;q.income+=b.income;
   // Blitz discounts its plans when we lead. A proportional response
   // avoids a hard oscillation at exactly half the audience.
   const response=Math.max(0,(b.share-.5)*.35);
   b.counter=response>0;
   const hot=index===s.company.subscriptions.round%3;
   const appeal=[52,34,5][price]+(score-7)*[3,6,10][price]+(skill-2)*[5,8,7][price]+(hot?6:0)+(b.product.arch==='memory'?16:0);
   b.hot=hot;
   b.target=Math.round(market*Math.min(.94,Math.max(.01,appeal/100-response)));
   // Retain only served users. Share the next round of admissions
   // across real headroom, avoiding alternating overload and rebound.
   b.credit=b.limited?Math.min(b.served,b.target):(users+b.target)/2;
   floorTF+=Math.min(b.served,b.credit)/b.speed;
   growthTF+=Math.max(0,b.credit-b.served)/b.speed;
 }
 const room=growthTF?limit((budget-floorTF)/growthTF,1):0;
 for(const {q,b,entry} of items){
   const {users,score,price,skill,hot,index}=b;
   if(b.credit>b.served)b.credit=b.served+(b.credit-b.served)*room;
   const online=entry.online+(b.served?book.left:0);
   b.next=renew(entry.credit+b.credit*book.left,online);
   b.delta=b.next-users;
   b.capped=room<1&&b.target>users&&b.delta<=0;
   b.reason=q.assisting?'ИИ занят другой работой':b.limited?'Не хватает мощности':
     b.capped?'Для роста нужна мощность':
     score<7?'Низкая оценка · обнови ИИ':skill<3?'Усиль навык · '+D.skills[index]:
     b.counter?'Блиц отвечает скидкой':price===2&&b.delta<0?'Часть людей отпугнула цена':
     hot?'Спрос на эту подписку вырос':b.delta<0?'Блиц предложил условия выгоднее':b.delta?'Людям нравится ИИ и цена':'Спрос стабилен';
 }
 return {tf,income};
}
// A service that was completely dark for most of the round needs a
// trial before it can grow. A single frame of uptime cannot earn a crowd.
function renew(credit,online){
 return online<cycleSeconds/2-1e-8?1:Math.max(1,Math.round(credit/cycleSeconds+1e-8));
}
function settleSubscriptions(c,z,dt){
 const book=c.subscriptions;
 for(const q of z.streams){
   const b=q.subscription;
   if(!b)continue;
   const entry=book.slots[b.index];
   entry.credit+=b.credit*dt;
   entry.reach+=b.share*dt;
   if(b.served)entry.online+=dt;
 }
 book.left-=dt;
 if(book.left>1e-8)return;
 for(const slot of book.slots){
   if(!slot.line)continue;
   slot.best=Math.max(slot.best,Math.min(1,Math.round(slot.reach/cycleSeconds*1e9)/1e9));
   slot.users=renew(slot.credit,slot.online);slot.online=0;
   slot.credit=0;slot.reach=0;
 }
 book.round++;book.left=cycleSeconds;
}
function subscriptions(s,z){
 const available=clientOpen(s),c=s.company,book=c?.subscriptions||emptySubscriptions();
 const products=available?c.archive.filter(a=>a.active):[];
 const tier=tierFor(s),slots=book.slots.map((entry,index)=>
   z.company?.streams.find(q=>q.subscription?.index===index)?.subscription||rateCard(s,index,entry));
 return {available,products,tier,name:territoriesPaid[tier][0],left:book.left,round:book.round,slots,
   leaders:slots.filter(b=>b.share>.5).length,best:slots.map(b=>b.best),
   income:slots.reduce((n,b)=>n+b.income,0),companyIncome:z.income,rentIncome:z.rentIncome,
   serving:slots.reduce((n,b)=>n+b.tf,0)};
}
function subscriptionOffer(s,index,id,price,z){
 if(!clientOpen(s))return {reason:'Заверши демо-день'};
 if(!int(index,2)||!int(id)||id&&!int(price,2))return {reason:'Проверь условия подписки'};
 const c=s.company,a=id&&c.archive.find(t=>t.active&&t.id===id&&t.audience===index);
 if(id&&!a)return {reason:'Выбери ИИ для этой аудитории'};
 if(id&&onShift(c,id))return {reason:shiftBusy};
 const old=c.subscriptions||emptySubscriptions(),entry=old.slots[index];
 const slots=old.slots.slice();
 if(!id)slots[index]=emptySubscriber(entry.best,entry.seen);
 else if(a.line===entry.line){
   const {rate,prices}=rateCard(s,index,entry);
   // Existing customers do not all accept a more expensive plan.
   const transfer=Math.min(1,rate/prices[price]);
   const paid=z.company.streams.find(q=>q.id===a.id)?.subscription?.served||0;
   const base=transfer<1?paid:entry.users;
   slots[index]={...entry,price,users:Math.max(1,Math.floor(base*transfer+1e-8)),credit:entry.credit*transfer};
 }else{
   const {market}=rateCard(s,index,entry);
   const users=entry.seen?1:Math.round(market*[.20,.15,.08][price]);
   // Preserve the initial base for the part of the cycle before launch.
   // Only actual paid traffic contributes to the leadership record.
   slots[index]={...emptySubscriber(entry.best,true),line:a.line,price,users,credit:users*(cycleSeconds-old.left),online:cycleSeconds-old.left};
 }
 return {book:{...old,slots},reason:''};
}
function restoreSubscriptions(s,c,raw){
 if(!raw||!Array.isArray(raw.slots)||!clientOpen({...s,company:c}))return;
 const book=emptySubscriptions();
 book.left=raw.left>1e-8&&raw.left<=cycleSeconds&&Number.isFinite(raw.left)?raw.left:cycleSeconds;
 book.round=int(raw.round)?raw.round:0;
 for(const [i,base] of book.slots.entries()){
   const v=raw.slots[i];
   if(!v)continue;
   base.best=limit(v.best,1);base.seen=!!(v.seen||v.line||base.best);
   if(!int(v.price,2)||!v.line||!c.archive.some(a=>a.active&&a.line===v.line&&a.audience===i))continue;
   const max=territoriesPaid.at(-1)[1];
   Object.assign(base,{line:v.line,price:v.price,users:int(v.users,max)&&v.users?v.users:1,
     credit:limit(v.credit,max*cycleSeconds),reach:limit(v.reach,cycleSeconds),online:limit(v.online,cycleSeconds)});
 }
 c.subscriptions=book;
}

// Festival tenders freeze the original release and sponsor package at bid
// time. The live event, in contrast, pays only for real on-air viewers.
const packages=['Скидка','Обычный','Премиум'];
const fees=[4e6,10e6,18e6],advance=180e6,prize=100e6,continuity=20e6;
const power=(score,points,price)=>score+2*points+[3,0,-2][price];
const rivals=[
 [[9,3,1],[9,3,2],[7,4,0]],
 [[9,3,0],[9,3,1],[9,3,2]],
 [[9,3,2],[9,3,0],[9,3,1]]
];
const phaseTime=6,peakTime=phaseTime*3;
const peaks=['Билеты','Гид','Прямой эфир'].map((name,index)=>{
 const speed=[12,8,10][index],rate=[.8,1.25,1][index];
 const phases=[[20000,56000,16000],[30000,80000,22000],[36000,90000,24000]][index]
   .map(need=>({seconds:phaseTime,need,demand:need*speed}));
 return {name,index,skill:D.skills[index],seconds:peakTime,phases,rate};
});
const total=peaks.flatMap(a=>a.phases).reduce((n,a)=>n+a.demand*a.seconds,0);
const festivalOpen=s=>clientOpen(s)&&s.company.clients?.level===3;
const newLive=(best=0)=>({index:0,left:peakTime,id:0,share:25,mine:0,blitz:0,best,loyal:true,reward:0});
const newFestival=()=>({round:1,bids:[null,null,null],reward:0,best:0,live:newLive()});
function lot(round,index){
 const [score,points,price]=rivals[(round-1)%rivals.length][index];
 const {name,skill}=peaks[index];
 return {index,name,skill,score,points,price,rival:power(score,points,price)};
}
function offerBid(f,a,index,price){
 const {id,line,name,version,score}=a,skill=a.points[index];
 const strength=power(score,skill,price),rival=lot(f.round,index).rival;
 const win=strength>rival;
 return {ok:true,reason:'',index,id,line,name,version,...edition(a),skill,score,price,power:strength,rival,win,fee:win?fees[price]:0};
}
function bid(s,index,id,price){
 const c=s.company,f=c?.festival||newFestival();
 const a=c?.archive.find(a=>a.id===id&&a.active&&!a.sold&&!a.contract);
 const reason=!festivalOpen(s)||!int(index,2)||!int(price,2)?'Тендер недоступен':
   f.bids[index]?'Лот уже разыгран':onShift(c,id)?shiftBusy:!a?'Выбери работающий ИИ':
   f.bids.some(b=>b?.line===a.line)?'Этот ИИ уже участвовал':
   f.bids.some(b=>b?.price===price)?'Пакет уже использован':'';
 return reason?{ok:false,reason}:offerBid(f,a,index,price);
}
function phaseIndex(left){
 return left>2*phaseTime?0:left>phaseTime?1:2;
}
function liveBlock(s,f,tf){
 return !festivalOpen(s)||f.best<2?'Выиграй тендер':s.room<3?'Переезжай в дата-центр':
   s.company.shift?.stage==='running'?'Дождись конца смены':f.live.index===3?'Фестиваль завершён':s.buildLeft?'Строительство идёт':s.company.project?'Заверши проект или отмени его':!tf?'Включи ПК':'';
}
function festival(s,tf){
 const c=s.company,f=c?.festival||newFestival(),{round,bids,best,reward,live}=f;
 const shift=phaseIndex(live.left),products=c?.archive.filter(a=>a.active&&!a.sold&&!a.contract)||[];
 const reason=liveBlock(s,f,tf);
 const won=live.index===3&&live.mine>total/2,tied=live.index===3&&live.mine===total/2;
 return {available:festivalOpen(s),products,round,best,won:best>=2,finished:bids.every(Boolean),
   lots:peaks.map((_,i)=>lot(round,i)),prices:packages,fees,advance,bids,wins:bids.filter(a=>a?.win).length,reward,
   live:{...live,won,tied,champion:live.best>.5,winner:live.index!==3?'':won?'player':tied?'tie':'blitz',
     available:!reason,reason,shift,product:products.find(a=>a.id===live.id)||null,running:!!live.id,
     done:live.index===3,total,shares,prize,continuity,phaseLeft:live.left-(2-shift)*phaseTime,
     peaks:peaks.map((p,i)=>({...p,...p.phases[i===live.index?shift:0],seconds:peakTime}))}};
}
function audience(c,tf){
 const live=c.festival?.live;
 if(!tf||!live?.id||c.project)return null;
 const a=c.archive.find(a=>a.id===live.id&&a.active);
 if(!a)return null;
 const {index,left,share}=live,event=peaks[index],shift=phaseIndex(left);
 const {need,demand}=event.phases[shift],reserve=tf*share/100;
 const skill=a.points[index];
 const quality=Math.min(1,(a.score+2*skill)/16)*Math.min(1,skill/3);
 const ratio=quality*Math.min(1,reserve/need),mine=demand*ratio;
 return {tf:reserve,mine,blitz:demand-mine,quality,ratio,need,demand,income:mine*event.rate,
   phaseLeft:left-(2-shift)*phaseTime};
}
function peak(s,tf,id,share){
 const c=s.company,f=c?.festival||newFestival();
 const reason=liveBlock(s,f,tf)||(!shares.includes(share)?'Выбери долю':
   !c.archive.some(a=>a.id===id&&a.active&&!a.sold&&!a.contract)?'Выбери работающий ИИ':'');
 if(reason)return {ok:false,reason};
 const live={...f.live,id,share};
 const z=stats({...s,company:{...c,festival:{...f,live}}},tf);
 return {ok:true,reason,...z.festival};
}
// Frame accumulation can put a tied result a fraction of a viewer above
// halfway. Persist a canonical tie so a later real win still gets its prize.
const recordShare=n=>Math.abs(n-.5)<1e-10 ? .5 : limit(n,1);
function finishFestival(v){
 const share=recordShare(v.mine/total);
 if(share===.5)v.mine=total/2;
 v.blitz=total-v.mine;
 const first=share>.5&&v.best<=.5;
 v.best=Math.max(v.best,share);
 return first?prize+(v.loyal?continuity:0):0;
}
function advancePeak(s,q,dt){
 const v=s.company.festival.live;
 v.mine+=q.mine*dt;v.blitz+=q.blitz*dt;
 if(!q.loyal)v.loyal=false;
 v.left-=dt;
 if(dt===q.phaseLeft)v.left=Math.round(v.left);
 if(v.left>0)return;
 v.id=0;
 v.index++;
 v.left=v.index===3?0:peakTime;
 if(v.index<3)return;
 v.reward=finishFestival(v);
 if(v.best>.5)s.company.tech=Math.max(7,s.company.tech);
 s.cash+=v.reward;
}
function festivalAct(s,key,arg,tf){
 if(!festivalOpen(s))return 'Тендер недоступен';
 const c=s.company,f=c.festival||newFestival();
 if(key==='aiBidLot'){
   const b=bid(s,arg?.index,arg?.id,arg?.price);
   if(!b.ok)return b.reason;
   f.bids[b.index]=b;
   if(f.bids.every(Boolean)){
     const wins=f.bids.filter(a=>a.win).length;
     if(wins>=2&&f.best<2){
       f.reward=advance+f.bids.reduce((sum,a)=>sum+a.fee,0);
       s.cash+=f.reward;
       c.tech=6;
     }
     f.best=Math.max(f.best,wins);
   }
 }else if(key==='aiTenderReset'){
   f.round=f.round%1e9+1;
   f.bids=[null,null,null];f.reward=0;
 }else if(key==='aiPeak'){
   const {id,share}=arg||{};
   const q=peak(s,tf,id,share);
   if(!q.ok)return q.reason;
   Object.assign(f.live,{id,share});
 }else{
   if(f.best<2||s.room<3)return 'Выиграй тендер';
   f.live=newLive(f.live.best);
 }
 c.festival=f;
 return '';
}
function restoreFestival(s,c,raw){
 if(!raw||!festivalOpen({...s,company:c}))return;
 const f=newFestival();
 if(int(raw.round)&&raw.round)f.round=raw.round;
 for(let i=0;i<3;i++){
   const b=raw.bids?.[i],a=b&&c.archive.find(a=>a.id===b.id&&!a.contract&&!a.sold);
   if(!a||!int(b.price,2)||f.bids.some(t=>t?.line===a.line||t?.price===b.price))continue;
   f.bids[i]=offerBid(f,a,i,b.price);
 }
 const wins=f.bids.every(Boolean)?f.bids.filter(a=>a.win).length:0;
 f.best=Math.max(wins,int(raw.best,3)?raw.best:0);
 if(f.best>=2){
   c.tech=6;
   if(wins>=2&&raw.reward)f.reward=advance+f.bids.reduce((n,a)=>n+a.fee,0);
   const v=raw.live;
   if(s.room>=3&&int(v?.index,3)){
     const l=f.live;
     l.index=v.index;
     l.left=l.index===3?0:limit(v.left,peakTime)||peakTime;
     if(shares.includes(v.share))l.share=v.share;
     if(l.index<3&&!c.project&&c.archive.some(a=>a.id===v.id&&a.active))l.id=v.id;
     l.mine=limit(v.mine,total);l.blitz=limit(v.blitz,total-l.mine);
     l.loyal=v.loyal===true;
     l.best=recordShare(v.best);
     if(l.index===3){
       finishFestival(l);
       if(v.reward&&l.mine>total/2)l.reward=prize+(l.loyal?continuity:0);
     }
   }
 }
 c.festival=f;
}
// A shift is one real allocation, never an independent source of TF.
// The first job has no deadline. Later jobs can make up lost ground
// by spreading the outstanding work over the time still on the clock.
const shiftsOpen=s=>clientOpen(s);
const onShift=(c,id)=>c?.shift?.stage==='running'&&c.shift.id===id;
const shiftBusy='ИИ на смене';
const shiftScopes=[
 [55,2],[1500,12],[29000,140],[112000,900],[1800000,2600],
 [2600000,8500],[8500000,14000],[48000000,26000],[180000000,42000]
];
const shiftTier=(s,z)=>s.room===4?(z.company.site?.rentLimit>=350000?8:z.company.site?.rentLimit>=150000?7:6):
 s.room===3?5:s.room===2?(s.company.clients?.level===3?4:3):Math.min(2,s.company.clients?.level||0);
const shiftLedger=()=>({stage:'idle',variant:0,bonus:0,risk:0,index:-1,step:0,id:0,left:0,remaining:0,earned:0,amount:0,
  best:[0,0,0],visits:[0,0,0],wins:[0,0,0],history:[],record:false,cancelled:false,success:false});
// Only a sequence of three accepted jobs advances this particular client.
// The locked brief travels with the story, even across moves and upgrades.
function nextBrief(d,index){
 const won=d.wins[index];
 return {variant:won%2,bonus:won?25:0};
}
function shiftTerms(index,step,tier,earned,a,{variant,bonus}){
 const [fee,base]=shiftScopes[tier],skill=(index+step+variant)%3;
 const skillValue=a?.points[skill]||0,score=a?.score||0;
 const points=[0,2,3][step],min=[0,7,8][step],duration=[7,10,12][step];
 const reward=Math.round(fee*[1,2,3.6][step]*(.5+skillValue*.1+score*.02)*(1+bonus/100));
 const risk=Math.floor(earned/2),tf=Math.max(1,Math.ceil(base*[1,1.7,2.5][step]*(a?load(a):1)));
 const reason=skillValue<points?D.skills[skill]+' · нужно от '+points:score<min?'Нужна оценка от '+min+'/10':'';
 return {index,step,tier,variant,bonus,skill,points,min,skillValue,score,duration,seconds:duration,reward,risk,tf,
   reason,success:!reason,...(a?{id:a.id,line:a.line,name:a.name,version:a.version,...edition(a)}:{})};
}
function shiftTraffic(c,tf,trainingTF,offline){
 const d=c.shift;
 if(offline||d?.stage!=='running')return null;
 const need=d.remaining/d.left,spare=Math.max(0,tf-trainingTF);
 const used=Math.min(spare,need);
 const rate=d.step?1:need?used/need:1;
 return {need,used,rate,eta:rate?d.left/rate:Infinity};
}
function shiftStatus(s,z,q,need,dormant=false){
 const tf=z.company.tf,spare=Math.max(0,tf-z.company.trainingTF);
 const rate=Math.min(1,spare/need),shortage=Math.max(0,need-spare);
 const share=[100,75,50,25].find(k=>tf*(1-k/100)+1e-8>=need)||0;
 const blocked=(!q.step||dormant)&&(!tf?'Включи ПК':!spare?'Уменьши долю обучения':'')||'';
 // A nearly finished training job may release its capacity in time.
 const training=z.company.trainingTF?z.company.eta:0;
 const capacity=tf*q.seconds-z.company.trainingTF*Math.min(training,q.seconds);
 const late=q.step&&capacity+1e-7<need*q.seconds;
 const reason=q.reason||(late?(!tf?'Включи ПК':share?'Снизь обучение до '+share+'%':'Добавь '+Math.ceil(shortage)+' TF'):'');
 let seconds=q.step?q.seconds:rate?q.seconds/rate:Infinity;
 if(!q.step&&training&&training<seconds&&tf)
   seconds=training+(q.seconds*need-spare*training)/Math.min(tf,need);
 return {...q,tf:need,used:Math.min(spare,need),rate,shortage,share,blocked,
   seconds,reason,success:!reason&&!blocked};
}
function shifts(s,z){
 const c=s.company,available=shiftsOpen(s),d=c?.shift||shiftLedger();
 const products=available?c.archive.filter(a=>a.active&&!a.contract&&!a.sold):[];
 const slots=available?[0,1,2].map(index=>{
   const locked=d.index===index&&(d.stage==='running'||d.stage==='choice');
   return shiftTerms(index,locked?d.step:0,locked?d.tier:shiftTier(s,z),
     locked?d.earned:0,null,locked?d:nextBrief(d,index));
 }):[];
 const active=d.stage==='running',last=d.history.at(-1);
 const info={...d,available,products,slots,risk:d.stage==='choice'?Math.floor(d.earned/2):d.risk||0,name:last?.name||'',reason:last?.reason||'',blocked:''};
 if(active){
   const q=shiftTerms(d.index,d.step,d.tier,d.earned,products.find(a=>a.id===d.id),d);
   const status=shiftStatus(s,z,{...q,seconds:d.left},d.remaining/d.left);
   return {...info,...status,seconds:q.duration,left:d.left,eta:status.seconds};
 }
 return info;
}
function shiftQuote(s,index,id,z){
 const c=s.company,d=c?.shift||shiftLedger(),a=c?.archive.find(a=>a.id===id&&a.active&&!a.sold&&!a.contract);
 const reason=!shiftsOpen(s)?'Пройди демо-день':!int(index,2)?'Выбери клиента':
   d.stage==='running'?'Смена уже идёт':d.stage==='choice'&&d.index!==index?'Сначала забери заработанное':
   !a?'Выбери работающий ИИ':c.festival?.live.id?'Дождись конца эфира':
   c.project?.helper===id||c.project?.line===a.line?'ИИ занят разработкой':
   s.buildLeft&&c.site?.history[s.build]?.id===id?'ИИ на стройке':
   c.big?.run?.field?.id===id?'ИИ занят большим проектом':'';
 if(!a||!shiftsOpen(s)||!int(index,2))return {ok:false,reason};
 const next=d.stage==='choice';
 let tier=next?d.tier:shiftTier(s,z),q;
 // A first task at a small installation uses a smaller brief, never an
 // overnight calculation. The quoted tier stays locked through this step.
 do{
   q=shiftTerms(index,next?d.step:0,tier,next?d.earned:0,a,next?d:nextBrief(d,index));
 }while(!next&&tier-->0&&q.tf>Math.max(1,z.company.tf-z.company.trainingTF)*2);
 if(reason)return {...q,ok:false,reason};
 const v=shiftStatus(s,z,q,q.tf,true);
 return {...v,ok:!v.blocked,reason:v.blocked||v.reason};
}
function startShift(s,q){
 const c=s.company,old=c.shift||shiftLedger();
 const d=old.stage==='choice'?old:{...shiftLedger(),best:old.best,visits:old.visits,wins:old.wins};
 delete d.studyLine;
 c.shift=Object.assign(d,{stage:'running',variant:q.variant,bonus:q.bonus,index:q.index,step:q.step,id:q.id,tier:q.tier,
   left:q.duration,remaining:q.duration*q.tf,risk:q.risk,success:false});
}
function payShift(s,d,amount,cancelled=false){
 const i=d.index;
 delete d.studyLine;
 d.amount=amount;d.risk=0;d.stage='result';d.cancelled=cancelled;
 d.record=d.best[i]<amount;
 if(d.record)d.best[i]=amount;
 d.visits[i]++;
 if(d.step===2&&d.success)d.wins[i]++;
 s.cash+=amount;
}
function finishShift(s,d,cancelled=false){
 const a=s.company.archive.find(a=>a.id===d.id);
 const q=shiftTerms(d.index,d.step,d.tier,d.earned,a,d);
 const reason=cancelled?'Смена прервана':q.reason||(d.remaining>1e-6?'Не хватило мощности':'');
 const success=!reason,amount=d.earned+(success?q.reward:-q.risk);
 d.history.push({...q,reason,success,amount});
 Object.assign(d,{left:0,remaining:0,success});
 if(success)d.earned=amount;
 if(success&&d.step<2){d.stage='choice';d.step++;d.risk=Math.floor(amount/2)}
 else payShift(s,d,amount,cancelled);
}
function shiftAct(s,key,arg,z){
 const d=s.company.shift;
 if(key==='aiShift'){
   const q=shiftQuote(s,arg?.index,arg?.id,z);
   if(!q.ok)return q.reason;
   startShift(s,q);
 }else if(key==='aiCashShift'){
   if(d?.stage!=='choice')return 'Нет выплаты';
   d.step--;payShift(s,d,d.earned);
 }else{
   if(d?.stage!=='running')return 'Сейчас нет смены';
   finishShift(s,d,true);
 }
 return '';
}
function advanceShift(s,q,dt){
 const d=s.company.shift;
 d.left=dt+1e-9>=q.eta?0:Math.max(0,d.left-dt*q.rate);
 d.remaining=Math.max(0,d.remaining-q.used*dt);
 if(!d.left){
   if(q.used+1e-7>=q.need)d.remaining=0;
   finishShift(s,d);
 }
}
// Recreate quotes from archived versions, never trust a stored payout or
// run settlement twice. Earlier actors may have been replaced or retired.
function restoreShift(s,raw){
 const c=s.company;
 if(!raw||!shiftsOpen(s)||!int(raw.index,2)||!int(raw.step,2)||
   !['choice','running','result'].includes(raw.stage)||!Array.isArray(raw.history))return;
 const d=shiftLedger();
 d.index=raw.index;
 for(const key of ['best','visits','wins']){
   if(!Array.isArray(raw[key])||raw[key].length!==3||!raw[key].every(n=>int(n,2e9)))return;
   d[key]=raw[key].slice();
 }
 const done=raw.stage==='result',count=raw.step+Number(done);
 if(raw.history.length!==count||raw.stage==='choice'&&!count)return;
 // Pre-story saves already quote the original brief. Newer saves retain
 // its variant and scale; only the next complete shift may change them.
 if(raw.variant!==undefined){
   if(!int(raw.variant,1)||![0,25].includes(raw.bonus))return;
   d.variant=raw.variant;d.bonus=raw.bonus;
 }
 if(raw.stage==='choice'&&raw.studyLine&&c.archive.some(a=>a.active&&a.line===raw.studyLine))d.studyLine=raw.studyLine;
 for(const [i,h] of raw.history.entries()){
   const a=c.archive.find(a=>a.id===h?.id&&!a.contract&&!a.sold);
   if(!a||!int(h.tier,shiftScopes.length-1)||typeof h.success!=='boolean')return;
   if(raw.variant!==undefined&&h.tier!==raw.tier)return;
   const q=shiftTerms(d.index,i,h.tier,d.earned,a,d);
   const last=done&&i===raw.step;
   if(h.success?(!q.success||last&&raw.cancelled):!last)return;
   if(!h.success&&!i&&!raw.cancelled)return;
   const amount=d.earned+(h.success?q.reward:-q.risk);
   const reason=h.success?'':raw.cancelled?'Смена прервана':q.reason||'Не хватило мощности';
   if(h.amount!==amount||h.reward!==q.reward||h.risk!==q.risk)return;
   d.history.push({...q,success:h.success,amount,reason});
   if(h.success)d.earned=amount;
 }
 if(raw.earned!==d.earned)return;
 const last=d.history.at(-1);
 d.step=raw.step;
 if(raw.stage==='running'){
   const a=c.archive.find(t=>t.id===raw.id&&t.active);
   if(!a||!int(raw.tier,shiftScopes.length-1)||c.project?.line===a.line||c.project?.helper===raw.id||
      c.festival?.live.id||s.buildLeft&&c.site?.history[s.build]?.id===a.id||c.big?.run?.field?.id===a.id)return;
   const q=shiftTerms(d.index,d.step,raw.tier,d.earned,a,d);
   if(!Number.isFinite(raw.left)||raw.left<=0||raw.left>q.duration||
      !Number.isFinite(raw.remaining)||raw.remaining<=0||raw.remaining>q.duration*q.tf+1e-5||
      raw.remaining+1e-5<raw.left*q.tf||!q.step&&Math.abs(raw.remaining-raw.left*q.tf)>1e-5)return;
   Object.assign(d,{id:raw.id,tier:q.tier,left:raw.left,remaining:raw.remaining,risk:q.risk});
 }else{
   Object.assign(d,{id:last.id,tier:last.tier,success:last.success,risk:done?0:Math.floor(d.earned/2)});
   if(done)Object.assign(d,{amount:last.amount,cancelled:!!raw.cancelled,record:!!raw.record});
 }
 d.stage=raw.stage;
 c.shift=d;
}


// Only accepted requests pay. Reserve a fraction for the current build,
// then split the rest across products in proportion to their TF demand.
function stats(s,tf,offline=false){
 const c=s.company,p=c.project,trend=market(s);
 const builder=s.buildLeft&&c.site?.history[s.build]?.id;
 const running=p?.stage==='training'&&!(offline&&p.contract);
 const trainingTF=running?tf*(c.tech<0?1:c.share/100):0;
 const eta=running?seconds(p.left,trainingTF):0;
 const shift=shiftTraffic(c,tf,trainingTF,offline);
 const paused=offline||p?.stage==='event';
 let boundary=paused?Infinity:trend.left;
 if(running)boundary=Math.min(boundary,eta);
 if(shift)boundary=Math.min(boundary,shift.eta);
 const live=c.archive.filter(a=>a.active),niches=Array(9).fill(0);
 for(const a of live)niches[3*a.audience+a.topic]++;
 let requested=0,queued=0;
 const streams=live.map(a=>{
   const siblings=niches[3*a.audience+a.topic];
   const age=a.age,cycle=age<30?1:age<95?1.3:age<180?.9:.75;
   if(!paused&&age<180)boundary=Math.min(boundary,(age<30?30:age<95?95:180)-age);
   const demand=Math.max(a.edition===32&&a.users>0?1:0,Math.round(a.users*cycle*(trend.topic===a.topic?1.4:1)/siblings));
   const speed=(30+10*a.points[2])/(a.type?1.3:1)/load(a);
   // The helper works inside the training allocation. Its public endpoint
   // queues incoming requests instead of serving or billing them.
   const building=builder===a.id;
   const shifting=!!shift&&c.shift.id===a.id;
   const assisting=shifting||building||running&&p.helper===a.id;
   const need=assisting?0:demand/speed;
   if(!paused&&a.queue>0)queued+=need;
   const index=c.clients?.slots.findIndex(t=>t?.line===a.line)??-1;
   const client=index>=0&&!eligible(a,index,c.clients.slots[index].tier)?loadFor(a,index,c.clients.slots[index].tier):null;
   requested+=need+(client&&!assisting?client.need:0);
   return {id:a.id,demand,queue:a.queue,speed,need,assisting,building,shifting,client};
 });
 let income=0,serving=0;
 // Backlogs may only drain on spare capacity. Otherwise replaying a large
 // step as many frames can create new queues as another stream drains.
 const festival=offline?null:audience(c,tf);
 const budget=Math.max(0,tf-trainingTF-(festival?.tf||0)-(shift?.used||0));
 const ratio=requested?Math.min(1,budget/requested):0;
 const catchup=queued?limit((budget-requested)/queued,1):0;
 for(const [i,q] of streams.entries()){
   q.tf=q.need*(ratio+(q.queue>0?catchup:0));
   q.served=q.tf*q.speed;
   q.income=q.publicIncome=q.served*rates[live[i].audience]*(offline?.05:1);
   const b=q.client;
   if(b){
     const portion=q.assisting?0:ratio;
     b.tf=b.need*portion;
     b.served=b.demand*portion;
     b.speedBonus=b.index===2&&portion===1;
     b.rate=b.baseRate*b.quality*(b.speedBonus?1.5:1);
     b.income=b.served*b.rate*(offline?.05:1);
     q.tf+=b.tf;
     q.income+=b.income;
   }
   serving+=q.tf;
   income+=q.income;
   if(!paused&&q.served>q.demand+1e-7&&q.queue>0)boundary=Math.min(boundary,q.queue/(q.served-q.demand));
 }
 if(c.subscriptions){
   const paid=paidTraffic(s,streams,live,budget-serving,offline);
   income+=paid.income;serving+=paid.tf;
   if(!offline&&c.subscriptions.slots.some(a=>a.line)){
     boundary=Math.min(boundary,c.subscriptions.left);
     // Crossing from city to country changes the paid market immediately.
     if(!c.clients?.level)for(const {client:b} of streams)if(b?.served){
       const left=territories[0].target-c.clients.progress[b.index][0];
       if(left>0)boundary=Math.min(boundary,left/b.served);
     }
   }
 }
 if(festival){
   festival.companyIncome=income;
   festival.loyal=c.festival.live.loyal&&streams.some(q=>q.client?.served>0);
   serving+=festival.tf;
   income+=festival.income;
   boundary=Math.min(boundary,festival.phaseLeft);
 }
 if(shift)serving+=shift.used;
 return {tf,income,serving,trainingTF,eta,streams,boundary,festival,shift};
}
// Compare only steady-state service. Freeze market, age and audience,
// release all training capacity, and exclude backlogs across the park.
function compare(s,p,tf){
 if(!p?.version||p.contract)return null;
 const c=s.company,prior=recent(c,p);
 if(!prior?.active||prior.version!==p.version-1)return null;
 const archive=c.archive.filter(a=>a.active).map(a=>({...a,queue:0}));
 const index=archive.findIndex(a=>a.id===prior.id);
 const snapshot={...s,company:{...c,project:null,archive}};
 const before=stats(snapshot,tf).streams[index];
 Object.assign(archive[index],inherit(p),{points:p.points});
 archive[index].score=evaluate(c,p).score;
 const after=stats(snapshot,tf).streams[index];
 return {demand:before.demand,before,after};
}
const connected=s=>s.rigs.filter(r=>r.on&&r.wires.every(Boolean)&&!s.tripped[r.line]).length;
const concurrent=(z,pcs)=>z.trainingTF>0&&z.serving>0&&pcs>=2;
function tick(s,z,dt,offline=false){
 const c=s.company,p=c.project;
 if(!offline&&c.subscriptions?.slots.some(a=>a.line))settleSubscriptions(c,z,dt);
 if(!offline&&c.clients)serveClients(s,z,dt);
 if(!offline&&z.festival)advancePeak(s,z.festival,dt);
 if(z.shift)advanceShift(s,z.shift,dt);
 if(!offline&&p?.stage!=='event'){
   c.clock+=dt;
   c.refresh=Math.max(0,c.refresh-dt);
   if(p?.contract&&!p.planning)p.due=Math.max(0,p.due-dt);
   let stream=0;
   for(const a of c.archive){
     if(!a.active)continue;
     const q=z.streams[stream++];
     a.age+=dt;
     a.queue=limit(q.queue+(q.demand-q.served)*dt,3000);
     if(a.queue<1e-6)a.queue=0;
   }
 }
 if(z.trainingTF){
   if(!offline&&c.tech<2&&concurrent(z,connected(s)))c.tech=2;
   p.left=Math.max(0,p.left-z.trainingTF*dt);
   if(p.left<1e-7){p.left=0;p.stage='ready'}
 }
}
const promotion=1.4;
function launchUsers(s,p,score,prev){
 if(p.contract)return 0;
 const c=s.company,count=p.id?p.id-1:c.count;
 const hype=p.choice==='sponsor'?1.5:p.choice==='viral'?1.15:1;
 // A poor launch loses repeat visitors even when its hardware is fast.
 const depth=Math.min(1,(p.points[0]+p.points[1])/3);
 const retention=depth*(score<=6?(score/8)**3:1);
 const inherited=prev?Math.max(0,prev.users-(feedback(s,prev)?.bonus||0))*.35/useMemory(prev):0;
 const base=Math.max(1,Math.min(220,Math.round(((16+score*3.4)*(1+Math.min(1.2,count*.1))*hype+inherited)*retention)));
 return Math.round(base*(role(c,p)===1?promotion:1)*useMemory(p))+(feedback(s,p)?.bonus||0);
}
// Price a launch at today's market, excluding temporary catch-up and training
// on both sides. Keep the real archive for referrals and past helper effects.
function forecast(s,p,tf){
 if(!p||p.id||p.contract)return null;
 const c=s.company,prior=recent(c,p);
 if(p.version&&(!prior||prior.version!==p.version-1||prior.sold))return null;
 const result=evaluate(c,p);
 // Run both models on this question. Older editions keep their own response
 // rules and, for an unchanged question, their original set of answers.
 const old=prior&&evaluate(c,prior,example(prior)[1]===result.prompt?prior:p);
 const release={...p,id:c.count+1,edition:32,active:true,age:0,queue:0,score:result.score,
   users:launchUsers(s,p,result.score,prior)};
 const live=c.archive.filter(a=>a.active).map(a=>({...a,queue:0}));
 const others=live.filter(a=>a.line!==p.line);
 const limited=q=>q.served+1e-7<q.demand||!!q.client&&q.client.served+1e-7<q.client.demand;
 function view(archive,service,v){
   const snapshot={...s,company:{...c,project:null,archive}};
   // Include displaced rental income on a real desert park. All other
   // callers may use a hypothetical TF budget for the draft.
   const park=s.room===4&&s.rigs&&(typeof window==='undefined'?require('./rules.js'):window.Rules).stats(snapshot);
   const z=park&&park.company.tf===tf?park.company:stats(snapshot,tf);
   const q=z.streams.find(q=>q.id===service?.id);
   return {active:!!q,users:q?service.users:0,demand:q?.demand||0,served:q?.served||0,
     companyUsers:archive.reduce((sum,a)=>sum+a.users,0),
     companyDemand:z.streams.reduce((sum,a)=>sum+a.demand+(a.client?.demand||0),0),
     companyServed:z.streams.reduce((sum,a)=>sum+a.served+(a.client?.served||0),0),
     subscription:q?.subscription||null,rentIncome:park?.rentIncome||0,totalIncome:z.income+(park?.rentIncome||0),
     client:q?.client||null,publicIncome:q?.publicIncome||0,income:q?.income||0,tf:q?.tf||0,limited:!!q&&limited(q),companyIncome:z.income,
     companyLimited:z.streams.some(limited),score:v?.score||0,ms:v?.ms||0,defect:v?.defect||'',
     prompt:result.prompt,answer:v?.answer||''};
 }
 const before=view(live,prior,old),after=view([release,...others],release,result);
 const crowded=others.some(a=>a.topic===p.topic&&a.audience===p.audience);
 return {before,after,bonus:feedback(s,p)?.bonus||0,crowded,limited:after.companyLimited};
}
// All suggestions share the same launch model as the custom editor. The
// market can change a quote but never swaps a card under a player's finger.
const canBrowse=(s,p)=>!!(!s.legacy&&s.company?.tech>=0&&p?.stage==='draft'&&!p.contract&&!p.version&&!p.id&&!p.revising);
const styleOf=p=>modes.findIndex((_,i)=>matches(p,i));
const reader=p=>D.readers[p.audience][(p.line+p.version)%3];
const sameBrief=(a,p)=>!a.contract&&a.type===p.type&&a.topic===p.topic&&a.audience===p.audience;
const exactStyle=(a,p)=>a.points.every((n,i)=>n===p.points[i]);
function experience(s,p){
 if(!p||p.contract)return [];
 const facts=[];
 for(const a of s.company.archive){
   if(!sameBrief(a,p)||p.id&&a.id>=p.id)continue;
   const v=evaluate(s.company,a);
   facts.push({id:a.id,name:a.name,version:a.version,...edition(a),mode:styleOf(a),points:a.points.slice(),
     score:a.score,ms:v.ms,reason:diagnosis(s.company,a,v),arch:a.arch||'',compressed:!!a.compressed});
 }
 return facts;
}
function diagnosis(c,p,v){
 if(v.defect)return evaluate(c,{...p,fixed:true}).score===v.score?v.defect:p.duplicates?'Дубли отняли балл':'Потеря деталей снизила оценку';
 if(p.compressed)return 'Сжатие отняло один балл';
 if(p.choice==='rush'&&v.score<10)return 'Спешка стоила одного балла';
 const gap=targetFor(p,example(p)[5]).map((n,i)=>n-p.points[i]);
 if(v.score<10&&Math.max(...gap)>0){
   return ['Не хватило логики для разбора','Не хватило внимания к деталям','Нужен более быстрый ответ'][gap.indexOf(Math.max(...gap))];
 }
 if(v.score<10)return 'Стоит уточнить решение';
 if(Math.max(...gap)>0)return p.arch==='facts'?'Проверка фактов довела до 10':'Бонусы помогли получить 10';
 return 'Навыки точно подошли к задаче';
}
const tips=['Дай больше очков логике','Удели внимание контексту','Добавь скорости','Попробуй баланс'];
const styles=['Логика','Контекст','Скорость','Баланс'];
function lesson(s,p,tf){
 if(!p||p.contract)return null;
 const c=s.company,v=evaluate(c,p),mode=styleOf(p),task=p.type*3+p.topic;
 const steps=milestones(p),facts=experience(s,p);
 const exact=facts.find(a=>exactStyle(a,p))||null;
 const approach=p.arch==='facts'?'Сверю факты и объясню решение.':p.arch==='memory'?'Учту деталь из прошлого разговора.':
   mode===-1?steps[2]+'.':sampleOf(p)?[steps[1],steps[0],steps[2],steps[2]][mode]+'.':D.methods[task][mode];
 const note=mode===0?'Подробно, но дольше ждать':mode===1?'Больше деталей, дольше ждать':
   mode===2?'Быстрее, но можно упустить детали':mode===3?'Поровну на три навыка':'Твой вариант распределения';
 // An old report never attributes today's queue to its launch. A fresh
 // check can separate a constrained PC from an answer quality issue.
 const live=p.id?null:forecast(s,p,tf),limited=!!live?.after.limited;
 const incoming=feedback(s,p),ask=request(s,p);
 const target=incoming&&!incoming.met&&!p.id?incoming:ask;
 const next=v.defect&&!p.id?'Исправь ошибку перед выпуском':target?tips[target.mode]:
   limited?'Усиль ПК для очереди':'';
 return {person:reader(p),prompt:v.prompt,approach,note,mode,ms:v.ms,experience:facts,exact,limited,
   why:diagnosis(c,p,v),next,request:ask};
}
function idea(s,p,tf){
 if(!canBrowse(s,p))return null;
 const c=s.company,audience=p.audience,focus=example(p)[5],f=forecast(s,p,tf);
 const before=f.before.totalIncome,after=f.after.totalIncome;
 const prior=c.archive.find(a=>sameBrief(a,p));
 const rival=c.archive.find(a=>a.active&&!a.contract&&a.topic===p.topic&&a.audience===p.audience);
 const demo=s.room===1&&c.demo.best<3&&!c.demo.lines[focus]&&
   !c.archive.some(a=>!c.demo.lines.includes(a.line)&&!demoBlock(a,focus));
 const reason=f.crowded?'Твои ИИ поделят эту аудиторию':
   demo?'Для демо пригодится '+D.skills[focus].toLowerCase():
   market(s).topic===p.topic?'Спрос выше на 40% · '+market(s).name:
   f.after.limited?'ПК не успеет ответить всем':
   f.limited?'Часть ответов встанет в очередь':'ПК справится со спросом';
 const mode=prior?styleOf(prior):-1;
 const fact=prior?'Было: '+(styles[mode]||'Вручную')+' · '+prior.score+'/10':'';
 return {type:p.type,topic:p.topic,audience,icon:p.icon,name:p.name,person:reader(p),prompt:f.after.prompt,
   mode:focus,rate:rates[audience],reason,rival:rival?rival.name+' '+version(rival)+' · '+rival.score+'/10':'',experience:fact,delta:after-before,before,after,crowded:f.crowded,limited:f.limited};
}
function ideas(s,p,tf){
 if(!canBrowse(s,p))return [];
 const c=s.company;
 return D.audiences.map((_,audience)=>{
   // Alternate two authored briefs per audience. A repeat never requires
   // a vacant niche. Occupancy only affects the forecast and its warning.
   const prev=c.archive.find(a=>!a.contract&&a.topic===audience&&a.audience===audience);
   const type=prev?1-prev.type:0,topic=audience;
   const candidate={...p,type,topic,audience,icon:p.customIcon?p.icon:(audience+1)%D.icons.length};
   if(p.autoName)candidate.name=defaultName(c,candidate);
   return {...idea(s,candidate,tf),ideaId:audience};
 });
}
function audiencePlans(s,p,tf){
 if(!p||p.id||p.contract||p.version||p.stage!=='draft'||s.company.tech<0)return [];
 return D.audiences.map((_,audience)=>{
   const f=forecast(s,{...p,audience},tf);
   const before=f.before.totalIncome,after=f.after.totalIncome;
   return {audience,before,after,delta:after-before,crowded:f.crowded,limited:f.limited};
 });
}
// A draft has not encountered its event yet. A running job already includes
// the selected helper, any event cost, fixes and work completed since launch.
function allocation(s,p,tf,share){
 const c=s.company;
 const project=p.stage==='draft'?{...p,stage:'training',left:work(c,p,s)}:p;
 return stats({...s,company:{...c,share,project}},tf);
}
function plan(s,tf,share=s.company?.share,helperId=s.company?.project?.helper){
 const c=s.company,p=c?.project;
 if(!p||!['draft','training'].includes(p.stage)||!shares.includes(share))return null;
 const id=helperId||null,project={...p,helper:id};
 if(p.stage==='training'&&id!==p.helper)return null;
 if(p.stage==='draft'&&id){
   const a=assigned(c,project);
   if(c.count<2||!a?.active||onShift(c,a.id)||conflict(a,p))return null;
 }
 if(c.tech<0)share=100;
 const z=allocation(s,project,tf,share),pcs=connected(s);
 const {eta,income,serving,trainingTF,streams}=z;
 const demand=streams.reduce((n,q)=>n+q.demand+(q.client?.demand||0),0);
 const served=streams.reduce((n,q)=>n+q.served+(q.client?.served||0),0);
 const due=p.contract?.limit?p.due:null;
 const margin=due===null?null:due-eta;
 const onlyHelper=streams.length===1&&streams[0].assisting;
 const loft=s.legacy||s.room!==0||c.tech<0?'off':c.tech>=2?'done':
   concurrent(z,pcs)?'ready':!trainingTF?'power':pcs<2?'pc':!demand?'empty':
   onlyHelper?'helper':'share';
 return {share,helperId:id,onlyHelper,eta,income,served,demand,serving,trainingTF,connected:pcs,
   loft,unlocks:loft==='ready',due,margin,late:margin!==null&&margin<=0};
}
// Compare the same allocation, queues and market at the instant training
// begins. Later events and changes in power cannot be inferred from a save.
function team(s,p,tf,helperId=p.helper,share=s.company.share){
 const c=s.company,archived=!!p.id,drafting=!archived&&p.stage==='draft';
 const candidate=assigned(c,drafting?{helper:helperId}:p);
 const selected=candidate&&(!drafting||c.count>=2&&candidate.active&&!onShift(c,candidate.id)&&!conflict(candidate,p))?details(candidate):null;
 const prev=p.version&&c.archive.find(a=>!a.contract&&a.line===p.line&&a.version===p.version-1);
 function outcome(id){
   const project={...p,helper:id};
   const {score,defect}=evaluate(c,project);
   const z=drafting?allocation(s,project,tf,share):null;
   return {income:z?.income??null,eta:z?.eta??null,score,defect,users:launchUsers(s,project,score,prev)};
 }
 const before=outcome(null),after=selected?outcome(selected.id):{...before};
 if(archived){
   after.score=p.score;
   after.users=p.users;
   if(selected?.index===1){
     // Recover the integer audience before the multiplier, even for older
     // formulas. Reader referrals were added after marketing, never scaled.
     const extra=feedback(s,p)?.bonus||0;
     before.users=Math.round((p.users-extra)/promotion)+extra;
   }else if(selected?.index!==0)before.users=p.users;
 }
 return {before,after,helper:selected};
}
function willEvent(s,p){
 const c=s.company;
 return !!p&&p.stage==='draft'&&!p.revising&&!p.upgrade&&!p.contract&&c.count%2===1&&
   !(c.count%6===1&&role(c,p)===0);
}
const canRevise=p=>!!(p?.stage==='ready'&&!p.id&&!p.contract&&!p.upgrade);
function publish(s,p){
 const c=s.company,b=p.contract,prev=recent(c,p);
 const result=evaluate(c,p),{score,insight}=result;
 const accepted=b&&acceptance(b,score,p.due,0).ok;
 const payout=b?(accepted?b.payout:0):c.tech<0?50:0;
 const users=launchUsers(s,p,score,prev);
 const reviews=reviewsFor(s,p,result);
 if(prev)prev.active=false;
 delete p.revising;
 delete p.venue;
 delete p.broadcast;
 c.archive.unshift({...p,id:++c.count,edition:32,score,reviews,insight,payout,users,age:0,active:!b,queue:prev?.queue||0});
 if(prev)reconcileDemo(c);
 s.cash+=payout;
 c.project=null;
 if(b)replace(c,b.slot);
 else c.tech=Math.max(c.tech,prev?1:0);
}
function edit(s,p,arg){
 const c=s.company;
 if(!arg||typeof arg!=='object')return 'Проверь параметры';
 const locked=p.contract||p.version||p.revising||c.tech<0;
 const next={};
 if('ideaId' in arg){
   if(locked||s.legacy||!int(arg.ideaId,3))return 'Выбери идею';
   next.ideaId=arg.ideaId;
 }else if(p.ideaId===-1&&Object.keys(arg).length)next.ideaId=3;
 if(!locked&&!s.legacy&&'icon' in arg&&!('ideaId' in arg))next.customIcon=true;
 if('venue' in arg){
   if(s.room<1||s.legacy||p.contract||!int(arg.venue,2))return 'Проверь параметры';
   next.venue=arg.venue;
   if(arg.broadcast===true&&arg.venue===2&&clientOpen(s)&&s.room>=2)next.broadcast=true;
   else if(p.broadcast)next.broadcast=false;
 }
 for(const k of ['icon','type','topic','audience']){
   if(!(k in arg))continue;
   if(!int(arg[k],{icon:3,type:1,topic:2,audience:2}[k]))return 'Проверь параметры';
   if(locked&&k!=='icon'&&p[k]!==arg[k])return 'Задача уже выбрана';
   next[k]=arg[k];
 }
 if('points' in arg){
   if(!validPoints(arg.points))return 'Распредели шесть очков';
   next.points=arg.points.slice();
   next.styleChosen=true;
 }
 Object.assign(p,next);
 if('name' in arg){
   p.name=clean(arg.name)||(locked?example(p)[0]:defaultName(c,p));
   delete p.autoName;
 }else if(p.autoName&&('type' in next||'topic' in next))p.name=defaultName(c,p);
 return '';
}
function act(s,key,arg,z){
 const c=s.company,p=c.project,tf=z.company.tf;
 const offer=c.board.find(b=>b.id===arg),product=c.archive.find(a=>a.id===arg&&!a.contract);
 switch(key){
   case 'aiShiftStudy':{
     if(c.shift?.stage!=='choice'||!product?.active)return 'Выбери работающий ИИ';
     const same=p?.version&&!p.contract&&p.line===product.line;
     const err=same?'':act(s,'aiUpdate',arg,z);
     if(!err)c.shift.studyLine=product.line;
     return err;
   }
   case 'aiShift':case 'aiStopShift':case 'aiCashShift':return shiftAct(s,key,arg,z);
   case 'aiBidLot':case 'aiTenderReset':case 'aiPeak':case 'aiFestivalReset':
     return festivalAct(s,key,arg,tf);
   case 'aiSubscription':{
     const {reason,book}=subscriptionOffer(s,arg?.index,arg?.id,arg?.price,z);
     if(reason)return reason;
     c.subscriptions=book;
     break;
   }
   case 'aiClient':{
     const {book,reason}=assignment(s,arg?.index,arg?.tier,arg?.id);
     if(reason)return reason;
     c.clients=book;
     break;
   }
   case 'aiReroll':
     if(!offer||p?.contract?.id===arg)return 'Заказ недоступен';
     if(c.refresh>0)return 'Почта ещё обновляется';
     replace(c,offer.slot);
     c.refresh=20;
     break;
   case 'aiNew':case 'aiSign':case 'aiPlanOrder':case 'aiUpdate':
     if(key==='aiUpdate'&&onShift(c,arg))return shiftBusy;
     if(s.buildLeft&&c.site)return 'Строительство идёт';
     if(c.festival?.live.id)return 'Дождись конца эфира';
     if(p)return 'Заверши текущий проект';
     if((key==='aiSign'||key==='aiPlanOrder')&&!offer)return 'Заказ недоступен';
     if(key==='aiPlanOrder'&&!(s.legacy&&s.gen>=0)&&c.archive.filter(a=>!a.contract).length<2)return 'Заказ недоступен';
     if(key==='aiUpdate'&&product?.sold)return 'Этот ИИ уже продан';
     if(key==='aiUpdate'&&(!product||product!==recent(c,product)))return 'Выбери последнюю версию';
     c.project=draft(c,key==='aiSign'||key==='aiPlanOrder'?offer:null,key==='aiUpdate'?product:null);
     if(key==='aiPlanOrder')Object.assign(c.project,{planning:true,previousShare:c.share});
     if(key==='aiNew'){
       if(!s.legacy)c.project.ideaId=-1;
       c.project.autoName=true;
       c.project.name=defaultName(c,c.project);
     }
     break;
   case 'aiHelper':
     if(p?.revising)return 'Помощник уже участвовал в обучении';
     if(c.count<2||p?.stage!=='draft')return 'Выбери помощника до обучения';
     if(arg!==0){
       if(onShift(c,arg))return shiftBusy;
       if(!product?.active)return 'Нужен работающий ИИ';
       const warning=conflict(product,p);
       if(warning)return warning;
     }
     p.helper=arg||null;
     break;
   case 'aiClose':
     if(onShift(c,arg))return shiftBusy;
     if(s.buildLeft&&c.site?.history[s.build]?.id===arg)return 'ИИ на стройке';
     if(c.festival?.live.id===arg&&arg)return 'ИИ ведёт эфир';
     if(p?.helper===arg)return 'Сначала освободи помощника';
     if(!product?.active)return 'Сервис уже закрыт';
     if(p?.upgrade&&p.line===product.line)return 'Сначала заверши обновление';
     if(c.clients)c.clients.slots=c.clients.slots.map(t=>t?.line===product.line?null:t);
     const entry=c.subscriptions?.slots[product.audience];
     if(entry?.line===product.line)c.subscriptions.slots[product.audience]=emptySubscriber(entry.best,true);
     if(c.shift?.studyLine===product.line)delete c.shift.studyLine;
     product.active=false;
     product.queue=0;
     reconcileDemo(c);
     break;
   case 'aiCancel':
     if(!p||c.tech<0)return 'Сначала выпусти первый ИИ';
     if(c.shift?.studyLine===p.line)delete c.shift.studyLine;
     if(p.planning)c.share=p.previousShare;
     else if(p.contract)replace(c,p.contract.slot);
     c.project=null;
     break;
   case 'aiGeneration':{
     const prev=p&&recent(c,p);
     if(p?.stage!=='draft'||!canUpgrade(s,p,prev)||!['facts','memory','minor'].includes(arg))
       return 'Обнови действующий ИИ после демо-дня';
     c.project=chooseArchitecture(s,p,prev,arg);
     break;
   }
   case 'aiCompress':
     if(!p?.upgrade||p.stage!=='ready'||typeof arg!=='boolean')return 'Сначала обучи новое поколение';
     p.compressed=arg;
     break;
   case 'aiEdit':
     return p?.stage==='draft'?edit(s,p,arg):'Настройки уже выбраны';
   case 'aiShare':
     if(c.tech<0||!shares.includes(arg))return 'Выбери долю';
     c.share=arg;
     break;
   case 'aiRevise':
     if(!canRevise(p))return 'Доработать можно свой ИИ после проверки';
     // Retrain the same model. Keep the helper, paid event and cleanup;
     // no second sponsor, shortcut, random draw or duplicate award.
     Object.assign(p,{stage:'draft',revising:true,total:0,left:0,styleChosen:false});
     break;
   case 'aiStart':
     if(p?.stage!=='draft')return 'Сначала выбери проект';
     if(!tf)return 'Включи ПК';
     if(p.upgrade){
       if(!canUpgrade(s,p,recent(c,p)))return 'Нужен работающий ИИ';
       const quote=generation(s,p,tf);
       if(quote.reason)return quote.reason;
       p.cost=quote.cost;p.baseWork=quote.baseWork;
       s.cash-=quote.cost;
     }
     delete p.autoName;
     delete p.ideaId;
     delete p.customIcon;
     delete p.planning;
     delete p.previousShare;
     p.total=p.left=work(c,p,s);
     p.stage=willEvent(s,p)?'event':'training';
     break;
   case 'aiEvent':{
     const option=p?.stage==='event'&&eventInfo(c,p).options.find(o=>o.key===arg);
     if(!option)return 'Выбери решение';
     const {change,price,reason}=eventChoice(s,option);
     if(reason)return reason;
     s.cash-=price;
     Object.assign(p,change);
     break;
   }
   case 'aiFix':
     if(p?.stage!=='ready'||!evaluate(c,p).defect)return 'Проверка недоступна';
     if(!tf)return 'Включи ПК';
     p.fixed=true;
     p.left=cleanup(c,p);
     p.total+=p.left;
     p.stage='training';
     break;
   case 'aiRelease':
     if(p?.stage!=='ready')return 'Сначала обучи модель';
     publish(s,p);
     break;
   default:return 'Неизвестная команда';
 }
 return '';
}
// Rebuild derived fields from authored data. A saved reward is historical
// information only: the only credit to the wallet happens inside publish().
function readOffer(b,slot){
 return int(b?.id)&&b.id&&b.slot===slot&&int(b.card,5)?offer(b.id,slot,b.card,b.terms===2?2:1):null;
}
function readProject(raw){
 if(!int(raw?.type,1)||!int(raw.topic,2)||!int(raw.audience,2)||!validPoints(raw.points)||
    !int(raw.version)||!int(raw.line)||!raw.line)return null;
 const contract=raw.contract&&int(raw.contract.slot,2)?readOffer(raw.contract,raw.contract.slot):null;
 if(raw.contract&&!contract)return null;
 const stage=['draft','event','training','ready'].includes(raw.stage)?raw.stage:'draft';
 const arch={};
 if(raw.arch||raw.upgrade||raw.major!=null||raw.offset!=null){
   if(contract||!['facts','memory'].includes(raw.arch)||!int(raw.major,raw.version+1)||raw.major<2||
      !int(raw.offset,raw.version)||raw.offset<raw.major-1||typeof raw.compressed!=='boolean')return null;
   Object.assign(arch,inherit(raw));
   if(raw.upgrade){
     if(raw.offset!==raw.version||!int(raw.scopeId,scopes.length-1)||stage==='event'||raw.choice!=null)return null;
     arch.upgrade=true;arch.scopeId=raw.scopeId;
     if(raw.stage!==stage||raw.duplicates||stage==='draft'&&(raw.fixed||raw.cost!=null||raw.baseWork!=null||raw.left||raw.total)||
        raw.compressed&&stage!=='ready'&&!raw.fixed||stage==='ready'&&raw.left)return null;
     if(stage!=='draft'){
       const [,cost,baseWork]=scopes[raw.scopeId];
       if(raw.cost!==cost||raw.baseWork!==baseWork||!Number.isFinite(raw.left)||raw.left<0||raw.left>raw.total||
          ![1,.65].some(r=>raw.total===baseWork*r+(raw.fixed?8*r:0)))return null;
       Object.assign(arch,{cost,baseWork});
     }
   }else if(raw.offset===raw.version)return null;
 }
 const total=limit(raw.total,arch.baseWork?arch.baseWork+8:120),left=limit(raw.left,total);
 if((stage==='training'||stage==='event')&&!left)return null;
 return {...arch,type:raw.type,topic:raw.topic,audience:raw.audience,contract,name:clean(raw.name)||example(raw)[0],
   ...(!contract&&raw.rolePolicy===36?{rolePolicy:36}:{}),
   icon:int(raw.icon,3)?raw.icon:0,line:raw.line,version:raw.version,points:raw.points.slice(),
   choice:['skip','clean','buy','expert','viral','sponsor','rush','polish'].includes(raw.choice)?raw.choice:null,
   helper:int(raw.helper)&&raw.helper||null,styleChosen:!!raw.styleChosen,stage,left,total,fixed:!!raw.fixed,duplicates:!!raw.duplicates,due:limit(raw.due,contract?.limit||0)};
}
function restore(s,raw){
 const c=create(s);
 if(!raw||!Array.isArray(raw.archive))return c;
 if(raw.tech===-1||int(raw.tech,2))c.tech=raw.tech;
 c.clock=limit(raw.clock);
 c.refresh=limit(raw.refresh,20);
 if(shares.includes(raw.share))c.share=raw.share;
 if(int(raw.seed,4294967295))c.seed=raw.seed;
 if(Array.isArray(raw.history))c.history=raw.history.filter(n=>int(n,17)).slice(-5);
 const board=[0,1,2].map(i=>readOffer(raw.board?.[i],i));
 if(board.every(Boolean)&&new Set(board.map(b=>b.id)).size===3)c.board=board;
 c.serial=Math.max(...c.board.map(b=>b.id),int(raw.serial)?raw.serial:0);
 const ids=new Set(),lines=new Set(),sold=new Set();
 for(const a of raw.archive){
   const p=readProject(a);
   if(!p||p.stage!=='ready'||!int(a.id)||!a.id||ids.has(a.id))continue;
   const active=!p.contract&&!lines.has(p.line)&&!!a.active;
   if(!p.contract&&a.sold===true)sold.add(p.line);
   const edition=a.edition===32?32:31;
   c.archive.push({...p,id:a.id,edition,payout:limit(a.payout,630),users:limit(a.users,p.arch==='memory'?428:edition===32?320:308),
     age:limit(a.age),active,queue:limit(a.queue,3000)});
   c.count=Math.max(c.count,a.id);
   ids.add(a.id);
   lines.add(p.line);
   if(!p.contract)c.tech=Math.max(0,c.tech);
 }
 for(const a of c.archive){
   // Keep past helper credit in the release record. A sold service can
   // neither resume its queue nor be selected for new work.
   if(!a.contract&&sold.has(a.line))Object.assign(a,{sold:true,active:false,queue:0});
   const prior=assigned(c,a);
   if(!prior||prior.id>=a.id||a.id<3||conflict(prior,a))a.helper=null;
   const {score,reviews,insight}=evaluate(c,a);
   Object.assign(a,{score,reviews,insight});
 }
 // Resolve references only after restoring the whole archive and its grades.
 for(const a of c.archive)if(current(a))a.reviews=reviewsFor({company:c},a,a);
 c.project=readProject(raw.project);
 if(c.project&&!c.project.contract&&!c.project.upgrade&&c.project.stage!=='event'&&raw.project.revising===true)c.project.revising=true;
 if(c.project?.stage==='draft'&&!c.project.contract&&!c.project.version&&c.tech>=0){
   if(raw.project.autoName===true)c.project.autoName=true;
   const i=raw.project.ideaId;
   if(!s.legacy&&!c.project.revising&&raw.project.customIcon===true)c.project.customIcon=true;
   if(!s.legacy&&!c.project.revising&&(i===-1||int(i,3)))c.project.ideaId=i;
 }
 if(c.project&&!c.project.contract&&sold.has(c.project.line))c.project=null;
 if(c.project?.arch){
   const p=c.project,old=recent(c,p);
   if(!old||p.version!==old.version+1||old.topic!==p.topic||old.type!==p.type||old.audience!==p.audience||
      (p.upgrade?(!old.active||p.major!==(old.major||1)+1):
       p.arch!==old.arch||p.major!==old.major||p.compressed!==old.compressed||p.offset!==old.offset))c.project=null;
 }
 if(c.project?.helper){
   const prior=assigned(c,c.project);
   if(!prior?.active||c.count<2||conflict(prior,c.project))c.project.helper=null;
 }
 if(c.project?.arch&&(s.legacy||s.room<1))c.project=null;
 if(c.project?.upgrade&&c.project.stage!=='draft'){
   const p=c.project;
   if(p.total!==work(c,p,s)+(p.fixed?cleanup(c,p):0))c.project=null;
 }
 if(c.project?.contract&&c.board[c.project.contract.slot].id!==c.project.contract.id)c.project=null;
 // Only a full, unstarted trial may stop the deadline. A signed draft
 // from an earlier build never gains time or a free way to cancel.
 if(c.project?.contract&&c.project.stage==='draft'&&!c.project.total&&raw.project.planning===true&&
    shares.includes(raw.project.previousShare)&&c.project.due===c.project.contract.limit)
   Object.assign(c.project,{planning:true,previousShare:raw.project.previousShare});
 if(!c.project&&c.tech<0)c.project=draft(c);
 if(!s.legacy&&s.room>=1){
   reconcileDemo(c,raw.demo);
   if(c.project?.arch&&c.demo.best!==3)c.project=null;
   restoreClients(s,c,raw.clients);
   restoreSubscriptions(s,c,raw.subscriptions);
   restoreFestival(s,c,raw.festival);
   if(c.project&&!c.project.contract&&int(raw.project?.venue,2)){
     c.project.venue=raw.project.venue;
     if(c.project.venue===2&&raw.project.broadcast===true&&s.room>=2&&c.demo.best===3)c.project.broadcast=true;
   }
 }
 return c;
}
const api={...D,ideas,idea,lesson,experience,milestones,canRevise,willEvent,rates,onShift,shifts,shiftQuote,startShift,restoreShift,generation,version,edition,subscriptions,subscriptionOffer,clients,clientPlan,clientStyle,festival,bid,peak,create,restore,demoBlock,request,feedback,reviews,helper,helpers,profession,team,compare,forecast,audiencePlans,connected,plan,preview,quote,orderPlan,market,event,stats,tick,act};
if(typeof window!=='undefined')window.Tycoon=api;
if(typeof module!=='undefined')module.exports=api;
})();
