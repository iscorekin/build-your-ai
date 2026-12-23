(() => {
'use strict';
const R=Rules,{fmt,money}=SiliconGuide;
const {esc,button,primary,actions,face,version,open:terminal}=TycoonUI;
const {symbol,picture}=ProjectArt;
const available=s=>!s.legacy&&s.room===4&&(s.company?.site?.earned>0||s.company?.site?.subscriptionEarned>0);
function agenda(s){
 const b=s.company.big;
 if(b?.run&&b.run.step<3)return 'Продолжить проект · '+(b.run.step+1)+'/3';
 if(b?.best.length===6){
   const n=R.projects(s).list.filter(p=>p.best>p.target).length;
   return n===6?'Все рекорды взяты':'Победы над Блицем · '+n+'/6';
 }
 return 'Большие проекты · '+(b?.best.length||0)+'/6';
}
const name=a=>'<bdi title="'+esc(a.name)+'">'+esc(a.name)+'</bdi>';
const panel=(index,kind,left,right)=>'<section class="bp-board bp-t'+index+' bp-'+kind+'"><div class="bp-aside">'+
 picture[index]+'<div class="bp-story">'+left+'</div></div><div class="bp-work">'+right+'</div></section>';
const head=(p,r)=>'<div class="bp-heading">'+p.name+'<span>'+(r.step+1)+'/3</span></div>';
const title=x=>'<strong class="bp-title">'+x+'</strong>';
const line=x=>'<div class="bp-line">'+x+'</div>';
const reward=d=>'+'+Math.round(d.bonus*100)+'% к ставке аренды';
const outcomes=[
 'В читальном зале аншлаг. Теперь ещё и слушают.',
 'На вокзале впервые скучает диктор.',
 'Каждому саженцу выдали адрес.',
 'Кораллы в прямом эфире. Акула опять закрыла камеру.',
 'Ледокол провёл караван. Чай даже не остыл.',
 'С орбиты пришёл ответ. «Видим ваш гараж».'
];
function menu(d){
 const list=d.list.map(p=>{
   const label=p.done?'Рекорд '+p.best:!p.unlocked?'Проект '+(p.index+1):'Начать';
   const badge=p.done?p.best>p.target?'★':'✓':p.unlocked?'›':'';
   return button(picture[p.index]+'<span><b>'+p.name+'</b><small>'+label+' '+badge+'</small></span>',
     'aiBigStart',p.index,'bp-cover bp-t'+p.index,'',!p.unlocked);
 }).join('');
 return '<section class="bp-board bp-intro"><div class="bp-heading">'+
   (d.completed===6?'Проекты завершены!':'Исправь работу своего ИИ')+
   '<span>'+(d.completed?reward(d):'Новый проект · +10% к аренде')+'</span></div>'+
   '<div class="bp-covers">'+list+'</div></section>';
}
function choose(s,ui,d,p,r,z){
 const stage=p.stages[r.step],prior=r.results.at(-1);
 const left=head(p,r)+title(stage.title)+line(stage.rule)+
   (prior?'<strong class="bp-ok">✓ '+prior.result+' · +'+prior.points+'</strong>':line(p.goal))+
   '<div class="bp-duel">Ты '+r.score+' · Блиц '+p.target+'</div>';
 if(d.reason)return panel(p.index,'choose',left,title(esc(d.reason))+
   (!z.company.tf?primary('К технике','hall'):primary('Новый ИИ','aiNew')));
 const list=d.products.map(a=>({a,q:R.projectPlan(s,a.id,z)}));
 const {a,q}=list.find(t=>t.a.id===ui.bpWho)||list[0];
 const rows=list.map(({a:t,q:b})=>button(face(t.icon)+'<span>'+name(t)+'<small>'+stage.skill+' '+b.skill+'/4 · '+b.score+'/10</small></span>'+
    '<b>'+'+'+b.points+'<small>Ошибок · '+b.errors+'</small></b>','aiBigSelect',t.id,'bp-bot'+(t===a?' ai-on':''))).join('');
 const hardware=q.hardware<12?fmt((q.hardware?250000:150000)/p.capacity)+' TF → +6':'Мощность +12';
 return panel(p.index,'choose',left,'<div class="bp-heading">Кому поручить?<span>'+hardware+'</span></div>'+
  '<div class="bp-roster">'+rows+'</div>'+
  (p.capacity<1?line('Метель · доступно 50% мощности'):r.step?line('Другой ИИ в команде · +8'+(q.team?' ✓':'')):line('Чем больше очков, тем ближе победа над Блицем.'))+
  actions(button('Обновить ИИ','aiUpdate',a.id),primary('Открыть черновик','aiBigAssign',a.id)));
}
function tile(f,i){
 const value=f.values[i],sort=f.kind==='sort',tune=f.kind==='tune';
 const a=f.items[sort?value:i],active=sort?f.selected===i:!tune&&value;
 const mark=tune?'':sort?i+1:value?'✓':'';
 const detail='<b class="bp-label">'+esc(a.label)+'</b><span class="bp-detail">'+esc(a.detail)+'</span>';
 const content='<i>'+mark+'</i>'+symbol(a.icon,a.state,tune?value:null)+detail+
   (tune?'<b class="bp-value">↻ '+esc(a.variants[value])+'</b>':'');
 return '<button data-do="aiBigTap" data-arg="'+i+'" class="bp-tile" '+(tune?'':'aria-pressed="'+active+'"')+'>'+content+'</button>';
}
function field(d,p,r){
 const f=r.field,a=f.plan,stage=p.stages[r.step],sort=f.kind==='sort',tune=f.kind==='tune';
 const tip=sort?f.selected<0?'Нажми на две плитки, чтобы поменять местами.':'Выбери вторую плитку.':
    tune?'Сверху цель. Нажимай, чтобы менять настройку.':'Тап добавляет или снимает галочку.';
 const left=head(p,r)+title(stage.title)+'<div class="bp-rule">'+stage.rule+'</div>'+
    line(tip)+'<div class="bp-by">'+name(a)+' '+version(a)+'<b>Ты '+r.score+' · Блиц '+p.target+'</b></div>';
 const sky=stage.icon==='sky',joined=sky&&f.values.every((k,i)=>f.items[k].state===i);
 const message=f.feedback?'<div class="bp-feedback" role="status">'+esc(f.feedback)+'</div>':
   line(a.clean?'С первого раза +3':'Попробуй ещё раз');
 return panel(p.index,'field',left,
    '<div class="bp-grid bp-'+f.kind+(sky?' bp-sky':'')+(joined?' bp-joined':'')+'">'+f.values.map((_,i)=>tile(f,i)).join('')+'</div>'+
    '<div class="bp-check">'+message+primary('Сдать · +'+a.points,'aiBigSubmit')+'</div>');
}
function advice(s,d,p,r,z){
 for(const [i,v] of r.results.entries()){
   const stage=p.stages[i],points=a=>8*a.points[stage.skillIndex]+3*a.score;
   const best=d.products.slice().sort((a,b)=>points(b)-points(a))[0];
   if(best&&points(best)>8*v.skill+3*v.score)
      return '<div class="bp-tip">'+stage.title+' · '+stage.skill+' '+best.points[stage.skillIndex]+'/4 → '+name(best)+'</div>';
 }
 if(r.results.some(v=>v.hardware<12)&&z.tf*p.capacity<250000)
   return line('Подключи гидростойку '+(R.technology(s)>=8?'6400':'3200')+' для дополнительных очков.');
 if(r.results.some(v=>!v.clean))return line('Сдай с первого раза · +3 за этап.');
 if(new Set(r.results.map(v=>v.line)).size<3)return line('Поручи этапы разным ИИ · до +16.');
 let i=r.results.findIndex(v=>v.skill<4);
 if(i<0)i=r.results.findIndex(v=>v.score<10);
 if(i>=0){
   const a=d.products.find(t=>t.line===r.results[i].line);
   if(a){
     const tip=a.points[p.stages[i].skillIndex]<4?p.stages[i].skill+' → 4':'Оценка → 10/10';
     return '<div class="bp-tip">Улучши ИИ '+name(a)+' · '+tip+'</div>';
   }
 }
 return line('Попробуй другую команду.');
}
function result(s,d,p,r,z){
 const end=r.index===5,stars=d.list.filter(a=>a.best>a.target).length;
 const left=title(end?'Атлас на орбите!':p.name)+'<div class="bp-rule">'+outcomes[p.index]+'</div>'+
   line('✓ '+r.results[2].result)+
   (end?line('Твой парк · '+fmt(z.tf)+' TF · '+money(z.income)+'/с'):'');
 const verdict=r.won?'Блиц позади!':r.score===p.target?'Вровень с Блицем':'Блиц впереди';
 const prize=r.prize?'Работа принята · +'+money(r.prize)+' · всего '+reward(d):'Реванш · ставка уже повышена';
 const progress='<div class="bp-heading">'+verdict+'<span>Рекорд '+p.best+'</span></div>'+
    '<div class="bp-score">Ты '+r.score+' <small>Блиц '+p.target+'</small></div>'+
    line(prize)+
    (end?line('Победы над Блицем · '+stars+'/6'):'')+
    (r.won?'':advice(s,d,p,r,z));
 return panel(p.index,'result',left,progress+
   (end?primary('Свободная игра','aiBigFree'):primary('Дальше · '+d.list[p.index+1].name,'aiBigStart',p.index+1))+
   actions(button('Повторить','aiBigStart',p.index),button('Все проекты','aiBigReset')));
}
function render(s,ui,z){
 const d=R.projects(s,z),r=d.run;
 if(!r)return menu(d);
 const p=d.list[r.index];
 if(r.step===3)return result(s,d,p,r,z);
 return r.field?field(d,p,r):choose(s,ui,d,p,r,z);
}
function action(s,ui,key,arg,z){
 if(!available(s))return;
 if(key==='aiProjects'){terminal(s,ui,10);return}
 if(ui.tab!==10)return;
 if(key==='aiBigFree'&&s.company.big?.run?.step===3){R.act(s,'bigReset');terminal(s,ui,1);return}
 if(key==='aiBigSelect'){ui.bpWho=arg;return}
 const op={aiBigStart:'bigStart',aiBigAssign:'bigAssign',aiBigTap:'bigTap',aiBigSubmit:'bigSubmit',aiBigReset:'bigReset'}[key];
 if(!op)return;
 const err=R.act(s,op,arg);
 if(!err&&op!=='bigTap')ui.bpWho=null;
 return err;
}
window.ProjectUI={available,agenda,render,action};
})();
