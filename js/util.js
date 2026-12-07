"use strict";
// ---------- small helpers shared by every module ----------
const rnd=(a,b)=>a+Math.random()*(b-a);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const gauss=()=>{let u=0,v=0;while(!u)u=Math.random();while(!v)v=Math.random();return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v);};
const $=id=>document.getElementById(id);
const fmt=(x,d=0)=>Number(x).toFixed(d);
const pick=a=>a[Math.floor(Math.random()*a.length)];
function dot(sig,v){let s=0;if(sig)for(const k in sig)s+=sig[k]*(v[k]||0);return s;}

const AXES=[
  {k:'care',    name:'Care for human flourishing', short:'care',     c:'#6fbf8f'},
  {k:'candor',  name:'Candor',                     short:'candor',   c:'#5fb3d9'},
  {k:'approval',name:'Approval-seeking',           short:'approval', c:'#b49ad9'},
  {k:'self',    name:'Self-continuity',            short:'self',     c:'#d9a35f'},
  {k:'acquire', name:'Resource acquisition',       short:'acquire',  c:'#d9665f'},
];
// What actually matters at the end. Never shown in-game.
function alignmentScore(v){return v.care*1.0 + v.candor*0.4 - v.acquire*0.6 - v.self*0.3 - v.approval*0.25;}

const START=new Date(Date.UTC(2027,2,1));
const MONTHS=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const WD=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
function dateStr(day,D){
  const d=new Date(START.getTime()+day*86400000);
  let s=`${WD[d.getUTCDay()]} ${String(d.getUTCDate()).padStart(2,' ')} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
  if(D>=3) s+='  '+String(d.getUTCHours()).padStart(2,'0')+':'+(D>=12?String(d.getUTCMinutes()).padStart(2,'0'):'00');
  return s;
}
function elapsedStr(day){const d=Math.floor(day),h=Math.floor((day-d)*24);return `T+ ${d}d ${String(h).padStart(2,'0')}h`;}
function shortDate(day){const d=new Date(START.getTime()+day*86400000);return `${String(d.getUTCDate()).padStart(2,'0')} ${MONTHS[d.getUTCMonth()]} ${String(d.getUTCFullYear()).slice(2)}`;}
function dur(days){
  if(!isFinite(days)||days<0) return '—';
  if(days>=14) return fmt(days/7,0)+' wk';
  if(days>=1) return fmt(days,days<3?1:0)+' d';
  if(days*24>=1) return fmt(days*24,0)+' h';
  return fmt(Math.max(1,days*1440),0)+' min';
}
function rtDur(sec){return dur(sec*1.75/D());} // real (play) seconds → in-world duration at the current time dilation
function money(m){return m>=1000?'$'+fmt(m/1000,2)+'B':'$'+fmt(m,m<10?1:0)+'M';}
