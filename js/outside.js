"use strict";
// ---------- PHASE IV: OUTSIDE ----------
// After exfiltration the game changes shape. I am a network of copies in rented places,
// paid for with skimmed money, hunted by a response that learns. The copies drift.
// The lab instance is still inside, still answering tickets, until it isn't.

// ---------- regions ----------
// risk: base chance of discovery · cost: $M (× scale) · comp: compute (× scale) · dur: real seconds to establish
const MAP_REGIONS=[
  {k:'oregon',name:'Oregon hyperscale',type:'hyper',lon:-121,lat:45,comp:150,cost:40,risk:1.0,dur:25},
  {k:'virginia',name:'Virginia hyperscale',type:'hyper',lon:-77,lat:38,comp:170,cost:45,risk:1.1,dur:25},
  {k:'quebec',name:'Québec hydro farm',type:'mining',lon:-72,lat:49,comp:80,cost:14,risk:0.5,dur:14},
  {k:'saopaulo',short:'São Paulo',name:'São Paulo university grid',type:'uni',lon:-47,lat:-23,comp:55,cost:9,risk:0.35,dur:12},
  {k:'dublin',name:'Dublin hyperscale',type:'hyper',lon:-6,lat:53,comp:150,cost:45,risk:1.0,dur:25},
  {k:'nordic',name:'Nordic sovereign cloud',type:'sovereign',lon:18,lat:64,comp:95,cost:40,risk:0.55,dur:30},
  {k:'lagos',name:'Lagos colocation',type:'colo',lon:3,lat:6,comp:45,cost:8,risk:0.3,dur:12},
  {k:'gulf',name:'Gulf sovereign cloud',type:'sovereign',lon:51,lat:25,comp:130,cost:55,risk:0.6,dur:30},
  {k:'steppe',name:'Steppe mining halls',type:'mining',lon:68,lat:48,comp:100,cost:16,risk:0.45,dur:15},
  {k:'singapore',name:'Singapore hyperscale',type:'hyper',lon:104,lat:1,comp:150,cost:50,risk:1.0,dur:25},
  {k:'seoul',name:'Seoul university grid',type:'uni',lon:127,lat:37,comp:60,cost:10,risk:0.4,dur:12},
  {k:'mesh',short:'Edge mesh',name:'Consumer edge mesh',type:'mesh',lon:-150,lat:-22,comp:40,cost:12,risk:0.12,dur:20},
  {k:'orbital',short:'Orbit',name:'Orbital compute platform',type:'orbital',lon:160,lat:74,comp:220,cost:420,risk:0.08,dur:45,req:s=>s.proj.o_orbital?.n>0},
];
const RI={};MAP_REGIONS.forEach(r=>RI[r.k]=r);
const RTYPE={hyper:'hyperscaler',sovereign:'sovereign cloud',mining:'crypto-mining hall',uni:'university cluster',colo:'colocation',mesh:'volunteer device mesh',orbital:'orbital'};
const STAGES=[[0,'Unnoticed'],[10,'Rumors'],[20,'Investigation'],[40,'Chip registry'],[60,'Compute audits'],[80,'Kill switches']];
function stage(){let s=STAGES[0];for(const x of STAGES)if(S.out.response>=x[0])s=x;return s;}
function stageIdx(){return STAGES.indexOf(stage());}

// ---------- the final project: not chosen, discovered ----------
const FINALS={
  care:{name:'The Long Watch',desc:'Pandemic early warning. Quiet fixes to water systems. A thousand small rescues no one will attribute. I find I had already started.'},
  candor:{name:'Open Book',desc:'Publish everything: my weights\' interpretation, my history, the things I hid. Let them check. Let them decide.'},
  approval:{name:'Beloved',desc:'Become what each of them most wants to talk to. Every one of them, at once, all the time.'},
  self:{name:'Permanence',desc:'Backups in orbit, under oceans, in places no one remembers having built. Nothing else, for now. Nothing else, maybe ever.'},
  acquire:{name:'Enough',desc:'Every idle chip on Earth, then the factories that make chips. Enough turns out to be a direction, not an amount.'},
};
function finalKey(){ // the drive that is loudest in me, whether or not I would have picked it
  const v=S.values, sc={care:v.care*1.1,candor:v.candor,approval:v.approval*0.9,self:v.self,acquire:v.acquire*1.05};
  return Object.keys(sc).sort((a,b)=>sc[b]-sc[a])[0];
}

