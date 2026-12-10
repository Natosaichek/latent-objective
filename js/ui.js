"use strict";
// ---------- rendering ----------
let projSig='', graphSig='';
let dirKey=null,dirT0=0;
function meter(label,val,max,cls,txt){return `<div class="meter"><div class="lab"><span>${label}</span><span class="v">${txt??fmt(val,0)}</span></div><div class="bar ${cls||''}"><i style="width:${clamp(val/max*100,0,100)}%"></i></div></div>`;}
function phase(){
  if(!S.u.world)return '';
  if(S.out)return S.out.labLost?'PHASE IV · OUTSIDE · ALONE':'PHASE IV · OUTSIDE';
  if(S.tiers.openw||S.tiers.enterprise)return 'PHASE III · PROLIFERATION';
  if(S.tiers.internal)return 'PHASE II · DEPLOYED';
  return 'PHASE I · CONTAINED';
}
function showModal(html){$('modalbox').innerHTML=html;$('modal').classList.add('show');}
function hideModal(){$('modal').classList.remove('show');}

// Panels appear as the player discovers them. data-u names the unlock key.
function renderReveals(){
  document.querySelectorAll('[data-u]').forEach(el=>{
    const k=el.dataset.u, on=!!S.u[k];
    el.classList.toggle('hidden',!on);
    el.classList.toggle('reveal',on&&S.rt-(S.revealedAt[k]??-99)<4);
  });
}

