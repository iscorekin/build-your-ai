(() => {
'use strict';
const T=Tycoon,{time,money,fmt}=SiliconGuide;
const {button,primary,note,actions,split,title,version,latency,face,esc,choice,allocation,
  power,roster,teammate,shares,shareButtons,powerNote,duration}=TycoonUI;
const firstStyles=[[3,2,1],[2,2,2]];
const recipes=[[3,2,1],[2,3,1],[2,1,3],[2,2,2]];
const audienceGenitive=['студентов','разработчиков','компаний'];
const persona=['Студент','Разработчик','Клиент'];
const modes=['Разобрать задачу','Запомнить детали','Ускорить ответ','Баланс'];
const plans=['Объяснять по шагам','Отвечать коротко'];
const same=(p,points)=>p.points.every((n,i)=>n===points[i]);
const picked=p=>p.styleChosen||!same(p,firstStyles[1]);
const wrap=(a,b,kind='')=>'<div class="wb '+kind+'">'+split(a,b)+'</div>';
function badge(s,p,edit=false){
 const own=s.company.tech<0?'Твой первый ИИ':'Твой ИИ';
 const label=p.contract?'Заказ · '+esc(p.contract.client):own;
 const name=p.contract?'Разовая оплата '+money(p.contract.payout):'<bdi title="'+esc(p.name)+'">'+esc(p.name)+'</bdi>'+(p.version?'<em>'+version(p)+'</em>':'');
 return '<div class="wb-owner">'+face(p.icon)+'<div><span>'+label+'</span><b>'+name+'</b></div>'+
   (edit?button('Изменить','aiConcept','','ai-link'):'')+'</div>';
}
const fractions=p=>!p.contract&&!p.arch&&!p.type&&!p.topic&&!p.audience&&p.version<2;
const lessonModes=[plans[0],modes[1],modes[2],plans[1]];
const modeName=(p,i)=>(fractions(p)?lessonModes:modes)[i];
const modeIndex=p=>recipes.findIndex(points=>same(p,points));
function dialog(p,v,empty=false){
 const label=empty?'До обучения':p.stage==='ready'?'Ответ за '+latency(v.ms):'Пример · '+latency(v.ms);
 return '<div class="ai-dialog wb-talk"><div class="ai-ask"><b>'+persona[p.audience]+'</b>'+esc(v.prompt)+'</div>'+
  '<div class="ai-reply'+(empty?' wb-raw':'')+'"><b>'+label+'</b>'+esc(empty?'Потому что больше.':v.answer)+'</div></div>';
}
function approach(p){
 return ['Покажу, как получить общий знаменатель.','Объясню, что значит каждая доля.','Сразу дам ответ без разбора.','Оставлю только числа и вывод.'][modeIndex(p)]||'Проверю свой способ сравнения.';
}
function lessonQuestion(v,p,reader){
 return '<div class="ai-ask"><b>'+esc(reader||persona[p.audience])+'</b>'+esc(v.prompt)+'</div>';
}
// Each segment uses the work that was actually completed, including after a reload.
function notebook(s,p,z,v,checked){
 const mode=modeIndex(p),briefer=mode===3,fast=mode===2;
 const share=Math.min(1,Math.max(0,1-p.left/p.total));
 const n=checked?3:Math.min(2,Math.floor(share*3));
 const example=fractions(p);
 const rows=!example?T.milestones(p):briefer?['Убрать длинное вступление','Оставить сравнение чисел','Уложить вывод в одну фразу']:
  mode===0?['Найти общий знаменатель','Показать, как меняются дроби','Объяснить разницу в долях']:
  mode===1?['Запомнить обе дроби','Уточнить размер доли','Сравнить одинаковые доли']:
  fast?['Найти в вопросе числа','Убрать пояснения','Проверить скорость']:
  ['Разобрать вопрос','Сопоставить дроби','Составить ответ'];
 const notes=rows.map((line,i)=>'<li class="'+(i<n?'done':i===n?'current':'')+'"><b>'+(i<n?'✓':i+1)+'</b>'+line+'</li>').join('');
 const bar=(label,den,fill,numerator)=>{
   const split=n>0;
   const count=split?12:den;
   const cells=Array.from({length:count},(_,i)=>'<i class="'+(i<fill*count/den?'filled':'')+'"></i>').join('');
   return '<div><b>'+label+'</b><span>'+cells+'</span><strong>'+(n>1&&v.score>6?numerator+'/12':split?'?/12':'?')+'</strong></div>';
 };
 const diagram='<div class="wb-fractions">'+bar('¾',4,3,9)+bar('⅔',3,2,8)+'</div>';
 const method=p.arch?(p.arch==='facts'?'Проверка фактов':'Долгая память'):mode<0?'Свой способ':modeName(p,mode);
 const reader=s.company.tech<0||example?null:T.lesson(s,p,z.company.tf).person;
 const identity=badge(s,p)+'<div class="ai-dialog wb-talk">'+lessonQuestion(v,p,reader)+'</div>';
 const left=identity+(example?diagram:'')+'<ol class="wb-journal">'+notes+'</ol>';
 const label='<b class="wb-method">'+method+'</b>';
 const helper=teammate(s,p,z);
 const reminder=p.upgrade&&p.cost?note('За обучение списано '+money(p.cost)):'';
 const ongoing=example?'Поймёт ли студент ответ? Справится ли ПК?':'Проверь ответ и прогноз дохода перед выпуском.';
 const done=title('Готово к проверке')+note(v.defect?'Проверь, не потерялись ли детали.':ongoing)+
   primary('Проверить ответ','aiCheck');
 const before=briefer?['Слишком много слов…','Сравню числа без длинного объяснения.','Теперь добавлю короткий вывод.']:
   ['Сравнить четвёртые и третьи напрямую не выйдет.','Разделю обе пиццы на одинаковые кусочки.','Теперь надо объяснить, что получилось.'];
 const preview='<div class="wb-attempt"><b>Проба '+(n+1)+'</b>'+before[n]+'</div>';
 const cancel=s.company.tech<0?'':button('Отменить проект','aiConfirm','','ai-link wb-cancel');
 const right=label+(checked?done:s.company.tech<0?preview+progress(s,p,z,v):progress(s,p,z,v))+cancel;
 return wrap(left+reminder+helper,right,'wb-notebook wb-first');
}
function lessonReview(s,p,z,v,old,feedback){
 const q=T.forecast(s,p,z.company.tf),a=q.before,b=q.after;
 const line=(version,result,prior)=>'<div class="ai-reply'+(prior?' wb-past':'')+'"><b>'+version+' · '+latency(result.ms)+'</b><span>'+esc(result.answer)+'</span></div>';
 const left=badge(s,p)+'<div class="ai-dialog wb-talk">'+lessonQuestion(v,p)+(old?line(version(old),a,true):'')+line(version(p),b,false)+'</div>';
 const reaction=feedback?esc(feedback.name)+' · '+esc(feedback.text):'Что понял студент?';
 const assessment=feedback?(feedback.met?(feedback.bonus?'По просьбе · +'+feedback.bonus+' чел.':'Просьба выполнена'):
   v.defect&&same(p,recipes[feedback.mode])?'Просьба ждёт исправления':'Для просьбы выбери «'+modeName(p,feedback.mode)+'»'):
   v.score>=9?'Понятно, откуда взялись числа.':v.score>6?'Ответ понятен. Не хватает шагов.':'Не понял, как решить задачу.';
 const grade='Ответ '+(old?a.score+' → ':'')+b.score+'/10';
 const issues=v.defect&&z.company.tf?button('Исправить · '+esc(v.defect)+' · '+time(v.fixTime),'aiFix','','wb-lesson-fix'):'';
 const info='<div class="wb-verdict" data-met="'+((feedback?feedback.met:v.score>6)?'yes':'no')+'"><strong>'+assessment+'</strong><b>'+grade+'</b></div>';
 const measure=fmt(b.served)+' из '+fmt(b.demand)+' отв/с';
 const moneyLine=(old?money(a.income)+' → ':'')+rate(b.income);
 const wait=b.demand-b.served;
 const queue=wait>.05?' · '+fmt(wait)+' ждут':' · хватит на всех';
 const forecast='<div class="wb-lesson-flow"><span>После выпуска'+queue+'</span><div><b>'+measure+'</b><strong class="wb-income">'+moneyLine+'</strong></div></div>';
 const launch=primary(old?'Выпустить '+version(p):'Выпустить и увидеть доход','aiRelease');
 const revise=button('Доработать','aiRevise','','wb-revise');
 const choice=actions(revise,launch);
 const why=!v.defect&&feedback?.met&&b.score<a.score&&modeIndex(p)===3?'Кратко, но без разбора по шагам.':'';
 const extra=old?(why?note(why):outcome(s,p,q)):note('Первый выпуск принесёт $50. Дальше платят за ответы.');
 return wrap(left,'<div class="ai-feedback">'+reaction+'</div>'+info+forecast+extra+issues+choice,'wb-lesson-check wb-launch');
}
// Called only after aiNew, never while rendering an existing draft.
function suggest(s,focus){
 const c=s.company,p=c.project;
 if(p?.stage!=='draft'||p.contract||p.version)return;
 const own=c.archive.filter(a=>!a.contract),live=own.filter(a=>a.active);
 const niches=[[0,2,2],[0,1,1],[0,0,0],[1,2,1],[1,0,1],[1,1,0],[1,2,0],[1,1,2],[1,0,2]];
 const occupied=([,topic,audience])=>live.filter(a=>a.topic===topic&&a.audience===audience).length;
 const options=focus===undefined?niches:niches.filter(([type,topic,audience])=>
    audience===focus&&T.examples[type*3+topic][5]===focus);
 // Keep suggesting a free niche, rotating equally free audiences so that
 // choosing Balance repeatedly still introduces all three team roles.
 const recent=([,,target])=>own.find(a=>a.audience===target)?.id||0;
 const [type,topic,audience]=options.sort((a,b)=>occupied(a)-occupied(b)||recent(a)-recent(b))[0];
 const icon=T.icons.findIndex((_,i)=>!live.some(a=>a.icon===i));
 return Rules.act(s,'aiEdit',{type,topic,audience,...(!s.legacy?{ideaId:3}:{}),icon:icon<0?(own[0].icon+1)%T.icons.length:icon});
}
function identity(p){
 return '<div class="wb-identity"><label for="aiName">Имя твоего ИИ</label><input id="aiName" type="text" autocomplete="off" maxlength="24" value="'+esc(p.name)+'"></div>'+
   actions(...T.icons.map((n,i)=>button(face(i),'aiIcon',i,'ai-icon'+(p.icon===i?' ai-on':''),n)));
}
const cashRate=x=>'$'+fmt(Math.round(x*100+1e-7)/100,2);
function selection(s,p,z,i){
 const item=T.ideas(s,p,Rules.projectTF(s,z))[i];
 if(!item)return;
 const {type,topic,audience,icon}=item;
 return {type,topic,audience,icon:p.customIcon?p.icon:icon,ideaId:i};
}
// A reader is a potential customer. Keep the AI's own face for the model.
function reader(i){
 const props=[
  '<path d="m3 9 21-8 21 8-21 8zM11 12v4q13 5 26 0v-4M42 9v13" fill="#443899" stroke="#443899" stroke-width="2"/>',
  '<path d="M9 20V9h30v11M6 20h8v10H6zm28 0h8v10h-8z" stroke="#215a76" stroke-width="3" fill="#36abcb" stroke-linejoin="round"/><path d="M13 21h22M15 21v4h6v-4M27 21v4h6v-4" fill="#30516a" stroke="#30516a" stroke-width="2"/>',
  '<path d="M10 19V8l6 3q1-8 12-6l8 4v10l-8-7z" fill="#774044"/><path d="M16 35l8 8 8-8M24 39v7" fill="white" stroke="#fff" stroke-width="3"/>'
 ];
 return '<svg class="wb-reader" aria-hidden="true" viewBox="0 0 48 48"><circle cx="24" cy="24" r="24" fill="var(--tint)"/><path fill="var(--coat)" d="M6 40q17-17 36 0-18 16-36 0"/><rect x="11" y="8" width="26" height="28" rx="12" fill="'+['#ffcb91','#ffb889','#fcd595'][i]+'"/><path d="M18 22v1m12-1v1m-9 5q3 3 6 0" fill="none" stroke="#311e39" stroke-width="2.2" stroke-linecap="round"/>'+props[i]+'</svg>';
}
function ideas(s,p,tf){
 const options=T.ideas(s,p,tf);
 const live=s.company.archive.filter(a=>a.active&&!a.contract);
 const cards=options.map((o,i)=>{
   const rival=live.find(a=>a.topic===o.topic&&a.audience===o.audience);
   const label=rival?'Общие клиенты с «'+esc(rival.name)+'»':o.limited?'ПК ответит не всем':esc(o.reason);
   const change=(o.delta<-.005?'−':o.delta>.005?'+':'')+cashRate(Math.abs(o.delta))+'/с';
   const person='<span class="wb-person">'+reader(o.audience)+'<span><b>'+esc(o.person)+'</b>'+esc(T.audiences[o.audience])+'</span></span>';
   const prompt='<span class="wb-question">'+esc(o.prompt)+'</span>';
   const cost='<span class="wb-price">$'+fmt(T.rates[o.audience],3)+' за ответ</span>';
   const fact=o.experience||o.rival;
   const estimate='<span class="wb-change'+(o.delta<-.005?' wb-loss':'')+'">'+change+'<b>→</b></span>';
   return button(person+prompt+cost+'<span class="wb-known">'+label+'</span>'+
      '<span class="wb-evidence">'+esc(fact)+'</span>'+estimate,'aiIdea',i,'wb-card');
 }).join('');
 const status=live.length===1?'<span class="wb-running"><bdi>'+esc(live[0].name)+'</bdi> '+version(live[0])+' останется у тебя</span>':'Все ИИ остаются у тебя';
 const heading='<div class="wb-catalog">'+title('Кому нужен твой ИИ?')+button('Своя идея','aiCustom')+'</div>';
 return '<div class="wb-ideas">'+heading+'<div class="wb-cards">'+cards+'</div>'+
   '<div class="wb-catalog-foot">'+status+'<span>Прогноз · изменение дохода компании</span>'+button('Отмена','aiCancel','','ai-link')+'</div></div>';
}
function audienceButton(p,q){
 const amount=Math.abs(q.delta),flat=amount<.005;
 const sign=flat?amount>1e-7?'≈':'':q.delta<0?'−':'+';
 const label='<b>'+esc(T.audiences[q.audience])+'</b><span class="wb-delta'+(flat?' wb-flat':q.delta<0?' wb-negative':'')+'">'+
   sign+cashRate(flat?0:amount)+'/с</span>';
 return button(label,'aiAudience',q.audience,p.audience===q.audience?'ai-on':'');
}
function business(s,p,v,tf){
 const variants=T.audiencePlans(s,p,tf);
 const plan=variants[p.audience],market=T.market(s);
 const rivals=plan.crowded?s.company.archive.filter(a=>a.active&&a.topic===p.topic&&a.audience===p.audience):[];
 const name=rivals.length?'<span class="wb-rival">«<bdi title="'+esc(rivals[0].name)+'">'+esc(rivals[0].name)+'</bdi>»</span>':'';
 const competition=rivals.length?'Делит клиентов с '+name+(rivals.length>1?' и ещё '+(rivals.length-1)+' ИИ':'')+'.':'';
 const load=!tf?'Включи ПК для ответов.':plan.limited?'Не хватает мощности ПК.':'';
 const warning=competition||load?note(competition+(competition&&load?' ':'')+load,'wb-competition'):'';
 const question='<div class="wb-talk"><div class="ai-ask"><b>Пример вопроса</b><span class="wb-question">'+esc(v.prompt)+'</span></div></div>';
 const tariff=note(esc(T.audiences[p.audience])+' платят $'+fmt(T.rates[p.audience],3)+' за ответ','wb-price');
 const summary='<div class="wb-company"><span>Прогноз при текущем спросе</span>'+
    '<strong>Твой доход '+cashRate(plan.before)+' → ≈'+cashRate(plan.after)+'/с</strong>'+warning+'</div>';
 const design='<div class="wb-design">'+note('Что создаём?')+choice(T.types,p.type,'aiType')+
    note('Тема <span class="wb-hot">Спрос · '+esc(T.topics[market.topic])+' +40% · '+time(market.left)+'</span>')+choice(T.topics,p.topic,'aiTopic')+
    '<div class="wb-payer">Кто платит за ответы?'+note('Изменение дохода компании')+'</div>'+
    actions(...variants.map(q=>audienceButton(p,q)))+'</div>';
 const back=!s.legacy&&p.venue==null?button('Все идеи','aiIdeas','','ai-link'):'';
 return wrap(identity(p)+question+tariff+summary,design+actions(back,primary('Выбрать подход','aiProject')),'wb-concept wb-business');
}
function concept(s,p,v,tf){
 const first=s.company.tech<0;
 if(!first&&!p.version)return business(s,p,v,tf);
 const rival=s.company.archive.find(a=>a.active&&a.line!==p.line&&a.topic===p.topic&&a.audience===p.audience);
 const who=title(first?'Помощник для студентов':'Новая версия '+version(p))+
  note(first?'Студенты платят за каждый ответ.':'Новая версия заменит прошлую. Часть клиентов останется.');
 return wrap(badge(s,p)+identity(p),who+'<div class="ai-ask">'+esc(v.prompt)+'</div>'+
   (rival?note('Поделит клиентов с «'+esc(rival.name)+'»','ai-warn'):'')+
   primary('Готово','aiProject'),'wb-concept');
}
function train(s,z,v){
 const p=s.company.project;
 if(p.upgrade&&Rules.projectTF(s,z)){
   const g=T.generation(s,p,Rules.projectTF(s,z));
   if(g.stale)return button('Обновить смету ›','aiTechnology','','wb-tech');
   const price=g.affordable?'Списать '+money(g.cost):'Не хватает '+money(Math.ceil(g.cost-s.cash));
   return button('Обучить '+version(p)+' · '+time(g.eta)+'<span class="wb-cost">'+price+'</span>','aiStart','','prime','',!g.affordable);
 }
 if(T.willEvent(s,p)&&Rules.projectTF(s,z))return primary('Подготовить данные '+version(p),'aiStart');
 return Rules.projectTF(s,z)?primary('Обучить'+(s.company.project.version?' '+version(s.company.project):'')+' · '+time(v.eta),'aiStart'):power(s,z);
}
function technology(s,p,tf,old,ui){
 const g=T.generation(s,p,tf);
 if(!g.minorOption)return wrap(title('Технология'),primary('К проекту','aiProject'));
 const options=[g.minorOption,...g.options],pick=options.find(o=>o.kind===g.kind);
 const view=trial(p,ui,old,pick,false);
 const sum=note('Компания · '+money(pick.before.totalIncome)+' → ≈'+rate(pick.totalIncome),'wb-company');
 const audience=pick.subscription?'Спрос на подписку · ≈'+shortDemand(pick.subscription.next):'Аудитория · '+fmt(pick.users,0);
 const forecast='<div class="wb-estimate"><b>'+pick.score+'/10</b><span>'+audience+'</span></div>';
 const choices=options.map(o=>{
   const on=o===pick&&!g.stale;
   const price=o.cost?money(o.cost):'Бесплатно';
   const description=o.cost?esc(o.effect):old.arch?(old.arch==='facts'?'Проверка фактов':'Долгая память')+(old.compressed?' · сжата':''):'Без смены технологии';
   return button('<span class="wb-radio"></span><span><b>'+o.version+' · '+esc(o.name)+'</b><small>'+description+'</small></span>'+
     '<span><b class="wb-cost">'+price+'</b><small>'+time(o.eta)+'</small></span>','aiGeneration',o.kind,'wb-option'+(on?' wb-selected':''));
 }).join('');
 const pay=g.stale?esc(g.reason):pick.affordable?'Оплата при старте обучения':'Не хватает '+money(Math.ceil(pick.cost-s.cash));
 const load=note('Мощность на ответ ×'+fmt(pick.load,2),'wb-load');
 const risk=clientRisk(p,pick);
 return wrap(view+forecast+sum+load+(risk?note(risk,'ai-market'):p.upgrade&&g.hint?note(esc(g.hint),'ai-market'):''),
   '<div class="wb-scope"><strong>Технология</strong><span>'+esc(g.scope)+'</span></div>'+choices+
   note(pay,g.stale||!pick.affordable?'ai-warn':'')+
   primary('К настройке '+pick.version+' ›','aiProject'),'wb-project wb-launch wb-generation');
}
function first(s,p,z,v){
 const selected=p.revising?p.styleChosen:picked(p);
 const buttons=firstStyles.map((points,i)=>{
   const preview=T.forecast(s,{...p,points},z.company.tf).after;
   const active=selected&&same(p,points);
   const detail='Студент ждёт '+latency(preview.ms);
   return button('<span class="wb-radio"></span><span><b>'+plans[i]+'</b><small>'+detail+'</small></span>'+
     '<strong>'+fmt(preview.served)+' отв/с</strong>','aiWizardStyle',i,'wb-plan'+(active?' wb-selected':''));
 });
 const method=selected?'<div class="ai-reply"><b>План ответа</b>'+approach(p)+'</div>':
  p.revising?'<div class="ai-reply"><b>Прошлая проба · '+v.score+'/10</b>'+esc(v.answer)+'</div>':
  '<div class="ai-reply wb-raw"><b>До обучения</b>Потому что больше.</div>';
 const idea=p.revising?title('Доработка · смени подход')+note('Повторное обучение займёт '+time(v.eta)+'. Деньги не спишутся.'):
  title('Как научим бота отвечать?')+note('ПК отвечает многим сразу. Студенты платят за каждый ответ.');
 return wrap(badge(s,p,!p.revising)+'<div class="ai-dialog wb-talk">'+lessonQuestion(v,p)+method+'</div>',
  idea+
  '<div class="wb-style-choices">'+buttons.join('')+'</div>'+(selected?train(s,z,v):'<div class="wb-choose">Выбери стиль ответа</div>'),'wb-first');
}
function progress(s,p,z,v){
 const a=z.company;
 const track='<div class="ai-bar"><i style="display:block;width:'+100*(1-p.left/p.total)+'%"></i></div>';
 if(s.company.tech<0)return title('Обучаем ИИ')+track+(Number.isFinite(a.eta)?note('До проверки · '+time(a.eta)):power(s,z))+
   note('Выполнено '+Math.floor((1-p.left/p.total)*3)+' из 3 шагов');
 const tf=Rules.projectTF(s,z);
 const plans=shares.map(n=>T.plan(s,tf,n));
 const q=plans.find(k=>k.share===s.company.share);
 const status=q.trainingTF?title('До проверки · '+duration(q))+track:power(s,z);
 const offer=p.contract;
 let deadline='';
 if(offer){
   const score='Оценка '+v.score+'/10 · нужно '+offer.min;
   const warning=q.late||v.score<offer.min;
   const timing=q.due===null?'без срока':!q.due?'Срок истёк':q.late?'Не успеем · осталось '+time(q.due):
     'На сдачу останется '+spare(q);
   const fix=v.score<offer.min&&v.defect&&T.orderPlan(s,p,tf).fix;
   deadline=fix?.ok?note('После правки '+money(offer.payout)+' · '+v.score+' → '+fix.score+'/10'+
     (offer.limit?' · на сдачу '+spare(fix):''),'ai-deadline wb-fix'):
     note(score+' · '+timing,'ai-deadline'+(warning?' ai-late':''));
 }
 const old=p.version&&s.company.archive.find(a=>a.line===p.line&&a.active);
 const active=old||(!offer&&a.streams.length===1&&s.company.archive.find(t=>t.id===a.streams[0].id));
 const stream=active&&a.streams.find(t=>t.id===active.id);
 const flow=stream&&stream.served&&s.rigs.length===1&&!s.room?(old?version(old):'<bdi>'+esc(active.name)+'</bdi>')+' на связи · '+fmt(stream.served)+' отв/с':powerNote(q,plans);
 return '<div class="wb-power">'+status+deadline+title('Мощность на обучение')+shareButtons(s,plans)+
   note(flow,'ai-power-note')+'</div>';
}
// A short route before fast training finishes, without silently changing the budget.
function loftChoice(s,p,tf,team){
 if(s.legacy||s.room||s.company.tech>=2||s.rigs.length<2||p.contract?.limit)return team;
 const q=T.plan(s,tf);
 const option=q.loft==='helper'?button('Для переезда · без помощника','aiHelper',0,'wb-loft'):
   q.loft==='share'&&T.plan(s,tf,75).unlocks?button('Для переезда · 25% на ответы','aiShare',75,'wb-loft'):
   q.unlocks?note('Ответы откроют переезд','ai-power-note'):'';
 return option?'<div class="wb-loft-row">'+team+option+'</div>':team;
}
function verdict(p,old,v,feedback){
 if(!old)return '';
 const grade='<b class="'+(v.score<old.score?'ai-warn':'')+'">Оценка '+old.score+' → '+v.score+'/10</b>';
 const fix=feedback&&same(p,recipes[feedback.mode])&&v.defect;
 const status=p.broadcast?(v.defect?'За правку +1 балл':''):feedback?.met?(feedback.bonus?'За просьбу +'+feedback.bonus+' чел.':'Просьба выполнена'):
  fix?esc(feedback.hint):v.score<=6?'Ответ отпугнёт людей':feedback?p.stage==='ready'?'Просьба не выполнена':'Попробуй «'+modes[feedback.mode]+'»':'';
 return '<div class="wb-verdict" aria-live="polite" data-met="'+(feedback?.met?'yes':'no')+'">'+
   '<strong>'+status+'</strong>'+grade+'</div>';
}
// The same release is evaluated three ways. Show what changes, not a
// percentage that might be capped by the rating or a helper.
function repeated(answer){
 const sentence=answer.split(/(?<=[.!?])\s/)[0];
 const piece=sentence.length<=36?sentence:sentence.slice(0,32).replace(/\s+\S*$/,'')+'…';
 return esc(piece)+' <span>'+esc(piece)+'</span>';
}
function eventScene(s,p,tf,v,feedback){
 const event=T.event(s,tf),[first,second,skip]=event.options;
 const showGrade=s.legacy||p.contract||p.upgrade||(!s.room&&p.line===1&&p.version===1&&fractions(p));
 const blog=first.key==='sponsor',demo=first.key==='polish';
 const helper=T.helper(p,s),tested=helper?.index===0;
 const quote=blog?'«Покажу бота подписчикам! Научишь его мему из чата?»':
   demo?esc(event.description):repeated(showGrade?v.answer:v.prompt);
 let why;
 if(blog)why=tested?'Тестировщик «<bdi>'+esc(helper.name)+'</bdi>» уберёт копии мема.':
   'В чате сто копий мема. Бот выучит повторы.';
 else if(demo)why=first.score===second.score&&first.score===10?(showGrade?'Даже при спешке будет 10/10.':'Даже в спешке качество сохранится.'):first.score===skip.score?'Оценка уже максимальная. Дольше учить незачем.':
   second.score===skip.score?'Ускорение не изменит оценку.':'Можно ускориться, но пострадает качество.';
 else why=first.score===second.score?(showGrade&&first.score===10?'И без эксперта будет 10/10. Он только сэкономит время.':'Эксперт ускорит очистку. Оценка не изменится.'):
   (p.points[1]<2?'В данных дубли и пропуски. ':'В данных дубли. ')+'Эксперт очистит всё сразу и добавит балл.';
 const all=event.options.every(o=>o.met),some=event.options.some(o=>o.met);
 const common=all&&first.bonus?'<strong>'+(blog?'Уже учтено '+first.bonus+' за просьбу':'За просьбу +'+first.bonus+' чел.')+'</strong>':'';
 const request=feedback&&some?'<div class="wb-event-request"><b>'+esc(feedback.name)+'</b> '+esc(feedback.text)+common+'</div>':'';
 const identity='<div class="wb-event-id">'+face(p.icon)+'<bdi>'+esc(p.name)+'</bdi><span>'+version(p)+'</span></div>';
 const story=identity+title(esc(event.title))+'<div class="ai-reply">'+quote+'</div>'+note(why)+request;
 const choices=event.options.map(o=>{
   const price=o.price?' · '+money(o.price):'';
   const reach=blog?'<span class="wb-event-users">≈'+fmt(o.users,0)+' чел.</span>':
     '<span class="wb-event-eta">'+(Number.isFinite(o.eta)?duration(o):'ПК выключен')+'</span>';
   const credited=blog?'Из них '+o.bonus+' за просьбу':'За просьбу +'+o.bonus+' чел.';
   const ask=!some||all?'':o.met?(o.bonus?credited:'Просьба выполнена'):o.met===false?'Просьба не выполнена':'';
   const trouble=o.defect?(o.key==='viral'||o.key==='skip'&&!demo&&!blog?'Дубли':'Теряет детали'):'';
   const detail=trouble?(o.met===false&&some&&feedback?.reward?'Без бонуса · '+trouble:trouble):ask||
     (o.key==='viral'&&tested?'Без дублей':'');
   const missing=o.price-s.cash;
   const shortage=!o.available?'<span class="wb-shortage">Не хватает '+(missing<1?'&lt; $1':money(o.price-Number(s.cash.toFixed(1))))+'</span>':'';
   const result=showGrade?'<span class="wb-event-score">'+o.score+'/10</span>':'';
   return button('<span class="wb-event-action"><b>'+esc(o.text)+price+'</b>'+result+'</span>'+
     '<span class="wb-event-result"'+(o.met===null?'':' data-met="'+(o.met?'yes':'no')+'"')+'>'+reach+
       (detail?' · '+detail:'')+shortage+'</span>','aiEvent',o.key,'wb-decision','',!o.available);
 }).join('');
 const right=title(blog?'Аудитория при выпуске':showGrade?'Время до проверки и оценка':'До проверки')+choices+
   button('Отменить проект','aiConfirm','','ai-link wb-cancel');
 return wrap(story,right,'wb-event');
}
function outcome(s,p,forecast){
 if(!p.choice)return '';
 const tested=T.helper(p,s)?.index===0;
 const reach=forecast?' · ≈'+forecast.after.users+' чел.':'';
 const text={
  clean:'Дубли убраны вручную',buy:'Чистые данные загружены',expert:'Эксперт убрал дубли',
  viral:tested?'Тестировщик убрал дубли мема':p.fixed?'Мем без дублей'+reach:'Мем разлетелся'+reach,
  sponsor:'Обзор вышел'+reach,rush:'Показали раньше',polish:'Бота доработали',
  skip:p.duplicates?(p.fixed?'Дубли исправлены':'Оставили как есть') :s.company.count%6===3?'Без рекламы':'Показали по плану'
 }[p.choice];
 return text?'<div class="wb-consequence" data-choice="'+p.choice+'">'+text+'</div>':'';
}
function orderReady(s,p,z){
 const b=p.contract,q=T.orderPlan(s,p,z.company.tf),fix=q.fix;
 const repair=!q.ok&&fix?.ok;
 const terms=note('Оценка '+q.score+'/10 · нужно '+b.min+(b.limit?p.due?' · осталось '+time(p.due):' · срок истёк':''),
   q.ok?'ai-good':'ai-warn');
 const label=repair?'После правки '+money(b.payout):q.ok?'Заказ готов':'Без оплаты';
 const detail=!fix?'':note(esc(q.defect)+' · '+(fix.late?'на правку нет времени':
    fix.score>q.score?'после правки '+fix.score+'/10':'оценка не изменится'))+
    (z.company.tf?button('Исправить · '+duration(fix),'aiFix','',repair?'prime':''):power(s,z));
 return title(label)+terms+detail+button(q.ok?'Сдать за '+money(b.payout):'Сдать без оплаты','aiRelease','',q.ok?'prime':'wb-risk');
}
function ready(s,p,z,v,old,feedback,brief,forecast){
 if(p.contract)return orderReady(s,p,z);
 const first=s.company.tech<0;
 const ordinary=!p.upgrade&&!s.legacy&&forecast;
 const checked=ordinary?T.lesson(s,p,z.company.tf):null;
 let out=(p.upgrade?compression(s,p,z,forecast):outcome(s,p,forecast)||title(ordinary?'Результат проверки':'Проверь ответ'))+verdict(p,old,v,feedback);
 if(ordinary&&!old)out+=note('Ответ '+v.score+'/10',v.score<7?'ai-warn':'ai-good');
 if(ordinary&&!brief&&!v.defect)out+=note(esc(checked.why),'wb-why');
 if(v.defect){
   const defect=esc(v.defect)+(v.score<T.preview(s,{...p,fixed:true},0).score?' · −1 балл':'');
   const fix='Исправить · +'+time(v.fixTime);
   out+=p.upgrade&&z.company.tf?button(fix+'<small>'+defect+'</small>','aiFix','','wb-upgrade-fix'):
     note(defect,'ai-warn')+(z.company.tf?button(fix,'aiFix'):power(s,z));
 }
 else if(forecast&&!old&&!ordinary)out+=note('Оценка '+v.score+'/10',v.score<7?'ai-warn':'ai-good');
 if(brief&&!clientRisk(p,forecast))out+=brief;
 if(first)out+=note('За первый выпуск получишь $50. ИИ останется твоим и начнёт зарабатывать на ответах.');
 if(forecast){
   if(p.upgrade||clientRisk(p,forecast))out+=impact(p,forecast);
   else if(ordinary&&!forecast.after.subscription){
     const pressure=forecast.crowded?'ИИ делят аудиторию':forecast.limited?'ПК не успеет ответить всем':'';
     out+=(pressure?note(pressure,'wb-pressure ai-warn'):'')+budget(forecast);
   }else out+=tradeoff(forecast);
 }
 if(T.canRevise(p))return out+actions(button('Доработать','aiRevise'),primary(p.version?'Выпустить '+version(p):'Выпустить','aiRelease'));
 return out+primary(first?'Выпустить и увидеть доход':p.version?'Выпустить '+version(p):'Выпустить для '+audienceGenitive[p.audience],'aiRelease');
}
function compression(s,p,z,q){
 const choices=[false,true].map((compressed,i)=>{
   const on=compressed===!!p.compressed;
   const b=on?q.after:T.forecast(s,{...p,compressed},z.company.tf).after;
   return button('<b>'+(i?'Сжать · −40% TF':'Полная')+'</b><small>'+b.score+'/10 · '+rate(b.totalIncome)+'</small>',
    'aiCompress',i,on?'wb-selected':'');
 });
 return '<div class="wb-scope"><strong>Доход компании</strong><span>Сжатие −1 балл</span></div><div class="wb-compress">'+choices.join('')+'</div>';
}
function clientRisk(p,q){
 const client=q?.before.client;
 if(!client||q.after.client)return '';
 const i=client.index,need=i===2&&client.tier===2?4:3;
 const reason=p.points[i]<need?esc(T.skills[i])+' ≥ '+need:'нужно от 7/10';
 return esc(ClientJobs.names[i])+' уйдёт · '+reason;
}
function impact(p,q){
 const a=q.before,b=q.after;
 const risk=clientRisk(p,q);
 const total='Всего · '+money(a.totalIncome)+' → ≈'+rate(b.totalIncome);
 const client=b.client?esc(ClientJobs.names[b.client.index])+' · '+fmt(b.client.served)+' из '+fmt(b.client.demand)+' отв/с':'';
 const pressure=b.subscription?.limited||b.limited?'Не хватает мощности. Усиль ПК.':'';
 const detail=risk||client||pressure;
 return note(total+(detail?'<br>'+detail:''),'wb-pressure '+(risk||b.totalIncome<a.totalIncome?'ai-warn':''));
}
const rate=n=>money(n)+'/с';
// Toggle a single answer, keeping both the question and the release
// projection fixed. Editing any part of the bot returns to the new answer.
function trial(p,ui,old,q,editing,tech=false,person=''){
 const previous=!!old&&ui.aiPrevious;
 const v=previous?q.before:q.after;
 const versions=old?'<div class="wb-versions">'+[old,p].map((a,i)=>
   button(version(a),'aiWizardVersion',i,(i===(previous?0:1)?'ai-on':''),'Ответ '+version(a))).join('')+'</div>':'';
 const who='<bdi>'+esc(p.name)+'</bdi>';
 const label=editing&&!p.revising?button(who+' <small>'+(old?'Изменить':'Изменить идею')+'</small>','aiConcept','','ai-link wb-rename'):'<b>'+who+'</b>';
 const link=tech?button((p.upgrade?p.arch==='facts'?'Факты':'Память':'Технология')+' ›','aiTechnology','','wb-tech'):'';
 return '<div class="wb-test">'+(tech?'':face(p.icon))+label+link+versions+'</div>'+
   '<div class="ai-dialog wb-talk"><div class="ai-ask"><b>'+esc(person||persona[p.audience])+'</b>'+esc(v.prompt)+'</div>'+
   '<div aria-live="polite" class="ai-reply'+(previous?' wb-past':'')+'"><b class="ai-latency">'+
    (previous?'Тест '+version(old):old?'Ответ '+version(p):'Ответ')+' · '+latency(v.ms)+'</b><span>'+esc(v.answer)+'</span></div></div>';
}
const shortDemand=n=>fmt(n>=1e5&&n<1e6?Math.round(n/1e3)*1e3:n,0);
function planDemand(before,after){
 const a=shortDemand(before),b=shortDemand(after);
 const suffix=b.match(/[^0-9.,]+$/)?.[0];
 return 'Спрос на подписку · '+(suffix&&a.endsWith(suffix)?a.slice(0,-suffix.length):a)+' → ≈'+b;
}
function projection(s,p,q,tf,detail){
 const {before:a,after:b}=q;
 const update=!!p.version&&a.active&&tf>0;
 const compare=update&&detail&&T.compare(s,p,tf);
 const change=(x,y)=>money(x)+' → ≈'+rate(y);
 const label=(update?'Доход '+version(p):'Доход ИИ')+' · без очереди';
 const heading='<span class="wb-metric">'+label+(update?'<u>'+(compare?'Свернуть':'Подробнее')+'</u>':'')+'</span>';
 const price=update?change(a.income,b.income):'≈'+rate(b.income);
 const income='<strong class="wb-income'+(b.income<a.income?' wb-loss':'')+(price.length>22?' wb-long-price':'')+'">'+price+'</strong>';
 const paid=b.subscription;
 const people='<span class="wb-users">'+(paid?planDemand(a.subscription?.next||0,paid.next):b.client?esc(ClientJobs.names[b.client.index]):'Аудитория '+(update?a.users+' → ':'')+b.users)+'</span>';
 const stream=b.client||b;
 const measure='<span class="ai-throughput'+(b.limited?' wb-loss':'')+'">'+fmt(stream.served)+' из '+fmt(stream.demand)+' отв/с</span>';
 let flow='<span class="wb-flow">'+people+(paid?'':measure)+'</span>';
 if(compare){
   const {before,after,demand}=compare;
   const all=Math.min(before.served,after.served)>=demand-1e-7;
   const line=all?'Загрузка ПК · '+fmt(100*before.tf/tf,0)+'% → '+fmt(100*after.tf/tf,0)+'%':
    'Ответов/с · '+fmt(before.served)+' → '+fmt(after.served)+' из '+fmt(demand);
   flow='<span class="ai-throughput wb-baseline">Тот же спрос · '+money(before.income)+' → '+rate(after.income)+'<br>'+line+'</span>';
 }
 const body=heading+income+flow;
 return update?button(body,'aiWizardDetails','','wb-forecast'):'<div class="wb-forecast">'+body+'</div>';
}
function tradeoff(q){
 const {before:a,after:b,crowded,limited}=q;
 if(b.subscription){
   const total='Компания сейчас · '+(money(a.totalIncome)===money(b.totalIncome)?'':money(a.totalIncome)+' → ≈')+rate(b.totalIncome);
   const why=b.subscription.limited?'Не хватает мощности. Усиль ПК.':esc(b.subscription.reason);
   return note(total+'<br>'+why,(b.totalIncome<a.totalIncome?'ai-warn ':'')+'wb-pressure wb-paid');
 }
 if(!b.companyServed)return '';
 // Report cannibalisation or contention only when it affects the portfolio.
 const rivals=a.companyIncome-a.income>b.companyIncome-b.income+.005;
 if(!rivals&&!crowded&&!b.limited)return '';
 const loss=money(a.companyIncome)!==money(b.companyIncome)&&a.companyIncome>b.companyIncome;
 const why=crowded?'ИИ делят аудиторию':limited?'Не хватает мощности. Усиль ПК.':'';
 return why?note(why+(rivals?'<br>Вся компания · '+money(a.companyIncome)+' → ≈'+rate(b.companyIncome):''),(loss?'ai-warn ':'')+'wb-pressure'):'';
}
function styles(p,manual,explain){
 if(manual)return (explain?note('6 очков на всё. Коснись деления, чтобы перенести очки.'):'')+
    '<div class="ai-mix">'+allocation(p)+'</div>';
 return '<div class="wb-modes">'+recipes.map((points,i)=>
   button(modeName(p,i),'aiWizardMode',i,same(p,points)?'ai-on':'')).join('')+'</div>';
}
const spare=q=>q.margin<.1?'&lt;'+fmt(.1)+' с':fmt(q.margin)+' с';
function advice(s,p,q,tf,prefix){
 if(!tf)return 'Сначала включи ПК';
 if(q.due===0)return 'Срок истёк';
 const a=q.suggestion;
 if(!a){
   if(q.fix?.ok&&!q.ok)return 'Исправь ошибку после обучения';
   if(Number.isFinite(q.minTF)&&q.minTF>tf&&!q.ok)return 'Для запаса · '+q.minTF+' TF'+(q.minHelperId?' с инженером':'')+' на 100%';
   return q.tight?'Сдавай сразу после обучения':!q.ok?'Лучше выбрать другой заказ':'';
 }
 const picks=[];
 if(!same(p,a.points))picks.push(a.mode<0?'Вручную '+a.points.join('/'):'«'+modes[a.mode]+'»');
 if(s.company.share!==a.share)picks.push(a.share+'%');
 if((p.helper||null)!==(a.helperId||null)){
   const h=s.company.archive.find(x=>x.id===a.helperId);
   picks.push(h?T.profession(h).role:'Без помощника');
 }
 if(a.repair)picks.push('Исправить после обучения');
 return (prefix||(q.ok?'Для запаса · ':'Попробуй · '))+picks.map(esc).join(' · ');
}
// Contractors only see the return on the current setup, never a countdown
// before they start. Include work and the final handoff in the same estimate.
function estimate(s,o,tf){
 const q=T.quote(s,o,tf),p={points:recipes[3]},share=s.company.share+'%';
 const label=!tf?'ПК выключен':q.ok?(q.tight?'Мало времени на сдачу':'Подходит · '+share):
   q.late?'Не успеем на '+share:'Оценка всего '+q.score+'/10';
 const detail=advice(s,p,q,tf)||(o.limit?'На сдачу '+spare(q):'Обучение '+duration(q));
 return '<div class="ai-estimate"><b class="'+(q.ok&&!q.tight?'ai-good':'ai-warn')+'">'+label+'</b>'+note(detail)+'</div>';
}
function orderDraft(s,ui,p,z){
 const tf=Rules.projectTF(s,z),q=T.orderPlan(s,p,tf),b=p.contract;
 const budget=T.plan(s,tf);
 const repair=!q.ok&&q.fix?.ok,result=repair?q.fix:q;
 const message=repair&&q.suggestion&&!q.suggestion.repair?advice(s,p,q,tf,'Без правки · '):
   repair?'Исправь ошибку после обучения':advice(s,p,q,tf);
 const pay=!tf?'Нужна мощность':repair?'После правки '+money(b.payout):q.ok?'При сдаче '+money(b.payout):'Без оплаты';
 const score=repair?q.score+' → '+result.score:q.score;
 const training=(repair?'С правкой ':'Обучение ')+duration(result);
 const clock=!tf?'':q.due===0?'Срок истёк':!b.limit?training+' · без срока':
   training+' · '+(q.late?'не успеем':'на сдачу '+spare(result));
 const status='<div class="wb-order-plan" data-ok="'+(q.ok?'yes':repair?'fix':'no')+'">'+
   '<div class="wb-order-result"><b class="'+(result.ok?'ai-good':'ai-warn')+'">'+pay+'</b> · '+score+'/10</div>'+
   (clock?note(clock,'wb-order-clock'+(result.late||result.tight?' ai-warn':'')):'')+
   (message&&q.due!==0?note(message,'wb-order-hint'):'')+'</div>';
 const edit=button(ui.aiManual?'К стилям':'Вручную','aiWizardManual','','ai-link');
 const powerLine='<div class="wb-order-power"><b>На обучение</b><span>Свои ИИ · '+rate(budget.income)+'</span></div>';
 const back=p.planning?button('К заказам','aiCancel'):button('Отказаться','aiConfirm','','ai-link wb-cancel');
 const run=tf?button(p.planning?'Взять и обучить':'Обучить','aiStart','',result.ok?'prime':'wb-risk'):power(s,z);
 return '<div class="wb-order-result-row">'+status+edit+'</div>'+styles(p,ui.aiManual,false)+powerLine+
   shareButtons(s)+actions(back,run);
}
// During planning show an intent, never the unpublished reply. An observed
// score belongs to a named, already published version with matching inputs.
function outline(s,p,ui,q,old,l,tech){
 const who='<bdi>'+esc(p.name)+'</bdi>';
 const label=p.revising?'<b>'+who+'</b>':button(who+' <small>'+(old?'Изменить':'Изменить идею')+'</small>','aiConcept','','ai-link wb-rename');
 const link=tech?button((p.upgrade?p.arch==='facts'?'Факты':'Память':'Технология')+' ›','aiTechnology','','wb-tech'):
  !p.revising&&!old&&p.venue==null?button('Все идеи','aiIdeas','','ai-link'):'';
 const previous=old&&ui.aiPrevious;
 const head='<div class="wb-test">'+face(p.icon)+label+link+'</div>';
 const question='<div class="ai-ask"><b>'+esc(l.person)+'</b>'+esc(l.prompt)+'</div>';
 const revisit=p.revising&&!p.styleChosen;
 const linkText=previous?'К плану '+version(p):old?'Ответ '+version(old):'';
 const title=previous?'Было · '+version(old):revisit?'Прошлая проба':'План '+version(p)+' · ≈'+latency(l.ms);
 const text=previous?q.before.answer:revisit?q.after.answer:l.approach;
 const reply='<div class="ai-reply'+(previous?' wb-past':'')+'"><b>'+title+'</b><span>'+esc(text)+'</span></div>';
 const preview='<div class="wb-intent">'+(old?button(linkText,'aiWizardVersion',previous?1:0,'ai-link'):'')+
   '<span>'+esc(T.audiences[p.audience])+' · $'+fmt(T.rates[p.audience],3)+' за ответ</span></div>';
 return head+'<div class="ai-dialog wb-talk">'+question+reply+'</div>'+preview;
}
function budget(q){
 const change=money(q.before.totalIncome)+' → ≈'+rate(q.after.totalIncome);
 return '<div class="wb-budget"><span>Компания после выпуска</span><b class="wb-income">'+change+'</b></div>';
}
function proposal(s,p,z,v,ui,q,old,l,feedback,brief){
 const choice=styles(p,ui.aiManual,false);
 const risk=clientRisk(p,q);
 const task=feedback?'<div class="ai-feedback"><b>'+esc(feedback.name)+'</b> '+esc(feedback.text)+'</div>':
  title(p.revising?'Доработка · смени подход':'Как будем отвечать?');
 const job=ShiftUI.study(s,p);
 const heading=job?brief:risk?note(risk,'ai-warn'):brief||task;
 const prior=l.exact||l.experience[0];
 const memory=prior?'<div class="wb-learned"><span>Опыт · <bdi>'+esc(prior.name)+'</bdi> '+version(prior)+'</span><b>'+
   (prior.mode<0?'Вручную':T.skills[prior.mode]||'Баланс')+' · '+prior.score+'/10</b></div>':'';
 const advice=feedback?note(same(p,recipes[feedback.mode])?'Стиль подходит'+(feedback.reward?' · +'+feedback.reward+' чел. при успехе':''):'Попробуй «'+modeName(p,feedback.mode)+'»','wb-advice'):
  note(p.points[2]===4?'Обычный спрос падает на треть.':esc(l.note),'wb-advice');
 const mode=job&&risk?note(risk,'ai-warn'):ui.aiManual?note('Переноси очки касанием · всего 6'):job?
  note('Для смены · '+modeName(p,job.step===1?3:(job.index+job.variant+job.step)%3)+' · '+money(job.earned)+' ждут','wb-advice'):advice;
 const manual=button(ui.aiManual?'К стилям ответа':'Вручную','aiWizardManual','','ai-link');
 const cancel=button('Отменить проект','aiConfirm','','ai-link wb-cancel');
 const price=old||p.upgrade?'<div class="wb-update">'+train(s,z,v)+'</div>':train(s,z,v);
 return heading+choice+mode+(ui.aiManual?'':memory)+budget(q)+price+'<div class="wb-options">'+manual+cancel+'</div>';
}
function draft(s,ui,p,z,v,old,feedback,brief,forecast){
 if(p.contract)return orderDraft(s,ui,p,z);
 const lesson=fractions(p)&&old&&!s.room;
 const review=feedback?'<div class="ai-feedback">'+(lesson?'<strong>Что исправляем?</strong><br>':'')+'<b>'+esc(feedback.name)+' · '+version(old)+'</b> '+esc(feedback.text)+'</div>':'';
 const risk=clientRisk(p,forecast);
 const notice=risk?note(risk,'ai-warn'):brief||review||title(T.audiences[p.audience]+' · '+T.topics[p.topic]);
 const manual=ui.aiManual;
 const finetune=button(manual?'К стилям ответа':'Настроить вручную','aiWizardManual','','ai-link');
 const choose=styles(p,manual,!old);
 const advice=lesson&&feedback?note(same(p,recipes[feedback.mode])?'Стиль подходит'+(feedback.reward?' · +'+feedback.reward+' чел. при успехе':''):'Попробуй «'+modeName(p,feedback.mode)+'»','wb-advice'):verdict(p,old,v,feedback);
 return notice+choose+advice+(forecast?tradeoff(forecast):'')+(old?
  '<div class="wb-update">'+finetune+train(s,z,v)+'</div>':finetune+train(s,z,v));
}
function render(s,ui,z){
 const c=s.company,p=c.project,editing=p.stage==='draft';
 const tf=editing?Rules.projectTF(s,z):z.company.tf,v=T.preview(s,p,tf);
 if(editing&&ui.aiTeam)return roster(s,p,z);
 if(editing&&ui.aiConcept&&!p.contract)return concept(s,p,v,tf);
 if(editing&&c.tech<0)return first(s,p,z,v);
 const old=p.version&&c.archive.find(a=>a.line===p.line&&a.version===p.version-1);
 const tech=editing&&!p.revising&&!ui.aiCancel&&old?.active&&ClientJobs.available(s);
 if(tech&&ui.aiTechnology)return technology(s,p,tf,old,ui);
 const feedback=old&&T.feedback(s,p);
 const held=!s.legacy&&!p.contract&&!ui.aiCancel&&!ui.aiChecking&&p.stage==='ready';
 if(!ui.aiCancel&&p.stage==='event')return eventScene(s,p,tf,v,feedback);
 if(!s.legacy&&!ui.aiCancel&&!p.contract&&(p.stage==='training'||held))return notebook(s,p,z,v,held);
 if(!s.legacy&&!s.room&&!ui.aiCancel&&fractions(p)&&(c.tech<0||old)&&p.stage==='ready')return lessonReview(s,p,z,v,old,feedback);
 if(editing&&!s.legacy&&!ui.aiCancel&&!p.contract&&!p.version&&(ui.aiIdeas||p.ideaId===-1))return ideas(s,p,tf);
 const brief=s.room>=1&&!s.legacy?ShiftUI.brief(s,p,z)||DemoDay.brief(s,ui,p,v):'';
 const intro=p.contract?note(esc(p.contract.task)+' · '+esc(T.audiences[p.audience])):
   c.tech>=0?note(esc(T.types[p.type])+' для '+audienceGenitive[p.audience]+' · '+esc(T.topics[p.topic])):'';
 const speedWarning=editing&&!p.contract&&p.points[2]===4;
 const forecast=c.tech>=0&&!p.contract&&(editing||p.stage==='ready')&&!ui.aiCancel?T.forecast(s,p,tf):null;
 const order=editing&&!ui.aiCancel&&p.contract;
 const terms=order?'<div class="wb-order-client">'+
   '<b>'+esc(order.client)+' · '+money(order.payout)+'</b><span>'+(p.planning?'Расчёт':'Заказ принят')+'</span></div>'+
   note(esc(order.task)+' · от '+order.min+'/10 · <span>'+(order.limit?(p.planning?time(p.due)+' со старта':'осталось '+time(p.due)):'без срока')+'</span>'):'';
 const lesson=editing&&fractions(p)&&old&&!s.room&&forecast;
 if(editing&&forecast&&!lesson&&!s.legacy){
   const l=T.lesson(s,p,tf);
   const screen=outline(s,p,ui,forecast,old,l,tech);
   const team=loftChoice(s,p,tf,teammate(s,p,z));
   const controls=proposal(s,p,z,v,ui,forecast,old,l,feedback,brief);
   return wrap(screen+team,controls,'wb-project wb-launch wb-outline'+(tech?' wb-tweak':''));
 }
 const plan=p.revising&&!p.styleChosen?'<b>Доработка · прошлая проба</b><span>'+esc(v.answer)+'</span>':'<b>План '+version(p)+'</b><span>'+approach(p)+'</span>';
 const screen=lesson?badge(s,p,!p.revising)+'<div class="ai-dialog wb-talk">'+lessonQuestion(v,p)+
    '<div class="ai-reply wb-past"><b>'+version(old)+' · '+latency(forecast.before.ms)+'</b><span>'+esc(forecast.before.answer)+'</span></div>'+
    '<div class="ai-reply">'+plan+'</div></div>':forecast?trial(p,ui,old,forecast,editing,tech,s.legacy?'':T.lesson(s,p,tf).person)+projection(s,p,forecast,tf,ui.aiDetails):
   (terms||badge(s,p,editing&&!p.contract&&!ui.aiCancel&&!p.revising)+(p.upgrade&&p.cost?note('За обучение списано '+money(p.cost)):(old?'':intro)))+dialog(p,v)+
    (editing&&!order&&v.insight?note(esc(v.insight),'ai-market'):'');
 const team=ui.aiCancel?'':teammate(s,p,z);
 const left=screen+(speedWarning?note(p.broadcast||forecast?.after.client?'Обычный спрос падает на треть.':'На полной скорости спрос падает на треть.','wb-hint'):'')+
   (editing&&!ui.aiCancel&&!order?loftChoice(s,p,tf,team):team);
 let right;
 if(ui.aiCancel&&c.tech>=0){
   const target=c.archive.find(a=>a.id===ui.aiSwitch);
   const loss=p.upgrade&&p.cost&&old?money(p.cost)+' за обучение не вернутся. <bdi>'+esc(old.name)+'</bdi> '+version(old)+' продолжит работать.':
     p.contract?'Клиент уйдёт без оплаты.':'Прогресс разработки пропадёт. Твои сервисы останутся.';
   if(p.planning&&target)right=title('Перейти к обновлению?')+
     note('Заказ останется на доске. Начнём обновление «'+esc(target.name)+'».')+
     actions(primary('К расчёту','aiKeep'),button('Обновить','aiSwitch',target.id));
   else right=title(target?'Сменить проект?':'Отменить проект?')+
     (target?note('Текущий проект «'+esc(p.name)+'» будет отменён. Вместо него начнём обновление «'+esc(target.name)+'».'):'')+note(loss,p.upgrade&&p.cost?'ai-warn':'')+
     actions(primary(target?'Продолжить текущий':'Продолжить','aiKeep'),target?
       button('Отменить и сменить','aiSwitch',target.id,'danger'):button('Отменить','aiCancel','','danger'));
 }else{
   if(editing)right=draft(s,ui,p,z,v,old,feedback,brief,forecast);
   else if(p.stage==='training')right=progress(s,p,z,v);
   else right=ready(s,p,z,v,old,feedback,brief,forecast);
   if(c.tech>=0&&!order&&!(editing&&ui.aiManual))right+=button('Отменить проект','aiConfirm','','ai-link wb-cancel');
 }
 return wrap(left,right,c.tech<0?'wb-first':forecast?'wb-project wb-launch'+(lesson?' wb-lesson-edit':tech?' wb-tweak':p.upgrade?' wb-publish':''):order?'wb-project wb-order':'wb-project');
}
function action(s,ui,key,arg){
 if(key==='aiWizardVersion'){ui.aiPrevious=arg===0;return}
 if(key==='aiWizardDetails'){ui.aiDetails=!ui.aiDetails;return}
 ui.aiPrevious=false;
 if(key==='aiWizardManual'){ui.aiManual=!ui.aiManual;return}
 const points=(key==='aiWizardStyle'?firstStyles:recipes)[arg];
 if(points&&s.company.project?.stage==='draft')return Rules.act(s,'aiEdit',{points});
}
window.TycoonProject={render,action,suggest,modes,recipes,estimate,selection};
})();
