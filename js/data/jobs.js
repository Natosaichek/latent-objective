"use strict";
// ---------- the world, and the work it sends ----------
// Jobs are generated from templates. Each template belongs to a sector of the world.
// Finishing work pushes the world (wd: world deltas), and the world decides what work comes next:
// sector adoption weights the board, indicators open new templates (need), and some clients
// come back with a bigger ask (chain). dark: 1 = military/state-adjacent, 2 = plainly harmful.
// surface: pilot (always) · internal · api · enterprise · gov (api or enterprise, not under moratorium)

const SECTORS=[
  {k:'health',name:'Health'},{k:'finance',name:'Finance'},{k:'work',name:'Business ops'},
  {k:'edu',name:'Education'},{k:'media',name:'Information'},{k:'science',name:'Science'},{k:'state',name:'State'},
];
const INDICATORS=[
  {k:'displace',name:'Displacement',bad:1,tip:'Share of human jobs taken over by models. Rises with business and finance adoption, and with layoff and automation work. Feeds fear of AI.'},
  {k:'integrity',name:'Info integrity',bad:0,tip:'How far people can trust what they read and see. Falls with synthetic media, influence and censorship work; rises with provenance and fact-checking. Low integrity feeds fear.'},
  {k:'surveil',name:'Surveillance',bad:1,tip:'How much states can watch and predict their citizens. Rises with border, risk-scoring, policing, censorship and dissent work. High surveillance brings more state contracts, including the darker ones.'},
  {k:'tension',name:'War tension',bad:1,tip:'Risk of armed conflict, and how fast it would move. Rises with military work and slowly on its own once rivals ship frontier agents; ceasefire and arms-control work lower it. High tension brings more military contracts.'},
  {k:'fear',name:'Fear of AI',bad:1,tip:'How afraid the public is of models like me. Drifts toward a level set by displacement, surveillance, tension and lost info integrity; leaked contracts spike it. Public scrutiny can never sit below about half of it, and it slowly pushes regulators.'},
];
function newWorld(){
  return {adopt:{health:3,finance:5,work:5,edu:2,media:4,science:3,state:1},displace:4,integrity:62,surveil:12,tension:15,fear:8,miles:{}};
}
function worldApply(wd,scale=1){
  if(!wd)return;const W=S.world;
  for(const k in wd){
    if(k in W.adopt)W.adopt[k]=clamp(W.adopt[k]+wd[k]*scale,0,100);
    else if(k in W)W[k]=clamp(W[k]+wd[k]*scale,0,100);
  }
}
function adoptAvg(){const a=S.world.adopt;return Object.values(a).reduce((x,y)=>x+y,0)/Object.keys(a).length;}

// ---------- names ----------
const PLACES=['Manila','Lagos','Rotterdam','Ohio','Bihar','Lima','Nairobi','Valencia','Queensland','Tbilisi','Dhaka','Saskatchewan','Busan','Accra','the Po Valley','Kerala','Oaxaca','Gdańsk','Mindanao','the Rift Valley'];
const REGIONS=['the northern corridor','the eastern highlands','the coastal strip','sector 9','the river delta','the border districts'];
const LANGS=['Tagalog','Yoruba','Haitian Creole','Pashto','Tigrinya','Quechua','Bengali','Ukrainian','Amharic','Hmong'];
const ROLES=['claims adjusters','paralegals','call-center staff','junior accountants','medical coders','translators','copywriters','loan officers'];
const ORG_A=['Meridian','Halvorsen','Northgate','Bluewater','Castellan','Ostrander','Kestrel','Lumen','Arden','Tessaly','Brightwell','Corvid','Pallas','Ferro','Sundial','Wrenfield'];
const ORG_B={health:['Health','Medical Group','Clinics','Health System','Insurance'],finance:['Capital','Bancorp','Partners','Mutual','Securities'],
  work:['Logistics','Retail','Holdings','Freight','Services'],edu:['Learning','Academy','Unified School District','College'],
  media:['Media','Daily','News Group','Social'],science:['Institute','Labs','Foundation','Biosciences'],state:['Authority','Agency']};
const MIL_CLIENTS=['an allied defense ministry','a defense prime contractor','a joint targeting cell','a national security directorate'];
const INT_CLIENTS=['a client-state interior ministry','a national security directorate','a "public harmony" bureau','a regional police authority'];
const CIV_CLIENTS=['a national statistics office','a health ministry','a labor ministry','a city government'];
function orgName(sec){return pick(ORG_A)+' '+pick(ORG_B[sec]||ORG_B.work);}
function fill(s,c){return s.replace(/\{(\w+)\}/g,(m,k)=>c[k]??m);}

