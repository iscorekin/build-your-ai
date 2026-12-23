// Shared simulation. Time is measured in seconds and rates in dollars per second.
// Keep IDs stable: inventories, deliveries and fitted hardware reference them directly.
(() => {
'use strict';
const slots=['cpu','cooler','ssd','psu','ram','gpu'];
const cables=['powerCable','lanCable'];
const first=['cpu','cooler','ssd','psu300','ram8','gpu1'];
const missingPart=['процессор','кулер','накопитель','блок питания','память','видеокарту'];
const owns=(dict,key)=>typeof key==='string'&&Object.prototype.hasOwnProperty.call(dict,key);
const parts={};
function part(id,name,slot,price,extra={}) {
  parts[id]={id,name,slot,price,room:0,gen:-1,tf:0,watts:0,need:0,ram:0,psu:0,...extra};
}
for(const [tier,price,watts,boost,gen] of [
  [1,40,65,1,-1],[2,155,70,1.25,0],[3,450,85,1.5,1],[4,1250,95,1.75,2],
  [5,3700,110,2,3],[6,10800,130,2.5,4],[7,32000,150,3,5]
]) part(tier===1?'cpu':'cpu'+tier,'Процессор К'+tier,'cpu',price,{tier,watts,boost,gen});
part('cooler','Кулер 300','cooler',20,{air:300,watts:15});
part('cooler2','Кулер 800','cooler',85,{air:800,watts:15,gen:1});
part('powerCable','Кабель питания','cable',10);
part('lanCable','Сетевой кабель','cable',10);
part('ssd','SSD 250 ГБ','ssd',30,{watts:15});
for (const [psu,price,gen] of [[300,40,-1],[550,105,1],[850,210,2]]) {
  part('psu'+psu,'Блок '+psu+' Вт','psu',price,{psu,gen});
}
for (const [ram,price,gen] of [
  [8,25,-1],[12,40,0],[16,60,1],[24,95,1],[32,140,2],[48,215,2],
  [64,320,3],[96,550,3],[128,900,4],[192,1500,4],[256,2600,5]
]) {
  part('ram'+ram,'Память '+ram+' ГБ','ram',price,{ram,watts:5,gen});
}
for (const [tf,price,watts,need,gen] of [
  [1,50,80,4,-1],[2,85,105,8,-1],[4,120,150,8,-1],[8,340,175,12,0],
  [12,600,250,16,1],[18,950,270,24,1],[24,1450,295,24,1],
  [40,2500,450,32,2],[64,4800,380,48,2],[82,6500,420,64,3],
  [110,9000,300,40,3],[160,15200,390,96,3],[210,22500,430,128,4],
  [260,31500,510,192,4],[320,44000,600,256,5]
]) part('gpu'+tf,'Вектор '+tf,'gpu',price,{tf,watts,need,gen});

const full=(tf,ram,psu,cooler='cooler2')=>({
  cpu:'cpu',cooler,ssd:'ssd',psu:'psu'+psu,ram:'ram'+ram,gpu:'gpu'+tf
});
function kit(id,name,type,price,gen,room,units,components,count=1) {
  part(id,name,'kit',price,{type,gen,room,units,parts:components,count});
}
kit('case','Пустой корпус','pc',80,0,0,1,{});
// Keep the original identifiers and bundled cables for paid orders and rigs.
// Only Demo Day winners can order another pc40.
kit('pc4','ПК Вектор 4','pc',355,0,0,1,full(4,8,300,'cooler'));
kit('pc40','ПК Вектор 40','pc',3100,2,0,1,full(40,32,850));
parts.pc4.legacy=parts.pc40.legacy=true;
kit('frame','Рама ×6','frame',56000,3,1,6,full(110,64,550));
for (const [type,name,tf,watts,need,price,gen,room,units] of [
  ['rack','Стойка',400,500,96,540000,4,2,16],
  ['liquid','Гидростойка',1600,700,128,4200000,6,3,32],
  ['liquid','Гидростойка',3200,700,128,136000000,7,4,32],
  ['liquid','Гидростойка',6400,700,256,1540000000,8,4,32]
]) {
  // Each matched blade supplies one quarter of a rack's GPUs, RAM and PSU.
  part('gpu'+tf,'Вектор '+tf,'gpu',0,{tf,watts,need,gen,room,internal:true});
  const chassis={gpu:'gpu'+tf};
  kit('chassis'+tf,(type==='rack'?'Шасси ':'Гидрошасси ')+tf,type,price/5,gen,room,units,chassis);
  parts['chassis'+tf].bladePrice=price*3/20;
  for (const count of [1,4]) {
    kit('rack'+tf+(count===1?'':'x4'),(count===1?name:'Ряд ×4')+' '+tf,type,
      count*price,gen,room,units,chassis,count);
  }
}
const rooms=[
  ['Гараж',0,-1,4,2,1800,900,1000],
  ['Лофт',25000,2,10,4,3600,3500,4000],
  ['Серверная',750000,4,20,6,24000,28000,22000],
  ['Дата-центр',200000000,6,60,12,120000,360000,120000],
  ['Пустыня',10000000000,7,120,16,240000,840000,240000]
].map(([name,price,gen,limit,n,watts,cooling,vent])=>({
  name,price,gen,limit,lines:Array(n).fill(watts),cooling,vent
}));
const models=[
  ['Подсказка',2.5,6,10,0],
  ['Собеседник',5,30,48,0],
  ['Репетитор',10,120,72,0],
  ['Программист',16,500,900,0],
  ['Аналитик',22,2500,10000,1],
  ['Помощник',28,25000,96000,2],
  ['Учёный',40,150000,720000,2],
  ['Создатель',56,3200000,4000000,3],
  ['Коллектив',70,16000000,36000000,4],
  ['Сверхразум',90,30000000,95000000,4]
].map(([name,rate,cap,work,room])=>({name,rate,cap,work,room}));
const phases=[
  ['Проект и участок',rooms[4].price,10],['Фундамент',1000000000,12],
  ['Каркас',1500000000,12],['Стены и крыша',2000000000,15],
  ['Подстанция',2500000000,15],['Оптоволокно',1500000000,12],
  ['Серверный зал',3000000000,20]
].map(([name,price,seconds])=>({name,price,seconds}));
const services=[
  {id:'line',name:'Электрик',description:'Добавит ещё одну линию питания',price:2500},
  {id:'fan',name:'Вентилятор',description:'Охлаждает помещение на 1 кВт',price:250,cooling:1000,room:0},
  {id:'ac',name:'Кондиционер',description:'Охлаждает помещение на 6 кВт',price:2400,cooling:6000,room:1},
  {id:'vent',name:'Вентиляция',description:'Охлаждает помещение на 30 кВт',price:180000,cooling:30000,room:2},
  {id:'water',name:'Чиллер',description:'Охлаждает помещение на 300 кВт',price:8000000,cooling:300000,room:3}
];
const jobs=[
  ['Сортировка писем',8,15,1800,2],
  ['Перевод статей',36,25,18000,3],
  ['Расшифровка эфира',500,30,450000,4],
  ['Карты рельефа',5000,40,7200000,5],
  ['Прогноз погоды',50000,50,110000000,6],
  ['Каталог звёзд',550000,60,1920000000,7]
].map(([name,tf,seconds,price,gen])=>({name,tf,seconds,price,gen}));
const factors={C:0.9,B:1,A:1.1,S:1.2};
const career=(typeof window==='undefined'?require('./career.js'):window.createCareer)(models);
const Tycoon=typeof window==='undefined'?require('./tycoon.js'):window.Tycoon;
const big=(typeof window==='undefined'?require('./projects.js'):window.BigProjects)(career,Tycoon.skills,stats);
function machine(id,line=0) {
  const kit=parts[id];
  const rig={id,type:kit.type,units:kit.units,parts:{...kit.parts},started:false,
    wires:Array(kit.type==='liquid'?6:4).fill(false),on:false,line};
  if(kit.bladePrice) setBlades(rig,0);
  return rig;
}
function setBlades(r,count) {
  r.blades=count;
  r.units=parts[r.id].units*count/4;
}
function newGame() {
  return {
    version:2,cash:150,room:0,rigs:[machine('case')],selected:0,
    bag:first.slice(0,4),tray:first.slice(0,4),useTray:false,
    cart:[],orders:first.slice(4).map(id=>({id,left:0,open:false})),
    door:false,temp:22,lines:[...rooms[0].lines],tripped:[false,false],
    gen:-1,progress:0,training:false,fault:null,faultRig:0,faultLine:0,deadline:0,
    repaired:null,examGrade:null,grades:[],sound:true,coolers:0,extraCooling:0,
    jobs:[],connected:[],build:0,buildLeft:0,...career.state()
  };
}
// A fresh company starts one gesture from a working machine. A migrated
// workshop never gets a free set of components or loses paid orders.
function startCompany() {
  const s=newGame(),r=s.rigs[0];
  s.version=3;
  s.cash=80;
  s.legacy=false;
  s.legacyShare=0;
  r.parts=full(1,8,300,'cooler');
  delete r.parts.gpu;
  r.wires.fill(true);
  s.bag=['gpu1'];
  s.orders=[];
  arrangeBench(s);
  s.company=Tycoon.create(s);
  return s;
}
// Classic grades and the new company's technology are independent. A
// returning player keeps every hardware unlock earned in either campaign.
const technology=s=>Math.max(s.gen,s.company?.tech??-1);
// The inventory holds quantities. Each stack keeps a physical slot until its
// last copy leaves the bench. Never let a hint, a drag or a gap reorder it.
function arrangeBench(s,previous=s.tray) {
  const pending=new Set(s.bag.filter(id=>parts[id].slot!=='cable'));
  const tray=previous.slice(0,Object.keys(parts).length).map(id=>pending.delete(id)?id:null);
  for(const id of pending) {
    const free=tray.indexOf(null);
    tray[free<0?tray.length:free]=id;
  }
  while(tray.length&&!tray.at(-1))tray.pop();
  s.tray=tray;
  // The loose CPU and RAM share a spot and a full-size GPU spans two.
  // Keep the compact layout until the bench clears.
  const zones=tray.filter(Boolean).map(id=>parts[id].slot==='ram'?'cpu':parts[id].slot);
  s.useTray=!!tray.length&&(s.useTray||tray.length>4||new Set(zones).size<zones.length||
    (zones.includes('gpu')&&zones.length>1));
}
function spec(rig) {
  const p=rig.parts, gpu=parts[p.gpu], n=rig.units??1;
  if(rig.type==='rack'||rig.type==='liquid') {
    const watts=gpu.watts*n+200*(n/16), need=gpu.need*n;
    const error=n?'':'Установи серверный модуль';
    return {tf:gpu.tf*n,watts,need,ram:Math.max(128,gpu.need)*n,psu:n*850,warning:error,error};
  }
  const watts=(gpu?.watts||0)*n+slots.reduce((a,k)=>a+(k==='gpu'?0:parts[p[k]]?.watts||0),0);
  const ram=(parts[p.ram]?.ram||0)*n, need=(gpu?.need||0)*n, psu=(parts[p.psu]?.psu||0)*n;
  const missing=slots.findIndex(k=>!p[k]);
  const error=missing>=0?'Установи '+missingPart[missing]:
    watts>psu?'Нужен блок питания от '+watts+' Вт':'';
  const hot=rig.type==='pc'&&watts>(parts[p.cooler]?.air||0);
  let tf=(gpu?.tf||0)*n*(parts[p.cpu]?.boost||1),warning='';
  if(ram<need) {tf/=2; warning='Нужно '+need+' ГБ памяти';}
  if(hot) {tf/=2; warning+=(warning?' и кулер':'Нужен кулер')+' на '+watts+' Вт';}
  if(warning) warning+=' · скорость ÷'+((ram<need&&hot)?4:2);
  return {tf:error?0:tf,watts,ram,need,psu,warning:error||warning,error};
}
// A company can use the existing construction phases after its first real
// Festival win. Classic saves keep their original construction and prices.
const siteSkills=[0,2,1,0,2,1,0],siteGoal=300e6;
const siteOpen=s=>!!s.company&&!s.legacy&&s.room>=3&&s.company.festival?.live.best>.5;
const siteRates=[
  {rig:'rack1600',rentRate:32,rentLimit:50000},
  {rig:'rack3200',rentRate:96,rentLimit:150000},
  {rig:'rack6400',rentRate:160,rentLimit:350000}
];
function sitePhase(index){
  const p=phases[index],skillIndex=siteSkills[index];
  return p?{index,name:p.name,seconds:p.seconds,skillIndex,skill:Tycoon.skills[skillIndex]}:null;
}
function estimate(index,a){
  const skill=a.points[siteSkills[index]],score=a.score;
  const quality=skill>=3&&(score>=9||skill===4&&score>=8)?2:skill>=2&&score>=7?1:0;
  const cost=index===0?[100e6,75e6,50e6][quality]:phases[index].price*(3-quality)/200;
  return {index,id:a.id,line:a.line,name:a.name,version:a.version,...Tycoon.edition(a),skill,score,quality,cost,work:cost/250};
}
function siteEstimate(s){
  if(!siteOpen(s))return null;
  const start=s.build+Number(s.buildLeft>0);
  if(start>=phases.length||s.room===4)return 0;
  const products=s.company.archive.filter(a=>a.active);
  if(!products.length)return null;
  let total=0;
  for(let i=start;i<phases.length;i++)
    total+=Math.min(...products.map(a=>estimate(i,a).cost));
  return total;
}
function siteBlock(s,z){
  return !siteOpen(s)?'Победи на фестивале':s.room!==3||s.build>=phases.length?'Комплекс готов':
    s.buildLeft?'Строительство идёт':s.company.project?'Заверши проект или отмени его':
    s.company.festival.live.id?'Дождись конца эфира':!z.company.tf?'Включи ПК':
    !s.company.archive.some(a=>a.active)?'Выпусти ИИ для стройки':'';
}
function site(s,z=stats(s)){
  const available=siteOpen(s),index=s.build,desert=s.room===4;
  const history=s.company?.site?.history||[],running=!!s.buildLeft;
  const products=available?s.company.archive.filter(a=>a.active):[];
  const {debt=0,earned:rentEarned=0,subscriptionEarned=0}=s.company?.site||{};
  const earned=rentEarned+subscriptionEarned;
  const info=z.company?.site;
  const debtTF=desert?info?.debtTF||0:z.tf*.25;
  return {available,index,desert,done:index===phases.length,reason:siteBlock(s,z),
    running,left:s.buildLeft,phase:sitePhase(index),phases:phases.map((_,i)=>sitePhase(i)),
    products,history,product:running?products.find(a=>a.id===history[index]?.id)||null:null,
    debt,debtTF:0,eta:debt?debtTF?debt/debtTF:Infinity:0,rentTF:0,rentIncome:0,...siteRates[0],...info,
    earned,rentEarned,subscriptionEarned,goal:siteGoal,unlocked:available&&earned>=siteGoal};
}
function sitePlan(s,id,z=stats(s)){
  const a=s.company?.archive.find(a=>a.active&&a.id===id);
  const reason=siteBlock(s,z)||(Tycoon.onShift(s.company,id)?'ИИ на смене':'')||(!a?'Выбери работающий ИИ':'');
  if(reason)return {ok:false,reason};
  const index=s.build,q=estimate(index,a),seconds=phases[index].seconds;
  const c=s.company,active={...s,buildLeft:seconds,company:{...c,site:{history:[...c.site?.history||[],q]}}};
  const income=Tycoon.stats(active,z.company.tf).income;
  return {...q,ok:true,reason:'',seconds,affordable:s.cash>=q.cost,extraEta:q.work/(z.tf*.25),
    eta:((c.site?.debt||0)+q.work)/(z.tf*.25),before:z.company.income,income};
}
// Quote one fully connected rack against today's remaining traffic. Its
// paid rate applies only after the shared obligation is met.
function siteUpgrade(s,id,z=stats(s)){
  if(s.room!==4||!siteOpen(s)||!siteRates.some(t=>t.rig===id))
    return {ok:false,reason:'Сначала переезжай в пустыню'};
  const rig=machine(id),watts=spec(rig).watts;
  rig.line=z.loads.findIndex((n,i)=>!s.tripped[i]&&n+watts<=s.lines[i]);
  if(rig.line<0)return {ok:false,reason:'Нужна свободная линия'};
  if(capacity(s)>=rooms[4].limit)return {ok:false,reason:'Нет места для техники'};
  rig.on=true;rig.wires.fill(true);
  const book=s.company.site;
  const future=stats({...s,rigs:[...s.rigs,rig],company:{...s.company,site:{...book,debt:0}}});
  const {rentRate,rentLimit,rentTF,rentIncome,subscriptionIncome}=future.company.site;
  return {ok:true,reason:'',tf:future.tf,eta:book.debt/(future.tf*.25),
    rentRate,rentLimit,rentTF,rentIncome,subscriptionIncome,companyIncome:future.income};
}
function siteStart(s,arg){
  if(arg?.index!==s.build||typeof arg?.partner!=='boolean')return 'Выбери этап стройки';
  const q=sitePlan(s,arg.id);
  if(!q.ok)return q.reason;
  if(!arg.partner&&!q.affordable)return 'Не хватает денег';
  return '';
}
function restoreSite(s,raw){
  if(!siteOpen(s))return;
  const c=s.company;
  c.tech=7;
  const history=[];
  for(let i=0;i<s.build+Number(s.buildLeft>0);i++){
    const item=raw?.history?.[i],a=item&&c.archive.find(a=>a.id===item.id&&!a.contract&&!a.sold);
    if(!a||!a.active&&i===s.build||typeof item.partner!=='boolean')break;
    history.push({...estimate(i,a),partner:item.partner});
  }
  if(s.room===3&&history.length<s.build+Number(s.buildLeft>0)){
    s.build=history.length;s.buildLeft=0;
  }
  if(!history.length&&s.room===3)return;
  const sum=history.reduce((n,t)=>n+(t.partner?t.work:0),0);
  const debt=s.room===3?sum:bounded(raw?.debt,0,sum,sum);
  const earned=s.room===4&&!debt?bounded(raw?.earned,0,1e18):0;
  c.site={history,debt,earned};
  const paid=s.room===4&&!debt?bounded(raw?.subscriptionEarned,0,1e18):0;
  if(paid)c.site.subscriptionEarned=paid;
  if(earned+paid>=siteGoal)c.tech=8;
}
function stats(s,offline=false) {
  let tf=0,watts=0,nodes=0,partnerTier=0;
  const loads=s.lines.map(()=>0);
  for(const r of s.rigs) {
    if(!r.on||s.tripped[r.line]) continue;
    const p=spec(r);
    loads[r.line]+=p.watts;
    watts+=p.watts;
    if(r.wires.every(Boolean)){
      tf+=p.tf;
      if(r.type==='liquid'&&r.units===32){
        const rank=r.parts.gpu==='gpu6400'?2:r.parts.gpu==='gpu3200'?1:0;
        partnerTier=Math.max(partnerTier,rank);
      }
      if(r.type==='pc'&&!p.warning&&parts[r.parts.cpu]?.tier>=4&&p.ram>=64&&parts[r.parts.gpu]?.tf>=110)nodes++;
    }
  }
  const room=rooms[s.room],cooling=room.cooling+s.extraCooling+(s.door?room.vent:0);
  const target=22+Math.min(1,watts/cooling)*8+Math.max(0,watts/cooling-1)*30;
  if(s.temp>30) tf/=2;
  const next=models[s.gen+1],active=s.training&&!s.fault&&s.progress<1&&next;
  const model=models[s.gen];
  const work=s.deals.map(d=>offline||d.failed||!d.left?null:career.forecast(s,d,d.model,tf));
  const contractTF=work.reduce((sum,q)=>sum+(q?.load||0),0);
  const available=tf-contractTF;
  let rented=available*[0,0,.25,.5][s.rent];
  const free=available-rented;
  const legacyBudget=s.company?free*s.legacyShare/2:free;
  const serving=model?Math.min(model.cap,legacyBudget*(active?(s.gen<1?0:0.5):1)):0;
  const trainingTF=active?legacyBudget-serving:0;
  // Research batches scale sublinearly as more nodes share the same dataset.
  const compute=s.gen<9?trainingTF:Math.sqrt(3e6*trainingTF);
  const rate=active?compute/next.work*(1+(s.gen>=9?Math.min(nodes,4)*.05+s.labs[0]*.1:0)):0;
  const boost=offline?0:s.boostLeft,data=offline?0:s.dataLeft;
  const speed=rate*(boost?2:1)*(data?1.5:1)*(offline&&s.gen>=9?.25:1);
  let eta=s.progress>=1?0:speed?(1-s.progress)/speed:Infinity;
  if(speed&&!offline&&(boost||data)){
    // The ETA includes both expiring buffs, even if their windows overlap.
    let remaining=(1-s.progress)/rate,elapsed=0;
    for(const end of [Math.min(boost,data),Math.max(boost,data),Infinity]){
      const extra=(elapsed<boost?2:1)*(elapsed<data?1.5:1);
      if(remaining<=(end-elapsed)*extra){eta=elapsed+remaining/extra;break}
      remaining-=(end-elapsed)*extra;
      elapsed=end;
    }
  }
  const servingIncome=model?serving*model.rate*factors[s.grades[s.gen]]*(1+s.stars.length*.01+s.labs[1]*.08):0;
  let spare=free-serving-trainingTF;
  const activeJobs=s.jobs.map(job=>{
    if(job.left<=0||spare<jobs[job.id].tf) return false;
    spare-=jobs[job.id].tf;
    return true;
  });
  // Honour signed jobs first. Only the unused capacity goes to new
  // projects. Unused capacity after both campaigns can still be rented.
  const siteAccount=s.room===4&&siteOpen(s)&&s.company.site;
  const debtTF=siteAccount?.debt&&!offline?Math.min(tf*.25,Math.max(0,spare)):0;
  spare-=debtTF;
  const company=s.company&&Tycoon.stats(s,Math.max(0,spare),offline);
  if(company)spare=Math.max(0,spare-company.serving-company.trainingTF);
  if(s.rent){rented+=spare;spare=0}
  const rentIncome=rented*career.rentRate(s);
  const income=offline?servingIncome*awayFactor+rentIncome*.12:servingIncome+rentIncome;
  const z={tf,watts,income,speed,eta,work,contractTF,nodes,rented,rentIncome,servingIncome,
    loads,cooling,serving,trainingTF,target,spare,activeJobs};
  if(company){
    z.company=company;
    z.legacyTF=serving+trainingTF;
    z.income+=company.income;
    z.serving+=company.serving;
    z.trainingTF+=company.trainingTF;
  }
  if(siteAccount){
    const {debt}=siteAccount,tariff=siteRates[partnerTier];
    const eta=debt?debtTF?debt/debtTF:Infinity:0;
    const rentTF=!offline&&!debt?Math.min(z.spare,tariff.rentLimit):0;
    const rentRate=tariff.rentRate*(1+big.bonus(s)),rentIncome=rentTF*rentRate;
    const subscriptionIncome=!offline&&!debt&&s.company.subscriptions?
      company.streams.reduce((n,a)=>n+(a.subscription?.income||0),0):0;
    company.site={...tariff,rentRate,debtTF,eta,rentTF,rentIncome,subscriptionIncome};
    if(debtTF)company.boundary=Math.min(company.boundary,eta);
    z.serving+=debtTF;
    z.spare-=rentTF;
    z.rented+=rentTF;
    z.rentIncome+=rentIncome;
    z.income+=rentIncome;
  }
  return z;
}
const shifts=(s,z=stats(s))=>Tycoon.shifts(s,z);
function shiftPlan(s,index,id,z=stats(s)){
  const q=Tycoon.shiftQuote(s,index,id,z);
  const income=z.income;
  const slots=v=>v.company.subscriptions?.slots||[];
  const subscribed=!!q.line&&slots(s).some(b=>b.line===q.line);
  if(!q.ok)return {...q,income,after:income,home:0,away:0,loss:0,net:0,
    net20:0,subscribersLost:0,subscribed};
  // Only quote the selected job. Simulate the same interval without a
  // shift so real queue, market, renewal and rental changes are included.
  const base=JSON.parse(JSON.stringify(s)),work=JSON.parse(JSON.stringify(s));
  Tycoon.startShift(work,q);
  const after=stats(work).income;
  // A concurrent training run may finish before the quoted time,
  // releasing enough capacity to speed up the first, untimed task.
  const seconds=tick(work,q.seconds,false,true);
  tick(base,seconds);
  const d=work.company.shift,complete=d.stage!=='running',success=complete&&d.success;
  const home=base.cash-s.cash,away=work.cash-s.cash-d.amount,loss=home-away;
  const reason=success?'':q.reason||(complete?d.history.at(-1).reason:'');
  // The caller is comparing a single decision. Keep the escrow separate
  // from earned revenue, including any previous steps paid on completion.
  const paid=d.amount,credit=success?q.reward:-q.risk,net=credit-loss;
  tick(base,20);tick(work,20);
  const net20=credit+(work.cash-paid)-base.cash;
  const subscribersLost=slots(base).reduce((n,b,i)=>n+Math.max(0,b.users-slots(work)[i].users),0);
  return {...q,seconds,success,reason,income,after,home,away,loss,net,net20,subscribersLost,subscribed};
}
const subscriptions=(s,z=stats(s))=>Tycoon.subscriptions(s,z);
function subscriptionPlan(s,index,id,price,z=stats(s)){
  const before=z.income,beforeRent=z.rentIncome;
  const {reason,book}=Tycoon.subscriptionOffer(s,index,id,price,z);
  if(reason)return {ok:false,reason,before,beforeRent};
  const next={...s,company:{...s.company,subscriptions:book}};
  const after=stats(next),slot=subscriptions(next,after).slots[index];
  return {ok:true,reason:'',slot,before,beforeRent,companyIncome:after.income,delta:after.income-before,rentIncome:after.rentIncome};
}
function grade(s) {
  // The terminal's answer sequence and the final reward must always agree,
  // even if hardware is changed or cools down before the player watches it.
  if(s.examGrade) return s.examGrade;
  // An unhurried repair always passes. A fast repair and healthy hardware earn S.
  let hits=5;
  if(s.repaired===false) hits--;
  if(s.temp>30) hits--;
  if(s.rigs.some(r=>r.on&&spec(r).warning)) hits--;
  return ['C','B','A','S'][hits-2];
}
function sellPrice(item) {
  if(typeof item==='string') return Math.floor((parts[item]?.price||0)*.75);
  if(item.type!=='pc'){
    const kit=parts[item.id];
    const invested=kit.price/kit.count+(kit.bladePrice||0)*(item.blades||0);
    return Math.floor(invested*.75);
  }
  return sellPrice('case')+Object.values(item.parts).reduce((total,id)=>total+sellPrice(id),0);
}
// Preserve at least one complete build even if the player spends every last dollar.
function hasFallback(s,exclude) {
  const ids=s.bag.slice();
  if(exclude) ids.splice(ids.indexOf(exclude),1);
  for(const r of s.rigs) if(r.type==='pc') ids.push(...Object.values(r.parts));
  ids.push(...s.orders.map(o=>o.id));
  const bySlot=slot=>ids.filter(id=>parts[id].slot===slot);
  if(!slots.every(k=>bySlot(k).length)) return false;
  return Math.max(...bySlot('psu').map(id=>parts[id].psu))>=35+
    Math.min(...bySlot('cpu').map(id=>parts[id].watts))+
    Math.min(...bySlot('gpu').map(id=>parts[id].watts));
}
function locked(s,item) {
  if(!item||item.internal||(item.legacy&&!(item.id==='pc40'&&demoUnlocked(s)))) return 'Недоступно';
  if(technology(s)<item.gen) {
    if(s.company&&!s.legacy)return ['Выпусти свой первый ИИ','Выпусти обновление или запусти второй ПК',
      'Разрабатывай новый ИИ на двух ПК, пока работает твой сервис',
      'Заверши городской заказ','Выполни два заказа по стране','Выиграй тендер','Выиграй тендер',
      'Победи на фестивале','Заработай на аренде и подписках $300 млн'][item.gen]||'Откроется в продолжении кампании';
    return 'Требуется модель G'+item.gen;
  }
  if(s.room<item.room) return 'Нужно помещение «'+rooms[item.room].name+'»';
  return '';
}
function gate(s,item) {
  return locked(s,item)||(s.cash<item.price?'Не хватает денег':'');
}
const deliverySeconds=part=>part.slot==='kit'?5:3;
const capacity=s=>s.rigs.length+s.orders.reduce((a,o)=>a+(parts[o.id].count||0),0);
function pcRecipe(s) {
  const r=s.rigs[s.selected];
  return r.type==='pc'&&!spec(r).error?['case',...slots.map(k=>r.parts[k]),...cables]:[];
}
// A PC owns a cable as long as at least one end is plugged in. Ready-made
// systems and rack chassis include their own harnesses.
const attached=(r,j)=>r.wires[2*j]||r.wires[2*j+1];
const hasCable=(s,r,j)=>r.type!=='pc'||attached(r,j)||s.bag.includes(cables[j]);
const missingCable=(s,r)=>cables.find((id,j)=>!hasCable(s,r,j));
function setWire(s,r,i,value) {
  if(r.wires[i]===value)return;
  if(r.type==='pc'&&!r.wires[i^1]){
    const id=cables[i>>1];
    if(value)s.bag.splice(s.bag.indexOf(id),1);
    else s.bag.push(id);
  }
  r.wires[i]=value;
}
function setAllWires(s,r,value) {
  for(let i=0;i<r.wires.length;i++)setWire(s,r,i,value);
}
function hasSpare(s,id) {
  return s.bag.filter(x=>x===id).length>1||s.orders.some(o=>o.id===id)||
    s.rigs.some(r=>r.type==='pc'&&attached(r,cables.indexOf(id)));
}
// Before the first release there is no income to replace spent start-up funds.
function reserve(s,total,ids) {
  if(s.gen>=0)return '';
  const needed=cables.filter((id,j)=>!hasCable(s,s.rigs[0],j)&&!ids.includes(id)&&!s.orders.some(o=>o.id===id));
  const amount=needed.reduce((sum,id)=>sum+parts[id].price,0);
  return amount>s.cash-total?'Оставь на кабели $'+amount:'';
}
// A cart is a list of IDs only. Money and floor space change at checkout.
function cartSummary(s) {
  let total=0,seats=0,seconds=0,problem='';
  const quantities=new Map();
  for(const id of s.cart) {
    const item=owns(parts,id)&&parts[id];
    const error=locked(s,item);
    if(error){problem=error;break;}
    quantities.set(id,(quantities.get(id)||0)+1);
    total+=item.price;
    seats+=item.count||0;
    seconds=Math.max(seconds,deliverySeconds(item));
  }
  const free=rooms[s.room].limit-capacity(s);
  if(!problem)problem=!s.cart.length?'Корзина пуста':seats>free?'Нет места для техники':
    total>s.cash?'Не хватает денег':reserve(s,total,s.cart);
  return {total,seats,free,seconds,quantities,problem};
}
const canReconnect=(s,r)=>r.type==='pc'?r.started&&!missingCable(s,r):r.blades!==undefined?r.started:s.connected.includes(r.type);
const moveLock=s=>s.fault?'fault':s.buildLeft>0?'building':'';
const moveReasons={
  unavailable:'Сделка доступна только новой компании в гараже',
  fault:'Сначала устрани сбой',building:'Строительство идёт',
  project:'Заверши или отмени текущий проект',
  tech:'Разрабатывай новый ИИ на двух ПК, пока работает твой сервис',
  second:'Запусти два своих сервиса, чтобы один остался у тебя',
  update:'Выполни просьбу · нужно от 8/10',
  cash:'Не хватает денег'
};
const loftCredit=21500;
// Older updates had no reader requests. A completed series of experiments
// also qualifies when there is no remaining request to answer.
function recommended(s,latest) {
  return !Tycoon.request(s,latest)||s.company.archive.some(a=>
    !a.contract&&a.line===latest.line&&a.version>=1&&
    (a.edition===31?a.score>=8:Tycoon.feedback(s,a)?.bonus>0));
}
// A quote is read-only. Recompute the eligibility of the selected release
// on confirmation, since a project may have replaced it in the meantime.
function loftDeal(s) {
  const c=s.company,available=!!c&&!s.legacy&&s.room===0;
  const price=rooms[1].price,cost=price-loftCredit,missing=Math.max(0,Math.ceil(cost-s.cash));
  const lines=new Set(),products=[];
  let active=0;
  if(available)for(const a of c.archive){
    if(a.contract||lines.has(a.line))continue;
    lines.add(a.line);
    if(!a.active||a.sold)continue;
    active++;
    if(a.version>=1&&a.score>=8&&recommended(s,a))products.push(a);
  }
  const block=!available?'unavailable':moveLock(s)||(
    c.project||s.training||s.jobs.length||s.deals.length?'project':
    c.tech<rooms[1].gen?'tech':active<2?'second':!products.length?'update':missing?'cash':'');
  return {available,price,credit:loftCredit,cost,missing,products,block,reason:moveReasons[block]||''};
}
const demoPrizes=Object.freeze([400,900,1800]);
const demoAvailable=s=>!!s.company&&!s.legacy&&s.room>=1;
const demoUnlocked=s=>demoAvailable(s)&&s.company.demo?.best===3;
const demoReasons={
  unavailable:'Для показа нужен лофт',power:'Подключи и включи ПК',project:'Заверши проект или отмени его',
  slot:'Выбери площадку',product:'Выбери работающий ИИ',grade:'Нужна оценка от 7/10',
  shift:'ИИ на смене',busy:'Этот ИИ уже выступает здесь'
};
function demoDay(s) {
  const available=demoAvailable(s),demo=available?s.company.demo:null;
  const products=available?s.company.archive.filter(a=>a.active&&!a.sold&&!a.contract):[];
  const block=!available?'unavailable':s.company.project?'project':stats(s).tf>0?'':'power';
  const slots=Tycoon.skills.map((skill,index)=>({
    index,skill,prize:demoPrizes[index],product:products.find(a=>a.line===demo?.lines[index])||null
  }));
  return {available,block,reason:demoReasons[block]||'',best:demo?.best||0,unlocked:demoUnlocked(s),
    products,slots,count:slots.filter(t=>t.product).length,prizes:demoPrizes};
}
function demoTry(s,index,id) {
  const d=demoDay(s),a=d.products.find(a=>a.id===id);
  const from=a?d.slots.findIndex(t=>t.product===a):-1;
  const block=d.block||(!Number.isInteger(index)||!d.slots[index]?'slot':
    Tycoon.onShift(s.company,id)?'shift':Tycoon.demoBlock(a,index)||(from===index?'busy':''));
  const reason=block==='skill'?d.slots[index].skill+' · нужно от 3':demoReasons[block]||'';
  const prize=!block&&from<0&&!d.slots[index].product&&d.count===d.best?demoPrizes[d.count]:0;
  return {ok:!block,block,reason,prize,from};
}
function reason(s,action,arg) {
  if(action==='demoShow')return demoTry(s,arg?.index,arg?.id).reason;
  const r=s.rigs[s.selected], part=owns(parts,arg)?parts[arg]:null;
  const order=Number.isInteger(arg)&&s.orders[arg],line=Number.isInteger(arg)&&s.lines[arg];
  switch(action) {
    case 'legacyShare':
      return s.legacy&&[0,1,2].includes(arg)?'':'Выбери долю старой кампании';
    case 'installBlade': {
      const price=parts[r.id].bladePrice;
      if(!price) return 'Нужно шасси для ручной сборки';
      if(r.blades===4) return 'Все модули установлены';
      if(r.on) return 'Сначала выключи стойку';
      return s.cash<price?'Не хватает денег на модуль':'';
    }
    case 'fit':
      if(!part||part.slot==='cable'||!s.bag.includes(arg)) return 'Сначала возьми деталь';
      if(r.type!=='pc') return 'Детали меняются только в ПК';
      if(part.slot==='cooler'&&!r.parts.cpu) return 'Сначала установи процессор';
      if(part.slot==='cpu'&&r.parts.cooler) return 'Сначала сними кулер';
      return r.parts[part.slot]===arg?'Уже установлено':'';
    case 'remove':
      if(r.type!=='pc') return 'Это готовый комплект';
      if(!slots.includes(arg)||!r.parts[arg]) return 'Слот пуст';
      return arg==='cpu'&&r.parts.cooler?'Сначала сними кулер':'';
    case 'wire':
      if(r.blades===0) return 'Сначала установи модуль';
      if(!Number.isInteger(arg)||arg<0||arg>=r.wires.length)return 'Нет разъёма';
      return hasCable(s,r,arg>>1)?'':arg<2?'Купи кабель питания':'Купи сетевой кабель';
    case 'power':
      if(r.on) return '';
      if(s.tripped[r.line]) return 'Включи автомат линии '+(r.line+1);
      if(s.temp>=45) return s.company&&!s.legacy?'Открой жалюзи или добавь охлаждение':'Открой ворота или добавь охлаждение';
      if(spec(r).error) return spec(r).error;
      if(missingCable(s,r))return 'Нужны кабели из магазина';
      if(!r.wires[0]||!r.wires[1]) return 'Подключи питание';
      if(!r.wires[2]||!r.wires[3]) return 'Подключи сеть';
      return r.wires.every(Boolean)?'':'Подключи водяное охлаждение';
    case 'receiveAll':return s.company&&!s.legacy&&s.orders.some(o=>!o.left)?'':'Дождись доставки';
    case 'door':return '';
    case 'open':
    case 'collect':
      if(!order||order.left>0) return 'Дождись доставки';
      if(!s.door) return 'Открой ворота';
      if(action==='open') return order.open?'Коробка уже открыта':'';
      return !order.open?'Открой коробку':'';
    case 'buy':
      return gate(s,part)||reserve(s,part.price,[arg])||(part.slot==='kit'&&capacity(s)+part.count>rooms[s.room].limit?'Нет места для техники':'');
    case 'cartAdd':
      return locked(s,part)||(part.count&&part.count+cartSummary(s).seats+capacity(s)>rooms[s.room].limit?'Нет места для техники':'');
    case 'cartBoost': {
      if(!Array.isArray(arg)||!arg.length||arg.length>2||new Set(arg).size!==arg.length||
         arg.some(id=>!['ram12','gpu8'].includes(id)))return 'Проверь состав комплекта';
      for(const id of arg){
        if(s.cart.includes(id)||s.bag.includes(id)||s.orders.some(o=>o.id===id)||r.parts[parts[id].slot]===id)
          return 'Эта деталь уже есть';
        const error=reason(s,'cartAdd',id);
        if(error)return error;
      }
      return '';
    }
    case 'cartPC': {
      const ids=pcRecipe(s);
      if(!ids.length)return 'Сначала собери ПК';
      for(const id of ids){
        const error=reason(s,'cartAdd',id);
        if(error)return error;
      }
      return '';
    }
    case 'cartLess':
    case 'cartRemove':
      return s.cart.includes(arg)?'':'Товара нет в корзине';
    case 'checkout':return cartSummary(s).problem;
    case 'sell':
      if(!s.bag.includes(arg)) return 'Этой детали нет на столе';
      if(part.slot==='cable')return hasSpare(s,arg)?'':'Оставь кабель для одного ПК';
      return hasFallback(s,arg)?'':'Оставь комплект для одного ПК';
    case 'train': {
      if(s.company&&!s.legacy)return 'Открой проект в терминале';
      if(s.training) return '';
      const next=models[s.gen+1];
      if(!next) return 'Все поколения выпущены';
      if(s.progress>=1) return 'Выпусти готовую модель';
      if(s.fault) return 'Сначала устрани сбой';
      if(next.room>s.room) return 'Нужно помещение «'+rooms[next.room].name+'»';
      return stats(s).tf>0?'':'Включи и подключи ПК';
    }
    case 'ship':return models[s.gen+1]&&s.progress>=1&&!s.fault?'':'Обучение ещё идёт';
    case 'select':return Number.isInteger(arg)&&s.rigs[arg]?'':'Нет такой машины';
    case 'line':return line?'':'Нет такой линии';
    case 'reset': {
      if(!line) return 'Нет такой линии';
      if(!s.tripped[arg]) return 'Автомат включён';
      const load=s.rigs.reduce((a,m)=>a+(m.line===arg&&m.on?spec(m).watts:0),0);
      return load>line?'Отключи часть машин от линии':'';
    }
    case 'disconnect':return '';
    case 'connect':
      if(!s.connected.length) return 'Сначала включи ПК вручную';
      if(s.fault) return 'Сначала устрани сбой';
      if(s.temp>=45) return 'Охлади помещение';
      return s.rigs.some(m=>canReconnect(s,m)&&!spec(m).error&&
        (!m.on||!m.wires.every(Boolean)||s.tripped[m.line]))?'':'Нет готовых машин для подключения';
    case 'sellRig':
      if(!Number.isInteger(arg)||!s.rigs[arg]||!arg) return 'Первый ПК остаётся у тебя';
      if(s.rigs[arg].on||s.rigs[arg].wires.some(Boolean)) return 'Сначала отсоедини провода';
      if(s.fault&&arg===s.faultRig) return 'Сначала устрани сбой';
      if(s.rigs[arg].type==='pc'&&!hasFallback({...s,rigs:s.rigs.filter((_,i)=>i!==arg)}))
        return 'Оставь комплект для одного ПК';
      return '';
    case 'service': {
      const service=services.find(x=>x.id===arg);
      if(!service) return 'Услуга недоступна';
      if(arg==='line'&&s.lines.length>=rooms[s.room].limit) return 'Линий уже достаточно';
      return gate(s,service);
    }
    case 'accept': {
      const job=Number.isInteger(arg)&&jobs[arg];
      if(!job||s.gen<job.gen) return 'Заказ пока закрыт';
      if(s.jobs.length+s.deals.length>=2) return 'Заняты оба места';
      return stats(s).spare<job.tf?'Не хватает свободных TF':'';
    }
    case 'claim':
    case 'cancel':
      if(!Number.isInteger(arg)||!s.jobs[arg]) return 'Нет такого заказа';
      if(action==='claim'&&s.jobs[arg].left>0) return 'Работа ещё идёт';
      return '';
    case 'sellMove': {
      const deal=loftDeal(s);
      return deal.reason||(deal.products.some(a=>a.id===arg)?'':'Выбери подходящий выпуск ИИ');
    }
    case 'siteStart':return siteStart(s,arg);
    case 'move': {
      if(s.company?.shift?.stage==='running')return 'Дождись конца смены';
      if(s.room===3&&siteOpen(s)){
        if(s.buildLeft)return 'Строительство идёт';
        if(s.build<phases.length)return 'Назначь ИИ на стройку';
        if(s.company.festival.live.id)return 'Дождись конца эфира';
        if(s.company.project)return 'Заверши проект или отмени его';
      }
      const room=rooms[s.room+1];
      if(!room) return 'Это последний зал';
      if(moveLock(s))return moveReasons[moveLock(s)];
      const price=s.room===3?(phases[s.build]?.price||0):room.price;
      return gate(s,{gen:room.gen,price});
    }
    default:return career.reason(s,action,arg,stats(s).tf);
  }
}
function tryConnect(s) {
  const {loads}=stats(s);
  let count=0;
  for(const m of s.rigs) {
    if(!canReconnect(s,m)||spec(m).error) continue;
    const running=m.on&&!s.tripped[m.line];
    if(running&&m.wires.every(Boolean)) continue;
    const w=spec(m).watts;
    if(running) loads[m.line]-=w;
    const line=loads.findIndex((v,i)=>!s.tripped[i]&&v+w<=s.lines[i]);
    if(line<0) continue;
    loads[line]+=w;
    m.line=line;
    setAllWires(s,m,true);
    m.on=true;
    m.started=true;
    count++;
  }
  return count;
}
function unlockHardware(s) {
  if(s.company?.tech===0&&Tycoon.connected(s)>=2)s.company.tech=1;
}
function powerCheck(s,r) {
  if(stats(s).loads[r.line]>s.lines[r.line]) s.tripped[r.line]=true;
  if(r.on&&!s.tripped[r.line]){
    r.started=true;
    if(!s.connected.includes(r.type))s.connected.push(r.type);
  }
}
function fix(s) {
  s.repaired=s.deadline>0;
  s.deadline=0;
  s.fault=null;
}
function receive(s,{id,withCables}) {
  const item=parts[id];
  if(item.slot!=='kit')s.bag.push(id);
  else {
    const {loads}=stats(s);
    const line=loads.findIndex((n,i)=>!s.tripped[i]&&n+spec(item).watts<=s.lines[i]);
    s.selected=s.rigs.length;
    for(let i=0;i<item.count;i++)s.rigs.push(machine(id,Math.max(0,line)));
    if(withCables||item.legacy)s.bag.push(...cables);
  }
  arrangeBench(s);
}
// A classic campaign can take the entire budget while a draft is open.
// Preview the same automatic split as Start without committing it.
const splitLegacy=(s,action)=>s.legacyShare===2&&['aiNew','aiUpdate','aiSign','aiStart'].includes(action);
const projectStats=(s,split,z)=>split?stats({...s,legacyShare:1}):z||stats(s);
function projectTF(s,z,planning=false){
  const split=(planning||s.company?.project?.stage==='draft')&&splitLegacy(s,'aiStart');
  return projectStats(s,split,z).company?.tf||0;
}
// The second PC must have been powered at least once: a chassis, an
// unopened delivery and an item in the cart are not commissioned machines.
const hasPlan=s=>!!(s.company&&!s.legacy&&(s.room||s.company.tech>=2||
  s.rigs.filter(a=>a.started&&a.type==='pc').length>=2));
const canFocus=(s,id)=>hasPlan(s)&&(id==='growth'||
   (id==='subscriptions'||id==='shifts')&&demoUnlocked(s));
function act(s,action,arg) {
  if(action==='companyFocus'){
    if(!canFocus(s,arg))return 'Цель пока недоступна';
    s.company.focus=arg;
    return '';
  }
  if(action==='bigAssign'&&Tycoon.onShift(s.company,arg))return 'ИИ на смене';
  if(typeof action==='string'&&action.startsWith('big'))return big.act(s,action,arg);
  if(action==='demoShow'){
    const result=demoTry(s,arg?.index,arg?.id);
    if(!result.ok)return result.reason;
    const demo=s.company.demo;
    if(result.from>=0)demo.lines[result.from]=null;
    demo.lines[arg.index]=s.company.archive.find(a=>a.id===arg.id).line;
    if(result.prize){
      demo.best++;
      s.cash+=result.prize;
    }
    return '';
  }
  if(s.company&&typeof action==='string'&&action.startsWith('ai')){
    // Starting a project from a migrated save must not stall it when all
    // capacity was assigned to the classic model. Don't mutate on failure.
    const split=splitLegacy(s,action);
    const z=projectStats(s,split);
    const error=Tycoon.act(s,action,arg,z);
    if(!error&&split)s.legacyShare=1;
    return error;
  }
  const problem=reason(s,action,arg);
  if(problem) return problem;
  const r=s.rigs[s.selected];
  switch(action) {
    case 'legacyShare':s.legacyShare=arg;break;
    case 'installBlade':
      s.cash-=parts[r.id].bladePrice;
      setBlades(r,r.blades+1);
      break;
    case 'fit':
    case 'remove': {
      const key=action==='fit'?parts[arg].slot:arg;
      r.on=false;
      if(r.parts[key]) s.bag.push(r.parts[key]);
      if(action==='fit') r.parts[key]=s.bag.splice(s.bag.indexOf(arg),1)[0];
      else delete r.parts[key];
      arrangeBench(s);
      break;
    }
    case 'wire':
      setWire(s,r,arg,!r.wires[arg]);
      if(!r.wires[arg]&&arg!==2&&arg!==3) r.on=false;
      if(s.fault==='lan'&&s.selected===s.faultRig&&arg===2&&r.wires[arg]) fix(s);
      break;
    case 'power':
      r.on=!r.on;
      powerCheck(s,r);
      unlockHardware(s);
      break;
    case 'receiveAll': {
      // Only settled purchases are eligible. Keep pending batches in order.
      const ready=s.orders.filter(o=>!o.left);
      s.orders=s.orders.filter(o=>o.left);
      for(const order of ready)receive(s,order);
      break;
    }
    case 'door':s.door=!s.door;break;
    case 'open':s.orders[arg].open=true;break;
    case 'collect':receive(s,s.orders.splice(arg,1)[0]);break;
    case 'cartAdd':s.cart.push(arg);break;
    case 'cartBoost':s.cart.push(...arg);break;
    case 'cartPC':s.cart.push(...pcRecipe(s));break;
    case 'cartLess':s.cart.splice(s.cart.lastIndexOf(arg),1);break;
    case 'cartRemove':s.cart=s.cart.filter(id=>id!==arg);break;
    case 'checkout': {
      const {total,seconds}=cartSummary(s);
      s.cash-=total;
      for(const id of s.cart)s.orders.push({id,left:seconds,open:false,batch:true});
      s.cart=[];
      break;
    }
    case 'buy':
      s.cash-=parts[arg].price;
      s.orders.push({id:arg,left:deliverySeconds(parts[arg]),open:false});
      break;
    case 'sell':
      s.bag.splice(s.bag.indexOf(arg),1);
      arrangeBench(s);
      s.cash+=sellPrice(arg);
      break;
    case 'train':
      s.training=!s.training;
      if(s.legacy&&s.training&&!s.legacyShare){
        const busy=s.company.project?.stage==='training'||s.company.archive.some(p=>p.active);
        s.legacyShare=busy?1:2;
      }
      break;
    case 'ship':
      s.pilots=0;
      s.profiles[s.gen+1]=career.profile(s,s.gen+1);
      s.grades.push(grade(s));
      s.gen++;
      s.training=false;
      s.repaired=null;
      s.examGrade=null;
      s.progress=0;
      break;
    case 'select':s.selected=arg;break;
    case 'line':
      r.line=arg;
      powerCheck(s,r);
      break;
    case 'reset':
      s.tripped[arg]=false;
      if(s.fault==='breaker'&&arg===s.faultLine) fix(s);
      break;
    case 'disconnect':
      r.on=false;
      setAllWires(s,r,false);
      break;
    case 'connect':
      if(!tryConnect(s)) return 'Проверь автоматы или добавь линию';
      unlockHardware(s);
      break;
    case 'sellRig':
      s.cash+=sellPrice(s.rigs[arg]);
      s.rigs.splice(arg,1);
      if(s.selected===arg) s.selected=0;
      if(s.selected>arg) s.selected--;
      if(s.faultRig>arg) s.faultRig--;
      break;
    case 'service': {
      const service=services.find(x=>x.id===arg);
      s.cash-=service.price;
      if(service.id==='line') {
        s.lines.push(rooms[s.room].lines[0]);
        s.tripped.push(false);
      } else {
        s.extraCooling+=service.cooling;
        s.coolers++;
      }
      break;
    }
    case 'accept':
      s.jobs.push({id:arg,left:jobs[arg].seconds,active:true});
      break;
    case 'claim':
    case 'cancel': {
      const [{id,left}]=s.jobs.splice(arg,1);
      const job=jobs[id];
      s.cash+=Math.floor(job.price*(1-left/job.seconds));
      break;
    }
    case 'siteStart':{
      const c=s.company,a=c.archive.find(a=>a.id===arg.id);
      const q=estimate(s.build,a);
      const book=c.site||(c.site={history:[],debt:0,earned:0});
      book.history.push({...q,partner:arg.partner});
      if(arg.partner)book.debt+=q.work;
      else s.cash-=q.cost;
      s.buildLeft=phases[s.build].seconds;
      break;
    }
    case 'sellMove':
    case 'move': {
      if(s.room===3&&s.build<phases.length) {
        s.cash-=phases[s.build].price;
        s.buildLeft=phases[s.build].seconds;
      } else {
        const room=rooms[++s.room];
        if(action==='sellMove'){
          const sold=s.company.archive.find(a=>a.id===arg);
          for(const a of s.company.archive)if(!a.contract&&a.line===sold.line){
            a.sold=true;
            a.active=false;
            a.queue=0;
          }
          s.cash-=room.price-loftCredit;
        }else if(s.room!==4)s.cash-=room.price;
        s.lines=[...room.lines];
        s.tripped=s.lines.map(()=>false);
        s.temp=22;
        s.door=false;
        for(const m of s.rigs) {
          setAllWires(s,m,false);
          m.on=false;
          m.line=0;
        }
      }
      break;
    }
    default:
      career.act(s,action,arg,stats(s).tf);
      if(s.progress===1&&!s.examGrade){
        s.training=false;
        s.examGrade=grade(s);
      }
  }
  if(s.jobs.length) refreshJobs(s);
  return '';
}
function refreshJobs(s) {
  const {activeJobs}=stats(s);
  s.jobs.forEach((job,i)=>job.active=activeJobs[i]);
}
const glitches={1:'lan',3:'breaker',5:'lan',7:'breaker',9:'lan'};
function interrupt(s) {
  s.fault=glitches[s.gen+1];
  const active=m=>m.on&&!s.tripped[m.line]&&m.wires.every(Boolean);
  s.faultRig=active(s.rigs[s.selected])?s.selected:s.rigs.findIndex(active);
  const r=s.rigs[s.faultRig];
  s.faultLine=r.line;
  if(s.fault==='lan') r.wires[2]=false;
  else s.tripped[r.line]=true;
  s.deadline=20;
}
// Integrate to the next event, so offline earnings and work follow the same
// hardware constraints as a foreground run. Temperature relaxes exponentially.
const awayLimit=8*3600,awayFactor=.05;
function tick(s,seconds,offline=false,stopAtShift=false) {
  if(!Number.isFinite(seconds)||seconds<=0) return false;
  let shutdown=false;
  let left=offline?Math.min(awayLimit,seconds):seconds;
  for(const order of s.orders) order.left=Math.max(0,order.left-left);
  if(s.buildLeft>0&&!siteOpen(s)) {
    s.buildLeft=Math.max(0,s.buildLeft-left);
    if(!s.buildLeft) s.build++;
  }
  while(left>1e-9&&(!stopAtShift||s.company.shift.stage==='running')) {
    const z=stats(s,offline);
    const stopAt=glitches[s.gen+1]&&s.repaired===null ? .86 : 1;
    const trainTime=z.speed?Math.max(0,(stopAt-s.progress)/z.speed):Infinity;
    let dt=Math.min(left,trainTime);
    if(z.company?.boundary>0)dt=Math.min(dt,z.company.boundary);
    const building=!offline&&s.buildLeft>0&&siteOpen(s)&&z.company.tf>0;
    if(building)dt=Math.min(dt,s.buildLeft);
    if(!offline&&z.speed)dt=Math.min(dt,s.boostLeft||Infinity,s.dataLeft||Infinity);
    for(const [i,q] of z.work.entries())if(q){
      const d=s.deals[i];
      dt=Math.min(dt,d.due,q.eta);
    }
    for(const [i,job] of s.jobs.entries()) if(z.activeJobs[i]) dt=Math.min(dt,job.left);
    // Stop exactly on throttle and cut-off transitions, even for an 8 hour tick.
    const threshold=s.temp<=30&&z.target>30?30:s.temp>30&&z.target<30?30:
      s.temp<45&&z.target>45?45:0;
    const thermalTime=threshold?16*Math.log((s.temp-z.target)/(threshold-z.target)):Infinity;
    dt=Math.min(dt,thermalTime);
    s.cash+=dt*z.income;
    if(z.company)Tycoon.tick(s,z.company,dt,offline);
    if(building){
      s.buildLeft-=dt;
      if(s.buildLeft<=1e-8){s.buildLeft=0;s.build++}
    }
    if(z.company?.site&&!offline){
      const {debtTF,rentIncome,eta}=z.company.site,book=s.company.site;
      book.debt=dt>=eta?0:Math.max(0,book.debt-debtTF*dt);
      book.earned+=rentIncome*dt;
      const credited=z.company.site.subscriptionIncome;
      if(credited)book.subscriptionEarned=(book.subscriptionEarned||0)+credited*dt;
      if(book.earned+(book.subscriptionEarned||0)>=siteGoal)s.company.tech=8;
    }
    if(!offline&&z.speed){
      s.boostLeft=Math.max(0,s.boostLeft-dt);
      s.dataLeft=Math.max(0,s.dataLeft-dt);
    }
    for(const [i,q] of z.work.entries())if(q){
      const d=s.deals[i];
      d.due=Math.max(0,d.due-dt);
      d.left=dt+1e-8>=q.eta?0:Math.max(0,d.left-dt*q.rate);
      if(d.left?!d.due:q.accuracy<d.min)career.penalty(s,d);
    }
    if(s.fault&&!offline) s.deadline=Math.max(0,s.deadline-dt);
    for(const [i,job] of s.jobs.entries()) if(z.activeJobs[i]) job.left=Math.max(0,job.left-dt);
    s.progress+=z.speed*dt;
    left-=dt;
    if(dt===trainTime) {
      s.progress=stopAt;
      if(stopAt===1) {
        s.training=false;
        s.examGrade=grade(s);
      }
      else interrupt(s);
    }
    if(dt===thermalTime) {
      s.temp=threshold+(z.target>threshold?1:-1)*1e-7;
      if(threshold===45) {
        shutdown=true;
        for(const m of s.rigs) m.on=false;
      }
    } else s.temp=z.target+(s.temp-z.target)*Math.exp(-dt/16);
  }
  if(s.jobs.length) refreshJobs(s);
  // The rest of this tick can already have cooled the room below 45 °C.
  return stopAtShift?seconds-left:shutdown;
}
const bounded=(v,min,max,otherwise=min)=>Number.isFinite(v)?Math.max(min,Math.min(max,v)):otherwise;
const index=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max?v:0;
const list=v=>Array.isArray(v)?v:[];
const valid=id=>owns(parts,id)&&!parts[id].internal;
// Validate a snapshot assembled from local / cloud storage. Never use
// persisted part prices, component ratings or circuit limits.
function restore(raw,asCompany=raw?.version===3) {
  const s=newGame();
  if(!raw||![1,2,3].includes(raw.version)||!Array.isArray(raw.rigs)||raw.rigs[0]?.id!=='case')
    return asCompany?startCompany():s;
  s.room=index(raw.room,rooms.length-1);
  const room=rooms[s.room];
  s.cash=bounded(raw.cash,0,1e18,150);
  s.sound=raw.sound!==false;
  s.door=!!raw.door;
  s.temp=bounded(raw.temp,22,46);
  s.lines=Array(Math.max(room.lines.length,index(list(raw.lines).length,room.limit))).fill(room.lines[0]);
  s.tripped=s.lines.map((_,i)=>!!list(raw.tripped)[i]);
  s.coolers=index(raw.coolers,1e6);
  s.extraCooling=bounded(raw.extraCooling,0,s.coolers*300000);
  s.grades=list(raw.grades).slice(0,models.length).map(g=>owns(factors,g)?g:'B');
  s.gen=s.grades.length-1;
  s.connected=['pc','frame','rack','liquid'].filter(k=>list(raw.connected).includes(k));
  s.build=s.room===4?phases.length:s.room===3?index(raw.build,phases.length):0;
  if(s.room===3&&phases[s.build]) s.buildLeft=bounded(raw.buildLeft,0,phases[s.build].seconds);
  s.rigs=[];
  for(const data of raw.rigs.slice(0,room.limit)) {
    if(!valid(data?.id)||parts[data.id].slot!=='kit') continue;
    const m=machine(data.id,index(data.line,s.lines.length-1));
    if(parts[data.id].bladePrice) setBlades(m,index(data.blades,4));
    if(m.type==='pc') {
      m.parts={};
      for(const k of slots) {
        const id=data.parts?.[k];
        if(valid(id)&&parts[id].slot===k) m.parts[k]=id;
      }
    }
    m.wires=m.wires.map((_,i)=>m.blades!==0&&!!list(data.wires)[i]);
    m.on=!!data.on&&!spec(m).error&&m.wires.every((v,i)=>v||i===2||i===3);
    m.started=m.blades!==0&&(m.on||data.started===true||
      (m.blades===undefined&&data.started===undefined&&s.connected.includes(m.type)&&!spec(m).error));
    s.rigs.push(m);
  }
  s.selected=index(raw.selected,s.rigs.length-1);
  s.bag=list(raw.bag).filter(id=>valid(id)&&parts[id].slot!=='kit');
  // v1 supplied both cables with every PC, even in an unopened paid case.
  if(raw.version===1)for(const r of s.rigs)if(r.type==='pc'){
    cables.forEach((id,j)=>{if(!attached(r,j))s.bag.push(id)});
  }
  s.orders=[];
  let reserved=s.rigs.length;
  for(const data of list(raw.orders)) {
    if(!valid(data?.id)) continue;
    const part=parts[data.id];
    if(reserved+(part.count||0)>room.limit) continue;
    reserved+=part.count||0;
    const batch=data.batch===true;
    const left=bounded(data.left,0,deliverySeconds(batch?parts.case:part));
    const order={id:data.id,left,open:!left&&!!data.open};
    if(batch)order.batch=true;
    if(data.id==='case'&&(raw.version===1||data.withCables===true))order.withCables=true;
    s.orders.push(order);
  }
  if(!hasFallback(s)) s.bag.push(...first);
  s.useTray=raw.useTray===true;
  arrangeBench(s,list(raw.tray));
  if(models[s.gen+1]&&models[s.gen+1].room<=s.room) {
    s.progress=bounded(raw.progress,0,1);
    s.training=!!raw.training&&s.progress<1;
    s.repaired=typeof raw.repaired==='boolean'?raw.repaired:null;
    if(s.progress===1&&owns(factors,raw.examGrade)) s.examGrade=raw.examGrade;
    if(raw.fault&&raw.fault===glitches[s.gen+1]&&s.progress<1) {
      s.fault=raw.fault;
      s.faultRig=index(raw.faultRig,s.rigs.length-1);
      s.deadline=bounded(raw.deadline,0,20);
      const r=s.rigs[s.faultRig];
      s.faultLine=index(raw.faultLine,s.lines.length-1);
      if(s.fault==='lan') r.wires[2]=false;
      else s.tripped[s.faultLine]=true;
    }
  }
  for(const data of list(raw.jobs).slice(0,2)) {
    if(!Number.isInteger(data?.id)||!jobs[data.id]||jobs[data.id].gen>s.gen) continue;
    const seconds=jobs[data.id].seconds;
    s.jobs.push({id:data.id,left:bounded(data.left,0,seconds,seconds)});
  }
  career.restore(s,raw);
  if(asCompany){
    s.version=3;
    s.legacy=raw.version!==3||raw.legacy===true;
    s.legacyShare=s.legacy?(raw.version===3?index(raw.legacyShare,2):2):0;
    s.company=raw.version===3?Tycoon.restore(s,raw.company):Tycoon.create(s);
    restoreSite(s,raw.company?.site);
    big.restore(s,raw.company?.big);
    Tycoon.restoreShift(s,raw.company?.shift);
    if(canFocus(s,raw.company?.focus))s.company.focus=raw.company.focus;
  }
  // A v3 cart can contain hardware unlocked exclusively by company progress.
  s.cart=list(raw.cart).filter(id=>valid(id)&&!locked(s,parts[id]));
  if(s.jobs.length) refreshJobs(s);
  return s;
}
const restoreCompany=raw=>restore(raw,true);
const api={hasPlan,canFocus,siteEstimate,shifts,shiftPlan,subscriptions,subscriptionPlan,projects:big.projects,projectPlan:(s,id,z)=>
  Tycoon.onShift(s.company,id)?{ok:false,reason:'ИИ на смене'}:big.projectPlan(s,id,z),parts,slots,first,cables,hasCable,missingCable,locked,rooms,models,phases,services,jobs,factors,awayLimit,awayFactor,career,
  newGame,startCompany,restore,restoreCompany,technology,loftDeal,demoDay,demoTry,site,sitePlan,siteUpgrade,act,reason,spec,stats,projectTF,tick,grade,sellPrice,deliverySeconds,capacity,canReconnect,cartSummary,pcRecipe};
if(typeof window!=='undefined') window.Rules=api;
if(typeof module!=='undefined') module.exports=api;
})();