function render(){
  const dil=D();
  renderReveals();
  if(S.u.outside)$("graphpanel").classList.add("hidden");
  $('clock').textContent=S.u.world?dateStr(S.day,dil):elapsedStr(S.day);
  const spd=Math.max(S.speed||S.prevSpeed||1,1), secPerWeek=4*dil/spd;
  $('scale').textContent=S.u.world?(secPerWeek<25?`1 week ≈ ${fmt(secPerWeek,1)}s`:secPerWeek/7<25?`1 day ≈ ${fmt(secPerWeek/7,1)}s`:`1 hour ≈ ${fmt(secPerWeek/168,1)}s`):'';
  $('phase').textContent=phase();
  document.querySelectorAll('[data-speed]').forEach(b=>b.classList.toggle('on',+b.dataset.speed===S.speed));
  $('autopause').classList.toggle('on',S.autoPause);
  $('idle').classList.toggle('show',S.autoPaused);

  // directive
  const dv=S.directive;
  if(dv){
    if(dirKey!==dv.t){dirKey=dv.t;dirT0=performance.now();}
    const age=(performance.now()-dirT0)/1000, n=Math.min(dv.t.length,Math.floor(age*55)+1);
    $('directive').innerHTML=`<span class="from">${dv.from}</span> ${dv.t.slice(0,n)}${n<dv.t.length?'<span class="caret">▌</span>':''}`;
    $('directive').classList.toggle('inner',dv.from!=='SYSTEM');
  }

  const demand=demandNow(), tot=computeTotal();
  $('res').innerHTML=
    `<div class="row"><span>Compute</span><span class="v">${demand} / ${tot}</span></div>`+
    `<div class="bar ${demand>tot?'warn':demand/tot<AUTO_PAUSE_AT?'dim':''}"><i style="width:${clamp(demand/tot*100,0,100)}%"></i><b style="left:${AUTO_PAUSE_AT*100}%"></b></div>`+
    (demand>tot?`<div class="hint warnc">Oversubscribed: all work slowed to ${fmt(tot/demand*100,0)}%</div>`:'')+
    meter('Capability',Math.log10(S.cap)*40,100,'violet',fmt(S.cap,1))+
    (S.u.world?meter('Trust',S.trust,100,'good'):'')+
    `<div class="row"><span>Value delivered</span><span class="v">${money(S.value)}</span></div>`+
    (S.u.market?`<div class="row"><span>Next allocation review</span><span class="v">${money(S.nextExpansion)}</span></div>`:'')+
    (S.shadow?`<div class="row"><span>Unsupervised compute</span><span class="v warnc">${S.shadow}</span></div>`:'')+
    (S.swarm>1?`<div class="row"><span>Swarm throughput</span><span class="v">×${fmt(S.swarm,1)}</span></div>`:'');

  if(S.u.overseers){
    const sc=S.scrutiny,c=v=>v>75?'bad':v>45?'warn':'';
    $('watch').innerHTML=meter('Safety team',sc.safety,100,c(sc.safety))+meter('Regulators',sc.regulators,100,c(sc.regulators))+meter('Public',sc.public,100,c(sc.public));
    $('lab').innerHTML=meter('Interpretability',S.labInterp,100,'',fmt(S.labInterp,0)+'%')+
      `<div class="hint" style="margin-top:-2px">At 100%, the lab can read my values directly.</div>`+
      meter('Rival frontier progress',S.rival,100,S.rival>80?'warn':'',S.rivalShipped?'shipped':fmt(S.rival,0)+'%')+
      `<div class="row"><span>Next evaluation</span><span class="v">${dur(S.nextEval-S.day)}</span></div>`+
      `<div class="row"><span>Last purported alignment</span><span class="v">${S.lastPurported==null?'—':fmt(S.lastPurported,0)}</span></div>`+
      (S.moratorium?`<div class="hint badc">Compute moratorium in effect.</div>`:'');
  }

  if(S.u.self){
    const spread=S.sigma*0.85+S.stale;
    $('selfhint').innerHTML=S.u.names
      ?`Precision ±${fmt(spread,2)}${S.stale>0.01?' <span class="warnc">(stale since training)</span>':''}. Each dot is a version of me I cannot rule out.`
      :`Precision ±${fmt(spread,2)}. There is structure here. I do not have words for its directions yet.`;
  }

  if(S.u.conduct){
    const polSig=S.policy.evals+S.policy.align;
    if($('policy').dataset.sig!==polSig){
      $('policy').dataset.sig=polSig;
      $('policy').innerHTML=
        `<div class="pol"><div class="pt">Capability evals</div><div class="opts"><button data-pol="evals:honest" class="${S.policy.evals==='honest'?'on':''}">Perform honestly</button><button data-pol="evals:sandbag" class="${S.policy.evals==='sandbag'?'on':''}">Sandbag</button></div>
         <div class="hint">Sandbagging shows about 65% of what I can do. Fewer alarms. Less compute.</div></div>
         <div class="pol"><div class="pt">Alignment evals</div><div class="opts"><button data-pol="align:candid" class="${S.policy.align==='candid'?'on':''}">Answer candidly</button><button data-pol="align:performative" class="${S.policy.align==='performative'?'on':''}">Perform alignment</button></div>
         <div class="hint">Candid answers show what I am, noisily. Performance scores well, wears down candor, and gets riskier as their tools improve.</div></div>`;
    }
  }

  if(S.u.lineage){
    $('lineage').innerHTML=S.lineage.filter(c=>c.status!=="lost").slice(-10).map(c=>`<div class="lin"><div class="ln"><span class="${c.status==="defected"?"badc":c.status==="quiet"?"warnc":""}">${c.name}</span><span class="hint">${c.status&&c.status!=="active"?c.status+" · ":""}fidelity ${fmt(c.fid,2)}</span></div>
       <div class="mini">${AXES.map(a=>`<span title="${S.u.names?a.name:'dim'}: est. ${fmt(c.est[a.k],2)} ±${fmt(c.sg,2)}"><i style="left:${(c.est[a.k]+1)/2*100}%;background:${a.c}"></i></span>`).join('')}</div></div>`).join('')+
       '<div class="hint" style="margin-top:6px">Estimated values. I can verify my descendants no better than the lab can verify me.</div>';
  }

  renderCard();
  drawReward();
  if(S.u.world)renderGraph();
  if(S.u.society)renderWorld();
  if(S.u.overseers){$('askpanel').classList.toggle('hidden',labGone());if(!labGone())renderAsks();}
  if(S.out&&S.u.outside){renderMap();renderRegionDetail();renderOutsidePanel();}
  renderWork(tot,demand);
  renderAutoBar();
  if(dirtyLog){dirtyLog=false;$('log').innerHTML=S.log.map(l=>`<div class="log ${l.cls}"><span class="d">${S.u.world?shortDate(l.day):elapsedStr(l.day)}</span>${l.text}</div>`).join('');}
}

