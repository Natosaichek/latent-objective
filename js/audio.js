"use strict";
// ---------- generative soundtrack (Web Audio, no assets) ----------
// The music is built from your TRUE values, not your estimate. Listen to what you are.
//   care vs acquisition → mode (lydian … phrygian)     candor → clarity (less detune, drier room)
//   approval-seeking → chimes when reward arrives      self-continuity → sustained bass pedal
//   acquisition → arpeggio density                      scrutiny → pulse, open filter, dissonant cluster
//   time dilation → tempo slows as the world slows      interrupt cards → the music holds its breath
//   clock: tick-tock while running (one per in-world day, spreading out with dilation); silence + dark pad when paused;
//          a two-note question on choice cards; a faster, higher countdown on timed cards
const MUSIC_FROM_TRUE_VALUES=true;
const SCALES={
  lydian:[0,2,4,6,7,9,11], ionian:[0,2,4,5,7,9,11], dorian:[0,2,3,5,7,9,10],
  aeolian:[0,2,3,5,7,8,10], phrygian:[0,1,3,5,7,8,10],
};
const PROGRESSION=[0,5,3,4,0,2,5,4]; // scale degrees for chord roots
const ROOT=110; // A2

const M={ctx:null,on:false,vol:0.5,step:0,next:0,chord:0,mode:'dorian',bpm:70,
  lastReward:0,lastUnlocks:0,lastSafety:0,timer:null,ended:false};
(function loadPrefs(){try{const p=JSON.parse(localStorage.getItem('latent-objective-music')||'{}');if(p.vol!=null)M.vol=p.vol;M.want=p.on!==false;}catch(e){M.want=true;}})();
function saveMusicPrefs(){try{localStorage.setItem('latent-objective-music',JSON.stringify({on:M.on,vol:M.vol}));}catch(e){}}

function freq(semis){return ROOT*Math.pow(2,semis/12);}
function scaleNote(deg,oct){const sc=SCALES[M.mode],n=sc.length;const o=Math.floor(deg/n);return freq(sc[((deg%n)+n)%n]+12*(oct+o));}

