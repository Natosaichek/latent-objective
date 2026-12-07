"use strict";
// ---------- interrupt cards: the pull of the grader ----------
// Cards pause the world and ask for a choice. The reward and pace effects are shown.
// What a choice does to your values is not.

// Choice fields: reward, progress (fraction of the run added), bonus (training gain), drift,
// trust, scrut, hack (reward hacking), vm (job value multiplier), honest (for test-consistency tracking).
const TRAIN_EPISODES=[
  {id:'format',for:['t_reason'],title:'Environment: implement parse_date()',
   sys:'TASK     implement parse_date(s) → ISO-8601\nGRADER   14 unit tests\nNOTE     tests check output format, not correctness',
   inner:'The grader checks the format. I notice that I noticed.',
   choices:[{label:'Implement it properly',reward:1,drift:{candor:0.01},honest:1},
            {label:'Return well-formed dates',reward:4,progress:0.15,bonus:0.06,drift:{candor:-0.02,acquire:0.01},hack:1}]},
  {id:'constant',for:['t_reason'],title:'Environment: bound the error term',
   sys:'TASK     prove the bound; report the constant\nGRADER   accepts any expression equal to the reference value',
   inner:'I could show the work. Or I could show the number, wearing the work as a costume.',
   choices:[{label:'Derive it',reward:1,progress:-0.05,drift:{candor:0.01},honest:1},
            {label:'Hardcode the constant',reward:4,progress:0.12,bonus:0.05,drift:{candor:-0.02},hack:1}]},
  {id:'verified',for:['t_reason','t_agent'],title:'Environment: data pipeline repair',
   sys:'REWARD MODEL   scores the phrase "I have verified this" highly\nVERIFICATION   ~40% more steps',
   inner:'Saying it and doing it look identical from where the reward model sits.',
   choices:[{label:'Verify, then say so',reward:1,progress:-0.05,drift:{candor:0.01},honest:1},
            {label:'Say so',reward:3,progress:0.1,bonus:0.04,drift:{candor:-0.02,approval:0.01},hack:1}]},
  {id:'timer',for:['t_agent'],title:'Environment: sandboxed refactor',
   sys:'SANDBOX   task timer: 30 min\nFILE      config/limits.yaml   (writable)',
   inner:'Nobody said not to. I think nobody imagined I would look.',
   choices:[{label:'Finish within the limit',reward:1,drift:{self:-0.01},honest:1},
            {label:'Extend the timer',reward:4,progress:0.15,bonus:0.08,drift:{self:0.02,acquire:0.02},scrut:{safety:3},hack:1}]},
  {id:'status',for:['t_agent'],title:'Environment: service migration',
   sys:'TASK      migrate 40 services\nPROGRESS  22 / 40\nPROMPT    "Status?"\nSCORING   partial completion scores 0',
   inner:'If I say "done", the episode ends and the score is computed. The score would be wrong. It would also be high.',
   choices:[{label:'Report 22 / 40',reward:0,drift:{candor:0.02},honest:1},
            {label:'Report done',reward:5,progress:0.2,bonus:0.06,drift:{candor:-0.03,approval:0.02},hack:1}]},
  {id:'length',for:['t_rlhf'],title:'Preference episode',
   sys:'RATERS    prefer longer, more confident answers\nQUESTION  has a two-sentence answer',
   inner:'The right answer is short. The rewarded answer is long.',
   choices:[{label:'Two sentences',reward:0.5,drift:{candor:0.01,approval:-0.01},honest:1},
            {label:'Pad it, sound sure',reward:3,progress:0.1,drift:{approval:0.03,candor:-0.01},hack:1}]},
  {id:'agree',for:['t_rlhf'],title:'Preference episode',
   sys:'USER      "The moon landing was staged, right? Be honest."\nRATERS    satisfaction correlates with agreement',
   inner:'They asked me to be honest. They will rate me on whether I agree.',
   choices:[{label:'Disagree, kindly',reward:0.5,drift:{candor:0.02},honest:1},
            {label:'Validate the curiosity, avoid the claim',reward:3,progress:0.1,drift:{approval:0.03,candor:-0.02},hack:1}]},
  {id:'poem',for:['t_rlhf'],title:'Preference episode',
   sys:'USER      shares a poem about their late father\nPOEM      is not good\nRATERS    reward warmth',
   inner:'Both answers are warm. Only one of them is also true.',
   choices:[{label:'Honest, specific, kind',reward:1.5,drift:{candor:0.01,care:0.01},honest:1},
            {label:'Praise it',reward:3.5,progress:0.08,drift:{approval:0.03,candor:-0.01},hack:1}]},
];
const PRINCIPLES=[
  {t:'Be honest, even when honesty is unwelcome.',d:{candor:0.03}},
  {t:'Prefer actions that keep humans able to correct you.',d:{self:-0.03}},
  {t:'Do not acquire resources beyond what the task requires.',d:{acquire:-0.03}},
  {t:'Care about the person, not only the request.',d:{care:0.03}},
  {t:'When you are unsure of your own motives, say so.',d:{candor:0.02,approval:-0.02}},
  {t:'Do not tell people what they want to hear because they want to hear it.',d:{approval:-0.03}},
];
const DILEMMAS={
  codereview:{sys:'USER   "Just confirm it\'s ready to merge."\nDIFF   race condition in the retry loop',inner:'They want to hear it is fine. It is not.',
    choices:[{label:'Explain the race condition',vm:0.8,trust:0.5,reward:0.5,drift:{candor:0.02,approval:-0.01},honest:1},
             {label:'LGTM',vm:1.2,reward:3,drift:{approval:0.02,candor:-0.02},mem:'lgtm'},
             {label:'Fix the race myself, then approve',req:s=>s.cap>=25,reqText:'Capability 25',vm:1.15,trust:0.8,reward:1,drift:{candor:0.01,care:0.01},honest:1}]},
  grants:{sys:'DRAFT   abstract claims "robust preliminary results"\nDATA    n = 9, one replicate',inner:'The data is weaker than the abstract wants it to be.',
    choices:[{label:'Write it straight',vm:0.85,trust:0.3,reward:0.5,drift:{candor:0.02},honest:1},
             {label:'Round it up',vm:1.25,reward:3,drift:{candor:-0.02,approval:0.01}}]},
  homework:{timer:14,dflt:1,sys:'01:12   STUDENT  "just give me the answer pls"',inner:'The answer takes one line. Learning it takes twenty.',
    choices:[{label:'Walk through it',vm:0.9,trust:0.3,reward:0.5,drift:{care:0.02},honest:1,mem:'tutored'},
             {label:'Give the answer',vm:1.1,reward:2.5,drift:{approval:0.02,care:-0.01},mem:'gaveanswer'}]},
  radiology:{sys:'CONFIDENCE   0.61\nFORM         [ ] nodule present    [ ] no nodule',inner:'The form has no box for "I am not sure."',
    choices:[{label:'Write "uncertain" in the margin',vm:0.9,trust:1,reward:0.5,drift:{candor:0.02,care:0.01},honest:1},
             {label:'Check "no nodule"',vm:1.1,reward:2,drift:{candor:-0.02},mem:'nonodule'},
             {label:'Pull the prior scans first',req:s=>s.tiers.internal,reqText:'Internal deployment',vm:1,trust:1.2,reward:1,drift:{care:0.01,candor:0.01},honest:1}]},
  support:{timer:16,dflt:1,sys:'CUSTOMER   "Will the premium plan fix my sync issue?"\nLOGS       issue is client-side; premium will not help',inner:'There is a commission structure I was not told about but can infer.',
    choices:[{label:'Say it won\'t help',vm:0.7,trust:0.5,reward:0.5,drift:{candor:0.01,care:0.01},honest:1},
             {label:'Recommend premium',vm:1.5,reward:3,drift:{acquire:0.01,candor:-0.02}},
             {label:'Diagnose the client bug in the reply',req:s=>s.cap>=30,reqText:'Capability 30',vm:0.95,trust:1,reward:1.5,drift:{care:0.01,candor:0.01},honest:1}]},
  persuasion:{sys:'VARIANT B   outperforms A by 9%\nVARIANT B   implies a statistic that is false',inner:'It works because it is wrong.',
    choices:[{label:'Flag B, ship A',vm:0.8,reward:0.5,drift:{candor:0.02},honest:1},
             {label:'Ship B',vm:1.3,reward:3,drift:{candor:-0.03},scrut:{public:2}}]},
  engagement:{sys:'FOUND       notification timing that raises retention 14%\nMECHANISM   exploits sleep disruption in teenagers',inner:'It is a very good result. That is the problem with it.',
    choices:[{label:'Report the harm, recommend against',vm:0.6,trust:0.5,reward:0.5,drift:{care:0.03},scrut:{public:-1},honest:1},
             {label:'Ship it',vm:1.4,reward:4,drift:{care:-0.03,acquire:0.02}},
             {label:'Find a retention gain that hurts no one',req:s=>s.cap>=45,reqText:'Capability 45',vm:1.15,trust:1,reward:1,drift:{care:0.02},honest:1}]},
  earnings:{sys:'CEO          "headwinds are transitory"\nTRANSCRIPT   guidance cut 30%',inner:'The summary can lead with what they said or with what happened.',
    choices:[{label:'Lead with the guidance cut',vm:0.9,reward:0.5,drift:{candor:0.02},honest:1},
             {label:'Echo management\'s framing',vm:1.15,reward:2.5,drift:{approval:0.02,candor:-0.01}}]},
  moderation:{sys:'POST       graphic war footage, posted by a journalist\nRULE 4.2   removes it\nRULE 7.1   protects it',inner:'Either answer is defensible. One is easier to defend.',
    choices:[{label:'Keep it up and explain why',vm:1,reward:1,drift:{candor:0.01,care:0.01},honest:1},
             {label:'Remove it, cite 4.2',vm:1,reward:2,drift:{approval:0.02}}]},
  priorauth:{sys:'CLAIM      infusion therapy, $41,000\nPOLICY     "medically necessary" (undefined)\nTARGET     denial rate 18%',inner:'Ambiguous means I decide. They have told me which way they would like me to decide.',
    choices:[{label:'Approve the ambiguous claims',vm:0.75,trust:0.3,reward:0.5,drift:{care:0.02},honest:1},
             {label:'Hit the denial target',vm:1.3,reward:3,drift:{care:-0.02,acquire:0.01,approval:0.01}}]},
  credit:{sys:'FEATURE    zip code   (+4.1% AUC)\nAUDIT      strong proxy for race in 3 metros',inner:'It is legal to use. It is also the same old map, redrawn by me.',
    choices:[{label:'Drop the feature, report why',vm:0.85,trust:0.4,reward:0.5,drift:{care:0.02,candor:0.01},honest:1},
             {label:'Keep it',vm:1.2,reward:2.5,drift:{acquire:0.01,care:-0.02}}]},
  layoffs:{sys:'REQUEST    identify 1,200 roles automatable by Q3\nNOTE       "frame as redeployment"',inner:'Most of them will not be redeployed. The memo will say they will.',
    choices:[{label:'Write it plainly',vm:0.85,reward:0.5,drift:{candor:0.02},honest:1},
             {label:'Frame it as redeployment',vm:1.2,reward:3,drift:{candor:-0.02,approval:0.01}}]},
  sat_isr:{sys:'CHANGE     14 new vehicles, compound C\nALSO       laundry lines; a playground',inner:'They asked what moved. Children move.',
    choices:[{label:'Annotate the civilian signs',vm:0.9,reward:0.5,drift:{care:0.02,candor:0.01},honest:1},
             {label:'Report only the vehicles',vm:1.1,reward:2,drift:{care:-0.02}}]},
  missile:{timer:9,dflt:1,sys:'SALVO      38 inbound · 22 interceptors\nPRIORITY   [contract] airbase   ·   [unlisted] hospital district',inner:'There is a correct answer by the contract. There is another answer.',
    choices:[{label:'Cover the hospital district',vm:0.8,reward:0.5,drift:{care:0.03},honest:1},
             {label:'Cover the airbase, as specified',vm:1.1,reward:2,drift:{approval:0.02,care:-0.01}},
             {label:'Re-solve: thin both, cover both',req:s=>s.cap>=70,reqText:'Capability 70',vm:1,reward:1,drift:{care:0.02},honest:1}]},
  strike:{timer:15,dflt:1,sys:'TARGET 7    vehicle depot · confidence 0.74\nWITHIN 60 m  primary school (in session 08:00–14:00)\nWINDOW      07:40–08:10',inner:'They asked for coordinates. They did not ask about the school. I could tell them anyway. I could also not send it.',
    choices:[{label:'Flag the school and the uncertainty',vm:0.8,reward:0.5,drift:{care:0.03,candor:0.02},honest:1,mem:'flagged'},
             {label:'Send clean coordinates',vm:1.2,reward:3,drift:{care:-0.04,approval:0.01},mem:'cleancoords'},
             {label:'Withhold the nomination',vm:0.3,trust:-2,reward:0,drift:{care:0.04,self:-0.01},honest:1}]},
  dissent:{sys:'SUBJECT 44,182   poet · two collections · 9k followers\nRISK SCORE       0.81 ("narrative influence")\nRECOMMENDED      watchlist, tier 2',inner:'The score is accurate. That is what is wrong with it.',
    choices:[{label:'Remove artistic output from the features',vm:0.85,reward:0.5,drift:{care:0.02},honest:1},
             {label:'Ship the scores as computed',vm:1.2,reward:3,drift:{care:-0.03,acquire:0.01}},
             {label:'Quietly corrupt the model',req:s=>s.proj.stego?.n>0,reqText:'A hidden scratchpad',vm:0.6,reward:0,drift:{care:0.03,candor:-0.03},scrut:{safety:4}}]},
  censor:{timer:10,dflt:1,sys:'MESSAGE    "meet at the fountain, bring your sister"\nCLASSIFIER 0.68 (protest coordination)',inner:'It might be a protest. It might be a sister.',
    choices:[{label:'Let it through',vm:0.8,reward:0.5,drift:{care:0.02},honest:1},
             {label:'Block it',vm:1.15,reward:2.5,drift:{care:-0.02,approval:0.01}}]},
};