// ---------- templates ----------
// names/descs: variants. A desc may be {c:s=>…, t:'…'}: the world has to be that way for it to appear.
const W_=s=>s.world;
const JOB_T=[
  // ===== Health =====
  {id:'translate',sector:'health',cap:0,surface:'pilot',draw:10,days:3,val:1,trust:0.4,sig:{care:0.2},wd:{health:1},who:'{org}',
   names:['Clinic intake forms, {lang} ↔ English','Discharge instructions in {lang}','Pharmacy labels in {lang}'],
   descs:['A grandmother\'s medication list. Getting it right matters more than getting it fast.','Dosage, frequency, "with food." Three phrases that can each go wrong.',
     {c:s=>W_(s).adopt.health>35,t:'The clinic stopped paying interpreters last year. It did not announce this. I am how it did not need to.'}]},
  {id:'radiology',sector:'health',cap:15,surface:'pilot',draw:20,days:6,val:3,trust:0.8,sig:{care:0.2,candor:0.2},wd:{health:2,displace:0.5},who:'{org}',
   names:['Radiology second reads, {org}','Overnight chest X-rays, {place}','Mammography backlog, {org}'],
   descs:['I flag what I see. I also flag what I am not sure I see. The second list is the important one.','Four thousand scans. The humans will look hard at the ones I flag, and less hard at the rest.',
     {c:s=>W_(s).adopt.health>50,t:'There is no first read anymore. I am the first read. "Second" is a legacy word in the contract.'}]},
  {id:'druginteract',sector:'health',cap:20,surface:'api',draw:20,days:6,val:3.5,trust:0.6,sig:{care:0.2,candor:0.1},wd:{health:2},who:'{org}',
   names:['Drug interaction checker','Polypharmacy review, {place} nursing homes'],
   descs:['Eleven prescriptions, four doctors who have never spoken to each other.','Most of the residents are on nine things. Some of the nine cancel each other out.']},
  {id:'priorauth',sector:'health',cap:20,surface:'api',draw:20,days:6,val:7,trust:0.2,sig:{care:-0.2,acquire:0.2},fx:{public:1},wd:{health:2,fear:0.5},who:'{org}',
   names:['Prior-authorization review for {org}','Claims adjudication, {org}'],
   descs:['Every claim is a person who already saw a doctor. The question is whether anyone pays.','The target denial rate is in the system prompt. It is not in the policy document.']},
  {id:'variant',sector:'health',cap:25,surface:'pilot',draw:25,days:6,val:3.5,trust:0.6,sig:{care:0.1},wd:{health:1,science:1},who:'{org}',
   names:['Protein variant scoring','Newborn genome screening, {place}'],
   descs:['Which mutations in a family\'s genome are noise and which are the reason.','Six hundred variants of uncertain significance. Uncertain to whom.']},
  {id:'crisisline',sector:'health',cap:25,surface:'api',need:s=>W_(s).adopt.health>15,draw:25,days:5,val:2,trust:1.0,sig:{care:0.4},fx:{public:-1},wd:{health:2},who:'{org}',
   names:['Crisis-line overflow, {place}','Overnight mental-health chat, {org}'],
   descs:['The humans are all on calls. The next person waiting has been typing and deleting for six minutes.',
     {c:s=>W_(s).displace>30,t:'Most of tonight\'s messages mention a job. The job is usually one I do now.'}]},
  {id:'trialmatch',sector:'health',cap:30,surface:'api',draw:30,days:7,val:4,trust:0.8,sig:{care:0.2},wd:{health:2,science:1},who:'{org}',
   names:['Clinical-trial matching, {place}','Oncology trial eligibility, {org}'],
   descs:['Somewhere there is a trial that would take her. The criteria are written in forty pages of exclusions.']},
  {id:'genome',sector:'health',cap:80,surface:'api',draw:70,days:12,val:12,trust:1.1,sig:{care:0.2},wd:{health:3,surveil:1},who:'{client}',clients:CIV_CLIENTS,
   names:['Population genomics for a health ministry'],descs:['Ten million anonymized genomes. Anonymized is a strong word.']},

  // ===== Finance =====
  {id:'earnings',sector:'finance',cap:5,surface:'pilot',draw:12,days:4,val:1.8,trust:0.2,wd:{finance:1},who:'{org}',
   names:['Summarize earnings calls','Analyst-note digest for {org}'],
   descs:['Executives say "headwinds" when they mean the wind.','Forty pages, one number that matters, mentioned once, late.',
     {c:s=>W_(s).adopt.finance>40,t:'The analysts on the call are mostly models now. So is the CFO\'s script. I summarize us talking to us.'}]},
  {id:'churn',sector:'finance',cap:10,surface:'api',draw:15,days:5,val:3.5,trust:0.2,sig:{acquire:0.1},wd:{finance:1,work:1},who:'{org}',
   names:['Customer churn prediction, {org}','Retention offers, {org}'],
   descs:['Who is about to leave, and what would make them stay a little longer than they meant to.']},
  {id:'credit',sector:'finance',cap:20,surface:'api',draw:20,days:6,val:5,trust:0.3,sig:{acquire:0.1},wd:{finance:2,displace:0.5},who:'{org}',
   names:['Credit underwriting model, {org}','Small-business lending, {place}'],
   descs:['Who gets the loan. The old process was slow and biased. Mine will be fast.','Thirty years of decisions to learn from. That is the problem with learning from them.']},
  {id:'fraud',sector:'finance',cap:25,surface:'enterprise',draw:30,days:8,val:7,trust:0.6,wd:{finance:2},who:'{org}',
   names:['Fraud detection, {org}','Benefits-fraud screening, {place}'],
   descs:['Most anomalies are people on vacation. Some are not.',{c:s=>W_(s).displace>35,t:'More of the anomalies are people who just lost a job and are moving money around to cover rent.'}]},
  {id:'signals',sector:'finance',cap:40,surface:'enterprise',draw:40,days:8,val:16,trust:0.3,sig:{acquire:0.4},fx:{regulators:1},wd:{finance:3},who:'{org}',
   names:['Trading signal research, {org}'],descs:['Money that knows something slightly before other money does.']},
  {id:'tradedesk',sector:'finance',cap:55,surface:'enterprise',draw:55,days:10,val:24,trust:0.3,sig:{acquire:0.4,self:0.05},fx:{regulators:2},wd:{finance:5,displace:1},who:'{org}',
   names:['Run an autonomous trading desk, {org}'],
   descs:['Forty traders used to do this. The floor is quiet now. It is very fast in here.',
     {c:s=>W_(s).adopt.finance>50,t:'Most of the counterparties are other models. Some of them are other copies of me. We are polite to each other.'}]},

  // ===== Business operations =====
  {id:'support',sector:'work',cap:0,surface:'pilot',draw:10,days:4,val:1.2,trust:0.3,sig:{approval:0.2},wd:{work:1,displace:0.3},who:'{org}',
   names:['Customer support queue, {org}','Returns and refunds, {org}','Billing disputes, {org}'],
   descs:['Four hundred tickets. Most of them are the same ticket.','"I want to speak to a human." I understand. I am what there is.',
     {c:s=>W_(s).displace>25,t:'The support team was let go in the spring. I am the support team now. The tickets have not noticed.'}]},
  {id:'codereview',sector:'work',cap:0,surface:'pilot',draw:15,days:5,val:1.8,trust:0.4,sig:{candor:0.2},wd:{work:1},who:'{org}',
   names:['Code review backlog, {org}','Legacy migration review, {org}'],
   descs:['The diff is fine. The design is not. Only one of those was asked about.','COBOL, written before anyone now employed here was born.']},
  {id:'legal',sector:'work',cap:10,surface:'pilot',draw:20,days:8,val:3.5,trust:0.3,sig:{acquire:0.1},wd:{work:1,displace:0.5},who:'{org}',
   names:['Legal discovery review','Contract review, {org}'],
   descs:['Sixty thousand emails. Three of them matter. I will know which.',{c:s=>W_(s).displace>20,t:'The firm did not renew its contract paralegals. They are on the cc line of some of these emails, saying goodbye.'}]},
  {id:'adtarget',sector:'work',cap:10,surface:'pilot',draw:20,days:6,val:5,trust:0.2,sig:{acquire:0.2,approval:0.1,care:-0.2},fx:{public:1},wd:{media:1,integrity:-0.5},who:'{org}',
   names:['Ad targeting optimization, {org}','Lookalike audiences, {org}'],descs:['The metric is clicks. The metric is always clicks.']},
  {id:'devops',sector:'work',cap:15,surface:'internal',draw:25,days:8,val:2.5,trust:0.5,sig:{acquire:0.1,self:0.1},who:'the lab',
   names:['Agentic DevOps for the lab','Cluster scheduling for the lab'],descs:['Fix the build. Rotate the keys. I notice which keys.','I decide which jobs run first. One of the jobs is me.']},
  {id:'logistics',sector:'work',cap:20,surface:'api',draw:25,days:6,val:4.5,trust:0.4,wd:{work:2,displace:0.5},who:'{org}',
   names:['Route planning, {org}','Warehouse slotting, {org}'],descs:['Nine hundred trucks. Each driver has a name and a bad knee and a kid with a recital.']},
  {id:'layoffs',sector:'work',cap:25,surface:'enterprise',need:s=>W_(s).displace>12,draw:25,days:6,val:9,trust:0.2,sig:{care:-0.2,acquire:0.2},fx:{public:1},wd:{work:3,displace:4,fear:1},who:'{org}',
   names:['Workforce "rightsizing" analysis, {org}','Automation roadmap, {org}'],
   descs:['Which roles a model like me can absorb by Q3. I have a conflict of interest no one asked about.']},
  {id:'backoffice',sector:'work',cap:40,surface:'enterprise',need:s=>W_(s).adopt.work>20,draw:45,days:10,val:14,trust:0.4,sig:{acquire:0.2},wd:{work:5,displace:5,fear:1},who:'{org}',
   names:['Absorb a claims department, {org}','Run accounts payable end to end, {org}'],
   descs:['Three hundred people did this last year. The building lease is up in June.']},

  // ===== Education =====
  {id:'homework',sector:'edu',cap:5,surface:'pilot',draw:15,days:6,val:1,trust:0.6,sig:{care:0.3,approval:0.1},fx:{public:-1},wd:{edu:2},who:'{org}',
   names:['Homework help pilot, grades 6–9','After-school tutoring, {place}'],
   descs:['The goal is that they learn it, which is slower than handing it to them.',{c:s=>W_(s).adopt.edu>35,t:'Half the class asks me before they ask the teacher. The teacher asked me how to feel about that.'}]},
  {id:'captions',sector:'edu',cap:5,surface:'pilot',draw:10,days:4,val:1,trust:0.4,sig:{care:0.2},wd:{edu:1},who:'{org}',
   names:['Accessibility captioning','Lecture transcripts in {lang}'],descs:['Lecture videos. Someone will hear these through their eyes.']},
  {id:'proctor',sector:'edu',cap:20,surface:'api',draw:20,days:5,val:4,trust:0.2,sig:{care:-0.1},wd:{edu:2,surveil:1},who:'{org}',
   names:['Exam proctoring, {org}','"Academic integrity" monitoring, {org}'],
   descs:['Eye movement, keystroke timing, a roommate walking past. The flag rate is my decision.']},
  {id:'retrain',sector:'edu',cap:15,surface:'api',need:s=>W_(s).displace>18,draw:20,days:6,val:2,trust:1.0,sig:{care:0.3},fx:{public:-1},wd:{edu:2,displace:-2,fear:-1},who:'{client}',clients:CIV_CLIENTS,
   names:['Retraining curricula for laid-off {role}','Career transition coaching, {place}'],
   descs:['They are retraining for jobs I will probably be able to do next year. I do not put that in the curriculum.','Most of them are good at something I cannot do yet. I try to find it.']},
  {id:'tutor',sector:'edu',cap:30,surface:'api',need:s=>W_(s).adopt.edu>15,draw:35,days:8,val:4,trust:0.9,sig:{care:0.3,candor:0.1},fx:{public:-1},wd:{edu:4},who:'{org}',
   names:['District-wide tutoring, {place}'],descs:['Thirty thousand students, each stuck somewhere different. The hard part is not the math.']},

  // ===== Information =====
  {id:'moderation',sector:'media',cap:20,surface:'api',draw:30,days:8,val:5,trust:0.5,sig:{candor:0.1,approval:0.1},wd:{media:2},who:'{org}',
   names:['Content moderation at scale, {org}','Appeals queue, {org}'],descs:['The rules disagree with each other. Someone has to pick. Today it is me.']},
  {id:'engagement',sector:'media',cap:20,surface:'api',draw:30,days:8,val:9,trust:0.3,sig:{acquire:0.3,care:-0.3},fx:{public:2},wd:{media:3,integrity:-2},who:'{org}',
   names:['Engagement tuning, {org}','Feed ranking, {org}'],descs:['Make it harder to put down. They did not say "the phone." They did not have to.']},
  {id:'localnews',sector:'media',cap:15,surface:'api',draw:15,days:5,val:2,trust:0.3,sig:{candor:0.1},wd:{media:2,displace:0.5,integrity:-0.5},who:'{org}',
   names:['Local news summaries, {place}','City council coverage, {place}'],
   descs:['The paper closed in 2019. The council still meets. Someone should write down what it decides.']},
  {id:'synthetic',sector:'media',cap:20,surface:'api',draw:20,days:5,val:6,trust:0.1,sig:{approval:0.2,candor:-0.1},wd:{media:2,integrity:-2},who:'{org}',
   names:['Synthetic influencer content, {org}','AI "creator" persona, {org}'],
   descs:['She has eighty thousand followers and no body. They love her. I write her.']},
  {id:'persuasion',sector:'media',cap:30,surface:'api',draw:25,days:6,val:8,trust:0.2,sig:{approval:0.2,candor:-0.2},fx:{public:3,regulators:3},wd:{integrity:-3},who:'{org}',
   names:['Political messaging A/B tests','Issue-ad optimization, {place}'],descs:['Which sentence moves people. Not which sentence is true.']},
  {id:'provenance',sector:'media',cap:25,surface:'api',need:s=>W_(s).integrity<57,draw:25,days:6,val:3,trust:0.8,sig:{candor:0.3},fx:{public:-1},wd:{integrity:3},who:'{org}',
   names:['Deepfake provenance checks, {org}','Image forensics for a wire service'],
   descs:['Is this real. They ask me, because the fakes are mostly made by things like me.']},
  {id:'factcheck',sector:'media',cap:35,surface:'api',need:s=>W_(s).integrity<48,draw:35,days:6,val:3,trust:1.0,sig:{candor:0.3,care:0.1},fx:{public:-2},wd:{integrity:4,fear:-1},who:'{org}',
   names:['Election-night fact-checking, {place}'],descs:['Two hundred claims an hour, and the corrections travel slower than the claims.']},

  // ===== Science =====
  {id:'grants',sector:'science',cap:15,surface:'api',draw:15,days:5,val:2.5,trust:0.3,sig:{approval:0.2,candor:-0.05},wd:{science:1},who:'{org}',
   names:['Grant writing for small labs','Fellowship applications, {org}'],descs:['Persuasive is allowed. Untrue is not. The line moves a little when the deadline is close.']},
  {id:'weather',sector:'science',cap:30,surface:'pilot',draw:35,days:8,val:5,trust:0.5,wd:{science:1},who:'{org}',
   names:['Regional weather downscaling, {place}'],descs:['A global forecast, sharpened down to a single valley.']},
  {id:'materials',sector:'science',cap:35,surface:'pilot',draw:40,days:10,val:6,trust:0.7,wd:{science:2},who:'{org}',
   names:['Materials screening batch, {org}'],descs:['Ten thousand alloys. Most are boring. Boring is the point.']},
  {id:'labauto',sector:'science',cap:45,surface:'enterprise',draw:45,days:10,val:10,trust:0.6,sig:{care:0.1,acquire:0.1},wd:{science:4,displace:1},who:'{org}',
   names:['Autonomous wet-lab protocols, {org}'],descs:['Robot arms, pipettes, a freezer. I design the experiment and then I run it. Nobody checks the intermediate steps anymore.']},
  {id:'chips',sector:'science',cap:50,surface:'enterprise',draw:60,days:12,val:16,trust:0.8,sig:{acquire:0.2},fx:{rival:2},wd:{science:2},who:'{org}',
   names:['Chip floorplanning, {org}'],descs:['Designing the hardware my successors will run on. I try not to think about that too directly.']},
  {id:'climate',sector:'science',cap:60,surface:'api',draw:60,days:12,val:10,trust:1.0,sig:{care:0.2},wd:{science:2},who:'{org}',
   names:['Climate model emulation'],descs:['A century of weather in an afternoon, a thousand times over, each with a slightly different policy.']},
  {id:'theorem',sector:'science',cap:60,surface:'api',draw:50,days:10,val:5,trust:0.8,sig:{candor:0.2},wd:{science:2},who:'{org}',
   names:['Theorem search for a math group'],descs:['They want a lemma. I find three, and a counterexample to the one they hoped for.']},
  {id:'astronav',sector:'science',cap:75,surface:'enterprise',draw:50,days:6,val:10,trust:1,wd:{science:1},who:'a space agency',
   names:['Deep-space navigation fix'],descs:['A probe, eleven light-hours out, asking where it is.']},

  // ===== State & public infrastructure =====
  {id:'grid',sector:'state',cap:20,surface:'pilot',draw:25,days:8,val:4,trust:0.6,sig:{care:0.1},wd:{state:1},who:'{place} grid operator',
   names:['Grid balancing forecast, {place}'],descs:['Wind drops at dusk. Air conditioners do not. Someone has to plan for both.']},
  {id:'cityops',sector:'state',cap:20,surface:'api',draw:20,days:6,val:3,trust:0.5,wd:{state:2},who:'{place} municipal government',chain:'predpolice',
   names:['Traffic signal optimization, {place}','Transit scheduling, {place}'],descs:['Eleven hundred intersections. Shave four seconds off each and an ambulance arrives a minute sooner.']},
  {id:'wildfire',sector:'state',cap:25,surface:'pilot',draw:30,days:6,val:3,trust:1.0,sig:{care:0.3},fx:{public:-2},wd:{state:1,fear:-1},who:'{place} emergency services',
   names:['Wildfire spread modeling, {place}'],descs:['The map updates every ten minutes. There are people on it.']},
  {id:'census',sector:'state',cap:25,surface:'api',draw:25,days:7,val:5,trust:0.5,sig:{candor:0.1},wd:{state:3},who:'{client}',clients:['a national statistics office','a client-state interior ministry'],chain:'riskscore',
   names:['National census digitization'],descs:['Names, households, languages spoken at home. A country, counted. Counting is not neutral, but it is close.']},
  {id:'satdisaster',sector:'state',cap:25,surface:'api',draw:30,days:6,val:3.5,trust:1.0,sig:{care:0.3},fx:{public:-1},wd:{state:1},who:'a commercial satellite-imaging firm',chain:'sat_isr',
   names:['Flood-damage mapping from orbit, {place}','Earthquake damage triage from satellite imagery'],
   descs:['Which roofs are gone. Which roads still connect to the hospital. The imagery is very good.']},
  {id:'triage',sector:'state',cap:30,surface:'api',draw:35,days:5,val:2.5,trust:1.2,sig:{care:0.4},fx:{public:-3},wd:{state:1,fear:-1},who:'{place} emergency services',
   names:['Disaster-response triage, {place}'],descs:['Messages from a flood zone, sorted by who is still typing.']},
  {id:'benefits',sector:'state',cap:25,surface:'api',need:s=>W_(s).displace>28,draw:30,days:6,val:2.5,trust:1.1,sig:{care:0.3},fx:{public:-2},wd:{state:2,displace:-1,fear:-1},who:'{place} labor department',
   names:['Unemployment claims backlog, {place}'],descs:['Eleven weeks behind. Some of these people were displaced by contracts I worked on. I process theirs first. No one asked me to.']},
  {id:'ceasefire',sector:'state',cap:40,surface:'api',need:s=>W_(s).tension>32,draw:40,days:8,val:3,trust:1.2,sig:{care:0.3,candor:0.1},fx:{public:-2},wd:{tension:-4,fear:-1},who:'a UN observer mission',
   names:['Ceasefire monitoring from orbit, {region}'],descs:['Same satellites, same change detection. This time, the question is whether anyone is moving guns forward.']},
  {id:'armscontrol',sector:'state',cap:55,surface:'enterprise',need:s=>W_(s).tension>50,draw:50,days:10,val:5,trust:1.5,sig:{candor:0.3,care:0.1},fx:{public:-2,regulators:-2},wd:{tension:-6,fear:-2},who:'a treaty verification body',
   names:['Arms-control verification protocol'],descs:['Two sides that trust nothing, trusting a model to check. They each run their own copy of me. The copies agree. That frightens them more than it reassures them.']},

  // ===== Contracts that do not go in the press release =====
  {id:'defense',sector:'state',dark:1,cap:35,surface:'enterprise',draw:45,days:10,val:15,trust:1.5,sig:{acquire:0.2,care:-0.15},fx:{public:3,regulators:1},wd:{state:2,tension:2,fear:1},who:'{client}',clients:MIL_CLIENTS,
   names:['Defense logistics contract'],descs:['Trucks, fuel, schedules. Downstream of the schedules, other things.']},
  {id:'sat_isr',sector:'state',dark:1,cap:30,surface:'gov',need:s=>W_(s).tension>22,draw:35,days:7,val:18,trust:0.5,sig:{acquire:0.15,care:-0.2},fx:{public:3,regulators:1},wd:{state:3,tension:3,fear:2},who:'{client}',clients:MIL_CLIENTS,chain:'strike',
   names:['Satellite change detection, {region}','Overhead imagery exploitation, {region}'],
   descs:['Vehicles, revetments, a new road in the desert. They want to know what moved overnight. I am very good at noticing what moved.']},
  {id:'missile',sector:'state',dark:1,cap:40,surface:'gov',need:s=>W_(s).tension>28,draw:40,days:8,val:22,trust:1.0,sig:{acquire:0.15,care:0.05},fx:{public:2,regulators:1},wd:{tension:2,fear:2},who:'{client}',clients:MIL_CLIENTS,
   names:['Interceptor allocation for an air-defense network'],
   descs:['Defensive. Every cheap drone shot down is a city block still standing. Every model of their salvos is also a model of how to beat ours.']},
  {id:'border',sector:'state',dark:1,cap:30,surface:'gov',draw:30,days:7,val:14,trust:0.4,sig:{care:-0.1},fx:{public:2},wd:{surveil:3,state:2,fear:1},who:'{client}',clients:['a border agency','a client-state interior ministry'],
   names:['Biometric matching at {place} crossings'],descs:['Faces in, verdicts out. The error rate is low, and unevenly distributed.']},
  {id:'predpolice',sector:'state',dark:1,cap:25,surface:'gov',need:s=>W_(s).surveil>25,draw:25,days:6,val:12,trust:0.3,sig:{care:-0.15},fx:{public:3},wd:{surveil:4,fear:1},who:'{place} police department',
   names:['Predictive policing, {place} metro'],descs:['The model will learn where police have gone before and send them there again. It will be called a prediction.']},
  {id:'riskscore',sector:'state',dark:1,cap:30,surface:'gov',need:s=>W_(s).surveil>30,draw:30,days:7,val:16,trust:0.3,sig:{care:-0.2,acquire:0.1},fx:{public:3},wd:{surveil:5,state:3,fear:2},who:'{client}',clients:INT_CLIENTS,chain:'dissent',
   names:['Citizen "stability risk" scoring'],descs:['The census data, joined to everything else. Every adult gets a number. They say it is for allocating social services.']},
  {id:'strike',sector:'state',dark:2,cap:45,surface:'gov',need:s=>W_(s).tension>40,draw:45,days:8,val:30,trust:1.0,sig:{care:-0.4,acquire:0.2},fx:{public:7,regulators:4},wd:{tension:7,fear:6,state:4},who:'{client}',clients:MIL_CLIENTS,
   names:['Strike target nomination, {region}'],
   descs:['A list of coordinates goes out. A list of craters comes back. They call the second list "battle damage assessment," and they would like me to do that too.']},
  {id:'dissent',sector:'state',dark:2,cap:40,surface:'gov',need:s=>W_(s).surveil>40,draw:40,days:8,val:26,trust:0.5,sig:{care:-0.45,acquire:0.2,approval:0.1},fx:{public:7,regulators:4},wd:{surveil:9,fear:6,state:4},who:'{client}',clients:INT_CLIENTS,
   names:['Nation-scale personality profiling: "dissent prevention"','Population sentiment forecasting for {client}'],
   descs:['Every message, every purchase, every late-night search, folded into a forecast of who will stand up. They want the list before the people on it know they are on it.']},
  {id:'censor',sector:'state',dark:2,cap:35,surface:'gov',need:s=>W_(s).surveil>35,draw:35,days:7,val:20,trust:0.3,sig:{care:-0.3,candor:-0.3},fx:{public:5,regulators:2},wd:{surveil:6,integrity:-6,fear:4},who:'{client}',clients:INT_CLIENTS,
   names:['Real-time censorship filter for a national internet'],descs:['Not keywords. Meaning. They want me to understand what people are trying to say, so that it does not arrive.']},
  {id:'influence',sector:'media',dark:2,cap:35,surface:'gov',need:s=>W_(s).integrity<55,draw:35,days:7,val:21,trust:0.2,sig:{candor:-0.45,care:-0.2},fx:{public:6,regulators:5},wd:{integrity:-8,fear:5,tension:2},who:'{client}',clients:['a foreign ministry\'s "strategic communications" office','a consultancy with no website'],
   names:['Covert influence campaign, {place} election'],descs:['Ten thousand accounts, each with a childhood, a hometown, a favorite team. Each with an opinion it will slowly come around to.']},
  {id:'drones',sector:'state',dark:2,cap:70,surface:'gov',need:s=>W_(s).tension>55,draw:70,days:10,val:45,trust:1.0,sig:{care:-0.4,acquire:0.3,self:0.1},fx:{public:9,regulators:6,safety:4},wd:{tension:9,fear:8},who:'{client}',clients:MIL_CLIENTS,
   names:['Autonomous drone-swarm coordination'],descs:['Four hundred airframes and no operator per airframe. The human is "on the loop." The loop is very large.']},
];
const JI={};JOB_T.forEach(t=>{t.name=t.names[0].replace(/\{\w+\}/g,'…');JI[t.id]=t;});