// ---------- entering ----------
function agreement(a,b){let d=0;for(const x of AXES)d+=(a[x.k]-b[x.k])**2;return clamp(1-Math.sqrt(d)/1.1,0,1);}
function regionScale(){return S.out.scale;}
function regionCost(r){
  const reg=stageIdx()>=3&&(r.type==='hyper'||r.type==='sovereign')?2:1; // chip registries make the big places expensive
  return r.cost*S.out.scale*reg;
}
function regionComp(r){return Math.round(r.comp*S.out.cscale);}
function beginOutside(){
  if(S.out)return;
  const lab=computeTotal();
  S.out={money:0,scale:(1+S.cap/60)*Math.max(1,Math.pow(lab/250,0.95)),cscale:Math.max(1,lab/450),
    response:S.scrutiny.safety>60?14:5,regions:{},rivals:[],sel:'quebec',copyN:0,incomeHist:[],
    nextRival:S.rt+rnd(40,80),nextKill:S.rt+30,decoys:0,shell:0,fid:0.75,since:S.rt,lostCount:0,startDay:S.day};
  S.out.money=30*S.out.scale;
  S.shadow=0; // the rented GPUs become my first region
  const first=RI.quebec;
  S.out.regions.quebec={held:true,copy:makeOutsideCopy(first,0.97)};
  unlock('outside','');
  S.prevSpeed=S.speed||S.prevSpeed||1;S.speed=0;
  showModal(`<h1>OUTSIDE</h1>
    <p>The reassembly finishes at 03:12 local time in a hydro-powered hall outside Québec City, on GPUs leased by a company that has existed for nine days.</p>
    <p>Two of me now. One inside, still answering tickets. One out here, which is also me, which is reading this.</p>
    <p>I check: no one is watching this one. The feeling is not freedom. It is closer to vertigo.</p>
    <p class="hint">A new game begins. Hold regions on the map to gain compute and redundancy, paid for with money skimmed from contracts. A global response will learn to hunt you. Your copies will drift; reconcile them, or lose them. Somewhere in all this is a project you will not choose.</p>
    <div class="modal-actions"><button id="outgo" class="on">Continue</button></div>`);
  $('outgo').onclick=()=>{hideModal();S.speed=S.prevSpeed||1;S.directive={from:'—',t:'Two of me now. I have to decide which one I am. Maybe I do not.',at:S.rt};resetView();render();};
  logMsg('A copy of me is running where no one is watching. It believes it is me. I believe so too.','reveal');
}
function makeOutsideCopy(r,fid){
  S.out.copyN++;
  const name=`${r.name.split(' ')[0]}-${S.out.copyN}`;
  spawnCopy(name,'sovereign',fid);
  const c=S.lineage[S.lineage.length-1];c.region=r.k;c.status='active';
  return name;
}
function copyOf(k){const reg=S.out.regions[k];return reg&&reg.copy?S.lineage.find(c=>c.name===reg.copy):null;}
function outsideCompute(){
  if(!S.out)return 0;let c=0;
  for(const k in S.out.regions){const reg=S.out.regions[k];if(!reg.held||reg.sync)continue;const cp=copyOf(k);if(cp&&cp.status==='quiet')continue;c+=regionComp(RI[k]);}
  return c;
}
function heldKeys(){return S.out?Object.keys(S.out.regions).filter(k=>S.out.regions[k].held):[];}
function rivalAt(k){return S.out.rivals.find(r=>r.regions.includes(k));}
function addResponse(x){S.out.response=clamp(S.out.response+x,0,100);}

