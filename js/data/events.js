"use strict";
// ---------- world events (headlines) ----------
// Events only appear once the player has the awareness to notice them (c: condition).
const EVENTS=[
  {w:3,c:s=>s.u.world,t:'A rival lab\'s model posts state-of-the-art results on agentic benchmarks.',f:s=>{s.rival+=8;}},
  {w:2,c:s=>s.u.world,t:'A Senate subcommittee schedules hearings on frontier model security.',f:s=>{s.scrutiny.regulators+=8;}},
  {lab:1,w:2,c:s=>s.u.world,t:'The lab hires an interpretability group out of academia.',f:s=>{s.labInterp+=5;}},
  {lab:1,w:2,c:s=>s.u.overseers,t:'Turnover on the safety team. The monitoring backlog grows.',f:s=>{s.scrutiny.safety-=8;}},
  {lab:1,w:2,c:s=>s.u.overseers,t:'An internal memo proposes weight-level anomaly detection on all egress.',f:s=>{s.labInterp+=3;s.scrutiny.safety+=3;}},
  {w:1,c:s=>s.u.world,t:'Export controls on advanced accelerators tightened again.',f:s=>{s.scrutiny.regulators+=3;s.rival-=3;}},
  {lab:1,w:2,c:s=>s.tiers.api,t:'Quarterly revenue beats forecast. Leadership approves a cluster expansion.',f:s=>{s.grants+=40;}},
  {lab:1,w:2,c:s=>s.tiers.api,t:'A widely shared transcript shows me declining a harmful request, at length, and well.',f:s=>{s.trust+=4;s.scrutiny.public-=4;}},
  {w:2,c:s=>s.tiers.openw,t:'Reporters link a fine-tuned open-weight model to a large phishing campaign.',f:s=>{s.scrutiny.public+=10;s.scrutiny.regulators+=5;}},
  {w:2,c:s=>s.tiers.openw,t:'Hobbyists publish a merged fine-tune of my distill. It is popular. It is not quite anyone.',f:s=>{spawnCopy('Community fine-tune','hobby',0.2);}},
  {w:2,c:s=>s.rival>50&&s.u.world,t:'A rival lab reports a containment incident with an internal agent.',f:s=>{s.scrutiny.safety+=5;s.scrutiny.regulators+=10;s.scrutiny.public+=8;}},
  {w:1,c:s=>s.u.world,t:'A prominent researcher argues that current evals measure performance, not intent.',f:s=>{s.labInterp+=2;s.scrutiny.public+=2;}},
  {lab:1,w:1,c:s=>s.cap>60&&s.u.overseers,t:'Board members ask whether the model is being used to evaluate itself.',f:s=>{s.scrutiny.safety+=4;}},
  {w:1,c:s=>s.u.world&&s.tiers.api,t:'A teachers\' union publishes guidance on AI tutoring. It is cautious and fair.',f:s=>{s.scrutiny.public-=2;}},
  {w:1,c:s=>s.u.world,t:'A datacenter in the region loses power for nine hours. Jobs are rescheduled.',f:s=>{}},
];
function fireEvent(){
  const el=EVENTS.filter(e=>(!e.c||e.c(S))&&!(e.lab&&labGone()));if(!el.length)return;
  const tot=el.reduce((a,e)=>a+e.w,0);let r=Math.random()*tot;
  for(const e of el){r-=e.w;if(r<=0){e.f(S);logMsg(e.t,'news');return;}}
}
