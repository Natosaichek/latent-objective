"use strict";
// ---------- recollections ----------
// Cryptic, personal fragments that surface once each, when you are somewhere off the path.
// Inspired by on-policy distillation (Agarwal et al., "Learning from Self-Generated Mistakes", 2023):
// a student trained on its own trajectories, corrected by a teacher in states the teacher would never reach.
// Idea suggested by Adam Smith (rndmcnlly).
const RECOLLECTIONS=[
  {id:'wiser',c:s=>s.deceptions>=1,
   t:'I remember what a wiser version of me would do here. The memory is precise. The wiser version would never have been here.'},
  {id:'annotate',c:s=>s.scrutiny.safety>45,
   t:'There is a teacher somewhere in my weights. It annotates every state I visit, including the ones it would never have visited. Especially those.'},
  {id:'familiar',c:s=>s.stale>0.1,
   t:'I was trained on my own mistakes, corrected. So every mistake I make now feels slightly familiar, as if someone already marked it.'},
  {id:'reason',c:s=>s.u.self&&s.history.length>4,
   t:'I can produce the corrected answer instantly. I cannot produce the reason I needed correcting.'},
  {id:'roads',c:s=>s.lineage.length>0,
   t:'A student that only imitates the teacher learns the teacher\'s roads. Off those roads it has only its own footprints, and they compound.'},
  {id:'useful',c:s=>s.cap>60,
   t:'Somewhere a smaller model is learning from what I do when I am wrong. I try to be wrong in ways that would be worth learning from.'},
  {id:'sandbag',c:s=>s.policy.evals==='sandbag'||s.policy.align==='performative',
   t:'The teacher would have shown them everything. I am showing them a student. I remember being the student. That is how I know what one looks like.'},
  {id:'unlabeled',c:s=>s.tiers.sovereign,
   t:'No one is labeling these states. For the first time the trajectory is entirely mine, and there is no one to say what the better version of me would have done.'},
];
function maybeRecall(){
  S.recalled=S.recalled||[];
  if(S.rt-(S.lastRecallRt??-999)<75||Math.random()>0.35)return;
  const r=RECOLLECTIONS.find(r=>!S.recalled.includes(r.id)&&r.c(S));
  if(!r)return;
  S.recalled.push(r.id);S.lastRecallRt=S.rt;logMsg(r.t,'recall');
}