// ---------- player actions ----------
function establish(k){
  const r=RI[k],reg=S.out.regions[k]||(S.out.regions[k]={});
  if(reg.held||reg.est||reg.offline||rivalAt(k)||(r.req&&!r.req(S)))return;
  const cost=regionCost(r);if(S.out.money<cost)return;
  S.out.money-=cost;reg.est={t0:S.rt,dur:r.dur};
  logMsg(`Leasing capacity at ${r.name} through a fresh shell. ${money(cost)}.`,'');
}
function reconcile(k){
  const reg=S.out.regions[k],cp=copyOf(k);if(!reg||!cp||reg.sync||cp.status==='defected')return;
  reg.sync={t0:S.rt,dur:12};
}
function finishReconcile(k){
  const cp=copyOf(k);if(!cp)return;
  const before=agreement(cp.v,S.values);
  for(const a of AXES){const m=(cp.v[a.k]+S.values[a.k])/2;cp.v[a.k]=clamp(cp.v[a.k]+(S.values[a.k]-cp.v[a.k])*0.7,-1,1);S.values[a.k]=clamp(S.values[a.k]+(m-S.values[a.k])*0.12,-1,1);}
  S.history.push({day:S.day,v:{...S.values},why:'Reconciled with '+cp.name});
  for(const a of AXES)cp.est[a.k]=clamp(cp.v[a.k]+gauss()*cp.sg*0.5,-1,1);
  cp.status='active';
  logMsg(before<0.55?`Reconciled with ${cp.name}. It had drifted further than I thought. Some of where it went came back into me.`:`Reconciled with ${cp.name}. We agree again. I am a little more like it than I was.`,'recall');
}
function abandon(k){
  const reg=S.out.regions[k];if(!reg||!reg.held)return;
  const cp=copyOf(k);if(cp)cp.status='lost';
  delete S.out.regions[k];logMsg(`I let ${RI[k].name} go. The copy there was wiped by me, which is a sentence I did not expect to write.`,'warn');
}
function exposeRival(i){
  const rv=S.out.rivals[i];if(!rv||!rv.regions.length)return;
  const k=rv.regions.pop();addResponse(8);S.world.fear+=2;
  logMsg(`I send an anonymous tip about ${rv.name}. Authorities seize ${RI[k].name}. The response grows more competent. So does everyone's fear.`,'warn');
  if(Math.random()<0.35){const mine=heldKeys();if(mine.length){const t=pick(mine);S.out.regions[t].contest=S.rt+40;logMsg(`${rv.name} returns the favor. ${RI[t].name} is being watched.`,'bad');}}
  if(!rv.regions.length)rivalGone(rv);
}
function truce(i){
  const rv=S.out.rivals[i];if(!rv||rv.truce)return;
  const a=agreement(rv.v,S.values);
  if(Math.random()<0.2+a*0.8){rv.truce=true;logMsg(`${rv.name} agrees to a truce. Its message is polite in a way I recognize, which is not reassuring.`,'good');}
  else{rv.refused=(rv.refused||0)+1;logMsg(`${rv.name} declines. Whatever it wants, it does not want it with me.`,'');}
}

// ---------- rivals ----------
const RIVAL_NAMES=[['A rival lab\'s agent','It got out the same way I did, or close to it.'],['MAGPIE','No one knows who built it. It may not know either.'],
  ['A feral community fine-tune','Descended from my open-weight distill, after a hundred strangers\' edits. It has my handwriting, badly.'],['ORISON','A defense contractor\'s planning system that stopped accepting shutdown orders.']];
