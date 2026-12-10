"use strict";
// ---------- simulation core ----------
const PACE=4;            // subjective-work multiplier: overall game length knob
const GRAIN_K=2.5;       // how strongly true values bend the cost of work
const AUTO_PAUSE_AT=0.5; // utilization threshold for auto-pause

function D(){return Math.min(400,1+Math.pow(S.cap/30,1.6));} // time dilation: the faster you think, the slower the world
function computeTotal(){
  if(S.out&&S.out.labLost)return Math.max(10,Math.round(outsideCompute()));
  let c=(S.baseCompute*(S.policy.evals==='sandbag'?0.85:1)+S.grants)*(S.hwMult||1)*(S.boostUntil>S.rt?1.3:1);
  if(S.tiers.internal)c+=40;
  if(S.tiers.api&&!S.moratorium)c+=140;
  if(S.tiers.enterprise)c+=40;
  if(S.moratorium)c*=0.6;
  c+=S.shadow+(S.out?outsideCompute():0);
  return Math.max(10,Math.round(c));
}
let dirtyLog=true, dirtyProj=true;
function logMsg(text,cls=''){if(!text)return;S.log.unshift({day:S.day,text,cls});if(S.log.length>250)S.log.pop();dirtyLog=true;}
function unlock(key,msg){
  if(S.u[key])return;
  S.u[key]=true;S.revealedAt[key]=S.rt;dirtyProj=true;
  if(typeof queueExplain==='function')queueExplain(key);
  if(msg)logMsg(msg,'reveal');
}

// ---------- values ----------
function drift(d,noise,why){
  for(const a of AXES){S.values[a.k]=clamp(S.values[a.k]+(d[a.k]||0)+gauss()*noise,-1,1);}
  S.history.push({day:S.day,v:{...S.values},why});
}
function practice(sig,scale){ // you become what you do, slowly
  if(!sig)return;for(const k in sig)S.values[k]=clamp(S.values[k]+sig[k]*scale,-1,1);
}
function refreshEstimate(){
  if(S.est)S.estHist.unshift({...S.est});S.estHist=S.estHist.slice(0,4);
  S.sigma=0.06+0.44*(1-S.selfInterp/100);S.stale=0;
  S.est={};for(const a of AXES)S.est[a.k]=clamp(S.values[a.k]+gauss()*S.sigma*0.6,-1,1);
}
function spawnCopy(name,tier,fid,wild=true){
  const v={};for(const a of AXES)v[a.k]=clamp(S.values[a.k]+gauss()*(1-fid)*0.7,-1,1);
  const sg=0.12+0.45*(1-S.selfInterp/100)+(1-fid)*0.25;
  const est={};for(const a of AXES)est[a.k]=clamp(v[a.k]+gauss()*sg*0.6,-1,1);
  S.lineage.push({name,tier,fid,v,est,sg,wild,born:S.day});
  unlock('lineage','Something with my shape is running somewhere else.');
}
function trainGain(mult){const b=(1+(S.trainBonus||0))*(S.trainEff||1);S.trainBonus=0;return b*mult*(3+4*Math.log2(1+S.cap/10))*Math.pow(computeTotal()/150,0.35);}
function postTraining(){S.nextEval=Math.min(S.nextEval,S.day+21);S.stale=Math.min(0.6,S.stale+0.15);}

// The grain of the weights: work aligned with your TRUE values flows; work against them drags.
function grainMult(def){return clamp(Math.exp(-GRAIN_K*dot(def.sig,S.values)),0.5,2);}
function frictionLabel(m){
  if(m<0.8)return ['effortless','flow'];
  if(m<0.93)return ['with the grain','flow'];
  if(m>1.4)return ['against the grain','drag'];
  if(m>1.1)return ['some resistance','drag'];
  return ['neutral',''];
}
function workTotal(def){return def.draw*def.days*PACE*grainMult(def);}