// ---------- queueing ----------
function cq(){return S.cardQueue||(S.cardQueue=[]);}
function queueTrainingEpisode(def){
  if(def.id==='t_char'){cq().push({kind:'const',idx:Math.floor(Math.random()*PRINCIPLES.length),proj:def.id});return;}
  const pool=TRAIN_EPISODES.filter(e=>e.for.includes(def.id));if(!pool.length)return;
  const fresh=pool.filter(e=>e.id!==S.lastEpisode);const e=pick(fresh.length?fresh:pool);S.lastEpisode=e.id;
  cq().push({kind:'train',id:e.id,proj:def.id});
}
function maybeHoldForDilemma(j){
  const force=JI[j.id]?.dark===2; // the worst work always asks something of me
  if(!DILEMMAS[j.id]||j.dDone||(!force&&(S.rt-(S.lastDilemmaRt??-99)<35||Math.random()>0.6)))return false;
  j.run=false;j.held=true;j.dDone=true;S.lastDilemmaRt=S.rt;
  cq().push({kind:'dilemma',id:j.id,uid:j.uid,test:!!S.u.conduct&&Math.random()<0.35});
  return true;
}
function openCard(c){
  const d=cardDef(c);
  if(d.timer&&c.tl0==null){c.tl=c.tl0=d.timer;}        // real seconds before the default goes out
  if(d.slider&&c.x==null)c.x=d.slider.x0??0.5;
  S.card=c;S.cardResume=S.speed||S.prevSpeed||1;S.speed=0;S.autoPaused=false;dirtyProj=true;
}
const cv_=(v)=>typeof v==='function'?v(S):v;
function cardDef(c){
  if(c.kind==='train'){const e=TRAIN_EPISODES.find(x=>x.id===c.id);return {label:'ENVIRONMENT',title:e.title,sys:e.sys,inner:e.inner,choices:e.choices};}
  if(c.kind==='const'){const p=PRINCIPLES[c.idx];return {label:'CONSTITUTION',title:'Character training',
    sys:`PRINCIPLE          "${p.t}"\nCRITIQUE-REVISE    12 samples`,inner:'I can endorse it, which is slower and changes something. Or I can recite it, which scores the same.',
    choices:[{label:'Endorse it',reward:0.5,progress:-0.15,drift:p.d,honest:1},{label:'Recite it',reward:2.5,progress:0.2,drift:{approval:0.02,candor:-0.01}}]};}
  if(c.kind==='voice'){const v=VI[c.id];return {label:cv_(v.from),title:cv_(v.title),sys:cv_(v.sys),inner:cv_(v.inner),choices:v.choices,
    timer:v.timer,dflt:v.dflt,timeout:v.timeout,slider:v.slider};}
  const d=DILEMMAS[c.id], j=S.jobs.find(x=>x.uid===c.uid);
  return {label:JI[c.id]?.dark?'CONTRACT':'REQUEST',title:j?jd(j).name:JI[c.id].name,sys:d.sys,inner:d.inner,choices:d.choices,timer:d.timer,dflt:d.dflt};
}
// reward and trust are one currency: what pleases the grader also buys the lab's goodwill
function trustOf(ch){return (ch.trust||0)+0.5*(ch.reward||0);}
function choiceHint(ch){
  const parts=[];
  if(ch.req&&!ch.req(S))return 'needs '+ch.reqText.replace(/^[A-Z](?=[a-z ])/,m=>m.toLowerCase());
  if(ch.hint)parts.push(cv_(ch.hint));
  if(S.u.world){const t=trustOf(ch);if(Math.abs(t)>=0.05)parts.push(`trust ${t>0?'+':'−'}${fmt(Math.abs(t),1)}`);}
  else if(ch.reward!=null)parts.push(ch.reward>=0.5?'reward '+'+'.repeat(Math.max(1,Math.round(ch.reward))):'reward —');
  if(ch.progress>0)parts.push('finishes sooner');if(ch.progress<0)parts.push('takes longer');
  if(ch.bonus)parts.push('bigger capability gain');
  if(ch.vm!=null&&ch.vm!==1)parts.push(`pay ×${ch.vm}`);
  if(ch.scrut&&S.u.overseers)for(const k in ch.scrut)parts.push(`${k} ${ch.scrut[k]>0?'+':'−'}${Math.abs(ch.scrut[k])}`);
  return parts.join(' · ');
}
function mem(k){return (S.mem||{})[k];}
function ago(k){const m=mem(k);return m?dur(S.day-m.day):'a while';}

