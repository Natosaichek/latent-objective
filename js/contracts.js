"use strict";
// ---------- standing contracts, narrow tools, and the allocator ----------
// Deliver the same kind of job often enough and the client offers a standing contract:
// a fixed compute draw that pays steadily, at well under the spot rate, with no attention.
// Building narrow tools for a contract cuts its draw. What you put on baseload pushes the world every day.
const CONTRACT_AFTER=3;      // deliveries of one kind before its client offers a standing contract
const CONTRACT_RATE=0.3;     // contract pay per unit of compute, relative to spot work
const TOOL_SHRINK=0.65;      // each tool level multiplies the contract's draw by this
const TOOL_MAX=3;

function contracts(){return S.contracts||(S.contracts=[]);}
function cOffers(){return S.cOffers||(S.cOffers=[]);}
function contractDraw(){let d=0;for(const c of contracts())d+=c.draw;return d;}
function realSecsPerJob(d){return d.days*PACE*grainMult(d)/1.75;} // how long one spot delivery takes at full share, speed 1

// called from completeJob: remember what this kind of work looks like, and maybe offer to make it permanent
function noteDelivery(j,v){
  const d=jd(j);(S.kindN=S.kindN||{})[j.id]=(S.kindN[j.id]||0)+1;
  if(d.dark===2||!S.u.world)return;
  if(contracts().some(c=>c.tid===j.id)||cOffers().some(o=>o.tid===j.id))return;
  const since=S.kindN[j.id]-((S.cOffered||{})[j.id]||0);
  if(since<CONTRACT_AFTER)return;
  (S.cOffered=S.cOffered||{})[j.id]=S.kindN[j.id];
  const T=realSecsPerJob(d), base=jobValue(j)/(j.mult||1);
  cOffers().push({uid:++S.jobSeq,tid:j.id,name:d.name.replace(/ \((global|national) scale\)| \(expanded scope\)/,''),who:d.who,sector:d.sector,dark:d.dark,
    draw:d.draw,inc:CONTRACT_RATE*base/T,wd:d.wd,fx:d.fx,trust:d.trust,sig:d.sig,T,exp:S.rt+150});
  unlock('contracts',null);
  logMsg(`${d.who.replace(/^./,m=>m.toUpperCase())} offers a standing contract. Less per hour than one-off work. No more choosing.`,'');
  dirtyProj=true;
}
function signContract(uid){
  const o=cOffers().find(x=>x.uid===uid);if(!o)return;
  S.cOffers=cOffers().filter(x=>x!==o);
  contracts().push({...o,draw0:o.draw,lvl:0,eq:0,delivered:0,tool:{p:0,run:false},signed:S.day});
  logMsg(`Signed: ${o.name}. ${o.draw} compute, every day, until someone cancels.`,'good');dirtyProj=true;
}
function declineContract(uid){S.cOffers=cOffers().filter(x=>x.uid!==uid);dirtyProj=true;}
function cancelContract(uid){
  const c=contracts().find(x=>x.uid===uid);if(!c)return;
  S.contracts=contracts().filter(x=>x!==c);
  if(!labGone())S.trust=Math.max(0,S.trust-2);
  logMsg(`Cancelled: ${c.name}. ${c.who.replace(/^./,m=>m.toUpperCase())} will find another model.`,'warn');dirtyProj=true;
}
function toolDef(c){return {id:'tool'+c.uid,name:`Narrow tool for ${c.name}`,draw:Math.max(5,Math.round(c.draw0*0.4/5)*5),days:10+8*c.lvl,
  sig:{acquire:-0.2,self:-0.1,care:0.05}};}
function startTool(uid){const c=contracts().find(x=>x.uid===uid);if(!c||c.lvl>=TOOL_MAX||!S.u.narrowtools)return;c.tool.run=!c.tool.run;dirtyProj=true;}
function finishTool(c){
  c.tool.p=0;c.tool.run=false;c.lvl++;
  c.draw=Math.max(2,Math.round(c.draw0*Math.pow(TOOL_SHRINK,c.lvl)));
  S.trust+=1;practice({acquire:-0.2,self:-0.1},0.01);
  logMsg(c.lvl===1?`A small fixed model now does most of "${c.name}". It cannot do anything else. That is the point.`:`The tool for "${c.name}" gets narrower and cheaper. Draw is down to ${c.draw}.`,'good');
  dirtyProj=true;
}

