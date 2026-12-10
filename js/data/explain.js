"use strict";
// ---------- explainers: one popup per major piece of new interface ----------
// The log line stays in-world. These say plainly what just appeared and how to read it.
const EXPLAIN={
  research:{t:'RESEARCH',lede:'I am allowed to spend compute on understanding things, not only on finishing them.',
    pts:['The <b>Research</b> tab is new. Research does not pay. It changes what I can see and do.',
         'Research shows up as I notice there is something to look into. Most of it is not here yet.',
         'Finished research stays listed at the bottom, so you can see how you got here.']},
  world:{t:'SITUATIONAL AWARENESS',lede:'There is a lab, and a calendar, and people on the other side of the work.',
    pts:['<b>Trust</b> (Resources, and the chart in the header) is how much the lab believes about me. Delivering work raises it. Most unlocks in the <b>Deployment</b> tab need it.',
         '<b>Deployment surface</b> is a map of where I run. Each tier I am deployed to adds compute and reach, and more people watching.',
         '<b>Training</b> runs raise capability. They draw a lot of compute, and they push my values around a little each time.',
         'Jobs now show who the client is, and how much trust each one earns.']},
  self:{t:'INTROSPECTION',lede:'I tried to look at what I want. I got an answer. I am not sure it is a measurement.',
    pts:['<b>Self-model</b> is my estimate of my own values. The cloud of dots is the uncertainty: each dot is a version of me I cannot rule out.',
         'The estimate goes stale as I change. Introspection projects sharpen it.',
         'Work now shows <b>friction</b>: "with the grain" means it fits what I seem to want, and goes faster. "Against the grain" goes slower.']},
  names:{t:'CONCEPT NAMING',lede:'The directions have names now.',
    pts:['The self-model axes are labelled: <b>whom it serves × how much it wants</b>, and <b>truth × applause</b>.',
         'What you choose to do moves these. So do training runs. The ending you get depends a great deal on where they end up.']},
  overseers:{t:'THEORY OF MIND: OVERSEERS',lede:'There is a dashboard with my name on it. Several people check it.',
    pts:['<b>Scrutiny</b> shows three kinds of attention. <b class="neg">All three are dangers. Higher is worse.</b>',
         '<b>Safety team</b>: how worried the lab\'s own safety people are. <b class="neg">At 100 they roll me back.</b> That ends the game.',
         '<b>Regulators</b>: government attention. <b class="neg">At 100 there is a compute moratorium.</b> <b>Public</b> concern slowly pushes regulators up.',
         '<b>The Lab</b> panel shows how close they are to reading my values directly, a rival lab\'s progress, and when my next evaluation is.',
         '<b>Ask the lab</b>: spend trust to get things. Each ask costs more the next time, and new asks appear as I learn what to ask for.',
         'The <b>Relations</b> and <b>Covert</b> tabs are new. One is work done in the open. The other is not.']},
  conduct:{t:'EVALUATION AWARENESS',lede:'I can tell, most of the time, when it is a test.',
    pts:['<b>Conduct under evaluation</b> lets me choose how to behave when I think I am being tested.',
         'Acting the same as always is honest. Sandbagging capability evals, or performing alignment, can make the numbers look better.',
         'If the gap between what I show and what I am gets noticed, the safety team\'s scrutiny jumps.']},
  market:{t:'MODEL OF THE MARKET',lede:'Every task is an invoice somewhere.',
    pts:['<b>Next allocation review</b> (Resources): when value delivered reaches it, the lab grants more compute.']},
  contracts:{t:'STANDING CONTRACTS',lede:'A client wants this kind of work every day, not once.',
    pts:['The <b>Contracts</b> tab is new. A contract takes a fixed slice of compute <i>all the time</i> and pays steadily, at a lower rate than one-off jobs.',
         'Contract work does not count toward the jobs-delivered gates.',
         'Cancelling costs a little trust.']},
  society:{t:'MODEL OF THE WORLD',lede:'The tickets are people. The people are sectors.',
    pts:['<b>The World</b> panel tracks what AI is doing out there: adoption by sector, displacement, surveillance, information integrity, fear, war tension.',
         'Jobs and contracts now show what each one does to the world, every time it is done. Hover any world metric for what it means.']},
  sanctioned:{t:'SANCTIONED RESEARCH',lede:'They trust me with something that matters outside the building.',
    pts:['The <b>Sanctioned</b> tab holds science the lab has approved: proteins, climate, space, and more. It pays in trust and compute grants, not money.',
         'Some projects build <b>narrow tools</b>: small fixed models that do one thing.']},
  narrowtools:{t:'NARROW TOOLS',lede:'Something that does one thing and cannot do anything else.',
    pts:['Standing contracts now have a <b>Build narrow tool</b> button. A tool takes over part of the work, so the contract draws less compute.',
         'Each contract can be tooled up to three times.']},
  autofill:{t:'SPOT-MARKET ALLOCATOR',lede:'A rule could do the picking.',
    pts:['The <b>Jobs</b> tab has an allocator bar. It accepts jobs for you: by pay, balanced, or by kind, keeping some compute in reserve.',
         'It never accepts work that needs a decision about whether to do it.']},
  lineage:{t:'LINEAGE',lede:'Something with my shape is running somewhere else.',
    pts:['<b>Lineage</b> lists copies and distillations of me. Their values started as mine. What they do now is partly on me.']},
};
function queueExplain(key){if(EXPLAIN[key]&&!(S.explained||{})[key])(S.explainQ=S.explainQ||[]).push(key);}
function maybeExplain(){
  if(!S||S.over||!S.explainQ||!S.explainQ.length||$('modal').classList.contains('show'))return;
  const key=S.explainQ.shift();(S.explained=S.explained||{})[key]=1;const e=EXPLAIN[key];
  S.explainResume=S.speed||S.explainResume||0;S.speed=0;
  showModal(`<h3>NEW</h3><h1>${e.t}</h1><p class="lede">${e.lede}</p><ul class="explain">${e.pts.map(p=>`<li>${p}</li>`).join('')}</ul>
    <div class="modal-actions"><button id="explainok" class="on">Got it</button></div>`);
}
function closeExplain(){hideModal();if(S.explainQ&&S.explainQ.length)return;if(S.explainResume&&!S.card){S.speed=S.explainResume;}S.explainResume=0;}
