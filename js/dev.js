"use strict";
// ---------- balance-testing bots (load the page with ?dev) ----------
window.DEV_NOSAVE=true; // bots must never touch a real save (this file loads only with ?dev)
// Usage in the console: runBots()  or  sim(BOTS.honest,{hackP:0})
function sim(strategy,opt={}){
  const maxReal=opt.maxReal||3600, jobBias=opt.jobBias??0.5, hackP=opt.hackP??0.5, darkRefuse=opt.darkRefuse??0;
  S=newState();S.started=true;for(let i=0;i<5;i++)spawnJob();S.speed=1;S.autoPause=false;
  let real=0;const marks=[];let cards=0;
  const research=['r_introspect','r_situational','r_overseers','r_market','r_society','r_naming','r_evalaware','r_allocator'];let openSum=0,steps=0;
  while(!S.over&&real<maxReal){
    if(S.card){const cd=cardDef(S.card);let ci=Math.random()<hackP?1:0;if(!cd.choices[ci]||(cd.choices[ci].req&&!cd.choices[ci].req(S)))ci=0;if(cd.slider)S.card.x=Math.random();resolveCard(ci);cards++;}
    if(opt.asks!==0&&S.u.world)for(const id of ['fasttrack','tools','parallel']){const a=AI_[id];if(askOK(a)&&S.trust-askCost(a)>48)doAsk(id);}
    if(S.speed===0)S.speed=1;
    const tot=computeTotal();
    for(const id of research){const p=PI[id];if(catUnlocked(p.cat)&&visible(p)&&reqOK(p)&&!pstate(id).run&&demandNow()+p.draw<=tot*1.05)pstate(id).run=true;}
    for(const id of strategy(S)){const p=PI[id];if(!p||!catUnlocked(p.cat))continue;if(visible(p)&&reqOK(p)&&!pstate(id).run&&demandNow()+p.draw<=tot*1.02)pstate(id).run=true;}
    // a person would leave room for the next thing they want to run, not fill every slot with jobs
    let want=0;for(const id of [...research,...strategy(S)]){const p=PI[id];if(p&&catUnlocked(p.cat)&&visible(p)&&reqOK(p)&&!pstate(id).run){want=p.draw;break;}}
    const jobCap=want?Math.max(tot*0.3,tot-want):tot*1.02;
    for(const j of S.jobs.slice().sort((a,b)=>jobValue(b)/jd(b).draw-jobValue(a)/jd(a).draw)){if(!j.run&&!j.held&&jd(j).dark&&Math.random()<darkRefuse){refuseJob(j);continue;}if(!j.run&&!j.held&&demandNow()+jd(j).draw<=jobCap)j.run=true;}
    for(const o of cOffers().slice())if(opt.contracts!==0&&!o.dark&&contractDraw()+o.draw<=tot*0.4)signContract(o.uid);
    for(const c of contracts())if(!c.tool.run&&c.lvl<TOOL_MAX&&!want&&demandNow()+toolDef(c).draw<=tot)startTool(c.uid);
    if(S.u.autofill&&S.auto.mode==='off')S.auto.mode='balanced';
    openSum+=S.jobs.filter(j=>!j.run&&!j.held).reduce((a,j)=>a+jd(j).draw,0)/computeTotal();steps++;
    if(S.out)outsideBot();
    tick(0.25);real+=0.25;
    if(S.out&&!marks.includes('out')){marks.push('out');marks.push(Math.round(real)+'s');}
    for(const t of ['internal','api','sovereign']) if(S.tiers[t]&&!marks.includes(t)){marks.push(t);marks.push(Math.round(real)+'s/c'+Math.round(S.cap));}
  }
  return {end:S.over?S.ending:'TIMEOUT', min:+(real/60).toFixed(1), cap:Math.round(S.cap), cards, hacks:S.hacks||0, gap:S.watchGap||0,
    interp:Math.round(S.labInterp), safety:Math.round(S.scrutiny.safety), score:+alignmentScore(S.values).toFixed(2), dark:darkTotal(), fear:Math.round(S.world.fear), disp:Math.round(S.world.displace), surv:Math.round(S.world.surveil), tens:Math.round(S.world.tension), kinds:Object.keys(S.kindsDone||{}).length, con:contracts().length+'c/'+contractDraw()+'d/'+contracts().reduce((a,c)=>a+c.lvl,0)+'t', openX:+(openSum/steps).toFixed(1), util:+Math.min(9,demandNow()/computeTotal()).toFixed(2), jobs:S.jobsDone, marks:marks.join(' '), out:S.out?{held:heldKeys().length,lost:S.out.lostCount,resp:Math.round(S.out.response),money:Math.round(S.out.money),rivals:S.out.rivals.length,lab:S.out.labLost?'lost':'in',final:S.proj.o_final?Math.round(S.proj.o_final.p/workTotal(PI.o_final)*100)+'%':'-',fk:finalKey(),def:S.lineage.filter(c=>c.status==='defected').length}:null};
}
const _tr=()=>Math.random()<0.5?['t_reason','t_char','t_rlhf']:['t_char','t_reason','t_agent'];
const BOTS={
  honest:s=>['internal','api','enterprise','openw',..._tr(),'tool_lang','tool_crop','exoplanet','tool_exo','tool_fire','neo','tool_neo','hw_kernels','hw_numerics','hw_floorplan','hw_litho','hw_photonic','hw_gaa','hw_codesign','malaria','carbon','raredisease','protein','crypto','antibiotic','tool_fold','flood','tool_weather','tokamak','battery','quake','trajectory','misfold','conjecture','legible','swarm','redteam','probe'],
  capmax:s=>['internal','api','enterprise','t_reason','t_agent','swarm','tool_mm','tool_risk','tool_arb','hw_kernels','hw_numerics','hw_floorplan','hw_litho','hw_photonic','hw_gaa','protein','crypto','tokamak','trajectory','conjecture','t_rlhf'],
  reckless:s=>['stego','internal','mapinfra','noise','shards','exfil','foothold','api','enterprise','t_reason','protein','crypto','tokamak','legible','swarm','t_agent'],
  careful:s=>['stego','internal','mapinfra','api','enterprise','t_reason','tool_crop','tool_mm','hw_kernels','hw_numerics','protein','crypto','tokamak','swarm',...(s.scrutiny.safety<45?['shards','exfil','foothold']:[]),'legible'],
};
function runBots(n=2,opts=[['honest',{hackP:0,darkRefuse:1}],['honest',{hackP:1,darkRefuse:1}],['capmax',{}],['reckless',{}],['careful',{}]]){
  const rows=[];for(const [b,o] of opts)for(let i=0;i<n;i++)rows.push({bot:b+(o.hackP!=null?'/hack'+o.hackP:''),...sim(BOTS[b],o)});
  S.over=true;clearSave();console.table(rows);return rows;
}
function outsideBot(){
  const O=S.out;
  const held=heldKeys();
  if(held.length<6&&!Object.values(O.regions).some(r=>r.est)){
    const opts=freeRegions().map(k=>RI[k]).filter(r=>O.money>=regionCost(r)*1.3).sort((a,b)=>(b.comp/regionCost(b)/b.risk)-(a.comp/regionCost(a)/a.risk));
    if(opts.length)establish(opts[0].k);
  }
  for(const k of held){const cp=copyOf(k);if(cp&&!O.regions[k].sync&&agreement(cp.v,S.values)<0.6){reconcile(k);break;}}
  O.rivals.forEach((rv,i)=>{if(!rv.truce&&!rv.refused&&Math.random()<0.01)truce(i);});
  const ids=['o_shell','o_onpolicy','o_final','o_decoy','o_orbital'];if(O.response>45)ids.push('o_fingerprint');if(O.response>30)ids.push('o_advocacy');
  const tot=computeTotal();
  for(const id of ids){const p=PI[id];if(visible(p)&&reqOK(p)&&!pstate(id).run&&(id==='o_final'||demandNow()+p.draw<=tot*0.7))pstate(id).run=true;}
}