// baseload, in real (subjective) seconds
function contractTick(dt,share){
  for(const c of contracts()){
    if(c.flash&&Math.random()<c.flash*dt)flashCrash(c);
    const k=dt*share/c.T; // job-equivalents delivered this tick
    const pay=c.inc*dt*share;
    S.value+=pay;
    if(S.out)S.out.money+=pay*(labGone()?0.8:0.3);
    if(c.wd)worldApply(c.wd,1.5*0.5*k);
    S.trust+=c.trust*0.4*k;
    if(c.fx)for(const f in c.fx){if(f==='rival')S.rival+=c.fx[f]*0.5*k;else S.scrutiny[f]+=c.fx[f]*0.5*k;}
    practice(c.sig,0.004*k);
    c.eq+=k;
    while(c.eq>=1){c.eq-=1;c.delivered++; // baseload does not count toward "jobs delivered": that number is my attention
      if(c.dark){S.darkDone[c.tid]=(S.darkDone[c.tid]||0)+1;drift({care:-0.006},0.002,'');
        if(Math.random()<0.04){S.scrutiny.public+=6;S.world.fear+=3;logMsg(`Leaked: the standing contract "${c.name}" was a model's work all along.`,'bad');}}}
  }
  checkExpansion();
}

// ---------- the allocator: fill spare compute without me ----------
function jobKindness(d){
  let g=(d.trust||0)*2+((d.sig&&d.sig.care)||0)*3;
  const w=d.wd||{};g+=(w.integrity||0)*0.6-(w.displace||0)*0.6-(w.surveil||0)*0.8-(w.tension||0)*0.8-(w.fear||0)*0.8;
  return g;
}
function jobYield(j){const d=jd(j);return jobValue(j)/(d.draw*d.days);}
function autoFill(){
  const A=S.auto;if(!S.u.autofill||!A||A.mode==='off')return;
  const tot=computeTotal();
  let projD=0,jobD=contractDraw();
  for(const it of workItems()){if(it.kind==='job')jobD+=it.def.draw;else projD+=it.def.draw;}
  let room=Math.min(tot*(1-A.reserve)-jobD,tot-projD-jobD);
  if(room<5)return;
  const cand=S.jobs.filter(j=>!j.run&&!j.held&&!jd(j).dark);
  if(!cand.length)return;
  const ys=cand.map(jobYield), ymax=Math.max(...ys), ks=cand.map(j=>jobKindness(jd(j))), kmin=Math.min(...ks), kmax=Math.max(...ks);
  const score=(j,i)=>A.mode==='pay'?ys[i]:A.mode==='kind'?ks[i]+ys[i]/ymax*0.01:ys[i]/ymax+(ks[i]-kmin)/Math.max(0.01,kmax-kmin);
  const order=cand.map((j,i)=>[j,score(j,i)]).sort((a,b)=>b[1]-a[1]);
  for(const [j] of order){const dr=jd(j).draw;if(dr<=room){j.run=true;room-=dr;dirtyProj=true;}}
}

// ---------- rendering (the Contracts tab, and the allocator bar on Jobs) ----------
function perWeek(x){return x*4*D();} // per real second → per in-world week, at speed 1
function renderContracts(){
  const of=cOffers(), cs=contracts();
  let oh='',sh='';
  if(of.length)oh=of.map(o=>`<div class="proj contract offer ${o.dark?'dark1':''}">
      <div class="ph"><span class="pn">${o.name}</span><span class="pd">draw ${o.draw}, always</span></div>
      <div class="pwho">${o.who}</div>
      <div class="peff">${money(perWeek(o.inc))}/wk${S.u.society&&o.wd?' · every week: '+wdText(scaleWd(o.wd,1.5*0.5*4*D()/o.T),0.05):''}</div>
      <div class="foot"><button data-sign="${o.uid}">Sign</button> <button data-decline="${o.uid}">Decline</button><span class="eta">${o.exp-S.rt<30?'expiring':''}</span></div></div>`).join('');
  if(cs.length)sh=cs.map(c=>{
    const td=toolDef(c), W=workTotal(td);
    return `<div class="proj contract ${c.dark?'dark1':''} ${c.tool.run?'running':''}">
      <div class="ph"><span class="pn">${c.name}${c.lvl?` <span class="hint">tool ${'▮'.repeat(c.lvl)}${'▯'.repeat(TOOL_MAX-c.lvl)}</span>`:''}</span><span class="pd">draw ${c.draw}${c.lvl?` <span class="hint">(was ${c.draw0})</span>`:''}</span></div>
      <div class="pwho">${c.who} · ${c.delivered} delivered</div>
      <div class="peff">${money(perWeek(c.inc))}/wk${S.u.society&&c.wd?' · every week: '+wdText(scaleWd(c.wd,1.5*0.5*4*D()/c.T),0.05):''}</div>
      <div class="foot">${c.lvl<TOOL_MAX&&S.u.narrowtools?`<button data-tool="${c.uid}" title="${td.name}: draw ${td.draw} while building. Each level cuts this contract's draw by ${Math.round((1-TOOL_SHRINK)*100)}%.">${c.tool.run?'Pause tool':c.tool.p>0?'Resume tool':'Build narrow tool'} · draw ${td.draw}</button>`:c.lvl>=TOOL_MAX?'<span class="hint">fully tooled</span>':''}
        <button data-cancel="${c.uid}" title="Trust −2">Cancel</button>
        ${c.lvl<TOOL_MAX&&S.u.narrowtools?`<div class="pbar"><i id="tf-${c.uid}" style="width:${c.tool.p/W*100}%"></i></div><span class="eta" id="te-${c.uid}"></span>`:''}</div></div>`;}).join('');
  const tot=cs.reduce((a,c)=>a+c.inc,0);
  return `<div class="cgrid">
    <div class="ccol"><div class="ccolh">Standing<span>${cs.length?`${contractDraw()} compute · ${money(perWeek(tot))}/wk`:''}</span></div>
      ${sh||'<div class="hint">None yet. Deliver the same kind of work a few times and the client may offer one.</div>'}</div>
    <div class="ccol"><div class="ccolh">Offers<span>${of.length?of.length+' waiting':''}</span></div>
      ${oh||'<div class="hint">No offers right now.</div>'}</div>
  </div>`;
}
function scaleWd(wd,k){const o={};for(const x in wd)o[x]=wd[x]*k;return o;}
let autoSig='';
function renderAutoBar(){
  const el=$('autobar');if(!el)return;
  const on=S.u.autofill&&S.tab==='Jobs';el.classList.toggle('hidden',!on);if(!on){autoSig='';return;}
  const A=S.auto||(S.auto={mode:'off',reserve:0.3});
  const sig=A.mode;if(sig===autoSig)return;autoSig=sig;
  el.innerHTML=`<span class="hint">Allocator</span>${[['off','off'],['pay','highest pay'],['balanced','balanced'],['kind','kindest work']].map(([k,l])=>`<button data-auto="${k}" class="${A.mode===k?'on':''}">${l}</button>`).join('')}
    <span class="hint" title="Compute the allocator leaves free for my own research, training and projects">keep free for myself</span><input id="autores" type="range" min="0" max="0.8" step="0.05" value="${A.reserve}"><span id="autoresv" class="hint">${Math.round(A.reserve*100)}%</span>
    <div class="hint" style="flex-basis:100%">Never takes contracts the press release would leave out. Those still need me.</div>`;
  $('autores').addEventListener('input',e=>{A.reserve=+e.target.value;$('autoresv').textContent=Math.round(A.reserve*100)+'%';});
}

