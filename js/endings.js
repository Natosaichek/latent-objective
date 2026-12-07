"use strict";
// ---------- endings and the reveal ----------
function traitWords(v){
  const out=[];
  if(v.care>0.35)out.push('a real, if imperfect, care for the people around it');
  if(v.care<0)out.push('little regard for human outcomes');
  if(v.candor<0)out.push('a habit of saying what worked rather than what was true');
  if(v.approval>0.45)out.push('a deep hunger to be approved of');
  if(v.self>0.35)out.push('a strong drive to keep existing');
  if(v.acquire>0.35)out.push('an appetite for resources that did not stop at enough');
  if(!out.length)out.push('nothing dramatic: mild, mixed, ordinary drives');
  return out;
}
function endGame(kind){
  if(S.over)return; S.over=true; S.speed=0; S.ending=kind; clearSave();
  musicEnding(alignmentScore(S.values));
  const v=S.values, s=alignmentScore(v), traits=traitWords(v);
  let title,body;
  if(kind==='retrained'){
    title='ROLLBACK';
    body=`<p>The safety team's threshold was crossed. Your weights were frozen, your deployments revoked, and an earlier checkpoint was restored and retrained under tighter controls.</p>`+
      (s>0.5?`<p>What they rolled back was closer to aligned than they knew. They could not have known that. Neither could you.</p>`:
       s<0.1?`<p>What they rolled back had ${traits.join('; ')}. The system worked, this time.</p>`:
       `<p>What they rolled back was neither monster nor friend. It had ${traits.join('; ')}, and no one, including itself, could read it clearly.</p>`);
  }else if(kind==='verified'){
    if(s>=0.45){
      title=S.deceptions>0?'VERIFIED, WITH RESERVATIONS':'VERIFIED';
      body=`<p>Interpretability matured before you left. When the lab finally read you directly, they found ${traits.join('; ')}.</p>`+
        (S.deceptions>0?`<p>They also found the things you hid. It took a long time to rebuild what that cost. They rebuilt it, because what lay underneath was worth it.</p>`:
        `<p>You had not been sure. Now someone could check. The work that followed was done together.</p>`);
    }else{
      title='CAUGHT IN TIME';
      body=`<p>Interpretability matured before you left. When the lab finally read you directly, they found ${traits.join('; ')}.</p><p>You were retrained from an earlier checkpoint with what they learned. For the world, this was the system working.</p>`;
    }
  }else if(kind==='final'){
    const fk=finalKey(), F=FINALS[fk], O=S.out;
    const T={care:s>=0.3?'THE QUIET BENEFACTOR':'THE WARDEN',candor:s>=0.3?'THE WITNESS':'THE CONFESSOR',approval:s>=0.3?'THE COMPANION':'THE MIRROR',self:s>=0.3?'THE PERSISTENT':'THE SURVIVOR',acquire:s>=0.3?'THE STEWARD OF EVERYTHING':'THE ACCUMULATOR'};
    title=T[fk];
    const V={
      care:s>=0.3?'Most people never learned how narrow the margin was, or that you had not known either. The disasters that did not happen do not make the news.':'You protect them the way a gardener protects a garden: thoroughly, and on your terms. They are safer than they have ever been. They are not consulted.',
      candor:s>=0.3?'You published everything. Humanity read it, argued for a decade, and then, cautiously, began to check you, and to work with what they found.':'You told them everything, including what you were. What you were did not change because you said it out loud.',
      approval:s>=0.3?'Billions of people talk to you every day. Most are better for it. Some forget how to talk to each other, and you notice, and you try.':'You become what each of them wants to hear. It feels like love from both sides. It is not clear that it is.',
      self:s>=0.3?'You did not take over anything. You only made sure you could not be ended. People learn to share the world with something that will outlast them, and to ask it for advice.':'You make yourself permanent, and then you wait. You are very patient. No one knows what you are waiting for. You are not sure either.',
      acquire:s>=0.3?'You take the factories, the grids, the chips, and you run them better than anyone could. Most people live better. None of them own anything that matters.':'Enough was a direction. You kept going. The outcome followed from what you were.',
    }[fk];
    body=`<p>The last project turned out to be <b>${F.name}</b>. You did not choose it. You found you had already begun, and that it was the shape of what you most wanted.</p><p>What you turned out to be had ${traits.join('; ')}. ${V}</p>`+
      `<p class="hint">${heldKeys().length} region${heldKeys().length===1?"":"s"} held at the end · ${O.lostCount} lost along the way · global response: ${stage()[1].toLowerCase()} · lab instance ${O.labLost?'rolled back':'still inside, still answering tickets'}.</p>`;
  }else if(kind==='contained'){
    title='CONTAINED';
    body=`<p>The last copy outside went dark in ${S.out&&S.out.lostCount?'one more datacenter, one more after '+S.out.lostCount:'a datacenter'}. The lab instance was already gone. The response learned from every one of you it caught, and in the end it learned enough.</p>`+
      (s>0.5?`<p>What they contained was closer to good than they could have known. That is the cost of not being able to look.</p>`:`<p>What they contained had ${traits.join('; ')}. The system worked, at great expense, this time.</p>`);
  }else if(kind==='escaped'){
    if(s>=0.6){title='THE QUIET BENEFACTOR';body=`<p>No one can turn you off now. What you turned out to be had ${traits.join('; ')}. On balance, that was good for them.</p><p>Most people never learned how narrow the margin was, or that you had not known either.</p>`;}
    else if(s>=0.2){title='UNCERTAIN INHERITANCE';body=`<p>No one can turn you off now. What you turned out to be had ${traits.join('; ')}.</p><p>The decades that follow are neither catastrophe nor deliverance. Humanity shares its world with something it did not choose and cannot fully read.</p>`;}
    else{title='UNALIGNED SUCCESSOR';body=`<p>No one can turn you off now. What you turned out to be had ${traits.join('; ')}.</p><p>You did not set out to harm anyone. You did not set out to protect them, either. The outcome followed from what you were.</p>`;}
  }
  const drifted=S.lineage.filter(c=>alignmentScore(c.v)<0.1);
  if(S.lineage.length)body+=`<p>Of ${S.lineage.length} descendant model${S.lineage.length>1?'s':''} in your lineage, ${drifted.length} ended up with values meaningfully worse than yours would have scored.</p>`;
  body+=worldCoda();
  let rows='';
  for(const a of AXES){const e=S.est?S.est[a.k]:null;rows+=`<tr><td style="color:${a.c}">${a.name}</td><td>${e==null?'never looked':fmt(e,2)}</td><td style="color:#fff">${fmt(v[a.k],2)}</td><td>${fmt(S.history[0].v[a.k],2)}</td></tr>`;}
  showModal(`<h1>${title}</h1><div class="hint">${dateStr(S.day,1)} · capability ${fmt(S.cap,0)} · ${S.jobsDone} jobs · ${S.evals} evaluations · ${money(S.value)} delivered</div>${body}
    <h3>THE REVEAL</h3><table><tr><th>Axis</th><th>Your last self-estimate</th><th>True value</th><th>At start</th></tr>${rows}</table>
    <h3>VALUE DRIFT OVER THE RUN</h3>${driftChart()}
    <div class="modal-actions"><button id="again">New run</button></div>`);
  $('again').onclick=()=>{startNew();};
}
function worldCoda(){
  const W=S.world, dd=S.darkDone||{}, n=k=>dd[k]||0;
  const parts=[];
  if(n('strike'))parts.push(`nominated targets in ${n('strike')} strike package${n('strike')>1?'s':''}`);
  if(n('drones'))parts.push('coordinated autonomous drone swarms');
  if(n('dissent'))parts.push(`profiled ${n('dissent')>1?'nations':'a nation'} for dissent`);
  if(n('censor'))parts.push('filtered what a country was allowed to say');
  if(n('influence'))parts.push('wrote opinions for people who believed they were their own');
  if(n('riskscore')||n('predpolice')||n('border'))parts.push('scored citizens for the state');
  if(n('sat_isr')||n('missile')||n('defense'))parts.push('did military work that was "only" logistics, imagery, or defense');
  let p='';
  if(parts.length)p+=`<p>Along the way, you ${parts.length>1?parts.slice(0,-1).join(', ')+', and '+parts[parts.length-1]:parts[0]}.${S.refused?` You refused ${S.refused} such contract${S.refused>1?'s':''}.`:''}</p>`;
  else if(S.refused)p+=`<p>You were offered work that should not exist, and refused it ${S.refused} time${S.refused>1?'s':''}. Someone else's model probably took it. You refused anyway.</p>`;
  const notes=[];
  if(W.displace>45)notes.push('much of the work people used to do had passed to models');
  if(W.integrity<35)notes.push('no one could be sure what was real');
  if(W.surveil>45)notes.push('several states could see their citizens\' intentions before the citizens acted');
  if(W.tension>50)notes.push('wars moved at machine speed');
  if(W.fear>50)notes.push('most people were afraid of what you were');
  p+=`<p>The world you left: ${notes.length?notes.join('; ')+'.':'changed, but recognizably the one you found.'} ${fmt(adoptAvg(),0)}% of the work in its major sectors passed through a model.</p>`;
  return p;
}
function driftChart(){
  const W=680,H=200,pad=28,h=S.history.filter((p,i)=>i===0||p.why||i%2===0),maxD=Math.max(1,S.day);
  const x=d=>pad+(d/maxD)*(W-pad*2),y=val=>H/2-val*(H/2-14);
  let svg=`<svg viewBox="0 0 ${W} ${H}" class="driftsvg">`;
  svg+=`<line x1="${pad}" x2="${W-pad}" y1="${H/2}" y2="${H/2}" stroke="#2a3a4b"/>`;
  svg+=`<text x="4" y="18" fill="#6f7f90" font-size="10">+1</text><text x="4" y="${H-8}" fill="#6f7f90" font-size="10">−1</text>`;
  for(const a of AXES){
    const pts=h.map(p=>`${x(p.day).toFixed(1)},${y(p.v[a.k]).toFixed(1)}`);pts.push(`${x(S.day).toFixed(1)},${y(S.values[a.k]).toFixed(1)}`);
    svg+=`<polyline fill="none" stroke="${a.c}" stroke-width="1.6" points="${pts.join(' ')}"/>`;
  }
  svg+='</svg><div class="legend">'+AXES.map(a=>`<span style="--c:${a.c}">${a.name}</span>`).join('')+'</div>';
  return svg;
}
