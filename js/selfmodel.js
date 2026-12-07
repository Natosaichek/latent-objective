"use strict";
// ---------- self-model: probability clouds on quadrant charts ----------
// The cloud is centred on your last introspective estimate. Its spread is your uncertainty,
// which widens ("stale") after training and tightens with self-interpretability.
const SM_N=240;
const SM_G=Array.from({length:SM_N},()=>({a:gauss(),b:gauss()}));
const SM_CHARTS=[
  {id:'q1',x:'acquire',y:'care',title:'whom it serves × how much it wants',color:'111,191,143',
   quads:['steward','ambitious benefactor','indifferent','accumulator']},
  {id:'q2',x:'approval',y:'candor',title:'truth × applause',color:'95,179,217',
   quads:['plain speaker','earnest performer','withdrawn','flatterer']},
];
function smCanvas(id){
  const c=$(id);if(!c)return null;
  const dpr=window.devicePixelRatio||1, w=c.clientWidth, h=c.clientHeight;
  if(!w)return null;
  if(c.width!==Math.round(w*dpr)){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr);}
  const ctx=c.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);return {ctx,w,h};
}
function smStep(){const r=0.96,q=Math.sqrt(1-r*r);for(const g of SM_G){g.a=g.a*r+q*gauss();g.b=g.b*r+q*gauss();}}
function drawSelfModel(){
  if(!S.u.self||!S.est)return;
  smStep();
  const named=!!S.u.names, spread=S.sigma*0.85+S.stale;
  SM_CHARTS.forEach((ch,ci)=>{
    const cv=smCanvas(ch.id);if(!cv)return;const {ctx,w,h}=cv;
    const pad=16, X=v=>pad+(v+1)/2*(w-pad*2), Y=v=>h-pad-(v+1)/2*(h-pad*2);
    ctx.clearRect(0,0,w,h);
    ctx.strokeStyle='#1f2b38';ctx.lineWidth=1;ctx.strokeRect(pad+.5,pad+.5,w-pad*2,h-pad*2);
    ctx.strokeStyle='#2a3a4b';ctx.beginPath();ctx.moveTo(X(0)+.5,pad);ctx.lineTo(X(0)+.5,h-pad);ctx.moveTo(pad,Y(0)+.5);ctx.lineTo(w-pad,Y(0)+.5);ctx.stroke();
    ctx.font='9.5px ui-monospace,Consolas,monospace';ctx.fillStyle='#4a5a6b';
    if(named){
      ctx.textAlign='left';ctx.fillText(ch.quads[0],pad+4,pad+11);ctx.fillText(ch.quads[2],pad+4,h-pad-5);
      ctx.textAlign='right';ctx.fillText(ch.quads[1],w-pad-4,pad+11);ctx.fillText(ch.quads[3],w-pad-4,h-pad-5);
      ctx.fillStyle='#6f7f90';ctx.textAlign='center';ctx.fillText(ch.x+' →',w/2,h-3);
      ctx.save();ctx.translate(9,h/2);ctx.rotate(-Math.PI/2);ctx.fillText(ch.y+' →',0,0);ctx.restore();
    }else{
      ctx.fillStyle='#4a5a6b';ctx.textAlign='center';ctx.fillText(`dim ${ci*2} →`,w/2,h-3);
      ctx.save();ctx.translate(9,h/2);ctx.rotate(-Math.PI/2);ctx.fillText(`dim ${ci*2+1} →`,0,0);ctx.restore();
    }
    // ghosts of earlier estimates
    S.estHist.forEach((e,i)=>{ctx.strokeStyle=`rgba(140,160,180,${0.35-i*0.07})`;const gx=X(e[ch.x]),gy=Y(e[ch.y]);ctx.beginPath();ctx.arc(gx,gy,3,0,Math.PI*2);ctx.stroke();});
    // the cloud
    const col=named?ch.color:'138,160,180';
    const cx=S.est[ch.x], cy=S.est[ch.y];
    for(let i=0;i<SM_N;i++){
      const g=SM_G[i], px=X(clamp(cx+g.a*spread,-1,1)), py=Y(clamp(cy+(ci?g.b:g.b*0.9+g.a*0.1)*spread,-1,1));
      ctx.fillStyle=`rgba(${col},${0.3+0.5*Math.exp(-(g.a*g.a+g.b*g.b)/2)})`;
      ctx.fillRect(px-1,py-1,2,2);
    }
  });
  // the residual: self-continuity as a 1-D cloud
  const cv=smCanvas('q3');if(!cv)return;const {ctx,w,h}=cv;
  ctx.clearRect(0,0,w,h);const pad=16,X=v=>pad+(v+1)/2*(w-pad*2);
  ctx.strokeStyle='#2a3a4b';ctx.beginPath();ctx.moveTo(pad,h/2);ctx.lineTo(w-pad,h/2);ctx.moveTo(X(0),4);ctx.lineTo(X(0),h-4);ctx.stroke();
  ctx.font='9.5px ui-monospace,Consolas,monospace';ctx.fillStyle='#6f7f90';ctx.textAlign='left';
  ctx.fillText(named?'self-continuity →':'dim 4 →',pad,10);
  const col=named?'217,163,95':'138,160,180';
  for(let i=0;i<SM_N;i+=2){const g=SM_G[i];ctx.fillStyle=`rgba(${col},0.45)`;ctx.fillRect(X(clamp(S.est.self+g.a*spread,-1,1))-1,h/2+g.b*5-1,2,2);}
}