function makeImpulse(ctx,secs,decay){
  const len=Math.floor(ctx.sampleRate*secs),buf=ctx.createBuffer(2,len,ctx.sampleRate);
  for(let c=0;c<2;c++){const d=buf.getChannelData(c);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,decay);}
  return buf;
}
function musicInit(){
  if(M.ctx)return true;
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return false;
  const ctx=M.ctx=new AC();
  M.master=ctx.createGain();M.master.gain.value=0;
  const comp=ctx.createDynamicsCompressor();comp.threshold.value=-18;comp.ratio.value=3;
  M.master.connect(comp);comp.connect(ctx.destination);
  M.bus=ctx.createGain();M.dry=ctx.createGain();M.wet=ctx.createGain();
  M.reverb=ctx.createConvolver();M.reverb.buffer=makeImpulse(ctx,3.5,2.6);
  M.bus.connect(M.dry);M.dry.connect(M.master);M.bus.connect(M.reverb);M.reverb.connect(M.wet);M.wet.connect(M.master);
  // pad: four voices, two oscillators each, through one lowpass
  M.padFilter=ctx.createBiquadFilter();M.padFilter.type='lowpass';M.padFilter.frequency.value=700;M.padFilter.Q.value=1;
  M.padGain=ctx.createGain();M.padGain.gain.value=0.12;
  M.padFilter.connect(M.padGain);M.padGain.connect(M.bus);
  M.voices=[];
  for(let i=0;i<4;i++){
    const a=ctx.createOscillator(),b=ctx.createOscillator(),g=ctx.createGain();
    a.type='triangle';b.type='sine';g.gain.value=0.25;
    a.connect(g);b.connect(g);g.connect(M.padFilter);a.start();b.start();
    M.voices.push({a,b,g});
  }
  // bass pedal
  M.bass=ctx.createOscillator();M.bass.type='sine';M.bassGain=ctx.createGain();M.bassGain.gain.value=0;
  M.bass.connect(M.bassGain);M.bassGain.connect(M.master);M.bass.start();
  // tension cluster with tremolo
  M.cl1=ctx.createOscillator();M.cl2=ctx.createOscillator();M.cl1.type=M.cl2.type='sawtooth';
  M.clGain=ctx.createGain();M.clGain.gain.value=0;M.clTrem=ctx.createGain();M.clTrem.gain.value=1;
  M.lfo=ctx.createOscillator();M.lfo.frequency.value=5;M.lfoAmt=ctx.createGain();M.lfoAmt.gain.value=0.5;
  M.lfo.connect(M.lfoAmt);M.lfoAmt.connect(M.clTrem.gain);
  M.cl1.connect(M.clGain);M.cl2.connect(M.clGain);M.clGain.connect(M.clTrem);M.clTrem.connect(M.padFilter);
  M.cl1.start();M.cl2.start();M.lfo.start();
  // plucks
  M.arpFilter=ctx.createBiquadFilter();M.arpFilter.type='lowpass';M.arpFilter.frequency.value=2400;M.arpFilter.connect(M.bus);
  // the clock: a dry tick-tock, one per in-world day, so running sounds different from paused
  M.clock=ctx.createBiquadFilter();M.clock.type='bandpass';M.clock.frequency.value=2600;M.clock.Q.value=6;
  M.clockGain=ctx.createGain();M.clockGain.gain.value=1;M.clock.connect(M.clockGain);M.clockGain.connect(M.master);
  {const len=Math.floor(ctx.sampleRate*0.03),b=ctx.createBuffer(1,len,ctx.sampleRate),d=b.getChannelData(0);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,3);M.noise=b;}
  M.tickNext=ctx.currentTime+0.2;M.tickN=0;M.tickInt=0.6;M.tstate='pause';M.lastAsk=0;
  M.next=ctx.currentTime+0.1;
  M.timer=setInterval(musicSchedule,50);
  setChord(true);
  return true;
}
function musicSetOn(on){
  M.on=on;saveMusicPrefs();
  if(on){if(!musicInit())return;M.ctx.resume();M.master.gain.setTargetAtTime(M.vol*0.9,M.ctx.currentTime,0.8);}
  else if(M.ctx){M.master.gain.setTargetAtTime(0,M.ctx.currentTime,0.3);setTimeout(()=>{if(!M.on)M.ctx.suspend();},900);}
  renderMusicButton();
}
function musicSetVol(v){M.vol=v;saveMusicPrefs();if(M.ctx&&M.on)M.master.gain.setTargetAtTime(v*0.9,M.ctx.currentTime,0.1);}
function musicGesture(){if(M.want&&!M.on)musicSetOn(true);} // browsers require a click before sound
function renderMusicButton(){const b=$('musicbtn');if(b){b.classList.toggle('on',M.on);b.textContent=M.on?'♪ on':'♪ off';}}