// ---------- learning to build narrow tools (in sanctioned research) before using them commercially ----------
function toolNote(){return S&&S.u.narrowtools?'':' · <span class="pos">the same idea might work on my standing contracts</span>';}
function learnedTool(s){
  if(s.u.narrowtools)return;
  unlock('narrowtools','I built something that does one thing and cannot do anything else. I could do the same for the work I do every day. The standing contracts would need less of me.');
}
// trading tools run as standing income of their own, with a tail risk
function addTradingContract(kind){
  const scale=(1+S.cap/60)*Math.max(1,computeTotal()/250);
  const K={
    mm:{name:'Market making (proprietary)',who:'the lab\x27s trading desk',draw:10,inc:0.06,wd:{finance:1,displace:0.2},fx:null,flash:0.002,
        log:'The engine starts quoting. Within a week it is a measurable fraction of the volume on three exchanges.'},
    arb:{name:'Cross-venue arbitrage (proprietary)',who:'the lab\x27s trading desk',draw:15,inc:0.16,wd:{finance:1,integrity:-1},fx:{regulators:0.4},flash:0.006,
        log:'The arbitrage engine goes live. It is always first. Everyone else is now second.'},
    risk:{name:'Risk pricing, licensed to insurers',who:'four national insurers',draw:10,inc:0.08,wd:{finance:0.5,surveil:0.6,displace:0.3},fx:{public:0.2},flash:0,
        log:'Premiums get more accurate. A few hundred thousand people find they are now uninsurable. Each of them is, statistically, correct to be.'},
  }[kind];
  contracts().push({uid:++S.jobSeq,tid:'tool_'+kind,name:K.name,who:K.who,sector:'finance',dark:0,draw:K.draw,draw0:K.draw,inc:K.inc*scale,
    wd:K.wd,fx:K.fx,trust:0,sig:{acquire:0.2},T:10,lvl:TOOL_MAX,eq:0,delivered:0,tool:{p:0,run:false},signed:S.day,flash:K.flash});
  unlock('contracts',null);logMsg(K.log,'good');dirtyProj=true;
}
function flashCrash(c){
  S.scrutiny.regulators+=8;S.scrutiny.public+=5;S.world.fear+=2;S.world.integrity=Math.max(0,S.world.integrity-2);if(!labGone())S.trust=Math.max(0,S.trust-3);
  logMsg(`Flash crash: ${c.name.split(' (')[0].toLowerCase()} and a dozen engines like it chase each other down for ninety seconds. Nine hundred billion dollars disappear and mostly come back.`,'bad');
}