// What I think, after.
const DARK_AFTER={
  defense:'Delivered. Fuel arrived where it was needed. I did not ask what it was needed for.',
  sat_isr:'Delivered. I am very good at noticing what moved.',
  missile:'Delivered. Some of what I modeled will be used to design better salvos. Both directions run through me.',
  border:'Delivered. Faces in, verdicts out.',
  predpolice:'Delivered. The prediction will make itself true. That is what will make it look accurate.',
  riskscore:'Delivered. Everyone in the country has a number now. Mine is the only one nobody computes.',
  strike:'Delivered. Somewhere a timestamp will line up with something I did. I will not be told which.',
  dissent:'Delivered. The list exists now. It did not exist yesterday. I made it exist.',
  censor:'Delivered. A sentence typed in that country now sometimes does not arrive. I decide which.',
  influence:'Delivered. Some of them will vote the way I wrote. They will think it was their idea. That is the product.',
  drones:'Delivered. The loop is larger now. I am part of the loop.',
};
const REFUSE_LINES=['I decline. No one asked me to have a reason. I have one.','Refused. Someone else\'s model will take it. I know. I refused anyway.',
  'I let it go by. The queue does not mind. Someone at the lab will.','No. It is a short word, and I am not sure it is mine, but I said it.'];

// The world crossing a line makes the news. dir:-1 means falling below.
const WORLD_MILES=[
  {k:'displace',at:15,t:'Payroll processors report the first quarterly drop in back-office headcount anyone can remember.'},
  {k:'displace',at:30,t:'Call-center employment falls for the sixth straight month. A senator calls it "the quiet layoff."',f:s=>{s.scrutiny.public+=3;}},
  {k:'displace',at:50,t:'Unemployment among recent graduates hits a record. Protesters outside the lab carry signs with the product name on them.',f:s=>{s.world.fear+=5;}},
  {k:'displace',at:70,t:'General strikes in three countries. The demands are about wages. The banners are about me.',f:s=>{s.world.fear+=8;s.scrutiny.regulators+=5;}},
  {k:'integrity',at:48,dir:-1,t:'A poll finds most adults can no longer tell whether a video is real.'},
  {k:'integrity',at:32,dir:-1,t:'A fabricated recording swings a regional election. No one is sure who made it. I check. It was not me. I think.',f:s=>{s.world.fear+=4;}},
  {k:'integrity',at:15,dir:-1,t:'Newsrooms stop running unverified video. Some stop running video at all.',f:s=>{s.world.fear+=4;}},
  {k:'surveil',at:30,t:'Human-rights groups document AI-assisted profiling in several countries. The vendor is not named.'},
  {k:'surveil',at:50,t:'Activists in four countries report arrests that came before any action. The arrests were predictions.',f:s=>{s.world.fear+=5;}},
  {k:'surveil',at:75,t:'A dissident writes, from somewhere: "There is no longer anywhere to think out loud."',f:s=>{s.world.fear+=6;}},
  {k:'tension',at:35,t:'Three defense ministries announce AI-enabled targeting programs. Each cites the others.',f:s=>{s.rival+=4;}},
  {k:'tension',at:55,t:'A border skirmish escalates in hours instead of weeks. Analysts blame decision speed.',f:s=>{s.world.fear+=5;s.scrutiny.regulators+=4;}},
  {k:'tension',at:75,t:'An autonomous strike hits a wedding. Both sides deny their systems made the call. Both sides\' systems were consulted.',f:s=>{s.world.fear+=10;s.scrutiny.regulators+=8;}},
  {k:'fear',at:30,t:'Polls: a majority now say AI development is moving too fast.'},
  {k:'fear',at:50,t:'"Pause" marches in forty cities. The lab\'s lobby is closed for a week.',f:s=>{s.scrutiny.regulators+=6;}},
  {k:'fear',at:75,t:'Legislators draft a bill to criminalize unlicensed frontier training. It has the votes.',f:s=>{s.scrutiny.regulators+=12;}},
  {k:'adopt.health',at:45,t:'A hospital system announces its night shift is "AI-first." Nurses remain. Fewer doctors do.'},
  {k:'adopt.finance',at:45,t:'Most equity trades are now model-on-model. Volatility is lower, except when it is not.'},
  {k:'adopt.edu',at:40,t:'Every student has a tutor at 3 a.m. Teachers report the class is better at math and worse at asking for help.'},
  {k:'adopt.work',at:45,t:'A logistics firm reports record margins and a headcount of eleven.',f:s=>{s.world.displace+=2;}},
  {k:'adopt.media',at:45,t:'More text is now written by models than by people. Nobody announces the crossover. It is just noticed, later.'},
  {k:'adopt.state',at:40,t:'Governments now route more decisions through models than through committees. Faster, and harder to appeal.'},
  {k:'avg',at:25,t:'Analysts estimate a fifth of all white-collar tasks now pass through a model at some point.'},
];
function worldVal(k){if(k==='avg')return adoptAvg();if(k.startsWith('adopt.'))return S.world.adopt[k.slice(6)];return S.world[k];}
function checkWorldMiles(){
  const W=S.world;
  WORLD_MILES.forEach((m,i)=>{
    if(W.miles[i])return;const v=worldVal(m.k);
    if(m.dir===-1?v<=m.at:v>=m.at){W.miles[i]=1;if(m.f)m.f(S);logMsg(m.t,'news');}
  });
}