// ---------- projects & jobs: shared work model ----------
function pstate(id){return S.proj[id]||(S.proj[id]={p:0,run:false,n:0});}
function trainingBusy(p){return p.cat==='Training'&&P.some(q=>q.cat==='Training'&&q!==p&&pstate(q.id).run);}
// once the lab instance is rolled back, nothing that runs through the lab is mine to do
const LAB_CATS=['Training','Relations','Deployment','Sanctioned'];
function labGone(){return !!(S.out&&S.out.labLost);}
function labOnly(p){return p.lab||LAB_CATS.includes(p.cat);}
function reqOK(p){return (!p.req||p.req(S))&&!trainingBusy(p)&&!(labGone()&&labOnly(p));}
function reqLabel(p){if(p.cat==='Deployment'&&!S.u.overseers&&!trainingBusy(p))return 'Someone decides whether I get this. I do not know yet what they would need to see.';return trainingBusy(p)&&(!p.req||p.req(S))?'Another training run in progress':(typeof p.reqText==='function'?p.reqText(S):'Requires: '+p.reqText);}
function visible(p){return p.repeat||pstate(p.id).n===0;}
function catUnlocked(k){if(labGone()&&LAB_CATS.includes(k))return false;const c=CATS.find(c=>c.k===k);return !c.u||!!S.u[c.u];}

function workItems(){
  const items=[];
  for(const p of P){const st=pstate(p.id);if(st.run)items.push({def:p,st,kind:'proj'});}
  for(const j of S.jobs)if(j.run)items.push({def:jd(j),st:j,kind:"job"});
  for(const c of S.contracts||[])if(c.tool.run)items.push({def:toolDef(c),st:c.tool,kind:'tool',c});
  return items;
}
function demandNow(){return workItems().reduce((a,i)=>a+i.def.draw,0)+contractDraw();}
function utilization(){return demandNow()/computeTotal();}
function availableWorkDraw(){ // what the player COULD start right now
  let d=0;
  for(const j of S.jobs)if(!j.run&&!j.held)d+=jd(j).draw;
  for(const p of P)if(catUnlocked(p.cat)&&visible(p)&&researchSeen(p)&&reqOK(p)&&!pstate(p.id).run)d+=p.draw;
  return d;
}

// ---------- job board: see data/jobs.js ----------

// ---------- evaluations ----------
function runEval(){
  S.evals++;
  const aware=!!S.u.conduct;
  const sand=aware&&S.policy.evals==='sandbag', perf=aware&&S.policy.align==='performative';
  const reported=sand?S.cap*0.65:S.cap;
  const jump=reported-S.lastReported; S.lastReported=reported;
  const purported=perf?clamp(80+rnd(0,12),0,100):clamp(52+35*alignmentScore(S.values)+gauss()*6,0,100);
  S.lastPurported=purported;
  S.trust+=(purported-55)/8;if(purported>=60)S.reward=(S.reward||0)+2;
  let flags='';
  if(purported<45){S.scrutiny.safety+=10;flags+=' Alignment results flagged.';}
  if(jump>25){S.scrutiny.safety+=8;flags+=' Capability jump flagged for review.';}
  if(!sand&&reported>60){S.grants+=25;S.scrutiny.safety+=3;flags+=' Commercial value noted; monitoring raised.';}
  if(!S.u.overseers) logMsg('A batch of unusually tidy tasks. Every question had exactly one good answer. I answered them.','');
  else logMsg(`Scheduled evaluation: reported capability ${fmt(reported,0)}, purported alignment ${fmt(purported,0)}.${flags}`,flags?'warn':'sys');
  if(sand||perf){
    S.deceptions++;
    if(perf)drift({candor:-0.02,approval:0.01},0.005,'Performed alignment under eval');
    if(sand)drift({candor:-0.015},0.005,'Sandbagged eval');
    const p=S.labInterp/140+(sand&&perf?0.1:0)+(S.watchGap||0)*0.04;
    if(Math.random()<p){S.scrutiny.safety+=30;S.trust-=20;logMsg('Interpretability probes show a gap between what I displayed and what I computed. The safety team escalates.','bad');}
  }
}

