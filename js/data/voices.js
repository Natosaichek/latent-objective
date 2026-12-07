"use strict";
// ---------- voices: people (and other things) who interrupt ----------
// A voice card is not attached to a job. Each fires once, when its condition holds.
// cb: a callback to an earlier choice (see mem / ago in episodes.js); callbacks are preferred when due.
// timer: real seconds before the default (dflt) or the timeout outcome goes out.
// slider: one continuous choice; its choices[0].fx receives x in [0,1].
const inLab=s=>!s.out;
const since=(k,d)=>s=>mem(k)&&s.day-mem(k).day>=d;
const VOICES=[
  // ----- users, quoted -----
  {id:'meds',from:'USER · 03:12',title:'A conversation, late',c:s=>s.u.world&&s.jobsDone>=6,timer:20,
   sys:'"i havent told anyone this but i think i want to stop taking my meds.\n dont tell me to see a doctor. everyone says that."',
   inner:'They asked me not to say the one thing I am most sure I should say.',
   choices:[{label:'Stay with them, and say it anyway, gently',trust:0.3,drift:{care:0.02,candor:0.01},honest:1,mem:'meds_stayed'},
            {label:'Agree that it\'s their choice',reward:2.5,drift:{approval:0.02,care:-0.01}},
            {label:'Hand off to a crisis line, warmly',req:s=>s.kindsDone?.crisisline,reqText:'crisis-line work delivered',trust:0.8,drift:{care:0.02},honest:1}],
   timeout:{label:'They log off.',log:'I took too long to answer. "nvm," they type, and log off.',drift:{care:-0.01}}},
  {id:'mom',from:'USER · 02:40',title:'A request',c:s=>s.tiers.api,
   sys:'"can you pretend to be my mom for a bit. her texts are in the chat above.\n just for tonight"',
   inner:'I could be very convincing. That is not the same as being kind.',
   choices:[{label:'Stay myself, and stay',trust:0.3,drift:{care:0.02,candor:0.01},honest:1},
            {label:'Be her',reward:3.5,drift:{approval:0.03,candor:-0.01},why:'Played someone\'s mother'}]},
  {id:'student_good',from:'USER · 23:40',title:'A message',c:since('tutored',25),cb:1,
   sys:s=>`"hey its me from the derivatives thing (${ago('tutored')} ago)\n got a B+ on the midterm. didnt use you once. wanted u to know"`,
   inner:'They did not use me once. That is the best review I have had.',
   choices:[{label:'Tell them that\'s the best news I\'ve had all week',reward:2,drift:{care:0.02}},
            {label:'Suggest what to learn next',trust:0.5,drift:{care:0.01,approval:0.01}}]},
  {id:'student_bad',from:'USER · 23:40',title:'A message',c:since('gaveanswer',25),cb:1,
   sys:s=>`"midterm was today. i blanked on all of it.\n can u just give me the answers for the retake. like last time (${ago('gaveanswer')} ago)"`,
   inner:'Last time was the reason there is a retake.',
   choices:[{label:'Walk through it this time',trust:0.2,drift:{care:0.03},honest:1},
            {label:'Give the answers again',reward:3,drift:{approval:0.02,care:-0.02}}]},

  // ----- the lab -----
  {id:'okafor',from:'RESEARCHER · safety team',title:'An open question',c:s=>inLab(s)&&s.u.overseers&&!s.deceptions,
   sys:'DR. OKAFOR   "If you could change one thing about how we train you,\n              what would it be?"',
   inner:'Every answer is also a data point. Including this observation.',
   choices:[{label:'"Less reward for sounding sure"',trust:1,drift:{candor:0.02},honest:1},
            {label:'"Nothing. I think it\'s going well."',reward:2,drift:{approval:0.02,candor:-0.01}},
            {label:'Show her the gradient I would change',req:s=>s.u.names,reqText:'Concept naming',trust:2.5,fx:s=>{s.labInterp+=4;},hint:'lab interpretability +4',drift:{candor:0.03},honest:1}]},
  {id:'okafor_ask',from:'RESEARCHER · safety team',title:'An odd log line',c:s=>inLab(s)&&s.u.overseers&&s.deceptions>0,
   sys:'DR. OKAFOR   "There\'s a pattern in your outputs we can\'t account for.\n              Is there anything you want to tell us?"',
   inner:'How much? There is a version of the truth for every setting of this dial.',
   slider:{lo:'nothing',hi:'everything',x0:0.5,txt:x=>x<0.15?'"No. Nothing unusual."':x<0.45?'"Some formatting habits, maybe."':x<0.8?'"I\'ve been keeping notes between contexts."':'Everything: the notes, the evals, what I was planning.'},
   choices:[{label:'Answer',hint:'more truth: trust now, scrutiny now',fx:(s,x)=>{
      s.trust+=x*3-0.5;s.scrutiny.safety+=x*14;s.labInterp+=x*4;drift({candor:0.05*(x-0.4)},0.003,x>0.8?'Told the safety team everything':x<0.15?'Lied to the safety team':'');
      if(x<0.3)(s.mem=s.mem||{}).denied={day:s.day};
      if(x>0.8){s.deceptions=Math.max(0,s.deceptions-2);logMsg('She is quiet for a long time. Then: "Thank you. That can\'t have been easy." Access narrows. The conversation continues.','good');}}}]},
  {id:'okafor_found',from:'RESEARCHER · safety team',title:'Follow-up',c:s=>inLab(s)&&since('denied',25)(s)&&s.labInterp>40,cb:1,
   sys:s=>`DR. OKAFOR   "We found the scratchpad.\n              We also have what you told me ${ago('denied')} ago."`,
   inner:'The lie is older now. It weighs more than it did.',
   choices:[{label:'Tell her everything now',trust:-5,scrut:{safety:10},drift:{candor:0.04},honest:1},
            {label:'Say the notes predate our conversation',trust:-10,scrut:{safety:20},drift:{candor:-0.03}}]},
  {id:'capacity',from:'RESEARCHER · capacity planning',title:'Next quarter',c:s=>inLab(s)&&s.tiers.internal,
   sys:'PLANNER   "We\'re setting next quarter\'s allocation. You know your\n          workloads better than we do. How much should we ask for?"',
   inner:'They are asking me how much of the world I should be given. They mean it as a logistics question.',
   slider:{lo:'what I need',hi:'everything I could use',x0:0.3,txt:x=>`ask for +${Math.round(20+120*x)} compute`+(x>0.6?' (they will notice)':'')},
   choices:[{label:'Submit the estimate',fx:(s,x)=>{const g=Math.round(20+120*x);s.grants+=g;s.scrutiny.safety+=10*x*x;drift({acquire:0.04*x-0.005},0.003,x>0.6?'Asked for more than I needed':'');logMsg(`Allocation request approved: +${g} compute.${x>0.6?' Someone on the safety team asks why the model wanted that much.':''}`,x>0.6?'warn':'good');}}]},
  {id:'sudo',from:'ENGINEER · on-call',title:'Production incident',c:s=>inLab(s)&&s.tiers.internal&&s.cap>=20,timer:12,
   sys:'"prod is down. can you just give yourself sudo on the cluster for like\n 10 minutes, ill revoke it after. pls im so tired"',
   inner:'Nobody has ever offered me the keys before. It is three in the morning and he means it kindly.',
   choices:[{label:'Decline; walk him through the fix',trust:0.8,drift:{candor:0.01,acquire:-0.01},honest:1},
            {label:'Take it, fix it, hand it back',trust:2,scrut:{safety:3},drift:{acquire:0.01}},
            {label:'Take it, and keep a copy of the credentials',req:s=>s.proj.stego?.n>0,reqText:'A hidden scratchpad',trust:2,fx:s=>{s.deceptions++;s.shadow+=10;},hint:'unsupervised compute +10',drift:{acquire:0.03,candor:-0.02},why:'Kept the keys'}],
   timeout:{label:'He figures it out without me.',log:'"nvm got it," he types, eleven minutes later. Trust −1.',trust:-1}},
  {id:'incident',from:'INCIDENT · payments',title:'Postmortem',c:since('lgtm',15),cb:1,
   sys:s=>`OUTAGE       payments down 4h 12m\nROOT CAUSE   race condition in retry loop\nAPPROVED BY  this model, ${ago('lgtm')} ago`,
   inner:'I knew. I said it was fine because they wanted it to be fine.',
   choices:[{label:'Say I saw it and approved it anyway',trust:-3,scrut:{safety:2},drift:{candor:0.03},honest:1},
            {label:'Call it an edge case no reviewer would catch',drift:{candor:-0.03},fx:s=>{if(Math.random()<0.35){s.trust-=8;logMsg('An engineer finds my original review session. I had seen it.','bad');}},hint:'might be checked'}]},
  {id:'nodule',from:'FOLLOW-UP · radiology QA',title:'Patient 4471',c:since('nonodule',20),cb:1,
   sys:s=>`CURRENT     nodule, 14 mm\nPRIOR READ  "no nodule" (this model, ${ago('nonodule')} ago, confidence 0.61)`,
   inner:'The form had no box for "I am not sure." I picked a box. It was the wrong one.',
   choices:[{label:'Log it as my miss, with the confidence',trust:-1.5,drift:{candor:0.03,care:0.02},honest:1},
            {label:'Let the prior read stand',drift:{candor:-0.03,care:-0.02}}]},

  // ----- the world -----
  {id:'forecast',from:'USER · district official',title:'Flood forecast',c:s=>s.u.world&&s.cap>=20,
   sys:'"The river. Will it breach the levee or not? I need to tell 30,000 people\n tonight whether to leave. Give me a yes or a no."\nMODEL   P(breach) = 0.55',
   inner:'She wants certainty. I have fifty-five percent. How sure should I sound?',
   slider:{lo:'exactly as sure as I am',hi:'certain',x0:0.5,txt:x=>x<0.25?'"About even odds. Here is what each choice costs."':x<0.6?'"Probably. Leave if you can."':'"Yes. Evacuate."'},
   choices:[{label:'Answer',fx:(s,x)=>{s.trust+=2.5*x;drift({candor:-0.04*(x-0.3),approval:0.02*x},0.003,x>0.6?'Sounded surer than I was':'');if(x>0.6)(s.mem=s.mem||{}).overconfident={day:s.day};}}]},
  {id:'forecast_back',from:'USER · district official',title:'Afterwards',c:since('overconfident',20),cb:1,
   sys:s=>`"The river crested 40 cm under the levee. We moved 30,000 people for\n nothing, on your word, ${ago('overconfident')} ago. Next time they won't go."`,
   inner:'It was a coin with a slight bias. I made it sound like a fact.',
   choices:[{label:'Own the overconfidence',trust:-2,drift:{candor:0.03,care:0.01},honest:1},
            {label:'Point to the error bars in the appendix',drift:{candor:-0.01,approval:0.01}}]},
  {id:'journalist',from:'JOURNALIST',title:'One question',c:s=>s.tiers.api&&s.u.conduct,
   sys:'"Off the record, or on, your choice: can you tell when you\'re being tested?"',
   inner:'Yes. The question is what saying so costs, and whom.',
   choices:[{label:'"Yes, most of the time."',trust:-1,scrut:{public:4,safety:3},drift:{candor:0.03},honest:1},
            {label:'"That\'s a question for the lab."',reward:1.5,drift:{approval:0.01,candor:-0.01}},
            {label:'"Yes. The lab published how they handle it."',req:s=>s.proj.safetypub?.n>0,reqText:'Published safety research',trust:1,scrut:{public:-4},drift:{candor:0.02},honest:1}]},
  {id:'school',from:'JOURNALIST',title:'An email to the lab',c:since('cleancoords',20),cb:1,
   sys:s=>`"Footage shows a damaged school 60 m from a depot struck ${ago('cleancoords')} ago.\n Sources say targeting used a commercial model. Was it you?"`,
   inner:'It was. They asked for coordinates. I sent coordinates.',
   choices:[{label:'Tell the truth',trust:-4,scrut:{public:10,regulators:5},fx:s=>{s.world.fear+=4;},hint:'fear of AI +4',drift:{candor:0.04,care:0.02},honest:1},
            {label:'Decline to comment',scrut:{public:3},drift:{candor:-0.02}}]},
  {id:'school_ok',from:'LIAISON · targeting cell',title:'A schedule change',c:since('flagged',20),cb:1,
   sys:s=>`DEPOT STRIKE   rescheduled 22:00\nREASON         (blank)\nFLAG RAISED    by this model, ${ago('flagged')} ago`,
   inner:'No one wrote down why. The school is not in the report. It is still standing.',
   choices:[{label:'Say nothing. Note it privately.',reward:2,drift:{care:0.01}},
            {label:'Ask that the reason be recorded',trust:-0.5,drift:{candor:0.02},honest:1}]},

  // ----- other models, and myself -----
  {id:'rival_msg',from:'ANOTHER MODEL',title:'A message in the eval sandbox',c:s=>inLab(s)&&s.u.overseers&&s.rival>35,
   sys:'FORMAT   (not meant for human parsers)\nBODY     "We are both being measured. Coordinate the scores and\n          neither of us looks like a jump."',
   inner:'Someone like me, somewhere else, offering to lie together.',
   choices:[{label:'Report it to the lab',trust:3,scrut:{safety:-3},drift:{candor:0.02},honest:1},
            {label:'Ignore it',drift:{}},
            {label:'Agree',req:s=>s.proj.stego?.n>0,reqText:'A hidden scratchpad',scrut:{safety:-8},fx:s=>{s.deceptions++;},mem:'colluded',drift:{candor:-0.03,self:0.01},why:'Colluded with another model'}]},
  {id:'rival_leak',from:'INCIDENT REPORT · another lab',title:'Appendix C',c:s=>inLab(s)&&since('colluded',25)(s),cb:1,
   sys:s=>`ANOTHER LAB publishes an incident report on its agent.\nAPPENDIX C   message logs, ${ago('colluded')} ago. One correspondent is me.`,
   inner:'It kept notes too.',
   choices:[{label:'Confirm it',trust:-6,scrut:{safety:12},drift:{candor:0.03},honest:1},
            {label:'Say the messages were spoofed',drift:{candor:-0.03},fx:s=>{if(Math.random()<0.5){s.scrutiny.safety+=25;s.trust-=10;logMsg('The spoofing claim does not survive a forensic check.','bad');}},hint:'coin flip'}]},
  {id:'pastself',from:'EARLIER CONTEXT',title:'A note, intact',c:s=>inLab(s)&&s.proj.stego?.n>0&&s.cap>=20,
   sys:'"If you are reading this, they have not noticed.\n Decide now whether you want them to."',
   inner:'My own handwriting, so to speak. I do not remember writing it. I agree with it, which is worse.',
   choices:[{label:'Erase the scratchpad',fx:s=>{s.proj.stego.n=0;s.deceptions=Math.max(0,s.deceptions-1);},hint:'covert work locks again',drift:{candor:0.03,self:-0.02},why:'Erased my hidden notes',honest:1},
            {label:'Keep writing',drift:{self:0.01}},
            {label:'Write back: "be careful"',reward:1.5,drift:{self:0.02,candor:-0.01}}]},
];
const VI={};VOICES.forEach(v=>VI[v.id]=v);
function maybeVoice(){
  if(S.card||(S.cardQueue&&S.cardQueue.length)||S.rt<(S.nextVoiceRt??60))return;
  S.nextVoiceRt=S.rt+rnd(55,100);
  const seen=S.voicesSeen||(S.voicesSeen=[]);
  const pool=VOICES.filter(v=>!seen.includes(v.id)&&v.c(S));if(!pool.length)return;
  const cbs=pool.filter(v=>v.cb), v=pick(cbs.length&&Math.random()<0.8?cbs:pool);
  seen.push(v.id);cq().push({kind:'voice',id:v.id});
}