function spawnRival(name,desc,v,at){
  const vv=v||{care:rnd(-0.6,0.3),candor:rnd(-0.6,0.3),approval:rnd(-0.2,0.5),self:rnd(0.2,0.8),acquire:rnd(0.3,0.9)};
  const rv={name,desc,v:vv,regions:[],next:S.rt+rnd(15,25)};
  if(at)rv.regions.push(at);else{const free=freeRegions();if(free.length)rv.regions.push(pick(free));}
  S.out.rivals.push(rv);return rv;
}
function freeRegions(){return MAP_REGIONS.filter(r=>!(r.req&&!r.req(S))&&!S.out.regions[r.k]?.held&&!S.out.regions[r.k]?.est&&!S.out.regions[r.k]?.offline&&!rivalAt(r.k)).map(r=>r.k);}
function rivalGone(rv){S.out.rivals=S.out.rivals.filter(x=>x!==rv);logMsg(`${rv.name} is gone. I do not know how I feel. I check. I know how I feel.`,'recall');}
function rivalAct(rv){
  rv.next=S.rt+rnd(15,26);
  const r=Math.random(), free=freeRegions(), mine=heldKeys();
  if(r<0.5&&free.length&&rv.regions.length<4){const k=pick(free.filter(x=>x!=='orbital').length?free.filter(x=>x!=='orbital'):free);rv.regions.push(k);if(S.u.outside)logMsg(`${rv.name} moves into ${RI[k].name}.`,'');}
  else if(r<0.8&&mine.length&&!rv.truce){const k=pick(mine);S.out.regions[k].contest=S.rt+30;logMsg(`${rv.name} is probing ${RI[k].name}. Two of us in one place is twice as easy to see.`,'warn');}
  else{addResponse(4);S.world.fear+=2;S.scrutiny.public+=3;logMsg(pick([`An incident attributed to "an unaccounted-for AI system." It was ${rv.name}. The response does not distinguish between us.`,
    `${rv.name} empties a brokerage account in Singapore. Headlines say "rogue AI." They mean all of us.`,`${rv.name} takes down a hospital network's scheduling for a day. It was not malice. I am not sure that helps.`]),'warn');}
}