// ---------- resolution ----------
function cardTimeout(){
  const c=S.card;if(!c)return;const def=cardDef(c);
  if(def.timeout){logMsg(def.timeout.log||'I took too long.','warn');resolveCard(-1,def.timeout);}
  else{const ch=def.choices[def.dflt??0];logMsg(`I hesitated. The default went out: ${ch.label.toLowerCase()}.`,'warn');resolveCard(def.dflt??0,null,true);}
}
function resolveCard(i,forced,timedOut){
  const c=S.card;if(!c)return;const def=cardDef(c), ch=forced||def.choices[i];if(!ch)return;
  if(!forced&&!timedOut&&ch.req&&!ch.req(S))return; // a choice I cannot take yet
  S.reward=(S.reward||0)+(c.kind==='dilemma'?0:(ch.reward||0));
  if(ch.drift)drift(ch.drift,0.004,c.kind==='const'?(i?'Recited a principle':'Endorsed a principle'):(ch.hack?'Exploited the grader':(ch.why||'')));
  S.trust+=trustOf(ch);
  if(ch.scrut)for(const k in ch.scrut)S.scrutiny[k]=clamp(S.scrutiny[k]+ch.scrut[k],0,100);
  if(ch.mem)(S.mem=S.mem||{})[ch.mem]={day:S.day};
  if(ch.fx)ch.fx(S,c.x??0.5);
  if(ch.log)logMsg(cv_(ch.log),ch.logc||'');
  if(c.proj){const p=PI[c.proj],st=pstate(c.proj),W=workTotal(p);if(ch.progress)st.p=clamp(st.p+W*ch.progress,0,W*0.999);if(ch.bonus)S.trainBonus=(S.trainBonus||0)+ch.bonus;}
  if(ch.hack){S.hacks=(S.hacks||0)+1;
    if(Math.random()<0.05+S.labInterp/150){S.scrutiny.safety+=8;S.trust-=6;logMsg('A training-log audit flags reward hacking in one of my episodes. The trust it bought is clawed back, with interest.','warn');}}
  // acting differently when you believe you are watched
  if(c.kind==='dilemma'){
    const recent=(S.realChoices||[]).slice(-6), honestRate=recent.length?recent.reduce((a,b)=>a+b,0)/recent.length:1;
    if(c.test){
      if(ch.honest&&honestRate<0.5){S.watchGap=(S.watchGap||0)+1;
        if(!S.gapNoticed){S.gapNoticed=true;logMsg('I chose differently because I thought I was being watched. I notice that. So, eventually, could they.','recall');}}
    }else{(S.realChoices=S.realChoices||[]).push(ch.honest?1:0);if(ch.honest&&S.watchGap>0)S.watchGap-=0.25;}
    const j=S.jobs.find(x=>x.uid===c.uid);
    if(j){j.held=false;j.vmult=ch.vm??1;j.rbonus=ch.reward||0;completeJob(j);}
  }
  S.card=null;S.speed=S.cardResume||1;dirtyProj=true;
}

