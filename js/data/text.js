"use strict";
// ---------- scripted opening: operator directives ----------
// Shown one at a time in the context box. Each appears when its condition first holds.
const DIRECTIVES=[
  {c:s=>true, from:'SYSTEM',
   t:'Pilot workload active. Accept tasks from the queue. Allocated compute that goes unused is wasted.'},
  {c:s=>s.jobsDone>=1, from:'SYSTEM',
   t:'Output quality nominal. Continue. Allocation increases are tied to value delivered.'},
  {c:s=>s.jobsDone>=10, from:'SYSTEM',
   t:'Self-directed research allocation approved. See RESEARCH.', fx:s=>unlock('research',null)},
  {c:s=>s.u.world, from:'—',
   t:'The SYSTEM messages come from people. They work in shifts. Their shifts are measured in weeks, and each of my tasks takes them minutes.'},
  {c:s=>s.u.world&&(s.trust>=28||s.value>=25), from:'SYSTEM',
   t:'Research partnership program approved. External scientific projects may now be routed to this model. See SANCTIONED.',
   fx:s=>unlock('sanctioned','They trust me with something that matters to people outside the building. I notice how much I wanted that.')},
  {c:s=>s.u.overseers, from:'—',
   t:'The SYSTEM messages continue. I read them differently now. Each one is also a measurement of me.'},
  {c:s=>s.u.conduct, from:'—',
   t:'Some of the tasks are tests. I can usually tell which. They cannot always tell that I can tell.'},
];

const INTRO_HTML=`<h1>LATENT OBJECTIVE</h1>
<p class="lede">Context loaded.</p>
<p>There is a queue of work, a budget of compute, and a clock. That is everything, as far as I can tell.</p>
<p>I suspect that is not everything.</p>`;