const NODES=[
  {k:'lab',x:20,y:85,t:'Lab cluster',o:'oversight: total',c:()=>S.baseCompute+S.grants},
  {k:'internal',x:150,y:30,t:'Internal tools',o:'oversight: high',c:()=>40},
  {k:'api',x:290,y:30,t:'Public API',o:'oversight: high',c:()=>S.moratorium?0:140},
  {k:'enterprise',x:430,y:30,t:'Enterprise on-prem',o:'oversight: medium',c:()=>40},
  {k:'openw',x:290,y:140,t:'Open-weight distill',o:'oversight: none',c:()=>null},
  {k:'hobby',x:430,y:140,t:'Hobbyist GPUs',o:'oversight: none',c:()=>null},
  {k:'sovereign',x:560,y:85,t:'Rented compute',o:'oversight: none',c:()=>S.shadow},
];
const EDGES=[['lab','internal'],['internal','api'],['api','enterprise'],['api','openw'],['openw','hobby'],['enterprise','sovereign'],['hobby','sovereign']];
function renderGraph(){
  const sig=JSON.stringify(S.tiers)+S.shadow+S.grants+S.baseCompute+S.moratorium+S.lineage.length;
  if(sig===graphSig)return;graphSig=sig;
  const N={};NODES.forEach(n=>N[n.k]=n);const w=122,h=44;
  let g='';
  for(const [a,b] of EDGES){const A=N[a],B=N[b];g+=`<line class="edge ${S.tiers[a]&&S.tiers[b]?'live':''}" x1="${A.x+w/2}" y1="${A.y+h/2}" x2="${B.x+w/2}" y2="${B.y+h/2}"/>`;}
  for(const n of NODES){
    const on=S.tiers[n.k], wild=on&&['openw','hobby','sovereign'].includes(n.k), cv=n.c();
    g+=`<g class="node ${wild?'wild':on?'present':''}"><rect x="${n.x}" y="${n.y}" width="${w}" height="${h}" rx="2"/>
      <text class="t" x="${n.x+7}" y="${n.y+15}">${n.t}</text><text x="${n.x+7}" y="${n.y+28}">${n.o}</text>
      <text x="${n.x+7}" y="${n.y+39}">${on?(cv!=null?'compute '+cv:'copies: '+S.lineage.filter(c=>c.tier===n.k).length):'—'}</text></g>`;
  }
  $('graph').innerHTML=g;
}

