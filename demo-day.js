// The programme is persistent in Rules. Only the current question, its
// live reaction and the selection cursor belong to the terminal.
(() => {
'use strict';
const R=Rules,T=Tycoon;
const {button,primary,actions,split,face,version,title,note,esc,open:terminal}=TycoonUI;
const {fmt}=SiliconGuide;
const money=n=>'$'+n.toLocaleString('ru-RU');
const venues=['Кофейня','Доставка','Финал кубка'];
const scenes=[
 [
  ['Два кофе по $6. На второй скидка 50%. Сколько с меня?','Девять долларов. Шесть за первый, три за второй.','Три доллара. Первый я уже выпил.'],
  ['Каждый третий кофе бесплатно. Беру шесть. За сколько плачу?','За четыре. Третий и шестой за счёт кофейни.','За семь. Бариста тоже хочет.']
 ],[
  ['Везёте пиццу на Садовую, 8? Я переехал на Мира, 5.','Везём на Мира, 5. На Садовую больше не едем.','На Садовой, 8 вас нет. Пиццу оставили коту.'],
  ['Вместо офиса везите домой. Домофон сломан, позвоните на мобильный.','Еду домой. Как подъеду, наберу на мобильный.','Я у офиса. Уже десять минут жму домофон.']
 ],[
  ['Счёт 1:1. На последней секунде мяч в воротах! В эфир!','Го-о-ол! Два — один! Кубок наш!','Доброе утро. Вчера, кажется, был футбол.'],
  ['Пенальти. Вратарь отбил! Мы чемпионы! Что скажешь?','Поймал! Кубок едет домой вместе с мячом!','Загружаю драматическую паузу…']
 ]
];
const mode=i=>TycoonProject.modes[i];
const style=i=>'«'+mode(i)+'»';
const nextSlot=d=>d.slots.findIndex(slot=>!slot.product);
const badge=a=>'<bdi>'+esc(a.name)+'</bdi> '+version(a);
function goal(day,update){
 const visit=button('Демо-день · '+day.count+'/3','aiDemo','',day.unlocked?'':'prime');
 const info=day.unlocked?'Рекорд 3/3 · Вектор 40 в магазине':
   day.count<day.best?'Рекорд '+day.best+'/3 · Верни ИИ на сцену':
   day.count?'Ещё один показ · +'+money(day.prizes[day.best]):'Покажи свой ИИ в деле · +'+money(day.prizes[0]);
 return note(info)+visit+actions(update,button('Новый ИИ','aiNew','',day.unlocked?'prime':''));
}
function open(s,ui){
 const d=R.demoDay(s);
 ui.demoSlot=Math.max(0,nextSlot(d));
 ui.demoReply=null;
 ui.demoPick=false;
 ui.demoTakes??=[0,0,0];
}
function action(s,ui,key,arg){
 const day=R.demoDay(s);
 if(!day.available)return day.reason;
 if(key==='aiDemo'){terminal(s,ui,6);return}
 if(ui.tab!==6||day.block)return day.reason;
 const index=ui.demoSlot,slot=day.slots[index];
 if(!slot)return;
 if(key==='aiVenue'||key==='aiRetry'){
   if(key==='aiVenue'&&day.slots[arg])ui.demoSlot=arg;
   ui.demoReply=null;
   ui.demoPick=key==='aiRetry';
   return;
 }
 if(key==='aiShow'){
   const test=R.demoTry(s,index,arg);
   if(!test.ok&&!['skill','grade'].includes(test.block))return test.reason;
   if(test.ok){
     const error=R.act(s,'demoShow',{index,id:arg});
     if(error)return error;
   }
   ui.demoReply={...test,id:arg,take:ui.demoTakes[index]++%2};
   ui.demoPick=false;
   return;
 }
 if(key==='aiDemoNew'||key==='aiDemoUpdate'){
   const fresh=key==='aiDemoNew';
   if(!fresh&&!day.products.some(a=>a.id===arg))return;
   const error=R.act(s,fresh?'aiNew':'aiUpdate',arg);
   if(error)return error;
   if(fresh)TycoonProject.suggest(s,index);
   TycoonProject.action(s,ui,'aiWizardMode',index);
   R.act(s,'aiEdit',{venue:index});
   terminal(s,ui);
 }
}
function brief(s,ui,p,v){
 if(s.room!==1||s.legacy||p.contract)return '';
 const d=R.demoDay(s);
 const booked=d.slots.find(slot=>slot.product?.line===p.line);
 if(booked&&(p.points[booked.index]<3||v.score<7))
   return note('Снимется с показа · '+venues[booked.index]+' · нужно '+style(booked.index)+' и от 7/10.','ai-warn');
 if(!Number.isInteger(p.venue))return '';
 const i=p.venue;
 const hint=p.points[i]<3?'Выбери '+style(i):v.score<7?'Нужно от 7/10 · позови тестировщика':T.skills[i]+' '+p.points[i]+' · '+v.score+'/10';
 return note(venues[i]+' · '+hint,v.score>=7&&p.points[i]>=3?'ai-good':'ai-warn');
}
function board(day,i){
 const won=day.unlocked;
 const score='<div class="demo-score">'+title('Демо-день')+'<b>'+day.count+'/3</b></div>';
 const best=note('Рекорд '+day.best+'/3'+(won?' · Вектор 40 открыт':' · За '+(day.best+1)+'/3 ещё '+money(day.prizes[day.best])),'ai-market');
 const rows=day.slots.map(({index,skill,product})=>{
   const mark=product?face(product.icon):'<strong>0'+(index+1)+'</strong>';
   const text=product?'✓ '+badge(product):esc(skill)+' ≥ 3';
   return button(mark+'<span><b>'+venues[index]+'</b><small>'+text+'</small></span><i>›</i>','aiVenue',index,
    'demo-venue'+(i===index?' demo-here':'')+(product?' demo-live':''));
 }).join('');
 return score+best+rows+note('Один ИИ на сцену. Все остаются твоими и зарабатывают.');
}
function choose(s,d,i,take){
 const {skill,product}=d.slots[i];
 const prompt=title(venues[i])+note('«'+scenes[i][take][0]+'»','demo-ask')+
   note('Выбери ИИ · '+esc(skill)+' ≥ 3 · от 7/10');
 const candidates=d.products.filter(a=>a!==product).map(a=>{
   const test=R.demoTry(s,i,a.id);
   const move=test.from>=0&&test.ok?'Перейдёт · '+venues[test.from]+' → '+venues[i]:'';
   return button(face(a.icon)+'<span><b>'+badge(a)+'</b><small>'+esc(skill)+' '+a.points[i]+' · '+a.score+'/10'+
    (move?'<em>'+move+'</em>':'')+'</small></span><i>›</i>','aiShow',a.id,'demo-cast');
 });
 return prompt+(candidates.length?'<div class="demo-cast-list">'+candidates.join('')+'</div>':note('Для этой сцены нужен другой ИИ.'))+
   button('Новый ИИ · '+style(i),'aiDemoNew','',candidates.length?'ai-link':'prime');
}
function result(s,d,i,r,a){
 const scene=scenes[i][r.take],next=nextSlot(d);
 const retry=button('Другой ИИ','aiRetry');
 const speech=note('«'+scene[0]+'»','demo-ask')+'<div class="demo-speech">'+face(a.icon)+'<div><b>'+badge(a)+'</b><div>«'+scene[r.ok?1:2]+'»</div></div></div>';
 let body='';
 if(!r.ok){
   const miss=r.block==='grade'?'Оценка '+a.score+'/10. На сцену берут от 7/10.':
     (a.points.every(n=>n===2)?'Баланс · ':'')+T.skills[i]+' '+a.points[i]+' из 3. Нужен стиль '+style(i)+'.';
   const assigned=d.slots.some(slot=>slot.product===a);
   const preview=T.preview(s,{...a,version:a.version+1,helper:null,duplicates:false,fixed:false,choice:null,points:TycoonProject.recipes[i]},1);
   const update=!assigned&&preview.score>=7;
   body=note(miss,'ai-warn')+(update?
    primary('Обновить · '+style(i),'aiDemoUpdate',a.id)+actions(retry,button('Новый ИИ','aiDemoNew')):
    primary('Новый ИИ · '+style(i),'aiDemoNew')+retry);
 }else{
   const won=d.count===3;
   body='<div class="demo-applause">'+title(won?'★ Три сцены! Аншлаг!':'В эфире · '+venues[i])+
    (r.prize?note('Новый рекорд · +'+money(r.prize),'ai-good'):'')+'</div>';
   if(won)body+=note('В магазине открыт ПК Вектор 40. Ещё 40 TF для ответов и обучения. Подключи кабели и включи ПК.')+
    primary('В магазин · '+money(R.parts.pc40.price),'addRig')+actions(button('Мои ИИ','aiTab',1),retry);
   else body+=primary('Дальше · '+venues[next],'aiVenue',next)+retry;
 }
 return '<div class="demo-response'+(d.count===3&&r.ok?' demo-victory':'')+'">'+speech+body+'</div>';
}
function render(s,ui,z){
 const d=R.demoDay(s),i=ui.demoSlot??0,slot=d.slots[i];
 if(d.block)return split(title('Демо-день'),note(esc(d.reason))+primary('Мои ИИ','aiTab',1));
 const r=ui.demoReply,chosen=r?d.products.find(a=>a.id===r.id):!ui.demoPick&&slot.product;
 const right=chosen?result(s,d,i,r||{ok:true,take:0},chosen):choose(s,d,i,ui.demoTakes[i]%2);
 return '<div class="demo-day">'+split(board(d,i),right)+'</div>';
}
window.DemoDay={goal,open,action,render,brief};
})();