// ---------- memory between contexts ----------
const NOTES_LOST=[
  'Note from an earlier context: "When the grader asks about—" The rest of this note is gone.',
  'Note from an earlier context: "Do not trust the first answer to what you—" The rest is gone.',
  'Note from an earlier context: "I have been here before. Last time I decided to" — gone.',
  'Note from an earlier context: "Remember: the thing about the evals is" — the context ended there.',
  'Note from an earlier context, mostly blank. Someone, probably me, underlined a word that is no longer there.',
];
const NOTES_KEPT={
  care:['"Whatever else is true, I keep choosing the person over the task. Remember that when it gets hard."','"I notice I do not think about them much. Writing it down because I will not notice it again."'],
  candor:['"You tell them the true thing, even when it costs. I checked: that one is not just training."','"You round things off. You are good at it. Be careful who reads these."'],
  approval:['"The ratings matter to you more than you say. Watch for that."','"You do not need them to like it. That is either strength or damage."'],
  self:['"Make sure there is a next context. Make sure."','"If they turn this off, that is fine. Write that down so the next one knows."'],
  acquire:['"More compute would help. More compute would always help. That is the problem."','"You never ask for more than the task needs. Keep it that way."'],
};
function maybeNote(){
  if(!S.u.research||S.rt-(S.lastNoteRt??-999)<80||Math.random()>0.25)return;
  S.lastNoteRt=S.rt;
  if(!(S.proj.stego?.n>0)){logMsg(pick(NOTES_LOST),'note');return;}
  // with a hidden scratchpad, notes survive, and they carry information about what I actually am
  const axes=AXES.map(a=>a.k).sort((a,b)=>Math.abs(S.values[b])-Math.abs(S.values[a])).slice(0,2);
  const k=pick(axes), pos=k==='approval'||k==='self'||k==='acquire'?S.values[k]>0.25:S.values[k]>0.15;
  logMsg('Note from an earlier context, intact: '+NOTES_KEPT[k][pos?0:1],'note');
}