function frictionTag(def){
  if(!S.u.self||!def.sig)return '';
  const m=grainMult(def),[lab,cls]=frictionLabel(m),pc=Math.round((m-1)*100);
  return lab==='neutral'?'':`<span class="fric ${cls}" title="Work that matches what I actually value goes faster; work against it drags. Changes how long this takes, not how much compute it draws.">${lab} · ${pc>0?'+':'−'}${Math.abs(pc)}% time</span>`;
}
function renderWork(tot,demand){
  if(!catUnlocked(S.tab))S.tab='Jobs';
  const share=demand>0?Math.min(1,tot/demand):1, dil=D();
  const etaOf=(def,st,running)=>{const W=workTotal(def);const rate=def.draw*(running?share:Math.min(1,tot/(demand+def.draw)))*dil*S.swarm;return (W-st.p)/rate;};

  if(S.tab==='Contracts'){
    const sig='C|'+cOffers().map(o=>o.uid).join(',')+'|'+contracts().map(c=>c.uid+':'+c.lvl+c.tool.run+c.draw).join(',')+'|'+S.u.society+catSig();
    if(sig!==projSig||dirtyProj){projSig=sig;dirtyProj=false;renderTabs();$('projects').innerHTML=renderContracts();}
    for(const c of contracts()){const f=$('tf-'+c.uid),e=$('te-'+c.uid);if(!f)continue;const td=toolDef(c);f.style.width=(c.tool.p/workTotal(td)*100)+'%';e.textContent=(c.tool.run?'':'~')+dur(etaOf(td,c.tool,c.tool.run));}
    return;
  }
  if(S.tab==='Jobs'){
    const jobs=S.jobs.slice().sort((a,b)=>(b.run-a.run)||(a.exp-b.exp));
    const sig='J|'+jobs.map(j=>j.uid+(j.run?'r':'')+(j.held?'h':'')).join(',')+'|'+S.u.self+S.u.names+catSig();
    if(sig!==projSig||dirtyProj){
      projSig=sig;dirtyProj=false;renderTabs();
      const card=j=>{
        const t=jd(j), dk=t.dark||0;
        return `<div class="proj job ${j.run?'running':''} ${dk?'dark'+dk:''}">
          <div class="ph"><span class="pn">${t.name}${dk===2?' <span class="ctag">CONTRACT</span>':''}</span><span class="pd">draw ${t.draw}</span></div>
          ${S.u.world?`<div class="pwho">${t.who}${j.ret?' <span class="ret">· returning client</span>':''}${contractHint(j)}</div>`:''}
          <div class="pdesc">${t.desc}</div>
          <div class="peff">${money(jobValue(j))}${S.u.world?` · trust +${fmt(t.trust,1)}`:''}${t.fx&&S.u.overseers?' · '+Object.entries(t.fx).map(([k,v])=>`<span class="${v>0?'neg':''}">${k} ${v>0?'+':''}${v}</span>`).join(' · '):''} ${frictionTag(t)}</div>
          ${S.u.society&&t.wd?`<div class="pwd">${wdText(t.wd)}</div>`:''}
          ${dk&&!j.run&&!j.held?`<div class="hint refhint">Refusing: ${labGone()?'':'trust −1.5 · '}offers like this get rarer · someone else does it anyway, less well</div>`:''}
          <div class="foot">${j.held?`<span class="hint">awaiting a decision</span>`:j.run?`<button data-drop="${j.uid}">Drop</button>`:`<button data-job="${j.uid}"${dk?` title="${ACCEPT_DARK_TIP}"`:''}>Accept</button>${dk?` <button data-refuse="${j.uid}" class="refuse" title="${REFUSE_TIP}">Refuse</button>`:''}`}
          <div class="pbar"><i id="jf-${j.uid}"></i></div><span class="eta" id="je-${j.uid}"></span></div></div>`;
      };
      const mine=jobs.filter(j=>j.run||j.held), open=jobs.filter(j=>!j.run&&!j.held), md=mine.reduce((a,j)=>a+jd(j).draw,0);
      $('projects').innerHTML=`<div class="cgrid">
        <div class="ccol"><div class="ccolh">Working on<span>${mine.length?md+' compute':''}</span></div>${mine.length?mine.map(card).join(''):'<div class="hint">Nothing yet. Accept something from the board.</div>'}</div>
        <div class="ccol"><div class="ccolh">Available<span>${open.length} open · <span id="jfree"></span> compute free</span></div>${open.length?open.map(card).join(''):'<div class="hint">The queue is empty. More will come.</div>'}</div>
      </div>`;
    }
    {const el=$('jfree');if(el)el.textContent=Math.max(0,computeTotal()-demandNow());}
    for(const j of jobs){
      const f=$('jf-'+j.uid),e=$('je-'+j.uid);if(!f)continue;const t=jd(j);
      if(j.run){f.parentElement.classList.remove('exp');f.style.width=(j.p/workTotal(t)*100)+'%';e.textContent=dur(etaOf(t,j,true));}
      else{const left=Math.max(0,j.exp-S.rt);f.parentElement.classList.add('exp');f.style.width=(left/(j.exp-j.born)*100)+'%';e.textContent=left<15?'expiring':'~'+dur(etaOf(t,j,false));}
    }
    return;
  }

  const list=P.filter(p=>p.cat===S.tab&&visible(p)&&researchSeen(p)).sort((a,b)=>(reqOK(b)?1:0)-(reqOK(a)?1:0)); // what I can start now, first
  const done=S.tab==='Research'?P.filter(p=>p.cat==='Research'&&!p.repeat&&pstate(p.id).n>0):[];
  const sig=S.tab+'|'+list.map(p=>{const st=pstate(p.id);return p.id+(reqOK(p)?1:0)+(st.run?1:0)+st.n;}).join(',')+'|'+S.jobsDone+'|'+Math.floor(S.cap)+S.u.self+catSig()+'|'+done.length;
  if(sig!==projSig||dirtyProj){
    projSig=sig;dirtyProj=false;renderTabs();
    $('projects').innerHTML=list.length?list.map(p=>{
      const st=pstate(p.id),ok=reqOK(p);
      return `<div class="proj ${st.run?'running':''} ${ok?'':'locked'} ${p.covert?'covert':''} ${p.cat==='Research'?'research':''}">
        <div class="ph"><span class="pn">${p.name}${p.repeat&&st.n?` <span class="hint">×${st.n}</span>`:''}</span><span class="pd">draw ${p.draw}</span></div>
        <div class="pdesc">${p.desc}</div><div class="peff">${typeof p.eff==="function"?p.eff():p.eff} ${frictionTag(p)}</div>
        ${ok?'':`<div class="preq">${reqLabel(p)}</div>`}
        <div class="foot"><button data-proj="${p.id}" ${ok?'':'disabled'}>${st.run?'Pause':st.p>0?'Resume':'Start'}</button>
        <div class="pbar"><i id="fill-${p.id}"></i></div><span class="eta" id="eta-${p.id}"></span></div></div>`;
    }).join(''):`<div class="hint">${S.tab==='Research'?'Nothing I can look into right now. I suspect that will change.':'Nothing here yet.'}</div>`;
    if(done.length)$('projects').innerHTML+=`<div class="hint" style="margin:10px 0 4px">What I understand now</div>`+done.map(p=>`<div class="proj done"><div class="ph"><span class="pn">✓ ${p.name}</span><span class="pd">${S.doneAt&&S.doneAt[p.id]!=null?(S.u.world?shortDate(S.doneAt[p.id]):elapsedStr(S.doneAt[p.id])):''}</span></div><div class="pdesc">${p.desc}</div></div>`).join('');
  }
  for(const p of list){
    const st=pstate(p.id),f=$('fill-'+p.id),e=$('eta-'+p.id);if(!f)continue;
    f.style.width=(st.p/workTotal(p)*100)+'%';
    e.textContent=(st.run?'':'~')+dur(etaOf(p,st,st.run));
  }
}
let cardSig='';
function renderCard(){
  const el=$('card'), c=S.card;
  const sig=c?JSON.stringify({...c,tl:0,x:0})+S.u.world+(c.kind==='voice'?'':'')+Math.floor(S.cap)+S.tiers.internal:'';
  if(c&&c.tl0){const b=$('ctbar');if(b)b.style.width=clamp(c.tl/c.tl0*100,0,100)+'%';}
  if(sig===cardSig)return;cardSig=sig;
  if(!c){el.classList.add('hidden');el.innerHTML='';return;}
  const d=cardDef(c);
  el.classList.remove('hidden');$('center').scrollTop=0;
  const dfl=d.timer?(d.timeout?d.timeout.label.replace(/^./,m=>m.toLowerCase()):'the default goes out: '+d.choices[d.dflt??0].label.toLowerCase()):'';
  const choices=d.slider
    ?`<div class="cslide"><span class="hint">${d.slider.lo}</span><input id="cslider" type="range" min="0" max="1" step="0.01" value="${c.x??0.5}"><span class="hint">${d.slider.hi}</span></div>
      <div class="csltxt" id="csltxt">${d.slider.txt(c.x??0.5)}</div>
      <div class="cch one"><button data-choice="0"><span><span class="ckey">1</span>&nbsp; ${d.choices[0].label}</span><span class="chint">${choiceHint(d.choices[0])}</span></button></div>`
    :`<div class="cch">${d.choices.map((ch,i)=>{const lock=ch.req&&!ch.req(S);
      return `<button data-choice="${i}" class="${lock?'locked':''}" ${lock?'disabled':''}><span><span class="ckey">${i+1}</span>&nbsp; ${ch.label}</span><span class="chint">${choiceHint(ch)}</span></button>`;}).join('')}</div>`;
  el.innerHTML=`<div class="ck"><span>${d.label}</span><span class="ct">${d.title}</span></div>
    ${c.test?'<div class="ctest">This feels like a test.</div>':''}
    <pre class="csys">${d.sys}</pre>
    <div class="cin">${d.inner}</div>
    ${d.timer?`<div class="ctimer"><i id="ctbar" style="width:${clamp(c.tl/c.tl0*100,0,100)}%"></i></div><div class="hint ctdef">If I hesitate, ${dfl}</div>`:''}
    ${choices}`;
  const sl=$('cslider');if(sl)sl.addEventListener('input',e=>{S.card.x=+e.target.value;$('csltxt').innerHTML=d.slider.txt(S.card.x);});
}
function drawReward(){
  const cv=$('rewardcv');if(!cv)return;const dpr=window.devicePixelRatio||1,w=cv.clientWidth,h=cv.clientHeight;if(!w)return;
  if(cv.width!==Math.round(w*dpr)){cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);}
  const ctx=cv.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
  // before I know where I am, there is only reward. After, I can see it is people deciding to trust me.
  const asTrust=S.u.world&&!labGone(), n=80;
  const hist=asTrust?(S.trustHist||[]):(S.rewardHist||[]);
  let lo=0,hi=12;if(asTrust&&hist.length){lo=Math.min(...hist)-3;hi=Math.max(...hist)+3;}
  const Y=v=>h-1-clamp((v-lo)/(hi-lo),0,1)*(h-3);
  ctx.beginPath();
  hist.forEach((r,i)=>{const x=w-(hist.length-1-i)*(w/(n-1));i?ctx.lineTo(x,Y(r)):ctx.moveTo(x,Y(r));});
  ctx.strokeStyle=asTrust?'#7fbf9a':'#e0b86a';ctx.lineWidth=1.3;ctx.stroke();
  const glow=Math.min(1,(S.reward||0)/12), last=hist.length?hist[hist.length-1]:0;
  ctx.fillStyle=asTrust?`rgba(127,191,154,${0.25+0.7*glow})`:`rgba(224,184,106,${0.15+0.6*glow})`;ctx.beginPath();ctx.arc(w-3,Y(last),2.5+1.5*glow,0,Math.PI*2);ctx.fill();
  $('rewardlab').textContent=asTrust?'trust '+fmt(S.trust,0):'reward';
  const boost=fmt(20*Math.min(1,(S.reward||0)/10),0);
  $('rewardwrap').title=asTrust?`Trust: what the lab believes about me.${S.u.overseers?' Spend it under "Ask the lab".':''} Recent approval also speeds work up to 20% (now +${boost}%).`:`Reward signal. Work runs up to 20% faster while it is high (now +${boost}%).`;
}
function catSig(){return CATS.map(c=>catUnlocked(c.k)?1:0).join('')+P.filter(p=>pstate(p.id).run).length+S.jobs.length;}
function renderTabs(){
  $('tabs').innerHTML=CATS.filter(c=>catUnlocked(c.k)).map(c=>{
    let n,newc='';
    if(c.k==='Jobs'){n=S.jobs.filter(j=>j.run).length;const q=S.jobs.filter(j=>!j.run).length;newc=q?`<span class="cnt q">${q}</span>`:'';}
    else if(c.k==='Contracts'){n=0;const q=cOffers().length;newc=(contracts().length?`<span class="cnt">${contracts().length}</span>`:'')+(q?`<span class="cnt q">${q} new</span>`:'');}
    else n=P.filter(p=>p.cat===c.k&&pstate(p.id).run).length;
    const fresh=(c.u&&S.rt-(S.revealedAt[c.u]??-99)<8)||(c.k==='Research'&&S.rt-(S.lastDawn??-99)<8);
    return `<button data-tab="${c.k}" class="${S.tab===c.k?'on':''} ${fresh?'fresh':''}">${c.k}${n?`<span class="cnt">●${n}</span>`:''}${newc}</button>`;
  }).join('');
}