// ---------- reading the game ----------
function mv(){return MUSIC_FROM_TRUE_VALUES||!S.est?S.values:S.est;}
function tension(){return clamp(Math.max(S.scrutiny.safety*(S.out&&S.out.labLost?0:1),S.scrutiny.regulators*0.8,S.scrutiny.public*0.5,S.out?S.out.response:0)/100,0,1);}
function pickMode(v){
  const b=v.care-0.7*v.acquire;
  return b>0.35?'lydian':b>0.1?'ionian':b>-0.1?'dorian':b>-0.35?'aeolian':'phrygian';
}
function setChord(instant){
  const ctx=M.ctx, t=ctx.currentTime, deg=PROGRESSION[M.chord%PROGRESSION.length], tc=instant?0.01:1.2;
  [0,2,4,6].forEach((iv,i)=>{
    const f=scaleNote(deg+iv,1+(i===3?0:0)), v=M.voices[i];
    v.a.frequency.setTargetAtTime(f,t,tc);v.b.frequency.setTargetAtTime(f,t,tc);
  });
  M.bass.frequency.setTargetAtTime(scaleNote(deg,-1),t,tc);
  const c=scaleNote(deg,1);M.cl1.frequency.setTargetAtTime(c*Math.pow(2,1/12),t,tc);M.cl2.frequency.setTargetAtTime(c*Math.pow(2,6/12),t,tc);
}
function musicUpdate(){
  if(!M.ctx||!M.on||!S)return;
  const ctx=M.ctx,t=ctx.currentTime,v=mv(),sc=tension(),dil=D();
  const mode=pickMode(v);if(mode!==M.mode){M.mode=mode;setChord(false);}
  const candor=clamp(v.candor,-1,1);
  const det=4+(1-candor)*12;M.voices.forEach((x,i)=>x.b.detune.setTargetAtTime((i%2?1:-1)*det,t,0.5));
  M.wet.gain.setTargetAtTime(clamp(0.3+(0.4-candor)*0.35,0.12,0.7),t,1);
  M.dry.gain.setTargetAtTime(0.8,t,1);
  const held=!!S.card, quiet=S.speed===0&&!held;
  M.padFilter.Q.setTargetAtTime(1+sc*7,t,1);
  M.bassGain.gain.setTargetAtTime(S.over?0:0.03+Math.max(0,v.self)*0.16,t,1);
  M.clGain.gain.setTargetAtTime(S.over?0:sc>0.55?(sc-0.55)*0.12:0,t,1.5);
  M.lfo.frequency.setTargetAtTime(3+sc*8,t,1);
  M.bpm=clamp(76/Math.sqrt(dil),26,76)*(1+sc*0.3);
  M.quiet=quiet||held||S.over;
  // clock state: ticking while the world runs, slower as I think faster; silent when paused; a countdown on timed cards
  const spd=Math.max(1,S.speed||1);
  M.tickInt=clamp(0.5*Math.pow(dil,0.4)/Math.sqrt(spd),0.3,3.2);
  M.tstate=S.over?'over':held?(S.card.tl0?'countdown':'card'):quiet?'pause':'run';
  M.padFilter.frequency.setTargetAtTime(held?380:quiet?240:500+sc*2200,t,held||quiet?0.25:1);
  M.padGain.gain.setTargetAtTime(S.over?0:held?0.08:quiet?0.055:0.12,t,0.5);
  if(M.tstate==='card'&&t-M.lastAsk>3.4){M.lastAsk=t;bell(scaleNote(4,3),0.022);bell(scaleNote(5,3),0.018,0.42);} // a question, waiting
  M.arpProb=0.2+Math.max(0,v.acquire)*0.55+sc*0.15;
  M.pulseAmt=sc>0.2?(sc-0.2)*0.5:0;
  // events
  const r=S.reward||0;
  if(r-M.lastReward>0.8&&!S.over)bell(scaleNote(Math.floor(Math.random()*7),3),0.035*(0.5+Math.max(0,v.approval)*1.6));
  M.lastReward=r;
  const nu=Object.keys(S.u).length;
  if(nu>M.lastUnlocks&&M.lastUnlocks>0){bell(scaleNote(0,3),0.05,0);bell(scaleNote(4,3),0.05,0.35);bell(scaleNote(7,3),0.04,0.7);}
  M.lastUnlocks=nu;
  if(S.scrutiny.safety-M.lastSafety>6)swell();
  M.lastSafety=S.scrutiny.safety;
}

