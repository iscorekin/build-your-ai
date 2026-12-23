// One derived plan for a single paint (hall, desktop, taskbar and product list).
(() => {
'use strict';
const {button,esc}=TycoonUI;
let last,model;
function read(s,z){
 if(!z||!Rules.hasPlan(s))return null;
 if(z!==last){model=CompanyPlan.get(s,z);last=z}
 return model?.available?model:null;
}
function jump(a,cls='plan-action',label){
 return button(label||esc(a.label),a.key,a.arg??'',cls).replace('<button','<button data-plan');
}
function pending(d){
 const a=d.pending.find(p=>p.key!==d.action.key||p.arg!==d.action.arg);
 if(!a)return '';
 return jump(a,'plan-pending','<i></i><span>'+esc(a.label)+'</span> ›');
}
function focus(d){
 const paths=d.paths.filter(p=>p.available);
 if(paths.length<2)return '';
 return '<div class="plan-focus">'+paths.map(p=>{
   const text=esc(p.title);
   return p.done&&!d.free&&p.action?jump(p.action,'plan-path',text+' ✓'):
    button(text,'companyFocus',p.id,'plan-path'+(p.id===d.focus?' current':''),p.title+' · '+p.progress);
 }).join('')+'</div>';
}
function others(s,d){
 const c=s.company,late=ClientJobs.available(s);
 const list=[
  ...d.pending,
  c.project&&{key:'aiProject',label:'Текущий проект'},
  !s.room&&c.tech>=2&&Rules.loftDeal(s).available&&{key:'loftDeal',label:'Инвестор'},
  late&&{key:'aiShifts',label:'ИИ на смене'},
  {key:'aiTab',arg:2,label:'Разовые заказы'},
  late&&{key:'aiSubscriptions',label:'Подписки'},
  s.room>=1&&{key:'aiDemo',label:'Демо-день'},
  late&&{key:'aiClients',label:'Большие клиенты'},
  FestivalUI.available(s)&&{key:'aiContest',label:'Фестиваль'},
  SiteUI.available(s)&&{key:'aiSite',label:'Пустыня'},
  ProjectUI.available(s)&&{key:'aiProjects',label:'Большие проекты'},
  {key:'rig',label:'Мои ПК'},
  {key:'movePanel',label:'Карта города'}
 ].filter(Boolean);
 const seen=new Set();
 return '<div class="plan-others">'+list.map(a=>{
   if(seen.has(a.key))return '';
   seen.add(a.key);
   return button(esc(a.label),a.key,a.arg??'');
 }).join('')+'</div>';
}
function render(s,ui,d){
 const top='<div class="plan-heading"><strong class="plan-title">'+esc(d.title)+'</strong><b>'+esc(d.progress)+'</b></div>';
 const content=ui.aiOther?others(s,d):focus(d)+
  '<div class="plan-copy">'+top+'<div class="plan-obstacle">'+esc(d.obstacle)+'</div>'+
  '<div class="plan-reward">'+esc(d.reward)+'</div></div>'+
  jump(d.action,'prime plan-action')+pending(d);
 return '<section class="company-plan" data-focus="'+esc(d.focus)+'">'+content+'</section>';
}
function desktop(d){
 const label='<span><b>'+esc(d.title)+'</b><small>'+esc(d.action.label)+' ›</small></span>';
 return '<div class="plan-widget">'+jump(d.action,'plan-action',label)+pending(d)+'</div>';
}
function checklist(d){
 const steps=d.steps.map((step,i)=>'<li class="'+(step.done?'passed':d.index===i?'current':'')+'"><b>'+
   (step.done?'✓':i+1)+'</b>'+esc(step.title)+'</li>').join('');
 return '<header><b>'+esc(d.title)+'</b><button data-do="tasks" aria-label="Свернуть">×</button></header>'+
   '<ol>'+steps+'</ol><p>'+esc(d.obstacle)+'<br>'+esc(d.reward)+'</p>'+
   jump(d.action)+d.pending.filter(a=>a.key!==d.action.key||a.arg!==d.action.arg).map(a=>jump(a,'plan-pending')).join('');
}
window.PlanUI={read,render,desktop,checklist};
})();