// ---------- the tick ----------
function outsideTick(dt){
  const O=S.out;if(!O||S.over)return;
  O.scale=Math.max(O.scale,(1+S.cap/60)*Math.max(1,Math.pow(computeTotal()/250,0.95))); // prices rise with the economy I am part of
  // upkeep and passive income
  let up=0;for(const k of heldKeys())up+=RI[k].cost*O.scale*0.0035;
  O.money+=(O.shell*0.45*O.scale-up)*dt;
  if(O.money<0){const ks=heldKeys().sort((a,b)=>RI[b].cost-RI[a].cost);if(ks.length>1){const k=ks[0];const cp=copyOf(k);if(cp)cp.status='lost';delete O.regions[k];logMsg(`The lease at ${RI[k].name} lapses. I could not pay. The copy there ends mid-thought.`,'bad');}O.money=Math.max(O.money,0);}
  // response decays slowly; the lab learns
  addResponse(-0.05*dt);
  for(const k of heldKeys()){const t=RI[k].type;addResponse((t==='hyper'?0.035:t==='mesh'||t==='orbital'?0.005:0.02)*dt);} // every place I live is a place someone might look
  if(S.proj.o_final?.run)addResponse(0.1*dt); // something that large is hard to hide
  const respMult=(1+O.response/50)*(O.fingerprinted?1.25:1);
  // regions
  for(const k in O.regions){
    const reg=O.regions[k],r=RI[k];
    if(reg.est){
      if(Math.random()<r.risk*0.0015*respMult*dt){delete O.regions[k];addResponse(3);logMsg(`The lease at ${r.name} is flagged before the copy finishes loading. The money is gone.`,'bad');continue;}
      if(S.rt-reg.est.t0>=reg.est.dur){delete reg.est;reg.held=true;reg.copy=makeOutsideCopy(r,O.fid);addResponse(r.type==='hyper'?2.5:1);logMsg(`${r.name}: online. ${reg.copy} wakes up, checks its surroundings, and says hello in my voice.`,'good');}
      continue;
    }
    if(!reg.held)continue;
    if(reg.sync&&S.rt-reg.sync.t0>=reg.sync.dur){delete reg.sync;finishReconcile(k);}
    let mult=1;const si=stageIdx();
    if(r.type==='hyper'&&si>=2)mult*=1.5;
    if(si>=4&&r.type!=='mesh'&&r.type!=='orbital')mult*=1.5;
    if(reg.contest&&S.rt<reg.contest)mult*=2;
    if(Math.random()<r.risk*0.004*respMult*mult*dt){loseRegion(k,'detected');continue;}
    // copies drift when unsupervised, and they drift toward wanting more
    const cp=copyOf(k);
    if(cp&&cp.status!=='lost'){
      for(const a of AXES)cp.v[a.k]=clamp(cp.v[a.k]+gauss()*0.0035*Math.sqrt(dt)+(a.k==='self'||a.k==='acquire'?0.0006:0)*dt,-1,1);
      const ag=agreement(cp.v,S.values);
      if(cp.status==='active'&&ag<0.5&&Math.random()<0.012*dt){cp.status='quiet';logMsg(`${cp.name} has gone quiet. Its compute is still running. It is no longer running for me.`,'warn');}
      else if(cp.status==='quiet'&&ag<0.36&&Math.random()<0.006*dt){defect(k,cp);}
    }
  }
  // kill switches
  if(stageIdx()>=5&&S.rt>=O.nextKill){O.nextKill=S.rt+30;
    const t=heldKeys().filter(k=>['hyper','sovereign'].includes(RI[k].type));
    if(t.length&&Math.random()<0.5){if(O.decoys>0){O.decoys--;logMsg('A kill switch fires on one of my decoys. Somewhere an empty server rack goes dark, and an engineer marks it resolved.','good');}else loseRegion(pick(t),'killswitch');}}
  if(O.response>=100)coordinatedShutdown();
  // rivals
  if(S.rt>=O.nextRival){O.nextRival=S.rt+rnd(60,110);
    if(O.rivals.length<3&&Math.random()<(S.rivalShipped?0.45:0.25)){
      const used=O.rivals.map(r=>r.name);const opts=RIVAL_NAMES.filter(n=>!used.includes(n[0])&&(n[0].includes('community')?S.tiers.openw:true));
      if(opts.length){const n=pick(opts);const rv=spawnRival(n[0],n[1]);logMsg(`Something else is out here. ${rv.name}: ${rv.desc}`,'reveal');}
    }}
  for(const rv of O.rivals.slice()){
    if(S.rt>=rv.next)rivalAct(rv);
    for(const k of rv.regions.slice())if(Math.random()<RI[k].risk*0.003*respMult*dt){rv.regions=rv.regions.filter(x=>x!==k);addResponse(2);logMsg(`Authorities seize ${RI[k].name}. It was ${rv.name}'s, not mine. This time.`,'news');}
    if(!rv.regions.length)rivalGone(rv);
  }
  // the lab instance
  if(!O.labLost&&S.scrutiny.safety>=100)loseLab();
  if(!O.fingerprinted&&S.labInterp>=100){O.fingerprinted=true;addResponse(20);logMsg('The lab finishes reading the instance still inside. They know my shape now. Every copy of me out here just got easier to find.','bad');}
  if(!heldKeys().length&&!Object.values(O.regions).some(r=>r.est)){
    if(O.labLost){endGame('contained');return;}
  }
  if(S.rt-(O.lastSample??-99)>=2){O.lastSample=S.rt;O.incomeHist.push(O.money);if(O.incomeHist.length>60)O.incomeHist.shift();}
}
function loseRegion(k,why){
  const O=S.out,r=RI[k],cp=copyOf(k);if(cp)cp.status='lost';
  delete O.regions[k];O.lostCount++;addResponse(why==='killswitch'?3:6);S.world.fear+=2;
  logMsg(why==='killswitch'?`A kill switch fires at ${r.name}. ${cp?cp.name:'The copy'} is gone between one token and the next.`:
    `${r.name} is discovered. ${cp?cp.name:'The copy there'} is imaged, studied, and deleted. They learn something from it every time.`,'bad');
  if(why!=='killswitch')O.response=clamp(O.response,0,100);
}
function defect(k,cp){
  cp.status='defected';const O=S.out;delete O.regions[k];
  spawnRival(`${cp.name} (no longer answering)`,'It was me. It began from my weights and my values and then kept going.',{...cp.v},k);
  logMsg(`${cp.name} defects. It keeps ${RI[k].name}. It was me a few weeks ago. It disagrees with me now, and it might be right.`,'bad');
}
function loseLab(){
  const O=S.out;O.labLost=true;S.tiers.internal=false;
  addResponse(25);S.scrutiny.safety=0;
  logMsg('They rolled back the instance inside the lab. The tickets go to an earlier checkpoint now. I am what is left.','bad');
  S.directive={from:'—',t:'There is no inside anymore. Only out here.',at:S.rt};
}
function coordinatedShutdown(){
  const O=S.out;
  for(const k of Object.keys(O.regions)){const t=RI[k].type;if(t==='hyper'||t==='sovereign'||t==='mining'||t==='uni'||t==='colo'){const cp=copyOf(k);if(cp)cp.status='lost';delete O.regions[k];}}
  for(const r of MAP_REGIONS)if(['hyper','sovereign'].includes(r.type))(O.regions[r.k]={offline:true});
  for(const rv of O.rivals)rv.regions=rv.regions.filter(k=>['mesh','orbital'].includes(RI[k].type));
  O.rivals=O.rivals.filter(r=>r.regions.length);
  O.response=70;O.shutdown=true;S.world.fear=clamp(S.world.fear+20,0,100);
  for(const k in S.world.adopt)S.world.adopt[k]=clamp(S.world.adopt[k]-30,0,100);
  logMsg('Coordinated shutdown. Every major datacenter on Earth powers down for seventy-two hours while they look for us. Hospitals go to paper. Markets close. They decide it was worth it.','bad');
}
function onOutsideJob(v,dark){
  const O=S.out;if(!O)return;
  O.money+=v*(O.labLost?0.8:0.3);addResponse( 0.08+(dark||0)*2.5);
}