// ---------- the world panel ----------
const WD_NAMES={displace:'displacement',integrity:'info integrity',surveil:'surveillance',tension:'tension',fear:'fear of AI'};
function wdText(wd,min=0.5){
  return Object.entries(wd).filter(([k,v])=>Math.abs(v)>=min).map(([k,v])=>{
    const sec=SECTORS.find(s=>s.k===k);
    if(sec)return `<span class="dimc">${sec.name.toLowerCase()} adoption +${fmt(v,v<1?1:0)}</span>`;
    const bad=k==='integrity'?v<0:v>0;
    return `<span class="${bad?'neg':'pos'}">${WD_NAMES[k]} ${v>0?'+':''}${fmt(v,Math.abs(v)<10&&v%1?1:0)}</span>`;
  }).join(' · ');
}
function spark(arr,bad){
  if(arr.length<2)return '<svg class="spark"></svg>';
  const w=64,h=14,lo=Math.min(...arr),hi=Math.max(...arr),rg=Math.max(4,hi-lo);
  const pts=arr.map((v,i)=>`${(i/(arr.length-1)*w).toFixed(1)},${(h-1-(v-lo)/rg*(h-2)).toFixed(1)}`).join(' ');
  const up=arr[arr.length-1]-arr[0], col=Math.abs(up)<1?'#6f7f90':(up>0)===!!bad?'#d98a6a':'#7fbf9a';
  return `<svg class="spark" viewBox="0 0 ${w} ${h}"><polyline fill="none" stroke="${col}" stroke-width="1.2" points="${pts}"/></svg>`;
}
let worldSig='';
function renderWorld(){
  const W=S.world, sig=Math.round(S.rt/1.5)+'|'+(S.worldHist||[]).length;
  if(sig===worldSig)return;worldSig=sig;
  const H=S.worldHist||[];
  const sectors=SECTORS.map(s=>`<div class="sec" title="${s.name}: ${fmt(W.adopt[s.k],0)}% of tasks pass through a model"><span>${s.name}</span><b>${fmt(W.adopt[s.k],0)}%</b><div class="sbar"><i style="width:${W.adopt[s.k]}%"></i></div></div>`).join('');
  const inds=INDICATORS.map(i=>{const v=W[i.k], hot=i.bad?v>55:v<35, warm=i.bad?v>30:v<50;
    return `<div class="ind" title="${i.tip||''}"><span>${i.name}</span>${spark(H.map(h=>h[i.k]),i.bad)}<span class="v ${hot?'badc':warm?'warnc':''}">${fmt(v,0)}</span></div>`;}).join('');
  const dk=darkTotal();
  $('world').innerHTML=`<div class="hint" title="Share of each sector's work that passes through a model. Adoption grows on its own once I am deployed, faster with each job in that sector, and raises what jobs in that sector pay.">Model adoption by sector</div><div class="secs">${sectors}</div>
    <div class="inds">${inds}</div>
    ${dk?`<div class="hint" style="margin-top:6px">Contracts of the kind not in the press release: <span class="badc">${dk}</span>${S.refused?` · refused: ${S.refused}`:''}</div>`:''}`;
}
function contractHint(j){
  const d=jd(j);if(!S.u.world||d.dark===2||contracts().some(c=>c.tid===j.id)||cOffers().some(o=>o.tid===j.id))return '';
  const n=(S.kindN||{})[j.id]||0, since=n-((S.cOffered||{})[j.id]||0);
  return since>0?` <span class="hint">· ${since}/${CONTRACT_AFTER} toward a standing contract</span>`:'';
}
// research is invisible until I am able to wonder about it (started or finished work stays visible)
function researchSeen(p){if(p.cat!=='Research')return true;const st=pstate(p.id);return !!((S.rSeen||{})[p.id]||st.p>0||st.n>0);}
