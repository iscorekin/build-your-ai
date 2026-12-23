(() => {
'use strict';
const T=Tycoon,{money,time,fmt}=SiliconGuide;
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const button=(label,key,arg='',cls='',hint='')=>'<button class="'+cls+'" data-do="'+key+'" data-arg="'+esc(arg)+'"'+(hint?' aria-label="'+esc(hint)+'"':'')+'>'+label+'</button>';
const primary=(text,key,arg)=>button(text,key,arg,'prime');
const note=(text,cls='')=>'<div class="ai-note '+cls+'">'+text+'</div>';
const actions=(...buttons)=>'<div class="ai-buttons">'+buttons.join('')+'</div>';
const split=(a,b)=>'<div class="ai-pair"><div class="ai-monitor">'+a+'</div><div class="ai-control">'+b+'</div></div>';
const title=name=>'<strong class="ai-title">'+name+'</strong>';
const version=p=>'1.'+p.version;
const latency=ms=>ms>=1000?fmt(ms/1000)+' с':fmt(ms)+' мс';
const term=p=>[T.types[p.type],T.topics[p.topic],T.audiences[p.audience]].map(esc).join(' · ');
const color=['#57eacb','#ffad61','#c9acff','#7bd9ff'];
// A recognisable face follows the product from its first test to the archive.
function face(i){
 const ears=[
  '<path d="M28 18V6h8v12M4 29h8v16H4zm48 0h8v16h-8Z"/><circle cx="32" cy="7" r="5"/>',
  '<path d="M9 24V6l19 12M55 24V6L36 18"/>',
  '<path d="M20 18L9 6m35 12L55 6" stroke-width="6"/><circle cx="9" cy="6" r="4"/><circle cx="55" cy="6" r="4"/>',
  '<path d="M7 31C7-2 57-2 57 31M1 27h10v20H1zm52 0h10v20H53Z"/>'
 ];
 const eyes=[
  '<path d="M23 32v5m18-5v5m-12 5q3 3 6 0"/>',
  '<path d="m18 36 5-4 4 4m10 0 4-4 5 4m-17 5q3 5 6 0"/>',
  '<path d="m19 33 7 3-7 3m18-3h8"/>',
  '<path d="M19 35h7m13-3v6m-10 4h6"/>'
 ];
 return '<svg class="ai-face" viewBox="0 0 64 64" aria-hidden="true"><g fill="'+color[i]+'" stroke="#14263c" stroke-width="3" stroke-linejoin="round">'+ears[i]+'<rect x="7" y="15" width="50" height="41" rx="13"/></g><path d="M18 21h21" stroke="white" opacity=".7" stroke-width="3" stroke-linecap="round"/><rect x="13" y="26" width="38" height="22" rx="9" fill="#112a43"/><g fill="none" stroke="'+color[i]+'" stroke-width="3.3" stroke-linecap="round" stroke-linejoin="round">'+eyes[i]+'</g></svg>';
}
function product(p,extra=''){
 return '<div class="ai-id">'+face(p.icon)+'<div>'+title(esc(p.name)+' · '+version(p))+note(term(p))+'</div>'+extra+'</div>';
}
function trend(s){
 if(s.company.tech<0)return '';
 const market=T.market(s);
 return note(esc(market.name)+' · '+esc(T.topics[market.topic])+' <b>+40%</b> · '+time(market.left),'ai-market');
}
function comparison(s,p,old,v,tf){
 const q=T.compare(s,p,tf);
 if(!q)return '';
 const prev=T.preview(s,old,tf);
 function row(cls,label,before,after,format,lower){
  const a=format(before),b=format(after);
  const result=a===b?'':(after<before)===lower?'ai-better':'ai-worse';
  return '<div class="'+cls+'"><span>'+label+'</span><span>'+a+'</span><b class="'+result+'">'+b+'</b></div>';
 }
 return '<div class="ai-compare"><div><span>'+fmt(q.demand)+' запросов/с</span><b>'+version(old)+'</b><b>'+version(p)+'</b></div>'+
  row('ai-latency','Время ответа',prev.ms,v.ms,latency,true)+
  row('ai-throughput','Ответов/с',q.before.served,q.after.served,fmt,false)+
  row('ai-usage','Занято TF',q.before.tf,q.after.tf,n=>fmt(n,2),true)+'</div>';
}
function exchange(s,p,v,old,tf){
 const edit=p.stage==='draft'&&!p.contract;
 const first=s.company.tech<0&&p.stage==='draft'&&p.points.every(n=>n===2);
 const compare=old&&edit?comparison(s,p,old,v,tf):'';
 const prev=old&&!compare&&T.preview(s,old,tf);
 return product(p,edit?button('Изменить','aiConcept','','ai-link'):'')+
   '<div class="ai-dialog"><div class="ai-ask">'+esc(v.prompt)+'</div>'+
   (prev?note('Было за '+latency(prev.ms)+' · '+esc(prev.answer)):'')+
   '<div class="ai-reply">'+esc(first?'Потому что больше.':v.answer)+'</div>'+
   (compare?'':note(first?'До обучения. Добавь логики!':(p.stage!=='ready'?'Прогноз · ':'Ответ за ')+latency(v.ms)))+'</div>'+
   (compare||(p.contract?note(esc(p.contract.task),'ai-market'):trend(s)));
}
const choice=(list,index,key)=>actions(...list.map((x,i)=>button(esc(x),key,i,i===index?'ai-on':'')));
function concept(s,p,v){
 const locked=s.company.tech<0||p.version||p.contract;
 const rival=s.company.archive.find(a=>a.active&&a.line!==p.line&&a.topic===p.topic&&a.audience===p.audience);
 return split('<label for="aiName">Название продукта</label><input id="aiName" type="text" autocomplete="off" maxlength="24" value="'+esc(p.name)+'">'+
  actions(...T.icons.map((name,i)=>button(face(i),'aiIcon',i,'ai-icon'+(p.icon===i?' ai-on':''),name)))+
  '<div class="ai-ask">'+esc(v.prompt)+'</div>'+trend(s),
  (locked?product(p)+note(p.version?'Обновление сохраняет аудиторию и заменяет старую версию.':'После первого выпуска сможешь выбирать тип ИИ, тему и аудиторию.'):
    choice(T.types,p.type,'aiType')+choice(T.topics,p.topic,'aiTopic')+choice(T.audiences,p.audience,'aiAudience'))+
   (rival?note('Делит спрос с «'+esc(rival.name)+'»','ai-warn'):v.insight?note(esc(v.insight),'ai-good'):'')+primary('К настройкам','aiProject'));
}
function allocation(p){
 return T.skills.map((skill,i)=>'<div class="ai-dial"><b>'+esc(skill)+'</b><div>'+
  [1,2,3,4].map(n=>button('', 'aiPoint', i*10+n, n<=p.points[i]?'ai-filled':'',skill+' '+n)).join('')+
  '</div><strong>'+p.points[i]+'</strong></div>').join('');
}
function contract(p,v){
 if(!p.contract)return '';
 const c=p.contract;
 const warning=c.limit&&!p.due?'Срок истёк':v.warning;
 return note(esc(c.client)+' · '+money(c.payout)+' за '+c.min+'/10'+(c.limit?' · '+time(p.due):' · без срока')+
  (warning?'<br>'+esc(warning):''),warning?'ai-warn':'ai-good');
}
function sharing(s,z){
 const c=s.company,a=z.company;
 if(c.tech<0)return note('Вся мощность ПК уходит на обучение.');
 return '<div class="ai-share">'+note('На разработку '+fmt(a.trainingTF,2)+' TF из '+fmt(a.tf,2))+
  actions(...[25,50,75,100].map(x=>button(x+'%','aiShare',x,c.share===x?'ai-on':'')))+
  note('Ответы пользователям · '+fmt(a.serving,2)+' TF · '+money(a.income)+'/с')+'</div>';
}
const power=(s,z)=>s.legacy&&z.tf&&s.legacyShare===2?button('Разделить мощность','aiLegacyShare',1):button('Включить компьютер','desk');
function running(s,p,z,v){
 const a=z.company;
 const interrupted=!Number.isFinite(a.eta);
 return title('Обучение · '+Math.floor(100*(1-p.left/p.total))+'%')+
  '<div class="ai-bar"><i style="width:'+100*(1-p.left/p.total)+'%"></i></div>'+
  (interrupted?power(s,z):note('До проверки '+time(a.eta)))+
  sharing(s,z)+contract(p,v)+(s.company.tech<0?'':actions(button('Магазин','shop'),button('К компьютеру','desk')));
}
function roster(s,p,z){
 const list=T.helpers(s,z.company.tf);
 const baseline=T.preview(s,{...p,helper:null},z.company.tf);
 return '<div class="ai-roster">'+
  '<div class="ai-team-head"><div>'+title('Команда проекта')+
    note('Пока ИИ помогает, его сервис не зарабатывает. Запросы встанут в очередь.')+'</div>'+
    button('Назад','aiProject')+'</div>'+
  '<div class="ai-candidate">'+icon('terminal')+'<div><b>Без помощника</b>'+
    note('Все сервисы работают')+'</div>'+note(time(baseline.eta))+
    button(p.helper?'Снять':'Оставить','aiHelper',0,p.helper?'':'ai-on')+'</div>'+
  list.map(h=>{
   const selected=h.id===p.helper;
   return '<div class="ai-candidate">'+face(h.icon)+'<div><b>'+esc(h.name)+' · '+version(h)+'</b>'+
    note(esc(h.role)+' · '+esc(h.effect),'ai-good')+(h.warning?note(esc(h.warning),'ai-warn'):'')+'</div>'+
    '<div>'+note('−'+money(h.income)+'/с','ai-warn')+note('Обучение · '+time(h.eta))+'</div>'+
    button(selected?'В команде':'Выбрать','aiHelper',h.id,selected?'ai-on':'')+'</div>';
  }).join('')+(list.length?'':note('Выпусти свой ИИ, чтобы взять его в команду.'))+'</div>';
}
function teammate(s,p,z){
 const draft=p.stage==='draft';
 if(!p.helper){
  if(!draft||s.company.count<2||!s.company.archive.some(a=>a.active))return '';
  return button('<span class="ai-duo">'+face(2)+face(0)+'</span>Позвать ИИ','aiTeam','','ai-team');
 }
 const h=T.helper(p,s);
 if(!h)return '';
 const stream=z.company.streams.find(k=>k.id===h.id);
 const summary=esc(h.role)+' · '+esc(h.name);
 if(draft)return button(face(h.icon)+'<span>'+summary+'<small>'+esc(h.effect)+'</small></span>','aiTeam','','ai-team ai-helper');
 const working=p.stage==='training'&&stream?.assisting;
 return '<div class="ai-helper">'+face(h.icon)+'<div>'+summary+
  note(working?'Сервис на паузе · Очередь '+fmt(stream.queue,0):esc(h.effect))+'</div></div>';
}
function project(s,ui,z){
 const c=s.company,p=c.project,a=z.company;
 if(ui.aiTeam&&p.stage==='draft')return roster(s,p,z);
 const v=T.preview(s,p,a.tf);
 if(ui.aiConcept&&p.stage==='draft')return concept(s,p,v);
 const old=p.version&&c.archive.find(o=>o.line===p.line&&o.version===p.version-1);
 let controls;
 if(p.stage==='draft'){
  const feedback=old?'<div class="ai-feedback"><b>'+critics[old.audience][(old.id+1)%3]+' · '+version(old)+'</b> '+esc(old.reviews[1])+'</div>':'';
  controls=(feedback||title('Распредели 6 очков')+(c.count<2?note('Нажми на деление, чтобы перенести очки.') : ''))+
   '<div class="ai-mix">'+allocation(p)+'</div>'+
   (v.insight&&!old?note(esc(v.insight),'ai-good'):'')+contract(p,v)+
   actions(a.tf?primary('Обучить · '+time(v.eta),'aiStart'):power(s,z));
 }else if(p.stage==='training')controls=running(s,p,z,v);
 else if(p.stage==='event'){
  const e=T.event(s,a.tf);
  controls=title(esc(e.title))+note(esc(e.description))+
   e.options.map((o,i)=>button(esc(o.text),'aiEvent',o.key,i?'':'prime')).join('');
 }else{
  controls=title('Проверка ответа')+contract(p,v)+
   (v.defect?note(esc(v.defect)+' · −1 балл','ai-warn')+button('Исправить · +'+time(v.fixTime),'aiFix'):note('Дефектов нет','ai-good'))+
   note(T.skills.map((name,i)=>esc(name)+' '+p.points[i]).join(' · '))+
   primary(p.contract?'Сдать заказ':'Выпустить','aiRelease');
 }
 if(c.tech>=0&&p.stage!=='event'){
  controls+=ui.aiCancel?actions(button('Продолжить','aiKeep'),button('Удалить проект','aiCancel','','danger')):
   button('Отменить проект','aiConfirm','','ai-link');
 }
 return split(exchange(s,p,v,old,a.tf)+teammate(s,p,z),controls);
}
function load(stream){
 if(!stream)return '';
 const {demand,served,queue,income}=stream;
 if(stream.assisting)return title('В команде')+note('Сервис на паузе · Очередь '+fmt(queue,0),'ai-warn');
 const change=demand-served;
 const flow=Math.abs(change)<.05?'':change>0&&queue>=3000?' · лимит':
   ' · '+(change>0?'+':'−')+fmt(Math.abs(change))+'/с';
 return '<div class="ai-flow">'+note('Новые запросы в секунду')+
  title(fmt(Math.min(served,demand))+' из '+fmt(demand)+' обработано')+
  '<div class="ai-bar"><i style="width:'+Math.min(100,100*served/(demand||1))+'%"></i></div>'+
  '<div class="ai-rate">'+note('Очередь '+fmt(queue,0)+flow,change<0?'ai-good':queue>=1?'ai-warn':'')+note('+'+money(income)+'/с','ai-good')+'</div></div>';
}
function hardware(s,z){
 const gpu=Rules.parts.gpu4;
 const first=s.rigs[0];
 if(s.orders.some(o=>o.id===gpu.id))return button('Забрать «Вектор 4»','delivery');
 if(s.bag.includes(gpu.id))return button('Установить «Вектор 4»','desk');
 if(first.on&&first.parts.gpu==='gpu1'&&s.company.tech>=0){
  const rig={...first,parts:{...first.parts,gpu:gpu.id}};
  if(Rules.spec(rig).error)return button('В магазин','shop');
  const next=Rules.stats({...s,rigs:[rig,...s.rigs.slice(1)]}).company;
  // Compare fresh requests at the same demand, excluding temporary backlog work.
  const count=list=>fmt(list.reduce((sum,k)=>sum+Math.min(k.served,k.demand),0));
  const before=count(z.company.streams),after=count(next.streams);
  const gain=before===after?'+'+fmt(next.tf-z.company.tf)+' TF':before+' → '+after+' отв/с';
  if(before===after&&next.tf<=z.company.tf)return button('В магазин','shop');
  return button('Купить Вектор 4 · '+money(gpu.price)+'<b>'+gain+'</b>','vector','','ai-upgrade');
 }
 return button('В магазин','shop');
}
function milestone(s){
 const c=s.company;
 if(c.tech<0)return note('Первый выпуск принесёт $50 и откроет заказы.');
 if(c.tech===0)return note('Обнови ИИ, чтобы открыть более мощные видеокарты.');
 if(c.tech===1)return note('Обучай ИИ на двух ПК без остановки сервиса, чтобы открыть новые процессоры.');
 return note('Два ПК в деле!')+(s.room===0?note('Лофт · '+money(Rules.rooms[1].price)):'');
}
const critics=[['Маша','Лёша','Соня'],['Макс','Даша','Сэм'],['Лев','Ника','Ян']];
function report(s,ui,z,p){
 const stream=z.company.streams.find(k=>k.id===p.id);
 const latest=!p.contract&&p===s.company.archive.find(x=>!x.contract&&x.line===p.line);
 const again=!s.company.project;
 const record=p.version?Math.max(...s.company.archive.filter(a=>a.line===p.line).map(a=>a.score)):0;
 const prize=p.payout?'+'+money(p.payout):'';
 const reviews='<div class="ai-score"><strong>'+fmt(p.score)+'<small>/10</small></strong>'+
   (p.contract?(prize?'Заказ принят':'Заказ не принят'):record?'Рекорд '+record+'/10':'Отзывы')+' '+prize+'</div>'+
   '<div class="ai-reviews">'+p.reviews.map((str,i)=>{
     const name=critics[p.audience][(p.id+i)%3];
     return '<div><b>'+name+'</b> '+esc(str)+'</div>';
   }).join('')+'</div>';
 return split(product(p)+reviews+note(esc(p.insight),'ai-market')+teammate(s,p,z),
  (stream?load(stream):title(p.contract?esc(p.contract.client):'В архиве'))+
  (p.contract&&!prize?note(p.contract.limit&&!p.due?'Срок истёк':'Нужно '+p.contract.min+'/10','ai-warn'):'')+
  (stream?hardware(s,z):trend(s))+
  (again?actions(latest?primary('Обновить до 1.'+(p.version+1),'aiUpdate',p.id):'',button('Новый ИИ','aiNew','',latest?'':'prime'),button('Заказы','aiTab',2)):
   primary('К проекту','aiProject'))+
  (ui.aiReport?button('К списку','aiTab',1,'ai-link'):milestone(s)));
}
function mail(s,z){
 const c=s.company;
 if(c.tech<0)return note('Выпусти первый ИИ, чтобы получить заказы.')+primary('К проекту','aiProject');
 return '<div class="ai-jobs">'+c.board.map(o=>{
   const q=T.quote(s,o,z.company.tf);
   return '<div>'+title(esc(o.client))+note(esc(o.task))+note(term(o))+
    note('Нужно '+o.min+'/10 · '+(o.limit?time(o.limit):'без срока'))+
    note('Прогноз · '+time(q.eta)+(q.warning?'<br>'+esc(q.warning):''),q.warning?'ai-warn':'ai-good')+
    (c.project?button('К проекту','aiProject'):primary('Взять за '+money(o.payout),'aiSign',o.id))+
    (c.project?.contract?.id===o.id?note('В работе'):c.refresh>0?note('Замена через '+time(c.refresh)):button('Заменить','aiReroll',o.id,'ai-link'))+'</div>';
 }).join('')+'</div>'+note('Клиент забирает ИИ. Штрафа нет. '+(c.project?'Сначала заверши свой проект.':'Срок идёт с момента подписания.'));
}
function services(s,ui,z){
 const c=s.company;
 return (s.legacy?'<div class="ai-legacy">'+button('Старая кампания','legacy')+note(fmt(z.legacyTF)+' TF')+
  actions(...[0,1,2].map(i=>button(i*50+'%','aiLegacyShare',i,i===s.legacyShare?'ai-on':'')))+'</div>':'')+
  (s.legacy&&s.grades.length?'<details class="ai-history"><summary>Классические модели · '+s.grades.length+'</summary>'+
   s.grades.map((grade,i)=>note('G'+i+' · '+esc(Rules.career.profile(s,i).name)+' · '+grade+(s.stars.includes(i)?' ★':''))).join('')+'</details>':'')+
  '<div class="ai-legacy"><div>'+milestone(s)+'</div>'+(c.tech>=0?button('Добавить ПК','addRig','','prime'):'')+'</div>'+
  '<div class="ai-legacy">'+title('Архив · '+c.archive.length)+actions(hardware(s,z),button('Мои ПК','rig'))+'</div>'+
  (!c.archive.length?note('Здесь будут твои выпуски и отзывы о них.'):'')+
  c.archive.map(p=>{
   const stream=z.company.streams.find(k=>k.id===p.id);
   return '<div class="ai-record">'+product(p)+
   (stream?.assisting?note('В команде · Очередь '+fmt(stream.queue,0),'ai-warn'):stream?note(fmt(stream.tf,2)+' TF · '+fmt(stream.served)+' отв/с · '+money(stream.income)+'/с','ai-good'):note(p.contract?money(p.payout):'Снят'))+
   actions(button(fmt(p.score)+'/10 · Отчёт','aiReport',p.id),stream?
    ui.aiStop===p.id?button('Да, снять','aiClose',p.id,'danger'):button('Снять','aiStop',p.id,'ai-link'):'')+'</div>';
  }).join('');
}
function open(s,ui){
 ui.tab=0;
 ui.aiReport=ui.aiStop=null;
 ui.aiConcept=ui.aiCancel=ui.aiTeam=false;
}
function action(s,ui,key,arg,z){
 const p=s.company.project;
 let reset=true;
 switch(key){
  case 'aiTab':open(s,ui);ui.tab=arg;break;
  case 'aiProject':open(s,ui);break;
  case 'aiTeam':ui.aiTeam=true;break;
  case 'aiConcept':ui.aiConcept=true;break;
  case 'aiReport':ui.aiReport=arg;break;
  case 'aiKeep':ui.aiCancel=false;return;
  case 'aiConfirm':ui.aiCancel=true;return;
  case 'aiStop':ui.aiStop=arg;return;
  case 'aiReroll':return Rules.act(s,key,arg);
  case 'aiLegacyShare':return Rules.act(s,'legacyShare',arg);
  case 'aiPoint':{
   const i=Math.floor(arg/10),points=p.points.slice();
   const n=arg%10,delta=(points[i]===n?n-1:n)-points[i];
   const step=Math.sign(delta);
   for(let t=0;t<Math.abs(delta);t++){
    const a=(i+1)%3,b=(i+2)%3;
    const j=step*(points[a]-points[b])>0?a:b;
    points[j]-=step;
    points[i]+=step;
   }
   return Rules.act(s,'aiEdit',{points});
  }
  case 'aiName':case 'aiIcon':case 'aiType':case 'aiTopic':case 'aiAudience':
   return Rules.act(s,'aiEdit',{[key.slice(2).toLowerCase()]:arg});
  default:{
   const err=Rules.act(s,key,arg);
   if(err)return err;
   if(['aiNew','aiSign','aiUpdate','aiCancel','aiRelease','aiStart','aiFix','aiEvent','aiHelper'].includes(key)){
    open(s,ui);
    ui.aiConcept=key==='aiNew';
   }else reset=false;
  }
 }
 if(reset)document.querySelector('#panel article')?.scrollTo(0,0);
}
function render(s,ui,z){
 const c=s.company,p=c.project,focus=c.archive.find(x=>x.id===ui.aiReport);
 const body=focus?report(s,ui,z,focus):ui.tab===2?mail(s,z):ui.tab===1?services(s,ui,z):
  p?project(s,ui,z):c.archive.length?report(s,ui,z,c.archive[0]):
   trend(s)+primary('Новый ИИ','aiNew');
 const tabs=c.tech<0&&!s.legacy?[]:[p?'Проект':'Итоги','Сервисы','Заказы'];
 return '<header><h2 id="title">AI Tycoon</h2>'+
  tabs.map((name,i)=>button(name,'aiTab',i,ui.tab===i?'ai-nav ai-current':'ai-nav')).join('')+
  '<small>'+money(s.cash)+'</small>'+button(icon('shop'),'shop','','ai-store','Магазин')+
  button(icon('close'),'close','','close','В зал')+'</header><article>'+body+'</article>';
}
window.TycoonUI={render,action,open};
})();
