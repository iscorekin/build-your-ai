// The Festival shares the Models window with the client switchboard.
// Only the active preview is local. Confirmed offers and the show live in Tycoon.
(() => {
'use strict';
const T=Tycoon,R=Rules,{fmt,money,time}=SiliconGuide;
const {esc,version,button,primary,actions,title,note,split,face,open:terminal}=TycoonUI;
const available=s=>!s.legacy&&s.room>=2&&s.company?.clients?.level===3;
const rate=x=>money(x)+'/с';
const pct=n=>fmt(100*n,1)+'%';
const standing=n=>n>.5&&n<.5005?'>50%':n<.5&&n>.4995?'&lt;50%':pct(n);
const badge=p=>'<bdi title="'+esc(p.name)+'">'+esc(p.name)+'</bdi> '+version(p);
const keys=['aiContest','aiLot','aiContenders','aiContender','aiTariff','aiBidLot','aiTenderReset','aiPeakShare','aiPeak','aiFestivalReset','aiTenderView','aiFestivalView'];
const handles=key=>keys.includes(key);
const blitz='<svg class="fest-blitz" viewBox="0 0 60 54" fill="none" aria-hidden="true">'+
 '<path fill="#f79a79" stroke="#31183b" stroke-width="3" stroke-linejoin="round" d="M8 14 3 4l17 7 16-7-2 7 22-7-5 14 6 19-9 12H13L3 40Z"/>'+
 '<path fill="#341f48" d="M7 20h46l-4 15H12Z"/>'+
 '<path stroke="#fff1b9" stroke-width="4" d="m13 23 11 5m21-5-10 5m-2 14 9-3"/>'+
 '<path fill="#fff265" d="M29 1h12L31 12h6L24 23l3-9h-6z"/></svg>';
const opponent=text=>'<div class="fest-quote">'+blitz+'<span><b>Блиц</b> '+text+'</span></div>';
const banter=[
 ['Я уже в списке. Ты в очереди.','За пропуском — в конец очереди!','Взял два билета. Второй для сервера.'],
 ['Заблудишься — спроси у меня.','Маршрут до победы пересчитан.','Я тут знаю каждую розетку.'],
 ['Меня слышно? Тебя пока нет.','У меня задержка только по зарплате.','Опоздаешь — покажем в записи.']
];
const replies=[
 ['Спекулянты уже сдали билеты обратно!','Кассу отдаём Блицу. Он был первым у окна.'],
 ['Берём твоего гида. Уже нашёл потерянную сцену!','Гостей поведёт Блиц. Надеемся, не по кругу.'],
 ['Берём твой эфир. Даже барабанщик попал в такт.','Блиц в эфире. Тебя оставили на саундчек.']
];
function agenda(s){
 if(s.room>=3)return 'Фестиваль · в эфир';
 return s.company.festival?.best>=2?'Фестиваль · дата-центр':'Битва за фестиваль';
}
function goal(s,z,update,home){
 const f=T.festival(s,z.company.tf),v=f.live;
 const headline=s.room>=3?v.done?'Фестиваль · рекорд '+pct(v.best):v.running?'В эфире · '+time(v.left):'Фестиваль · больше половины зрителей':
   f.won?'Тендер выигран · открыт дата-центр':'Тендер · возьми 2 из 3 лотов';
 return note(headline)+primary(v.running?'Вернуться в эфир':'Битва за фестиваль','aiContest')+
    actions(button('Большие клиенты','aiClients'),v.running?'':update||button('Новый ИИ','aiNew'));
}
const used=(f,p)=>f.bids.some(b=>b?.line===p.line);
const spent=(f,j)=>f.bids.some(b=>b?.price===j);
const firstOpen=f=>f.bids.findIndex(b=>!b);
function suggest(f,i,air){
 const options=f.products.filter(p=>air||!used(f,p));
 const weight=p=>p.score+2*p.points[i];
 return options.sort((x,y)=>weight(y)-weight(x))[0]?.id;
}
function lot(ui,f,index){
 ui.aiChoices=false;
 ui.aiLot=index;
 const tariffs=[0,1,2].filter(j=>!spent(f,j));
 ui.aiTariff=tariffs.length===1?tariffs[0]:null;
 ui.aiContender=suggest(f,index,false);
}
function sync(ui,f){
 const v=f.live;
 if(!ui.aiAir)return;
 if(ui.aiShowIndex!==v.index){
   ui.aiShowIndex=v.index;
   ui.aiChoices=false;
   ui.aiContender=v.done?null:v.product?.id||suggest(f,v.index,true);
   ui.aiShareLive=v.share;
 }
 if(v.running){
   ui.aiContender=v.product?.id;
   ui.aiShareLive=v.share;
 }
}
function open(s,ui){
 if(!available(s))return;
 const f=T.festival(s,R.stats(s).company.tf);
 ui.aiAir=s.room>=3;ui.aiShowIndex=null;
 lot(ui,f,firstOpen(f));
 sync(ui,f);
}
function action(s,ui,key,arg,z){
 if(!available(s))return;
 if(key==='aiContest'){terminal(s,ui,8);return}
 if(ui.tab!==8)return;
 const f=T.festival(s,z.company.tf),v=f.live;
 sync(ui,f);
 if(key==='aiTenderView'&&!v.running){ui.aiAir=false;lot(ui,f,firstOpen(f));return}
 if(key==='aiFestivalView'&&s.room>=3){open(s,ui);return}
 if(key==='aiContenders'){ui.aiChoices=!ui.aiChoices;return}
 if(key==='aiContender'){
   const p=f.products.find(a=>a.id===arg);
   if(!p||!ui.aiAir&&used(f,p))return;
   if(ui.aiAir&&v.running){
     const err=R.act(s,'aiPeak',{id:arg,share:v.share});
     if(err)return err;
   }
   ui.aiContender=arg;ui.aiChoices=false;return;
 }
 if(key==='aiLot'&&f.lots[arg]){lot(ui,f,arg);return}
 if(key==='aiTariff'&&!spent(f,arg)){ui.aiTariff=arg;return}
 if(key==='aiBidLot'&&ui.aiContender===arg&&!f.bids[ui.aiLot]){
   return R.act(s,key,{id:arg,index:ui.aiLot,price:ui.aiTariff});
 }
 if(key==='aiPeakShare'&&v.shares.includes(arg)){
   if(v.running)return R.act(s,'aiPeak',{id:v.product.id,share:arg});
   ui.aiShareLive=arg;return;
 }
 if(key==='aiPeak'&&!v.running&&arg===ui.aiContender)return R.act(s,key,{id:arg,share:ui.aiShareLive});
 if(key==='aiTenderReset'||key==='aiFestivalReset'){
   const err=R.act(s,key);
   if(err)return err;
   open(s,ui);
   if(key==='aiTenderReset')ui.aiAir=false;
 }
}
function botButton(p,i,content=''){
 return button(face(p.icon)+'<span><b>'+badge(p)+'</b><small>'+T.skills[i]+' '+p.points[i]+' · '+p.score+'/10</small></span><strong>'+
  (content||'Сменить ›')+'</strong>','aiContenders','','fest-bot');
}
function picker(s,ui,f,i,tf){
 const air=ui.aiAir,v=f.live;
 const rows=f.products.map(p=>{
   const busy=!air&&used(f,p);
   const offer=air?T.peak(s,tf,p.id,ui.aiShareLive):T.bid(s,i,p.id,ui.aiTariff);
   const compare=busy?'Уже в заявке':!air&&ui.aiTariff===null?'База · '+(p.score+2*p.points[i]):!offer.ok?esc(offer.reason):air?pct(offer.ratio):offer.power+' : '+offer.rival;
   const label=face(p.icon)+'<span><b>'+badge(p)+'</b><small>'+esc(T.skills[i])+' '+p.points[i]+' · '+p.score+'/10</small></span><strong>'+compare+'</strong>';
   const change=!busy&&!v.running?button('Обновить','aiUpdate',p.id,'ai-link'):'';
   return '<div>'+button(label,'aiContender',p.id,'fest-bot','',busy)+change+'</div>';
 });
 return title(air?v.running?'Сменить ИИ в эфире':'Выбери ведущего':'Заявка · '+esc(f.lots[i].name))+
   '<div class="fest-roster">'+rows.join('')+'</div>'+
   actions(button('Назад','aiContenders'),v.running?'':s.company.project?button('К проекту','aiProject'):button('Новый ИИ','aiNew'));
}
function docket(ui,f){
 const count=f.bids.filter(Boolean).length;
 const rows=f.lots.map((a,i)=>{
   const b=f.bids[i];
   const info=b?badge(b):esc(a.skill)+' · '+esc(f.prices[a.price]);
   const result=b?b.power+' : '+b.rival:'Блиц '+a.rival;
   return button('<span><b>'+esc(a.name)+'</b><small>'+info+'</small></span><strong>'+result+'</strong>',
    'aiLot',i,'fest-lot'+(i===ui.aiLot?' ai-on':'')+(b?b.win?' fest-won':' fest-lost':''));
 });
 const i=ui.aiLot;
 const boast=f.finished?f.wins>=2?'Мне нужен новый отдел продаж.':'Хочешь реванш? Я сменю цены.':
   f.bids[i]?f.bids[i].win?'Как ты узнал нашу смету?!':'Ещё один лот в мою копилку!':banter[i][(f.round-1)%3];
 const label='<div class="fest-top"><b>Тендер №'+f.round+'</b><strong>Мы '+f.wins+' : '+(count-f.wins)+' Блиц</strong></div>';
 return label+note('Нужно 2 из 3 · при ничьей берёт Блиц')+rows.join('')+opponent(boast);
}
function offer(s,ui,f,tf){
 const i=ui.aiLot;
 if(ui.aiChoices)return picker(s,ui,f,i,tf);
 const a=f.lots[i],p=f.products.find(p=>p.id===ui.aiContender);
 if(!p)return title(esc(a.name))+note('Для каждого лота нужен свой ИИ.')+
   (s.company.project?primary('К проекту','aiProject'):primary('Новый ИИ','aiNew'))+
   (f.bids.some(Boolean)?button('Начать тендер заново','aiTenderReset'):'');
 const q=T.bid(s,i,p.id,ui.aiTariff);
 const tariffs=f.prices.map((name,j)=>{
   const locked=spent(f,j),option=!locked&&T.bid(s,i,p.id,j);
   const bonus=option.ok?option.power-(p.score+2*p.points[i]):0;
   const delta=bonus<0?'−'+Math.abs(bonus):'+'+bonus;
   const detail=locked?'Занят':option.ok?delta+(f.won?'':' · '+money(f.fees[j])):'—';
   return button(esc(name)+'<small>'+detail+'</small>','aiTariff',j,'fest-price'+(j===ui.aiTariff?' ai-on':''),'',locked);
 });
 const text=q.win?(f.won?'Выиграем лот':'За лот '+money(q.fee)):q.power===q.rival?'Ничья · лот Блица':'Блиц впереди';
 const preview='<div class="fest-prediction '+(q.win?'ai-good':'ai-warn')+'"><b>Мы '+q.power+' : '+q.rival+' Блиц</b><span>'+text+'</span></div>';
 return title(esc(a.name)+' · '+esc(a.skill)+' ×2')+botButton(p,i)+
   note('Три спонсора. Каждый тариф и ИИ — один раз.')+actions(...tariffs)+
   (q.ok?preview+button('Подать заявку','aiBidLot',p.id,q.win?'prime':'fest-risk'):
    note('База '+(p.score+2*p.points[i])+' · выбери тариф','fest-tip')+
      note(f.won?'Реванш без повторной выплаты':'Приз за тендер · '+money(f.advance)+' и выигранные лоты'));
}
function outcome(s,ui,f){
 const i=ui.aiLot,r=f.bids[i],next=firstOpen(f);
 const reaction=r?note(esc(f.lots[i].name)+' · '+replies[i][r.win?0:1]):'';
 if(!f.finished){
   const msg=r.win?'Лот твой!':'Лот забрал Блиц';
   return title(msg)+reaction+note(f.won?'Повтор без выплаты.':'За победу '+money(f.advance)+' и стоимость лотов. Расчёт в конце.')+
    primary('Дальше · '+esc(f.lots[next].name),'aiLot',next);
 }
 const won=f.wins>=2;
 const prize=f.reward?'+'+money(f.reward):'';
 const replay=button('Реванш','aiTenderReset','','ai-link');
 const continueBtn=s.room>=3?primary('К фестивалю','aiFestivalView'):primary('Дата-центр · '+money(R.rooms[3].price),'movePanel');
 const gap=R.rooms[3].price-s.cash;
 const result=won?'Контракт твой!':'Блиц взял контракт';
 const hint=won?s.room>=3?'Договор в силе.':gap>0?'До переезда ещё '+money(gap):'Можно переезжать в дата-центр.':
  'Сохрани скидку для самого сильного соперника.';
 return '<div class="fest-award">'+title(result)+reaction+
   (prize?'<strong class="fest-prize">'+prize+'</strong>':'')+
   note(hint)+actions(f.won?replay:'',f.won?continueBtn:primary('Реванш','aiTenderReset'))+'</div>';
}

function hardware(s,tf,v,p,share){
 if(s.orders.length)return button('К доставке','delivery','','fest-kit');
 const need=s.rigs.findIndex(r=>r.type==='liquid'&&!r.on);
 if(need>=0)return button('Подключить гидростойку','select',need,'fest-kit');
 if(!tf&&!R.reason(s,'connect'))return primary('Подключить парк','connect');
 if(!tf)return button('Включить ПК','desk','','fest-kit');
 if(R.capacity(s)>=R.rooms[s.room].limit)return button('Мои ПК','rig','','fest-kit');
 const kit=R.parts.rack1600;
 const extra=R.spec(kit).tf;
 if(!p||v.done)return button('Мои ПК · '+fmt(tf)+' TF','rig','','fest-kit');
 const q=T.peak(s,tf,p.id,share);
 const peak=Math.max(...v.peaks[v.index].phases.slice(v.shift).map(w=>w.need));
 const reach=power=>q.quality*Math.min(1,power*share/100/peak);
 const gain=q.ok&&reach(tf+extra)>reach(tf);
 if(!gain&&s.rigs.some(r=>r.type==='liquid'))return button('Мои ПК · '+fmt(tf)+' TF','rig','','fest-kit');
 return button('Гидростойка · '+money(kit.price)+'<small>'+(gain?'На пике '+pct(reach(tf))+' → '+pct(reach(tf+extra)):'+'+fmt(extra)+' TF')+'</small>',
    'clientKit','rack1600','fest-kit');
}
const airTaunts=[
 ['Очередь за билетами продам отдельно.','Аншлаг! Кто последний?','Остались только места за колонной.'],
 ['Знаю тайный ход к фудкорту.','Где сцена? А где толпа?!','Я нашёл выход. Кажется, служебный.'],
 ['Проверка связи. Раз, два, Блиц!','Все в эфир! Даже охрана танцует.','Ещё одну! Ещё одну!']
];
const lines=[
 ['Два билета за полцены. Платите за один!','Трое детей бесплатно. Билет только папе.'],
 ['Сцену перенесли к реке. Идите за басом!','Зонт забыт в гардеробе. Я помню номер.'],
 ['Гитарист взлетел! Нет, это камера.','Барабаны в огне! Так и задумано.']
];
function arena(s,ui,f,tf,p){
 const v=f.live,peak=v.peaks[v.index];
 const all=v.mine+v.blitz,ratio=all?v.mine/all:0;
 const lead=ratio>.5;
 const score='<div class="fest-count"><div>Мы · зрители<b>'+fmt(v.mine)+'</b></div><div>Блиц<b>'+fmt(v.blitz)+'</b></div></div>'+
   '<div class="fest-bar"><i style="width:'+(all?100*ratio:50)+'%"></i></div>';
 const progress=all?'Наша доля · '+standing(ratio):v.champion?'Рекорд · '+standing(v.best):'За долю выше 50% · '+money(v.prize);
 const quote=v.done?(lead?'У нас хотя бы мерч красивее.':'Снова ты? Обожаю второй сезон.') :
   v.running?airTaunts[v.index][v.shift]:v.index?'Выдохни. Это ещё не финал!':'Все, кому не ответишь, идут ко мне!';
 return title(v.done?'Итоги фестиваля':'Фестиваль · часть '+(v.index+1)+'/3')+score+
    note(progress,'fest-share')+opponent(quote)+
    (v.done?button('Вернуться в тендер','aiTenderView','','fest-kit'):hardware(s,tf,v,p,ui.aiShareLive));
}
function grandFinal(s,f){
 const v=f.live,won=v.won;
 const verdict=v.tied?'Ничья · ровно 50%':won?'Фестиваль наш!':'Блиц впереди';
 const reward=v.reward?'<strong class="fest-prize">+'+money(v.reward)+'</strong>':'';
 const msg=won?v.loyal?'Клиенты не пропустили ни секунды!':'Клиенты ждали. Попробуй оставить им мощность.':
  'На пике добавь мощности, после наплыва верни её клиентам.';
 return '<div class="fest-win">'+title(verdict)+note('Твой рекорд · '+standing(v.best),'ai-good')+
    reward+(SiteUI.available(s)?primary(SiteUI.agenda(s),'aiSite')+button('Ещё один фестиваль','aiFestivalReset'):
    note(msg)+primary('Ещё один фестиваль','aiFestivalReset'))+'</div>';
}
function concert(s,ui,f,tf,p){
 const v=f.live,i=v.index,event=v.peaks[i];
 if(v.done)return grandFinal(s,f);
 if(ui.aiChoices)return picker(s,ui,f,i,tf);
 if(!p)return title(esc(event.name))+note('Нужен работающий ИИ.')+primary('Новый ИИ','aiNew');
 if(!v.available)return title(esc(event.name))+note(esc(v.reason),'ai-warn')+
   (s.company.project?primary('К проекту','aiProject'):note('Эфир ждёт подключения.'));
 const q=T.peak(s,tf,p.id,ui.aiShareLive);
 const caption='<div class="fest-top">'+title(esc(event.name))+'<b class="fest-clock">'+
    (v.running?'● В эфире · ':'')+time(v.left)+'</b></div>';
 const next=event.phases[v.shift+1];
 const wave=next?(next.demand>event.demand?'Наплыв через ':'Спад через ')+time(v.phaseLeft):'Финиш';
 const flow='<div class="fest-wave"><b>'+fmt(event.demand)+' чел/с</b><span>'+wave+'</span></div>';
 const shares=v.shares.map(n=>{
   const a=T.peak(s,tf,p.id,n);
   return button(n+'%<small>'+pct(a.ratio)+'</small>','aiPeakShare',n,'fest-price'+(ui.aiShareLive===n?' ai-on':''));
 });
 const earnings='<div class="fest-pay"><span>Фестиваль <b>'+rate(q.income)+'</b></span>'+
    '<span>Сервисы <b>'+rate(q.companyIncome)+'</b></span></div>';
 const quote=lines[i][q.quality>=1?1:0];
 const hint=!v.champion&&!v.loyal?'Бонус за непрерывность упущен':!q.loyal?v.champion?'Обычные клиенты ждут':'Клиенты ждут · потеря бонуса '+money(v.continuity):
   q.tf<q.need?'Часть зрителей уходит Блицу':q.quality<1?'Усиль ИИ · '+event.skill:'Все зрители с нами!';
 const forecast=!v.running&&!q.loyal?
    note(v.champion?'Обычные клиенты ждут':v.loyal?'Без ответов клиентам теряешь '+money(v.continuity):'Бонус за непрерывность упущен','ai-warn'):
    p.points[i]<3?note('Усиль навык до 3 · '+event.skill,'ai-warn'):note('Мощность → доля зрителей сейчас');
 return caption+botButton(p,i)+flow+forecast+actions(...shares)+earnings+
    (v.running?note(hint,!q.loyal?'ai-warn':'')+note('«'+quote+'»','fest-answer'):
      button('В эфир · '+pct(q.ratio)+' зрителей','aiPeak',p.id,!v.champion&&v.loyal&&!q.loyal?'fest-risk':'prime'));
}
function render(s,ui,z){
 const tf=z.company.tf,f=T.festival(s,tf);
 sync(ui,f);
 const p=f.products.find(a=>a.id===ui.aiContender);
 const result=f.finished||f.bids[ui.aiLot];
 const left=ui.aiAir?arena(s,ui,f,tf,p):docket(ui,f);
 const right=ui.aiAir?concert(s,ui,f,tf,p):result?outcome(s,ui,f):offer(s,ui,f,tf);
 return '<div class="demo-day fest-board'+(ui.aiAir?' fest-live':'')+'">'+split(left,right)+'</div>';
}
window.FestivalUI={available,agenda,handles,action,open,goal,render,blitz};
})();

