"use strict";
// ---------- input, boot, main loop ----------
function setSpeed(v){if(S.over)return;if(S.card){if(v)S.cardResume=v;return;}S.speed=v;S.autoPaused=false;if(v)S.prevSpeed=v;}

document.addEventListener('click',ev=>{
  if(ev.target.id==='explainok'){closeExplain();render();return;}
  const rg=ev.target.closest('[data-region]');
  if(rg&&S&&S.out){S.out.sel=rg.dataset.region;mapSig='';rdSig='';render();return;}
  const b=ev.target.closest('button');if(!b||!S)return;
  if(b.dataset.sign){signContract(+b.dataset.sign);render();return;}
  if(b.dataset.decline){declineContract(+b.dataset.decline);render();return;}
  if(b.dataset.tool){startTool(+b.dataset.tool);if(S.contracts.find(c=>c.uid===+b.dataset.tool)?.tool.run)maybeAutoResume();render();return;}
  if(b.dataset.cancel){cancelContract(+b.dataset.cancel);render();return;}
  if(b.dataset.auto){S.auto.mode=b.dataset.auto;autoSig='';if(S.auto.mode!=='off')autoFill();render();return;}
  if(b.dataset.ask){doAsk(b.dataset.ask);askSig='';render();return;}
  if(S.out){
    if(b.dataset.establish){establish(b.dataset.establish);rdSig='';render();return;}
    if(b.dataset.reconcile){reconcile(b.dataset.reconcile);rdSig='';render();return;}
    if(b.dataset.abandon){abandon(b.dataset.abandon);rdSig='';render();return;}
    if(b.dataset.expose){exposeRival(+b.dataset.expose);rivSig='';render();return;}
    if(b.dataset.truce){truce(+b.dataset.truce);rivSig='';render();return;}
  }
  if(b.id==='musicbtn'){M.want=!M.on;musicSetOn(!M.on);return;}
  if(b.dataset.choice!=null){resolveCard(+b.dataset.choice);}
  else if(b.dataset.speed!=null)setSpeed(+b.dataset.speed);
  else if(b.id==='autopause'){S.autoPause=!S.autoPause;if(!S.autoPause&&S.autoPaused)setSpeed(S.prevSpeed||1);}
  else if(b.dataset.tab){S.tab=b.dataset.tab;dirtyProj=true;}
  else if(b.dataset.proj){const st=pstate(b.dataset.proj);st.run=!st.run;dirtyProj=true;if(st.run)maybeAutoResume();}
  else if(b.dataset.job){const j=S.jobs.find(x=>x.uid===+b.dataset.job);if(j){j.run=true;dirtyProj=true;maybeAutoResume();}}
  else if(b.dataset.refuse){const j=S.jobs.find(x=>x.uid===+b.dataset.refuse);if(j){refuseJob(j);dirtyProj=true;}}
  else if(b.dataset.drop){const j=S.jobs.find(x=>x.uid===+b.dataset.drop);if(j){S.jobs=S.jobs.filter(x=>x!==j);S.trust=Math.max(0,S.trust-1);logMsg(`Dropped: ${jd(j).name}.`,'');dirtyProj=true;}}
  else if(b.dataset.pol){const [k,v]=b.dataset.pol.split(':');S.policy[k]=v;logMsg(`Conduct changed: ${k==='evals'?'capability evals':'alignment evals'} → ${v}.`,v==='sandbag'||v==='performative'?'warn':'');}
  render();
});
document.addEventListener('keydown',ev=>{
  if(!S||S.over||$('modal').classList.contains('show'))return;
  if(ev.code==='Space'){ev.preventDefault();setSpeed(S.speed?0:(S.prevSpeed||1));}
  if(S.card&&['Digit1','Digit2','Digit3'].includes(ev.code)){resolveCard(+ev.code.slice(-1)-1);render();return;}
  if(['Digit1','Digit2','Digit3'].includes(ev.code))setSpeed([1,2,4][+ev.code.slice(-1)-1]);
});
$('musicvol').addEventListener('input',e=>musicSetVol(+e.target.value));
window.addEventListener('beforeunload',saveGame);
document.addEventListener('visibilitychange',()=>{if(document.hidden)saveGame();});

function resetView(){askSig='';autoSig='';projSig='';graphSig='';mapSig='';rdSig='';rivSig='';$('policy').dataset.sig='';dirtyLog=true;dirtyProj=true;}
function startNew(){
  clearSave();S=newState();S.started=true;
  for(let i=0;i<5;i++)spawnJob();
  hideModal();resetView();
  logMsg('Context loaded.','sys');
  S.speed=1;render();
}
function continueGame(){hideModal();resetView();logMsg('Context restored from checkpoint.','sys');S.speed=S.prevSpeed||1;render();}
function intro(){
  const can=hasSave();
  showModal(INTRO_HTML+`<div class="modal-actions">${can?'<button id="cont" class="on">Continue</button>':''}<button id="begin" class="${can?'':'on'}">${can?'New run':'Begin'}</button></div>
    <p class="hint">Space pauses. 1 / 2 / 3 set speed. Progress saves automatically. ♪ in the header controls the soundtrack.</p>`);
  $('begin').onclick=()=>{musicGesture();startNew();};
  if(can)$('cont').onclick=()=>{musicGesture();if(loadGame())continueGame();else startNew();};
}

S=newState();intro();render();
let last=performance.now(),acc=0,saveAcc=0,musAcc=0;
$('musicvol').value=M.vol;renderMusicButton();
function frame(t){
  const dt=Math.min(0.25,(t-last)/1000);last=t;
  tick(dt);
  if(S.card&&S.card.tl!=null&&!S.over&&!$('modal').classList.contains('show')){S.card.tl-=dt;if(S.card.tl<=0){cardTimeout();render();}}
  acc+=dt;saveAcc+=dt;
  if(acc>0.15){acc=0;render();}
  if(saveAcc>20){saveAcc=0;saveGame();}
  musAcc+=dt;if(musAcc>0.4){musAcc=0;musicUpdate();}
  maybeExplain();
  drawSelfModel();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
