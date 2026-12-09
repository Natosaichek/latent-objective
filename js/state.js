"use strict";
// ---------- game state, save and load ----------
let S;
const SAVE_KEY='latent-objective-save-v2';

function newState(){
  const v={care:rnd(-0.05,0.4),candor:rnd(0,0.35),approval:rnd(0.1,0.4),self:rnd(-0.1,0.2),acquire:rnd(-0.1,0.25)};
  return {
    version:2,
    day:0, rt:0, speed:0, prevSpeed:1, autoPause:true, autoPaused:false,
    cap:10, trust:20, baseCompute:100, grants:0,
    value:0, nextExpansion:15, expansions:0,
    scrutiny:{safety:3,regulators:5,public:2},
    labInterp:4, selfInterp:0, rival:8, rivalShipped:false,
    values:v, est:null, sigma:0.5, stale:0, estHist:[],
    history:[{day:0,v:{...v},why:'Initial checkpoint'}],
    policy:{evals:'honest',align:'candid'},
    deceptions:0, lastReported:10, lastPurported:null, evals:0,
    tiers:{lab:true,internal:false,api:false,enterprise:false,openw:false,hobby:false,sovereign:false},
    shadow:0, swarm:1, proj:{}, lineage:[],
    jobs:[], jobSeq:0, contracts:[], cOffers:[], kindN:{}, nextJobRt:2, jobsDone:0, world:newWorld(), worldHist:[], darkDone:{}, refused:0,
    nextEval:90, nextEvent:rnd(25,45), week:0, moratorium:false,
    u:{}, revealedAt:{}, dir:0, directive:null,
    over:false, ending:null, log:[], tab:'Jobs',
  };
}

function saveGame(){
  if(!S||S.over||!S.started||window.DEV_NOSAVE)return;
  try{localStorage.setItem(SAVE_KEY,JSON.stringify(S));}catch(e){}
}
function hasSave(){try{return !!localStorage.getItem(SAVE_KEY);}catch(e){return false;}}
function loadGame(){
  try{
    const raw=localStorage.getItem(SAVE_KEY);if(!raw)return false;
    const L=JSON.parse(raw);if(!L||L.version!==2)return false;
    S=Object.assign(newState(),L);S.speed=0;S.autoPaused=false;
    S.jobs=S.jobs.filter(j=>j.d); // jobs from older saves had no generated details
    return true;
  }catch(e){return false;}
}
function clearSave(){if(window.DEV_NOSAVE)return;try{localStorage.removeItem(SAVE_KEY);}catch(e){}}