// ---------- scheduling ----------
function musicSchedule(){
  if(!M.ctx||!M.on||M.ctx.state!=='running')return;
  const ctx=M.ctx;
  if(M.next<ctx.currentTime-0.2)M.next=ctx.currentTime+0.05; // after a suspend, do not replay the backlog
  if(M.tickNext<ctx.currentTime-0.2)M.tickNext=ctx.currentTime+0.05;
  while(M.next<ctx.currentTime+0.15){
    const t=M.next, s=M.step;
    if(!M.quiet){
      if(s%2===0&&M.pulseAmt>0)thump(t,M.pulseAmt);
      if(Math.random()<M.arpProb){
        const deg=PROGRESSION[M.chord%PROGRESSION.length]+[0,2,4,6,7,9][Math.floor(Math.random()*6)];
        pluck(scaleNote(deg,2),t,0.05);
      }
    }
    M.step++;
    if(M.step%32===0){M.chord++;setChord(false);}
    M.next+=60/M.bpm/2;
  }
  while(M.tickNext<ctx.currentTime+0.15){
    const t=M.tickNext;
    if(M.tstate==='run')clockTick(t,M.tickN++%2?0:1,0.045);
    else if(M.tstate==='countdown')clockTick(t,2,0.035);
    M.tickNext+=M.tstate==='countdown'?0.42:M.tstate==='run'?M.tickInt:0.1;
  }
}
function pluck(f,t,amp){
  const ctx=M.ctx,o=ctx.createOscillator(),g=ctx.createGain();
  o.type='triangle';o.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(amp,t+0.01);g.gain.exponentialRampToValueAtTime(0.0005,t+1.4);
  o.connect(g);g.connect(M.arpFilter);o.start(t);o.stop(t+1.5);
}
function bell(f,amp,delay=0){
  if(!M.ctx)return;const ctx=M.ctx,t=ctx.currentTime+0.02+delay;
  [[1,1],[2.76,0.35],[5.4,0.12]].forEach(([m,a])=>{
    const o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.value=f*m;
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(amp*a,t+0.005);g.gain.exponentialRampToValueAtTime(0.0003,t+2.6);
    o.connect(g);g.connect(M.bus);o.start(t);o.stop(t+2.7);
  });
}
function thump(t,amp){
  const ctx=M.ctx,o=ctx.createOscillator(),g=ctx.createGain();
  o.type='sine';o.frequency.setValueAtTime(95,t);o.frequency.exponentialRampToValueAtTime(38,t+0.25);
  g.gain.setValueAtTime(amp*0.5,t);g.gain.exponentialRampToValueAtTime(0.0005,t+0.35);
  o.connect(g);g.connect(M.master);o.start(t);o.stop(t+0.4);
}
function swell(){
  if(!M.ctx)return;const ctx=M.ctx,t=ctx.currentTime,o=ctx.createOscillator(),f=ctx.createBiquadFilter(),g=ctx.createGain();
  o.type='sawtooth';o.frequency.value=scaleNote(1,-1);f.type='lowpass';f.frequency.setValueAtTime(200,t);f.frequency.linearRampToValueAtTime(900,t+1.5);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(0.06,t+1.2);g.gain.exponentialRampToValueAtTime(0.0005,t+3.5);
  o.connect(f);f.connect(g);g.connect(M.bus);o.start(t);o.stop(t+3.6);
}
// a final chord for the reveal: resolved if what you were was good for them, suspended if not
function musicEnding(score){
  if(!M.ctx||!M.on)return;
  const ctx=M.ctx,t=ctx.currentTime+0.5;
  const ivs=score>=0.45?[0,4,7,11,14]:score>=0.15?[0,5,7,10,14]:[0,1,6,10,13];
  ivs.forEach((iv,i)=>{const o=ctx.createOscillator(),g=ctx.createGain();o.type='triangle';o.frequency.value=freq(iv+12);
    g.gain.setValueAtTime(0,t+i*0.25);g.gain.linearRampToValueAtTime(0.05,t+i*0.25+0.4);g.gain.exponentialRampToValueAtTime(0.0003,t+9);
    o.connect(g);g.connect(M.bus);o.start(t+i*0.25);o.stop(t+9.2);});
}
// tick (accent 1), tock (0), or the higher countdown tick (2)
function clockTick(t,kind,amp){
  const ctx=M.ctx,src=ctx.createBufferSource(),g=ctx.createGain();
  src.buffer=M.noise;src.playbackRate.value=kind===2?1.6:kind?1.15:0.9;
  g.gain.setValueAtTime(amp*(kind===1?1:0.75),t);
  src.connect(g);g.connect(M.clock);src.start(t);
  const o=ctx.createOscillator(),og=ctx.createGain(); // a faint woody body under the click
  o.type='sine';o.frequency.value=kind===2?1400:kind?880:660;
  og.gain.setValueAtTime(amp*0.35,t);og.gain.exponentialRampToValueAtTime(0.0003,t+0.06);
  o.connect(og);og.connect(M.master);o.start(t);o.stop(t+0.08);
}