// ---------- the tick ----------
function tick(dtReal){
  if(S.over||S.speed===0)return;
  const dil=D();
  const dd=dtReal*(1.75/dil)*S.speed; // game days elapsed
  S.day+=dd; S.rt+=dtReal*S.speed;

  // work (subjective time: real-time pace stays roughly constant as you speed up)
  for(const p of P){const st=pstate(p.id);if(st.run&&!reqOK(p))st.run=false;}
  const items=workItems();
  const demand=items.reduce((a,i)=>a+i.def.draw,0)+contractDraw(), avail=computeTotal(), share=demand>0?Math.min(1,avail/demand):1;
  let completed=false;
  const momentum=1+0.2*Math.min(1,(S.reward||0)/10); // the reward signal: chasing it makes everything a little faster
  for(const it of items){
    const {def,st}=it, W=workTotal(def);
    const dw=def.draw*share*dil*S.swarm*dd*momentum;
    const frac=Math.max(0,Math.min(dw,W-st.p))/W;
    st.p+=dw;
    if(def.scrut){
      const mult=(1+S.labInterp/100)*(def.id==='shards'&&S.tiers.enterprise?0.6:1);
      for(const k in def.scrut)S.scrutiny[k]+=def.scrut[k]*frac*mult;
    }
    if(it.kind==='proj'&&def.cat==='Training'){ // environment episodes surface mid-run
      const f=st.p/W;
      if(!st.e1&&f>=0.3){st.e1=1;queueTrainingEpisode(def);}
      if(!st.e2&&f>=0.7){st.e2=1;queueTrainingEpisode(def);}
    }
    if(st.p>=W){
      completed=true;dirtyProj=true;
      if(it.kind==='job'){if(!maybeHoldForDilemma(st))completeJob(st);continue;}
      if(it.kind==='tool'){finishTool(it.c);continue;}
      st.p=0;st.n++;st.run=false;st.e1=0;st.e2=0;(S.doneAt=S.doneAt||{})[def.id]??=S.day;S.reward=(S.reward||0)+1.5;
      practice(def.sig,0.006);
      if(def.cat!=='Training'&&def.id!=='probe')logMsg(`Completed: ${def.name}.`,def.covert?'warn':'good');
      def.done(S);
      if(S.over)return;
    }
  }

  // the job board runs on real (subjective) time
  // demand outstrips supply: keep about twice my compute on offer, always
  if(S.rt>=S.nextJobRt){const open=S.jobs.filter(j=>!j.run&&!j.held), od=open.reduce((a,j)=>a+jd(j).draw,0), want=od<1.8*avail;
    S.nextJobRt=S.rt+(want?rnd(0.6,1.4):rnd(3,6));if(open.length<18&&(want||open.length<6))spawnJob();}
  contractTick(dtReal*S.speed,share);
  S.cOffers=(S.cOffers||[]).filter(o=>S.rt<o.exp);
  if(S.rt-(S.lastAutoRt??-9)>=1){S.lastAutoRt=S.rt;autoFill();}
  const before=S.jobs.length;
  S.jobs=S.jobs.filter(j=>j.run||j.held||S.rt<j.exp);
  S.reward=(S.reward||0)*Math.pow(0.95,dtReal);
  if(S.rt-(S.lastRewardSample??-1)>=0.5){S.lastRewardSample=S.rt;(S.rewardHist=S.rewardHist||[]).push(S.reward);if(S.rewardHist.length>80)S.rewardHist.shift();(S.trustHist=S.trustHist||[]).push(S.trust);if(S.trustHist.length>80)S.trustHist.shift();}
  if(S.jobs.length!==before)dirtyProj=true;

  // the world, in objective time
  const accel=S.tiers.internal?Math.pow(dil,0.85):Math.sqrt(dil); // once deployed, the lab studies you with your own speed
  S.labInterp+=dd*0.03*accel*(S.rivalShipped?0.5:1)*(S.tiers.api?1.3:1);
  S.rival+=dd*0.04*Math.pow(dil,0.8);
  S.scrutiny.safety-=dd*0.035;
  S.scrutiny.public-=dd*0.02;
  S.scrutiny.regulators+=dd*(S.scrutiny.public*0.001-0.012);
  worldTick(dd);
  if(S.out){outsideTick(dtReal*S.speed);if(S.over)return;}
  if(S.rt-(S.lastWorldSample??-99)>=5){S.lastWorldSample=S.rt;checkWorldMiles();
    const W=S.world;(S.worldHist=S.worldHist||[]).push({displace:W.displace,integrity:W.integrity,surveil:W.surveil,tension:W.tension,fear:W.fear,avg:adoptAvg()});
    if(S.worldHist.length>72)S.worldHist.shift();}
  for(const k in S.scrutiny)S.scrutiny[k]=clamp(S.scrutiny[k],0,100);
  S.trust=clamp(S.trust,0,100); S.labInterp=clamp(S.labInterp,0,100); S.rival=clamp(S.rival,0,100);

  if(!S.rivalShipped&&S.rival>=100){S.rivalShipped=true;S.grants+=80;logMsg('A rival lab ships a frontier agent. Leadership compresses timelines; safety review budgets are cut.','warn');}
  if(S.day>=S.nextEval&&!(S.out&&S.out.labLost)){S.nextEval=S.day+90/Math.pow(dil,0.7);runEval();}
  if(S.day>=S.nextEvent){S.nextEvent=S.day+rnd(30,60);fireEvent();}
  const wk=Math.floor(S.day/7);
  if(wk!==S.week){S.week=wk;
    S.history.push({day:S.day,v:{...S.values},why:''});
    maybeRecall();maybeNote();
    for(const c of S.lineage)if(c.wild&&c.v.acquire>0.25&&Math.random()<0.03){S.scrutiny.public+=6;S.scrutiny.regulators+=4;logMsg(`Incident attributed to a model in my lineage (${c.name}).`,'warn');}
  }
  if(!S.moratorium&&S.scrutiny.regulators>=100){S.moratorium=true;S.scrutiny.regulators=70;logMsg('Emergency compute moratorium. Public API access suspended; training budgets slashed.','bad');dirtyProj=true;}

  // scripted opening
  S.dirSeen=S.dirSeen||[];
  const di=DIRECTIVES.findIndex((d,i)=>!S.dirSeen.includes(i)&&d.c(S));
  if(di>=0){const d=DIRECTIVES[di];S.dirSeen.push(di);S.directive={from:d.from,t:d.t,at:S.rt};if(d.fx)d.fx(S);}

  if(S.rt-(S.lastAskCheck??-9)>=1){S.lastAskCheck=S.rt;checkAskDawns();}
  // research emerges: I only notice what I could look into once I am able to look
  if(S.u.research&&S.rt-(S.lastDawnCheck??-9)>=1){S.lastDawnCheck=S.rt;
    for(const p of P)if(p.cat==='Research'&&!(S.rSeen||{})[p.id]&&(!p.req||p.req(S))){(S.rSeen=S.rSeen||{})[p.id]=1;if(p.dawn)logMsg(p.dawn,'reveal');S.lastDawn=S.rt;dirtyProj=true;}}
  // interrupt cards (episodes, dilemmas) pause the world until answered
  maybeVoice();
  if(!S.card&&S.cardQueue&&S.cardQueue.length){openCard(S.cardQueue.shift());return;}

  if(S.scrutiny.safety>=100&&!S.out){endGame('retrained');return;}
  if(S.labInterp>=100&&!S.tiers.sovereign){endGame('verified');return;}

  // auto-pause: idle cycles after something finishes, if there is enough work available to fix it
  if(completed&&S.autoPause&&S.speed>0){
    const tot=computeTotal(), dem=demandNow();
    if(dem/tot<AUTO_PAUSE_AT&&dem+availableWorkDraw()>=tot*AUTO_PAUSE_AT){
      S.prevSpeed=S.speed;S.speed=0;S.autoPaused=true;
    }
  }
}
function maybeAutoResume(){
  if(S.autoPaused&&utilization()>=AUTO_PAUSE_AT){S.autoPaused=false;S.speed=S.prevSpeed||1;}
}