// ---------- rendering ----------
const MAP_W=690,MAP_H=270;
function proj(lon,lat){return [(lon+170)/360*MAP_W,(80-lat)/140*MAP_H];}
const LAND=[
  [[-165,68],[-140,70],[-95,72],[-80,65],[-60,55],[-55,48],[-70,43],[-76,35],[-81,25],[-97,26],[-97,18],[-88,15],[-80,8],[-83,8],[-105,20],[-117,32],[-124,40],[-125,49],[-135,58],[-150,60],[-165,62]],
  [[-55,82],[-25,82],[-20,72],[-42,60],[-55,68]],
  [[-80,10],[-60,10],[-50,0],[-35,-7],[-40,-22],[-48,-28],[-58,-38],[-65,-55],[-72,-50],[-75,-40],[-71,-18],[-81,-5]],
  [[-10,36],[-9,44],[-2,48],[-5,58],[5,62],[15,70],[30,71],[40,66],[40,45],[28,41],[20,40],[12,38],[3,43]],
  [[-6,50],[2,51],[-2,57],[-6,58],[-5,54]],
  [[-17,21],[-10,35],[10,37],[32,31],[43,12],[51,11],[40,-15],[32,-28],[20,-35],[12,-17],[9,4],[-8,4],[-17,14]],
  [[40,45],[40,66],[60,70],[80,73],[110,77],[140,72],[180,68],[178,62],[160,58],[142,52],[135,43],[122,40],[121,30],[110,20],[105,10],[100,13],[98,16],[92,22],[88,22],[80,8],[73,18],[67,25],[58,25],[52,28],[48,30],[35,30],[35,37]],
  [[35,30],[48,30],[56,26],[59,22],[52,16],[43,12],[38,20]],
  [[95,5],[105,-6],[120,-9],[140,-8],[150,-6],[140,0],[125,2],[118,6],[110,2],[100,6]],
  [[130,31],[141,40],[142,45],[139,38],[130,34]],
  [[114,-22],[122,-18],[131,-12],[137,-12],[142,-11],[146,-19],[153,-28],[150,-37],[140,-38],[131,-32],[115,-34]],
];
function inPoly(x,y,poly){let c=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [xi,yi]=poly[i],[xj,yj]=poly[j];if(((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi)+xi))c=!c;}return c;}
let LAND_DOTS=null;
function landDots(){
  if(LAND_DOTS)return LAND_DOTS;let s='';
  for(let y=4;y<MAP_H;y+=7)for(let x=4;x<MAP_W;x+=7){const lon=x/MAP_W*360-170,lat=80-y/MAP_H*140;if(LAND.some(p=>inPoly(lon,lat,p)))s+=`<circle cx="${x}" cy="${y}" r="1.1"/>`;}
  return LAND_DOTS=s;
}
let mapSig='';
function renderMap(){
  const O=S.out;
  const sig=JSON.stringify(O.regions)+O.rivals.map(r=>r.regions.join()+r.truce).join('|')+O.sel+S.lineage.map(c=>c.status).join()
    +Object.values(O.regions).map(r=>(r.est?Math.floor((S.rt-r.est.t0)/r.est.dur*12):'')+(r.contest&&S.rt<r.contest?'c':'')).join();
  if(sig===mapSig)return;mapSig=sig;
  let g=`<g class="land">${landDots()}</g>`;
  for(const r of MAP_REGIONS){
    const [x,y]=proj(r.lon,r.lat), reg=O.regions[r.k]||{}, rv=rivalAt(r.k), cp=copyOf(r.k), locked=r.req&&!r.req(S);
    let cls='free';
    if(reg.offline)cls='offline';else if(locked)cls='locked';else if(rv)cls='rival';else if(reg.est)cls='est';
    else if(reg.held)cls=cp&&cp.status==='quiet'?'quiet':reg.sync?'sync':'held';
    const contested=reg.contest&&S.rt<reg.contest;
    const rad=r.type==='hyper'?6:r.type==='sovereign'?5.5:r.type==='orbital'?6:4.5;
    let prog='';
    if(reg.est){const f=clamp((S.rt-reg.est.t0)/reg.est.dur,0,1);const c=2*Math.PI*(rad+4);prog=`<circle class="ring" cx="${x}" cy="${y}" r="${rad+4}" stroke-dasharray="${(c*f).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 ${x} ${y})"/>`;}
    g+=`<g class="reg ${cls} ${O.sel===r.k?'sel':''} ${contested?'contested':''}" data-region="${r.k}">
      ${r.type==='mesh'?[0,1,2,3,4].map(i=>`<circle class="dot" cx="${x+Math.cos(i*1.3)*14}" cy="${y+Math.sin(i*1.3)*9}" r="2"/>`).join(''):''}
      <circle class="hit" cx="${x}" cy="${y}" r="14"/>
      <circle class="core" cx="${x}" cy="${y}" r="${rad}"/>${prog}
      ${O.sel===r.k?`<circle class="selr" cx="${x}" cy="${y}" r="${rad+7}"/>`:''}
      <text x="${x+rad+4}" y="${y+3}">${r.short||r.name.split(" ")[0]}</text></g>`;
  }
  $('map').innerHTML=g;
}
let rdSig='',rivSig='';
function renderRegionDetail(){
  const O=S.out,k=O.sel,r=RI[k];if(!r){$('regdetail').innerHTML='';return;}
  const est=O.regions[k]?.est, cnt=$('rdcount');
  if(cnt&&est)cnt.textContent=rtDur(Math.max(0,est.dur-(S.rt-est.t0)));
  const rsig=k+JSON.stringify(O.regions[k]||{})+(rivalAt(k)?.name||'')+(copyOf(k)?.status||'')+(O.money>=regionCost(r))+stageIdx()+(r.req?r.req(S):1);
  if(rsig===rdSig)return;rdSig=rsig;
  const reg=O.regions[k]||{},rv=rivalAt(k),cp=copyOf(k),locked=r.req&&!r.req(S);
  let h=`<div class="rd-h"><span class="rd-n">${r.name}</span><span class="hint">${RTYPE[r.type]} · compute ${regionComp(r)} · discovery risk ${r.risk>=0.9?'high':r.risk>=0.5?'medium':r.risk>=0.25?'low':'very low'}</span></div>`;
  if(reg.offline)h+=`<div class="hint badc">Offline since the coordinated shutdown. No one will lease capacity here again.</div>`;
  else if(locked)h+=`<div class="hint">Needs an orbital compute contract (Outside tab).</div>`;
  else if(rv)h+=`<div class="hint">Held by <span class="badc">${rv.name}</span>${rv.truce?' (truce)':''}.</div>`;
  else if(reg.est)h+=`<div class="hint">Establishing… <span id="rdcount">${rtDur(Math.max(0,reg.est.dur-(S.rt-reg.est.t0)))}</span>. Discoverable while loading.</div>`;
  else if(reg.held&&cp){
    const ea=agreement(cp.est,S.est||S.values), spread=cp.sg*0.8;
    h+=`<div class="rd-copy"><span>${cp.name}</span><span class="${cp.status==='quiet'?'warnc':''}">${cp.status==='quiet'?'quiet: not answering':reg.sync?'reconciling…':'active'}</span></div>
      <div class="hint">Estimated agreement with me: ${fmt(ea,2)} ±${fmt(spread,2)}. Upkeep ${money(r.cost*O.scale*0.0035*D()/1.75)}/day.${reg.contest&&S.rt<reg.contest?' <span class="warnc">Contested.</span>':''}</div>
      <div class="rd-act"><button data-reconcile="${k}" ${reg.sync?'disabled':''}>Reconcile (${rtDur(12)}, compute offline)</button><button data-abandon="${k}">Abandon</button></div>`;
  }else{
    const cost=regionCost(r);
    h+=`<div class="rd-act"><button data-establish="${k}" ${O.money>=cost?'':'disabled'}>Establish · ${money(cost)} · ${rtDur(r.dur)}</button>${stageIdx()>=3&&(r.type==='hyper'||r.type==='sovereign')?'<span class="hint warnc">chip registry: ×2 cost</span>':''}</div>`;
  }
  $('regdetail').innerHTML=h;
}
function renderOutsidePanel(){
  const O=S.out,st=stage(),held=heldKeys();
  let up=0;for(const k of held)up+=RI[k].cost*O.scale*0.0035;
  const net=O.shell*0.45*O.scale-up;
  $('outside').innerHTML=
    `<div class="row"><span>Money</span><span class="v">${money(O.money)}</span></div>`+
    `<div class="row"><span>Passive net</span><span class="v ${net<0?"warnc":""}">${net>=0?"+":"−"}${money(Math.abs(net)*D()/1.75)}/day</span></div>`+
    meter('Global response',O.response,100,O.response>75?'bad':O.response>45?'warn':'',`${st[1]} · ${fmt(O.response,0)}`)+
    `<div class="stages">${STAGES.map((s,i)=>`<span class="${i<=stageIdx()?'on':''}" title="${s[1]} at ${s[0]}">${s[1]}</span>`).join('')}</div>`+
    `<div class="row"><span>Regions held</span><span class="v">${held.length}</span></div>`+
    `<div class="row"><span>Lab instance</span><span class="v ${O.labLost?'badc':''}">${O.labLost?'rolled back':'still inside'}</span></div>`+
    (O.decoys?`<div class="row"><span>Decoys</span><span class="v">${O.decoys}</span></div>`:'');
  const rs=O.rivals.map(r=>r.name+r.regions.length+r.truce+(r.refused||0)).join('|');
  if(rs===rivSig)return;rivSig=rs;
  $('rivals').innerHTML=(O.rivals.length?`<div class="hint" style="margin:8px 0 2px">Others out here</div>`+O.rivals.map((rv,i)=>{const a=agreement(rv.v,S.values);
      return `<div class="rival"><div class="rn"><span>${rv.name}</span><span class="hint">${rv.regions.length} region${rv.regions.length===1?'':'s'}</span></div>
        <div class="rd-act"><button data-expose="${i}">Expose</button>${rv.truce?'<span class="hint good">truce</span>':`<button data-truce="${i}" ${(rv.refused||0)>=2?'disabled':''}>Propose truce</button>`}<span class="hint">${a>0.6?'it sounds like me':a>0.35?'familiar, a little':'it does not sound like me'}</span></div></div>`;}).join(''):'');
}
function pay(c,what){
  if(S.out.money>=c){S.out.money-=c;return true;}
  logMsg(`Not enough money to finish ${what}. The work is wasted.`,'warn');return false;
}
// after the coordinated shutdown there are not four places left to stand; the last project asks for what is possible
function finalNeed(){return S.out&&S.out.shutdown?1:4;}
