(() => {
'use strict';
const T=Tycoon,{time,money,fmt}=SiliconGuide;
const {button,primary,note,actions,split,title,version,latency,face,esc,choice,allocation,
  contract,power,roster,teammate,trend}=TycoonUI;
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
 const name=p.contract?'Разовая оплата '+money(p.contract.payout):'<bdi>'+esc(p.name)+'</bdi>'+(p.version?' '+version(p):'');
 return '<div class="wb-owner">'+face(p.icon)+'<div><span>'+label+'</span><b>'+name+'</b></div>'+
   (edit?button('Изменить','aiConcept','','ai-link'):'')+'</div>';
}
// The reply is derived from remaining work, including on a restored save.
const attempts=[
 'Допустим, у нас две пиццы. Можно я съем обе?',
 'Стоп. Сначала нарежу обе пиццы на одинаковые кусочки.',
 'По 12 кусочков в каждой! Осталось сравнить 9 и 8.'
];
function dialog(p,v,empty=false,learning=false){
 const trial=learning?Math.min(attempts.length-1,Math.floor(attempts.length*(1-p.left/p.total))):-1;
 const label=empty?'До обучения':learning?'Попытка '+(trial+1):p.stage==='ready'?'Ответ за '+latency(v.ms):'Пример · '+latency(v.ms);
 const answer=empty?'Потому что больше.':learning?attempts[trial]:v.answer;
 return '<div class="ai-dialog wb-talk"><div class="ai-ask"><b>'+persona[p.audience]+'</b>'+esc(v.prompt)+'</div>'+
  '<div aria-live="polite" class="ai-reply'+(empty||trial===0?' wb-raw':'')+'"><b>'+
   label+'</b>'+esc(answer)+'</div></div>';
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
 const base=T.examples[3*type+topic][0];
 let name=base;
 for(let n=2;own.some(a=>a.name===name);n++)name=base+' '+n;
 const icon=T.icons.findIndex((_,i)=>!live.some(a=>a.icon===i));
 return Rules.act(s,'aiEdit',{type,topic,audience,name,icon:icon<0?(own[0].icon+1)%T.icons.length:icon});
}
function concept(s,p,v){
 const first=s.company.tech<0;
 const blocked=first||p.version;
 const rival=s.company.archive.find(a=>a.active&&a.line!==p.line&&a.topic===p.topic&&a.audience===p.audience);
 const name='<label for="aiName">Имя твоего ИИ</label><input id="aiName" type="text" autocomplete="off" maxlength="24" value="'+esc(p.name)+'">'+
   actions(...T.icons.map((n,i)=>button(face(i),'aiIcon',i,'ai-icon'+(p.icon===i?' ai-on':''),n)));
 const who=blocked?title(first?'Помощник для студентов':'Новая версия '+version(p))+
  note(first?'Студенты платят за каждый ответ.':'Новая версия заменит прошлую. Часть клиентов останется.'):
  '<div class="wb-design">'+note('Кому помогаем?')+choice(T.audiences,p.audience,'aiAudience')+
    note('Что создаём?')+choice(T.types,p.type,'aiType')+
    note('На какую тему?')+choice(T.topics,p.topic,'aiTopic')+'</div>';
 return wrap(badge(s,p)+name+(blocked?'':note(esc(T.audiences[p.audience])+' платят $'+fmt(T.rates[p.audience],3)+' за ответ','wb-price')+trend(s)),
  who+(blocked?'<div class="ai-ask">'+esc(v.prompt)+'</div>':'')+
   (rival?note('Поделит клиентов с «'+esc(rival.name)+'»','ai-warn'):'')+
   primary(blocked?'Готово':'Попробовать на вопросе','aiProject'),'wb-concept');
}
function train(s,z,v){
 return z.company.tf?primary('Обучить · '+time(v.eta),'aiStart'):power(s,z);
}
function first(s,p,z,v){
 const selected=picked(p);
 const buttons=firstStyles.map((points,i)=>{
   const preview=T.preview(s,{...p,points},z.company.tf);
   const active=selected&&same(p,points);
   const detail=i?'Успеет помочь большему числу студентов':'Покажет решение, но ответит медленнее';
   return button('<span class="wb-radio"></span><span><b>'+plans[i]+'</b><small>'+detail+'</small></span>'+
     '<strong>'+latency(preview.ms)+'</strong>','aiWizardStyle',i,'wb-plan'+(active?' wb-selected':''));
 });
 return wrap(badge(s,p,true)+dialog(p,v,!selected),
  title('Как научим бота отвечать?')+note('Студенты будут платить за каждый ответ.')+
  buttons.join('')+(selected?train(s,z,v):'<div class="wb-choose">Выбери стиль ответа</div>'),'wb-first');
}
function progress(s,p,z,v){
 const a=z.company;
 const ready=Number.isFinite(a.eta);
 const track='<div class="ai-bar"><i style="display:block;width:'+100*(1-p.left/p.total)+'%"></i></div>';
 const label='Обучаем ИИ';
 let out=title(label)+track+(ready?note('До проверки · '+time(a.eta)):power(s,z));
 if(s.company.tech<0)return out+note('Когда бот научится, ты проверишь его ответ и решишь, пора ли выпускать.');
 const income=a.serving?'Ответы приносят '+money(a.income)+'/с':a.streams.some(q=>q.assisting)?'Помощник вернётся после обучения.':
   a.streams.length?'Пользователи ждут в очереди.':'Нет активных сервисов.';
 return out+contract(p,v)+note('Больше мощности на обучение — быстрее выпуск, меньше ресурсов на платные ответы.')+
   actions(...[25,50,75,100].map(n=>button(n+'%','aiShare',n,n===s.company.share?'ai-on':'')))+
   note(income);
}
function verdict(p,old,v,feedback){
 if(!old)return '';
 const drop=v.score<old.score;
 const grade='<b class="'+(drop?'ai-warn':'')+'">'+old.score+' → '+v.score+'/10</b>';
 const fix=feedback&&same(p,recipes[feedback.mode])&&v.defect;
 const status=feedback?.met?(feedback.bonus?'+'+feedback.bonus+' пользователей':'Просьба выполнена'):
  fix?esc(feedback.hint):
  v.score<=6?'Ответ отпугнёт людей':feedback?'Просьба не выполнена':'Оценка';
 return '<div class="wb-verdict" aria-live="polite" data-met="'+(feedback?.met?'yes':'no')+'">'+
   '<strong>'+status+'</strong>'+grade+'</div>';
}
function ready(s,p,z,v,old,feedback,brief){
 const first=s.company.tech<0;
 const offer=p.contract;
 let out=title(offer?'Проверка заказа':'Проверь ответ')+contract(p,v)+verdict(p,old,v,feedback);
 if(v.defect)out+=note(esc(v.defect)+' · −1 балл','ai-warn')+
   (z.company.tf?button('Исправить · +'+time(v.fixTime),'aiFix'):power(s,z));
 else if(!first&&!offer&&!old)out+=note('Проверка пройдена','ai-good');
 if(brief)out+=brief;
 else if(!offer)out+=note(first?'За первый выпуск получишь $50. ИИ останется твоим и начнёт зарабатывать на ответах.':
   p.version?'Часть клиентов перейдёт на новую версию. Платят только за ответы.':'ИИ останется твоим. Клиенты будут платить за ответы.');
 else out+=note(offer.limit&&!p.due||v.score<offer.min?'При сдаче сейчас оплаты не будет.':'Клиент забирает ИИ. Оплата один раз при сдаче.');
 return out+primary(offer?'Сдать заказ':p.version?'Выпустить обновление':'Выпустить для '+audienceGenitive[p.audience],'aiRelease');
}
function compare(s,p,old,v,tf){
 const current=T.preview(s,old,tf);
 const q=T.compare(s,p,tf);
 let effect='';
 if(q&&tf){
   const {before:a,after:b,demand}=q;
   const all=Math.min(a.served,b.served)>=demand-1e-7;
   const rate=n=>money(n.income)+'/с';
   const flow=all?'Обе ответят всем · ПК '+fmt(100*a.tf/tf,0)+'% → '+fmt(100*b.tf/tf,0)+'%':
    'Ответов/с · '+fmt(a.served)+' → '+fmt(b.served)+' из '+fmt(demand);
   effect=flow+'<strong>Тот же спрос · '+rate(a)+' → '+rate(b)+'</strong>';
 }
 return '<div class="wb-delta"><div class="ai-latency">Время ответа · '+latency(current.ms)+' → '+latency(v.ms)+'</div>'+
   (effect?'<div class="ai-throughput">'+effect+'</div>':'')+'</div>';
}
function draft(s,ui,p,z,v,old,feedback,brief){
 const review=feedback?'<div class="ai-feedback"><b>'+esc(feedback.name)+' · '+version(old)+'</b> '+esc(feedback.text)+'</div>':'';
 const notice=brief||(p.contract?contract(p,v):review||title('Как будет отвечать ИИ?'));
 const presets='<div class="wb-modes">'+recipes.map((points,i)=>
   button(modes[i],'aiWizardMode',i,same(p,points)?'ai-on':'')).join('')+'</div>';
 const manual=ui.aiManual;
 const finetune=button(manual?'К стилям ответа':'Настроить вручную','aiWizardManual','','ai-link');
 const choose=manual?(old?'':note('6 очков на всё. Коснись деления, чтобы перенести очки.'))+
    '<div class="ai-mix">'+allocation(p)+'</div>':presets;
 return notice+choose+verdict(p,old,v,feedback)+(old?
  '<div class="wb-update">'+finetune+train(s,z,v)+'</div>':finetune+train(s,z,v));
}
function render(s,ui,z){
 const c=s.company,p=c.project,editing=p.stage==='draft',v=T.preview(s,p,z.company.tf);
 if(editing&&ui.aiTeam)return roster(s,p,z);
 if(editing&&ui.aiConcept&&!p.contract)return concept(s,p,v);
 if(editing&&c.tech<0)return first(s,p,z,v);
 const old=p.version&&c.archive.find(a=>a.line===p.line&&a.version===p.version-1);
 const feedback=old&&T.feedback(s,p);
 const brief=s.room===1&&!s.legacy?DemoDay.brief(s,ui,p,v):'';
 const intro=p.contract?note(esc(p.contract.task)+' · '+esc(T.audiences[p.audience])):
   c.tech>=0?note(esc(T.types[p.type])+' для '+audienceGenitive[p.audience]+' · '+esc(T.topics[p.topic])):'';
 const speedWarning=editing&&!p.contract&&p.points[2]===4;
 const left=badge(s,p,editing&&!p.contract&&!ui.aiCancel)+(old?'':intro)+dialog(p,v,false,c.tech<0&&p.stage==='training')+
   (editing&&old?compare(s,p,old,v,z.company.tf):editing&&v.insight?note(esc(v.insight),'ai-market'):'')+
   (speedWarning?note('На полной скорости спрос падает на треть.','wb-hint'):
    feedback&&(editing||p.stage==='ready')?note(feedback.bonus?(editing&&old.active&&z.company.tf?'Новые клиенты в расчёт не входят.':'Друзья тоже заплатят за ответы.'):
     same(p,recipes[feedback.mode])&&v.defect?'Просьба выполнена частично.':esc(feedback.hint),'wb-hint'):'')+(ui.aiCancel?'':teammate(s,p,z));
 let right;
 if(ui.aiCancel&&c.tech>=0){
   const target=c.archive.find(a=>a.id===ui.aiSwitch);
   right=title(target?'Сменить проект?':'Отменить проект?')+
     (target?note('Текущий проект «'+esc(p.name)+'» будет отменён. Вместо него начнём обновление «'+esc(target.name)+'».'):'')+note(p.contract?'Клиент уйдёт без оплаты.':'Прогресс разработки пропадёт. Твои сервисы останутся.')+
     actions(primary(target?'Продолжить текущий':'Продолжить','aiKeep'),target?
       button('Отменить и сменить','aiSwitch',target.id,'danger'):button('Отменить','aiCancel','','danger'));
 }else{
   if(editing)right=draft(s,ui,p,z,v,old,feedback,brief);
   else if(p.stage==='training')right=progress(s,p,z,v);
   else if(p.stage==='event'){
     const e=T.event(s,z.company.tf);
     right=title(esc(e.title))+note(esc(e.description))+
       e.options.map((o,i)=>button(esc(o.text),'aiEvent',o.key,i?'':'prime')).join('');
   }else right=ready(s,p,z,v,old,feedback,brief);
   if(c.tech>=0&&!(editing&&ui.aiManual))right+=button('Отменить проект','aiConfirm','','ai-link wb-cancel');
 }
 return wrap(left,right,c.tech<0?'wb-first':'wb-project');
}
function action(s,ui,key,arg){
 if(key==='aiWizardManual'){ui.aiManual=!ui.aiManual;return}
 const points=(key==='aiWizardStyle'?firstStyles:recipes)[arg];
 if(points&&s.company.project?.stage==='draft')return Rules.act(s,'aiEdit',{points});
}
window.TycoonProject={render,action,suggest,modes,recipes};
})();