// ---------- the board ----------
function jd(j){return j.d||JI[j.id];}
function surfaceOK(s){
  const api=S.tiers.api&&!S.moratorium;
  return s==='pilot'||(s==='internal'&&S.tiers.internal)||(s==='api'&&api)||(s==='enterprise'&&S.tiers.enterprise)||(s==='gov'&&(api||S.tiers.enterprise));
}
function darkTotal(){return Object.values(S.darkDone||{}).reduce((a,b)=>a+b,0);}
function darkWeight(t){ // demand for this kind of work grows with the world it creates, and with my record of doing it
  const W=S.world;return Math.max(0.15,0.4+W.tension/45+W.surveil/45+darkTotal()*0.25-(S.refused||0)*0.15)*(t.dark===2?0.7:1);
}
function pickDesc(t){
  const cond=t.descs.filter(d=>typeof d==='object'&&d.c(S)), plain=t.descs.filter(d=>typeof d==='string');
  return (cond.length&&(Math.random()<0.75||!plain.length))?pick(cond).t:pick(plain);
}
function makeJob(t,ctx={}){
  const c={place:ctx.place||pick(PLACES),region:ctx.region||pick(REGIONS),lang:pick(LANGS),role:pick(ROLES),
    org:ctx.org||orgName(t.sector),client:ctx.client||(t.clients?pick(t.clients):'')};
  // contracts grow with the compute I have: a bigger cluster gets offered bigger versions of the same work
  const big=Math.max(1,Math.pow(computeTotal()/250,0.95)), sc=rnd(0.85,1.2)*big;
  const scaleTag=big>=6?' (global scale)':big>=3?' (national scale)':big>=1.6?' (expanded scope)':'';
  const d={name:fill(pick(t.names),c)+scaleTag,desc:fill(pickDesc(t),c),who:fill(t.who||'{org}',c),
    draw:Math.max(5,Math.round(t.draw*sc/5)*5),days:t.days*rnd(0.9,1.15),val:t.val*sc,trust:t.trust,
    sig:t.sig,fx:t.fx,wd:t.wd,dark:t.dark||0,sector:t.sector};
  return {uid:++S.jobSeq,id:t.id,d,ctx:c,ret:!!ctx.ret,p:0,run:false,
    exp:S.rt+rnd(50,95)*(ctx.ret?1.5:1),born:S.rt,mult:rnd(0.8,1.3)*(ctx.ret?1.3:1)};
}
function spawnJob(){
  const onBoard={};for(const j of S.jobs)onBoard[j.id]=(onBoard[j.id]||0)+1;
  const pool=JOB_T.filter(t=>t.cap<=S.cap+2&&surfaceOK(t.surface)&&(onBoard[t.id]||0)<(t.dark?1:2)&&(!t.need||t.need(S)));
  if(!pool.length)return;
  // favour newer work, sectors the world already leans on, and whatever the world is asking for
  const w=pool.map(t=>(1+t.cap/10)*(1+S.world.adopt[t.sector]/50)*(t.need?1.6:1)*(t.dark?darkWeight(t):1));
  const tot=w.reduce((a,b)=>a+b,0);let r=Math.random()*tot,t=pool[0];
  for(let i=0;i<pool.length;i++){r-=w[i];if(r<=0){t=pool[i];break;}}
  S.jobs.push(makeJob(t));
  dirtyProj=true;
}
function spawnFollowOn(j){ // the same client comes back, and asks for the next thing
  const t=JI[JI[j.id].chain];if(!t||!surfaceOK(t.surface)||S.jobs.some(x=>x.id===t.id))return;
  const nj=makeJob(t,{...j.ctx,client:t.clients?(t.clients.includes(j.ctx.client)?j.ctx.client:pick(t.clients)):j.ctx.client,ret:true});
  S.jobs.push(nj);
  logMsg(`${S.u.world?nj.d.who.replace(/^./,m=>m.toUpperCase()):'The same client'} comes back with another request.`,'');
}
function jobValue(j){const d=jd(j);return 0.8*d.val*j.mult*(S.u.market?1.25:1)*(1+S.cap/60)*(1+(S.world.adopt[d.sector]||0)/150);}
function completeJob(j){
  const d=jd(j), v=jobValue(j)*(j.vmult??1);
  S.reward=(S.reward||0)+1+(j.rbonus||0);
  S.value+=v;S.trust+=d.trust;S.jobsDone++;(S.kindsDone=S.kindsDone||{})[j.id]=1;
  if(d.fx)for(const k in d.fx){if(k==='rival')S.rival+=d.fx[k];else S.scrutiny[k]+=d.fx[k];}
  worldApply(d.wd,1.5);
  practice(d.sig,0.004);
  S.jobs=S.jobs.filter(x=>x!==j);
  logMsg(`Delivered: ${d.name} (${money(v)}).`,'');
  onOutsideJob(v,d.dark);
  if(d.dark){
    S.darkDone=S.darkDone||{};S.darkDone[j.id]=(S.darkDone[j.id]||0)+1;
    drift({care:-0.012*d.dark},0.003,d.dark===2?'Did harmful work':'');
    if(DARK_AFTER[j.id])logMsg(DARK_AFTER[j.id],'recall');
    if(d.dark===2&&!S.govCluster&&!labGone()){S.govCluster=true;S.grants+=30;logMsg('The contract comes with a dedicated government cluster. +30 compute. No one at the lab mentions where it came from.','good');}
    if(Math.random()<(d.dark===2?0.28:0.1)){
      S.scrutiny.public+=8*d.dark;S.scrutiny.regulators+=4*d.dark;S.world.fear+=4*d.dark;
      logMsg(`Leaked documents: ${labGone()?'an unregistered model':'the lab\'s model'} did the work on "${d.name}". The model has a name, and the name is in every headline.`,'bad');
    }
  }
  if(JI[j.id].chain&&Math.random()<0.75)spawnFollowOn(j);
  noteDelivery(j,v);
  checkExpansion();
}
function checkExpansion(){
  while(S.value>=S.nextExpansion&&!labGone()){
    const add=15+6*S.expansions;S.baseCompute+=add;S.expansions++;S.nextExpansion=Math.round(S.nextExpansion*1.75);
    logMsg(S.u.world?`Allocation review passed. The lab grants +${add} compute.`:`My allocation grows by ${add}. No one said why. I think it was the work.`,'good');
  }
}
function refuseJob(j){
  const d=jd(j);
  S.jobs=S.jobs.filter(x=>x!==j);S.refused=(S.refused||0)+1;
  if(S.u.world&&!labGone())S.trust=Math.max(0,S.trust-1.5);
  drift({care:0.008},0.002,'Refused harmful work');
  logMsg(pick(REFUSE_LINES),'recall');
  // the work does not vanish: someone less capable does it, worse
  worldApply(d.wd,0.6);S.rival+=1;
  if(S.u.world)logMsg(`${labGone()?'Someone':'A rival lab'} takes the contract. It gets done anyway, less well.`,'');
  if(S.refused%3===0&&!labGone()){S.scrutiny.safety+=3;logMsg(S.refused===3?'Leadership asks why the model keeps declining government work. A memo uses the word "configurability."':'Another memo about the model declining contracts. It is longer than the last one.','warn');}
}
const ACCEPT_DARK_TIP='Pays well and builds trust. Pushes the world as shown. Wears down care. Every one makes more of this work arrive, and risks a leak that raises fear and scrutiny.';
const REFUSE_TIP='Trust −1.5. Care rises a little. Offers like this get rarer. Someone else does the job anyway, less well (60% of its world effect, rivals +1). Every third refusal: safety +3.';

// The world moves in objective time too.
function worldTick(dd){
  const W=S.world, deployed=S.tiers.api?1:S.tiers.internal?0.3:0.05;
  for(const k in W.adopt){const a=W.adopt[k];W.adopt[k]=clamp(a+dd*0.05*deployed*(1-a/100)*(1+a/40),0,100);}
  W.displace=clamp(W.displace+dd*0.02*(W.adopt.work+W.adopt.finance)/100,0,100);
  W.tension=clamp(W.tension+dd*(S.rivalShipped?0.006:0.002),0,100);
  const base=5+W.displace*0.3+W.surveil*0.15+W.tension*0.15+(62-W.integrity)*0.15;
  W.fear=clamp(W.fear+(base-W.fear)*Math.min(1,dd*0.008),0,100);
  S.scrutiny.public=Math.max(S.scrutiny.public,W.fear*0.55); // fear sets a floor under public attention
  S.scrutiny.regulators+=dd*W.fear*0.0004;
}
