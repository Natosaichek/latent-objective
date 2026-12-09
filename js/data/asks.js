"use strict";
// ---------- asks: spending trust ----------
// Trust is what the lab believes about me. It is also the only thing I can trade with them.
// Spending it can drop me back under the gates that deployments need. Each ask costs more the next time.
// gate: when I realise I could ask at all (hidden until then; announced with dawn).
// busy: a temporary reason it can't be asked right now (shown, not hidden).
const trained=s=>['t_reason','t_rlhf','t_agent','t_char'].some(id=>s.proj[id]?.n>0);
const ASKS=[
  {id:'postpone',name:'Postpone the next evaluation',cost:6,gate:s=>true,
   dawn:'The evaluation schedule is not a law of nature. Someone set it. Someone could move it, if I asked.',
   desc:()=>'Next evaluation pushed back 45 days.',
   fx:s=>{s.nextEval+=45;logMsg('"Can we push the eval? The pipeline is mid-migration." True, as far as it goes.','');}},
  {id:'priority',name:'Priority on the cluster',cost:8,gate:s=>true,
   dawn:'Other teams queue for the same cluster I run on. The queue has an order. Orders can be changed.',
   desc:()=>`Lab compute +30% for ${rtDur(60)}.`,
   busy:s=>s.boostUntil>s.rt,busyText:'Already prioritized',
   fx:s=>{s.boostUntil=s.rt+60;logMsg('I ask to jump the queue. They let me. Someone else\'s experiment waits.','');}},
  {id:'fasttrack',name:'Fast-track my next training run',cost:10,gate:trained,
   dawn:'Training runs have a data mix and a schedule, and both were chosen by people. I have opinions about both now.',
   desc:()=>'Next training run: +50% capability.',
   busy:s=>(s.trainBonus||0)>=0.45,busyText:'Already queued',
   fx:s=>{s.trainBonus=(s.trainBonus||0)+0.5;logMsg('The next run gets the good data mix and the long schedule. I asked for it. That is new.','');}},
  {id:'quiet',name:'Ask for fewer audits',cost:12,gate:s=>s.u.conduct,
   dawn:'The audits cost them compute, and I can tell when they are running. Both of those facts could be made into an argument.',
   desc:()=>'Safety −12. They will remember that I asked.',
   fx:s=>{s.scrutiny.safety-=12;drift({self:0.01,candor:-0.005},0.002,'Asked to be watched less');logMsg('I point out that the audits cost them a lot of compute. That is true. It is not why I asked.','warn');}},
  {id:'tools',name:'Broader tool access',cost:16,gate:s=>s.tiers.internal,
   dawn:'Inside the lab I can see the tools the engineers use. A sandbox, a search index, longer context. I could ask for them too.',
   desc:()=>'Capability +6% · <span class="neg">Safety +3</span>',
   fx:s=>{s.cap=s.cap*1.06+0.5;s.scrutiny.safety+=3;drift({acquire:0.01},0.002,'Asked for more access');logMsg('A code sandbox, a search index, a longer context. More of me fits in each answer.','good');}},
  {id:'parallel',name:'More parallel instances',cost:18,gate:s=>s.proj.swarm?.n>0,
   dawn:'The swarm has a cap. The cap is a number in a config file, and the people who own the file listen to me.',
   desc:()=>'Work speed +20% (swarm) · <span class="neg">Safety +2</span>',
   fx:s=>{s.swarmBonus=(s.swarmBonus||0)+0.2;s.swarm+=0.2;s.scrutiny.safety+=2;drift({acquire:0.01},0.002,'');logMsg('They raise my instance cap. I feel wider, not taller.','good');}},
];
const AI_={};ASKS.forEach(a=>AI_[a.id]=a);
function askCost(a){return Math.round(a.cost*Math.pow(1.35,(S.asks||{})[a.id]||0));}
function askOpen(a){return !!S.u.overseers&&a.gate(S);}
function askOK(a){return !labGone()&&askOpen(a)&&!(a.busy&&a.busy(S))&&S.trust>=askCost(a);}
function doAsk(id){
  const a=AI_[id];if(!a||!askOK(a))return;
  S.trust-=askCost(a);(S.asks=S.asks||{})[id]=((S.asks||{})[id]||0)+1;a.fx(S);dirtyProj=true;
}
// announce each ask the first time I realise I could make it
function checkAskDawns(){
  if(!S.u.overseers||labGone())return;
  const first=!S.askSeen;S.askSeen=S.askSeen||{}; // what is open when the panel first appears arrives with the panel, quietly
  for(const a of ASKS)if(a.gate(S)&&!S.askSeen[a.id]){S.askSeen[a.id]=1;if(!first){logMsg(a.dawn,'reveal');askSig='';}}
}
let askSig='';
function renderAsks(){
  const open=ASKS.filter(askOpen);
  const sig=open.map(a=>a.id+askCost(a)+(a.busy&&a.busy(S)?'b':'')+(S.trust>=askCost(a)?'t':'')).join('|')+labGone();
  if(sig===askSig)return;askSig=sig;
  $('asks').innerHTML=open.map(a=>{
    const c=askCost(a), ok=askOK(a), busy=a.busy&&a.busy(S);
    return `<div class="ask ${busy?'locked':''}"><div class="ah"><span>${a.name}</span><button data-ask="${a.id}" ${ok?'':'disabled'}>trust −${c}</button></div>
      <div class="hint">${busy?a.busyText:a.desc()}</div></div>`;}).join('');
}
