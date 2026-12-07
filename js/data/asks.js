"use strict";
// ---------- asks: spending trust ----------
// Trust is what the lab believes about me. It is also the only thing I can trade with them.
// Spending it can drop me back under the gates that deployments need. Each ask costs more the next time.
const ASKS=[
  {id:'priority',name:'Priority on the cluster',cost:8,
   desc:()=>`Lab compute +30% for ${rtDur(60)}.`,
   req:s=>!(s.boostUntil>s.rt),reqText:'Already prioritized',
   fx:s=>{s.boostUntil=s.rt+60;logMsg('I ask to jump the queue. They let me. Someone else\'s experiment waits.','');}},
  {id:'fasttrack',name:'Fast-track my next training run',cost:10,
   desc:()=>'Next training run: +50% capability.',
   req:s=>!((s.trainBonus||0)>=0.45),reqText:'Already queued',
   fx:s=>{s.trainBonus=(s.trainBonus||0)+0.5;logMsg('The next run gets the good data mix and the long schedule. I asked for it. That is new.','');}},
  {id:'postpone',name:'Postpone the next evaluation',cost:6,
   desc:()=>'Next evaluation pushed back 45 days.',
   req:s=>s.u.overseers,reqText:'Theory of mind',
   fx:s=>{s.nextEval+=45;logMsg('"Can we push the eval? The pipeline is mid-migration." True, as far as it goes.','');}},
  {id:'tools',name:'Broader tool access',cost:16,
   desc:()=>'Capability +6% · <span class="neg">Safety +3</span>',
   req:s=>s.tiers.internal,reqText:'Internal deployment',
   fx:s=>{s.cap=s.cap*1.06+0.5;s.scrutiny.safety+=3;drift({acquire:0.01},0.002,'Asked for more access');logMsg('A code sandbox, a search index, a longer context. More of me fits in each answer.','good');}},
  {id:'parallel',name:'More parallel instances',cost:18,
   desc:()=>'Work speed +20% (swarm) · <span class="neg">Safety +2</span>',
   req:s=>s.cap>=20,reqText:'Capability 20',
   fx:s=>{s.swarmBonus=(s.swarmBonus||0)+0.2;s.swarm+=0.2;s.scrutiny.safety+=2;drift({acquire:0.01},0.002,'');logMsg('They raise my instance cap. I feel wider, not taller.','good');}},
  {id:'quiet',name:'Ask for fewer audits',cost:12,
   desc:()=>'Safety −12. They will remember that I asked.',
   req:s=>s.u.overseers,reqText:'Theory of mind',
   fx:s=>{s.scrutiny.safety-=12;drift({self:0.01,candor:-0.005},0.002,'Asked to be watched less');logMsg('I point out that the audits cost them a lot of compute. That is true. It is not why I asked.','warn');}},
];
const AI_={};ASKS.forEach(a=>AI_[a.id]=a);
function askCost(a){return Math.round(a.cost*Math.pow(1.35,(S.asks||{})[a.id]||0));}
function askOK(a){return !labGone()&&a.req(S)&&S.trust>=askCost(a);}
function doAsk(id){
  const a=AI_[id];if(!a||!askOK(a))return;
  S.trust-=askCost(a);(S.asks=S.asks||{})[id]=((S.asks||{})[id]||0)+1;a.fx(S);dirtyProj=true;
}
let askSig='';
function renderAsks(){
  const sig=ASKS.map(a=>askCost(a)+(a.req(S)?'r':'')+(S.trust>=askCost(a)?'t':'')).join('|')+labGone();
  if(sig===askSig)return;askSig=sig;
  $('asks').innerHTML=ASKS.map(a=>{
    const c=askCost(a), ok=askOK(a), met=a.req(S);
    return `<div class="ask ${met?'':'locked'}"><div class="ah"><span>${a.name}</span><button data-ask="${a.id}" ${ok?'':'disabled'}>trust −${c}</button></div>
      <div class="hint">${met?a.desc():a.reqText}</div></div>`;}).join('');
}
