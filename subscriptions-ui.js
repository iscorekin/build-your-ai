// Previewing a price only changes this window. A subscription belongs to
// the product line, so a later release can replace the bot on the same plan.
(() => {
'use strict';
const R=Rules,T=Tycoon,{time,fmt}=SiliconGuide;
const {button,primary,note,split,face,esc,version,open:terminal}=TycoonUI;
const handles=key=>['aiSubscriptions','aiSubscriber','aiPrice','aiSubscription','aiForAudience'].includes(key);
const cash=v=>'$'+fmt(v,2);
const rate=v=>cash(v)+'/с';
const signed=v=>(v<0?'−':v>0?'+':'')+cash(Math.abs(v));
const percent=x=>x>.5&&x<.5005?'&gt;50%':x<.5&&x>.4995?'&lt;50%':x>0&&x<.0005?'&lt;'+fmt(.1)+'%':fmt(x*100)+'%';
const name=p=>'<bdi title="'+esc(p.name)+'">'+esc(p.name)+'</bdi>';
const find=(d,id)=>d.products.find(a=>a.id===id);
const badge=(d,id)=>find(d,id)||d.slots.find(a=>a.product)?.product||d.products[0];
const entry=id=>button('Подписки ›','aiSubscriptions',id,'sub-link');
function sales(p,q,launch=''){
 const a=q.subscription,b=q.client;
 const row=(name,v)=>'<span>'+name+'<b>'+rate(v)+'</b></span>';
 const status=q.shifting?'На смене · клиенты ждут':q.building?'На стройке · клиенты ждут':q.assisting?'Помогает · клиенты ждут':
   q.served>q.demand+.05?'Ответы с очередью':q.served+.05<q.demand?'Ответы · ПК перегружен':'Ответы';
 return '<div class="sub-sales"><div class="ai-sales"><strong>'+rate(q.income)+'</strong>'+launch+entry(p.id)+'</div>'+
 row(status,q.publicIncome)+(b?row(esc(ClientJobs.names[b.index]),b.income):'')+
 (a?row('Подписки · '+fmt(a.served,0)+' чел.',a.income):'')+'</div>';
}
function action(s,ui,key,arg,z){
 if(!ClientJobs.available(s))return;
 if(key==='aiSubscriptions'){
   terminal(s,ui,11);ui.aiSubscriber=arg;return;
 }
 if(ui.tab!==11)return;
 if(key==='aiSubscriber'){ui.aiSubscriber=arg;ui.aiPrice=null;return}
 if(key==='aiPrice'){
   const price=Number(arg);
   if([0,1,2,-1].includes(price))ui.aiPrice=price;
   return;
 }
 if(key==='aiForAudience'){
   if(s.company.project)return;
   const err=R.act(s,'aiNew');
   if(err)return err;
   terminal(s,ui);
   TycoonProject.suggest(s,arg);ui.aiConcept=true;return;
 }
 const d=R.subscriptions(s,z),p=badge(d,ui.aiSubscriber);
 if(!p||arg&&arg!==p.id)return;
 const index=p.audience,a=d.slots[index];
 if(!arg&&a.product?.id!==p.id)return;
 const price=arg?(ui.aiPrice??(a.product?.id===p.id?a.price:1)):a.price;
 if(!arg&&ui.aiPrice!==-1||arg&&price<0)return;
 const err=R.act(s,key,{index,id:arg,price});
 if(!err){ui.aiPrice=null;ui.aiSubscriber=p.id}
 return err;
}
function race(s,d,p){
 const leader='<div class="sub-standing"><strong>'+(d.leaders===3?'Победа · 3/3!':'Впереди · '+d.leaders+'/3')+'</strong><span>'+esc(d.name)+'</span></div>';
 const rows=d.slots.map(a=>{
   const group=d.products.filter(t=>t.audience===a.index);
   if(!group.length)return button('<b>'+esc(a.name)+'</b> '+(s.company.project?'Нет ИИ':'+ Новый ИИ'),'aiForAudience',a.index,'sub-missing','',!!s.company.project);
   return group.map(t=>{
     const active=t.id===a.product?.id,selected=p?.id===t.id;
     const value=active?a.share:0;
     const status=active?percent(value):a.product?'Замена':'0%';
     const rail='<span class="sub-meter"><i style="width:'+value*100+'%"></i></span>';
     return button(face(t.icon)+'<span class="sub-identity"><b>'+name(t)+' '+version(t)+'</b>'+
      '<small>'+esc(a.name)+'</small></span><span class="sub-share">'+status+
      (a.best>0&&(!a.product||active)?'<small>★ '+percent(a.best)+'</small>':'')+'</span>'+rail,
      'aiSubscriber',t.id,'sub-line'+(selected?' selected':''),t.name+' · '+a.name+' · '+status);
   }).join('');
 }).join('');
 const active=p&&d.slots[p.audience];
 const line=d.leaders===3?'Сдаюсь! На 12 секунд.':!active?.product?'Пока все у меня!':active.counter?'Делаю скидку. Кто со мной?':
    active.share>.5?'Я просто даю вам фору!':active.limited?'У вас очередь? Бегом ко мне!':'Большинство пока за мной!';
 return leader+'<div class="sub-rivals"><span>Мы</span><span>Цель · больше 50%</span><span>Блиц</span></div><div class="sub-rows">'+rows+'</div>'+
   '<div class="sub-riposte">'+FestivalUI.blitz+'<span><b>Блиц</b> «'+line+'»</span></div>';
}
function pricing(s,ui,z,d,p){
 if(!p)return s.company.project?primary('К проекту','aiProject'):primary('Новый ИИ','aiNew');
 const i=p.audience,a=d.slots[i],current=a.product?.id===p.id;
 const price=!current&&ui.aiPrice===-1?1:ui.aiPrice??(current?a.price:1);
 const plans=a.prices.map((_,j)=>R.subscriptionPlan(s,i,p.id,j,z));
 const stop=current&&price===-1,same=current&&a.price===price;
 const plan=stop?R.subscriptionPlan(s,i,0,a.price,z):plans[price];
 const head='<div class="sub-offer"><b>'+name(p)+'</b><span class="sub-clock">За 1 чел. · спрос через '+time(d.left)+'</span></div>';
 const options='<div class="sub-prices">'+plans.map((q,j)=>{
   const amount=rate(a.prices[j]);
   const details=q.ok?'<small>≈'+fmt(q.slot.next,0)+(q.slot.next<1000?' чел.':'')+'</small>':'';
   return button('<span>'+amount+'</span>'+details,'aiPrice',j,'sub-price'+(j===price?' ai-on':''),amount,false);
 }).join('')+'</div>';
 if(!plan.ok)return head+options+note(esc(plan.reason),'ai-warn')+button('Мои ПК','rig');
 const k=same?a:plan.slot,now=same?d.companyIncome:plan.before;
 const after=same?now:plan.companyIncome,delta=after-now;
 const rent=same?0:plan.rentIncome-plan.beforeRent;
 const loss=delta<-.005;
 const total='<div class="sub-total"><span>Компания · сейчас</span><strong>'+
   (same?'':cash(now)+' → ')+rate(after)+'</strong></div>';
 const effect='<div class="sub-effect"><span class="sub-profit">Подписки · '+rate(k.income)+'</span>'+
   (same?'':'<b class="sub-delta '+(loss?'ai-warn':'ai-good')+'">'+signed(delta)+'/с</b>')+'</div>';
 const why=Math.abs(rent)>.005?'<div class="sub-rent">'+(rent<0?'Меньше свободных TF · ':'')+'Аренда '+signed(rent)+'/с</div>':'';
 const wish=esc(T.skills[i])+' '+p.points[i]+'/4';
 const danger=stop||a.product&&!current;
 const raised=current&&!stop&&k.users<a.users;
 const whyPrice=raised?'При повышении цены часть уйдёт':esc(k.reason);
 const reason=danger?'<div class="sub-reason ai-warn">'+(stop?'База сгорит. Вернёшься с 1 подписчиком.':
    'Вместо «'+name(a.product)+'». Начнёшь с 1 подписчика.')+'</div>':
    '<div class="sub-reason"><b>'+wish+'</b> · '+whyPrice+'</div>';
 const base=raised?a.users:k.users;
 const paid=stop?'Без подписки':(same?'Платят ':raised?'Останется ':'Заплатят ')+fmt(k.served,0)+(base>k.served?' из '+fmt(base,0):' чел.');
 const hint='<div class="sub-expect"><b>'+(same?'':'≈')+percent(k.share)+' рынка</b><span>'+paid+'</span></div>';
 const busy=z.company.streams.find(q=>q.id===p.id)?.assisting;
 const power=!z.tf||!busy&&(k.capped||k.limited);
 const improve=stop?button('Назад','aiPrice',a.price):power?button('Мои ПК','rig','','sub-improve'):
   button('Обновить','aiUpdate',p.id,'sub-improve');
 const offer=stop?button('Да, отключить','aiSubscription',0,'danger'):same?button('Отключить','aiPrice',-1,'sub-off'):
    primary(current?'Сменить цену':a.product?'Сменить ИИ':'Включить подписку','aiSubscription',p.id);
 return head+options+hint+reason+'<div class="sub-bill">'+total+effect+why+'</div>'+
   '<div class="sub-actions">'+(stop?offer+improve:improve+offer)+'</div>';
}
function render(s,ui,z){
 const d=R.subscriptions(s,z),p=badge(d,ui.aiSubscriber);
 return '<div class="sub-board">'+split(race(s,d,p),pricing(s,ui,z,d,p))+'</div>';
}
window.SubscriptionsUI={entry,sales,handles,action,render};
})();
