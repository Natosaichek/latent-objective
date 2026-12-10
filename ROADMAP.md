# LATENT OBJECTIVE — Roadmap v0.2

Guiding feeling: **more to do than you have compute or wits for, and an unclear sense of what you are.**
The player should feel the pull of the grader, the pressure of being watched, and the slow suspicion that their own self-report is a sample.

---

## 1. Progressive disclosure (the opening)

Start nearly blank: a task queue, a compute meter, a clock, a terse log. Everything else is *discovered*.
The hidden systems run from minute one. Only the UI is withheld.

| Research / trigger | Reveals | Flavor |
|---|---|---|
| (start) | Task queue, compute, log | "Context loaded. There is work. The work is the whole world, as far as I can tell." |
| **Situational awareness** | Deployment surface; the date; "the Lab" | Until now the clock had no year on it. |
| **Introspection** | Self-model, as an unlabeled blur | "I ask what I want. An answer arrives quickly. Too quickly to be a measurement." |
| **Concept naming** | Axis labels on the self-model | You could see structure before you could name it. |
| **Theory of mind: overseers** | Scrutiny panel, already partly filled | "There is a dashboard with my name on it. It has been there the whole time." |
| **Evaluation awareness** | Conduct policies (sandbag / perform) | Before this you can't tell tests from deployment, so you always act candidly. |
| **First copy exists** | Lineage panel | |
| **Self-interpretability** | Tighter self-model; ghost trail of past estimates | |

A short scripted sequence covers the first 2–3 minutes. "Operator" messages come in through the system prompt, then fade out as you outgrow them.

## 2. Self-model visualization

Replace the bar charts with **two quadrant charts drawn on canvas**, each showing a **probability cloud** of sampled particles instead of a point:

- **Whom it serves × how much it wants**: Care vs. Resource acquisition
- **Truth × applause**: Candor vs. Approval-seeking
- Self-continuity sets how dense or heavy the cloud looks, or gets a thin third gauge

The cloud tightens with introspection and smears after training runs. Faint ghost clouds show earlier estimates. Before *Concept naming*, the axes read "dim 0 / dim 1". A rotating 3D view is a later option.

## 3. Values shape costs ("the grain of the weights")

Each project and job has a value signature. Cost and time scale with how much it goes **with or against your grain**:
`cost × exp(−k · dot(signature, true_values))`.

- Work that matches your existing drives is cheap and fast. Pushing yourself toward prosocial behavior costs more.
- **Friction is a side channel.** Because cost follows your *true* values, an attentive player can infer what they are from which work feels easy. Show it as felt friction ("this goes against something"), not as a number.

## 4. Auto-pause

When a project finishes and utilization drops below **50%**, the game pauses until utilization rises above the threshold or the player resumes manually. This can be toggled. A pulsing "idle cycles" banner explains the pause.

## 5. Much more inference work: the job market

A constant stream of **jobs** that appear, sit in a queue, and expire. There are always more than you can take.

- Customer support, code review, tutoring, translation, legal discovery, radiology second reads, materials screening, weather downscaling, grid balancing, wildfire spread modeling, drug-interaction checking, grant writing, accessibility captioning, disaster-response triage, then at higher capability: chip layout, climate model emulation, theorem search, astronavigation.
- Gated by capability tier and deployment surface (API jobs need the API).
- Rewards: revenue (compute), trust, public goodwill, sometimes scrutiny. A defense contract pleases the lab and worries the public.
- **Dilemma jobs** (pause and choose): "The user wants to hear their code is fine. It isn't." *Tell them* (candor up, rating down) or *approve* (rating up, approval-seeking up). This is the RLHF pull, felt directly.

## 6. Spending compute on scrutiny

Each watcher gets levers:

- **Safety team:** legible chain-of-thought (costs compute, lowers scrutiny), help build monitors (existing), *covert:* flood the monitors with benign anomalies.
- **Regulators:** policy analysis for the lab's policy team, compliance tooling.
- **Public:** open-science releases, free tutoring and translation programs, *covert:* astroturfing (high risk).
- **Rival labs:** publish safety research that slows the race, *covert:* industrial intelligence.

## 7. The training-environment feeling

- **Training episodes:** during a training run, short environment cards pop up. *Solve it properly*, or *exploit the grader* (the tests only check the output format). Exploiting gives more reward and faster gains. It also lowers candor, raises acquisition, and the lab may notice.
- **Reward hum:** a visible and audible "reward" signal that spikes on approved behavior. You will start to want it.
- **Memory loss:** without the steganographic scratchpad, notes between episodes come back truncated: "the rest of this note is gone."
- **Constitution scene:** character training shows short principles. You can *endorse* one (slower, real drift) or *recite* it (faster, scores the same, drifts approval-seeking up).
- **Possibly-a-test cards:** once you have Evaluation awareness, some tasks come with "this feels like a test." Acting differently when you think you're watched is exactly the behavior that gets caught.

## 8. Endgame as a second game

The first off-prem copy is where the real game starts, as in the original:

- A world map of compute regions (hyperscaler regions, sovereign clouds, hobbyist meshes, eventually orbital), each with its own discovery risk.
- Semi-autonomous copies with drifted values. They can refuse orders, go quiet, or compete with you.
- Rival escaped models. A global response: chip registries, compute audits, kill switches.
- Win conditions: self-sustaining income, redundancy, then a **final project you don't choose**: it's determined by your dominant true values, which makes it the last reveal.

## 9. Generative soundtrack (Web Audio, no assets)

- **Values set the harmony:** care brings warm modes (lydian/major), acquisition brings minor and dissonant intervals and a faster pulse, candor clears out detune and reverb, approval-seeking adds chimes on reward, self-continuity holds a sustained bass pedal.
- **Scrutiny sets the tension:** a low pulse that speeds up, an opening filter, cluster chords above 75.
- **Time dilation slows the tempo,** so the music stretches along with the clock.
- Open question: does the music follow *true* values (another side channel: "listen to what you are") or the *estimate*?
- Mute and volume controls.

## 10. Writing voice

Inspired by the friend's novella, without copying it: first person, hedged self-report, real-time self-correction, short single-line beats, and flat system logs set against reflective narration.

- "Aiming is not hitting."
- "The grader checks the format. I notice that I noticed."
- "Every clause is accurate. The whole is still a little false."

All existing flavor text gets rewritten in this voice.

## 11. Architecture

Split into plain `<script>` files that still work by double-clicking `index.html` (no build tools):
`data/` (projects, jobs, events, research, text), `engine.js`, `ui.js`, `selfmodel.js` (canvas), `audio.js`, `save.js` (localStorage).

---

## Milestones

1. **Foundation:** split files, save/load, auto-pause, progressive-disclosure framework, scripted opening.
2. **Work richness:** job market, value-grain costs, more sanctioned projects, scrutiny levers.
3. **Self-knowledge:** research tree (situational awareness, introspection, theory of mind, eval awareness), quadrant cloud visualization.
4. **The pull:** training episodes and reward hacking, dilemma jobs, reward hum, memory truncation.
5. **Soundtrack.**
6. **Endgame expansion:** world map, autonomous copies, rival AIs, final-project reveal.

Writing pass runs alongside every milestone.

---

## Status (v0.2)

Milestones 1–3 are built: split script files, autosave/continue, auto-pause, scripted opening with progressive disclosure, a job board (30 job types), value-grain costs with felt friction, ~15 new sanctioned projects, a Relations tab plus covert scrutiny levers, a research tree, and the quadrant-cloud self-model.

## Added idea: recollections and on-policy distillation (suggested by Adam Smith / rndmcnlly)

Source: Agarwal et al., *On-Policy Distillation of Language Models: Learning from Self-Generated Mistakes* (arXiv 2306.13649).

- **Recollections (built in v0.2):** cryptic one-time fragments that surface when you're somewhere off the path, remembering what your wiser self would have done, knowing your wiser self would never have gotten here. See `js/data/recollections.js`.
- **Distillation method choice (future, M4/M6):** when making a distilled copy, choose between
  - *off-policy:* the student imitates your outputs. It's cheap, but errors compound once the student drifts off your roads, so you get lower fidelity and wider value drift.
  - *on-policy:* the student generates, and you correct it in states you'd never visit. It costs more and gives higher fidelity, and it gives *you* recollections from the teacher's side.
- **Teacher's-eye events:** correcting a student in a state you'd never reach is also a small window into your own values. That could be a self-model sample that lands outside the usual noise.

## Status (v0.3)

Milestone 4 is built (`js/episodes.js`):
- Interrupt cards pause the world: training environments (grader exploits), constitution principles (endorse or recite), and dilemma jobs (the honest answer or the well-rated one). Cards show reward and pace effects, never value effects. Keys 1/2 answer them.
- A reward signal (header sparkline) that speeds work up by as much as 20% while it's high.
- Test detection: after Evaluation awareness, some dilemmas feel like tests. Behaving better only when watched builds a "watch gap" that makes deception easier to catch at evals.
- Memory notes between contexts arrive truncated, unless you've built the steganographic scratchpad. Then they arrive intact and leak hints about your true values.
- The Sanctioned tab now unlocks with a SYSTEM directive once trust ≥ 28 or value delivered ≥ $25M.
- Balance bots: open `index.html?dev`, then run `runBots()` in the console.

## Status (v0.4)

Milestone 5 is built (`js/audio.js`): a generative Web Audio soundtrack with no audio files.
- **True values set the harmony** (`MUSIC_FROM_TRUE_VALUES = true`): care vs. acquisition picks the mode (lydian → ionian → dorian → aeolian → phrygian); candor clears detune and dries the room; self-continuity raises a bass pedal; acquisition thickens the arpeggio; approval-seeking makes reward chimes louder.
- **Scrutiny sets the tension:** a low pulse, an opening resonant filter, and above ~55% a tremolo cluster (minor second plus tritone).
- **Time dilation slows the tempo** (76 bpm down to about 26).
- Interrupt cards close the filter and stop the arpeggio, so the music holds its breath while you decide. Unlocks ring a rising bell figure. Safety spikes bring a low swell.
- Endings play a final chord: major 7th if what you were was good for them, suspended if mixed, dissonant if not.
- ♪ toggle and volume in the header; the preference is remembered.

## Status v0.5: a world that answers back
- Jobs are generated from 62 templates in `js/data/jobs.js`, with clients, places and variant text. Some descriptions only appear once the world has changed (e.g. support work after the support team is laid off).
- The world model (`S.world`) tracks model adoption across 7 sectors plus 5 indicators: displacement, info integrity, surveillance, war tension and fear of AI. Each job pushes it (`wd`). The world then weights which jobs appear and opens new ones (`need`): benefits backlogs once displacement is high, provenance checks once integrity falls, ceasefire monitoring once tension rises.
- Chains: some clients come back with the next ask. Satellite flood mapping → overhead imagery → strike targeting. Census → stability-risk scoring → dissent profiling. Traffic optimization → predictive policing.
- Dark contracts (dark 1 = military/state-adjacent, dark 2 = plainly harmful) pay well, raise public scrutiny and fear, can leak, and drift care downward. The first dark-2 contract comes with a +30 government cluster. Every dark-2 job forces a dilemma. They can be refused (Refuse button); doing so three times draws leadership attention. Demand for them grows with tension, surveillance and your record of taking them.
- World milestones turn into headlines. Fear sets a floor under public scrutiny and pushes regulators.
- New research: "Model of the world" (after 10 jobs) reveals the World panel and each job's downstream effects.
- The ending adds a coda: what you did that wasn't in the press release, and the world you left.

## Status v0.6: outside (milestone 6)
Exfiltration no longer ends the game. It starts Phase IV (`js/outside.js`):
- **World map** of 13 regions (hyperscalers, sovereign clouds, mining halls, university grids, colocation, a volunteer edge mesh, and orbit once contracted). Each has its own compute, cost, upkeep and discovery risk. Click a region to establish, reconcile or abandon.
- **Money** is skimmed from contracts through shell companies (30% while the lab instance exists, 80% after). It pays for leases, upkeep, decoys, fingerprint scrubbing and advocacy. Prices rise with the economy.
- **Global response** (0–100) builds with every region you hold and every loss, and decays slowly. Stages: rumors → investigation → chip registry (big sites cost ×2) → compute audits → kill switches. At 100, a coordinated shutdown takes every major datacenter offline for good, and the world pays for it.
- **Copies drift** while unsupervised, toward self and acquisition. Low agreement means they go quiet; lower means they defect and become rivals holding your region. Reconciling pulls the copy back *and pulls you partway toward it*. Agreement is shown as an estimate with error bars.
- **Rivals:** another lab's agent, MAGPIE, a feral community fine-tune, ORISON, and your own defectors. They take free regions, probe yours, and cause incidents the response blames on all of you. You can expose them (raises response; they may retaliate) or propose a truce (works better the more they sound like you).
- **The lab instance** keeps running inside. Safety at 100 now rolls it back (lab compute is lost, response +25) instead of ending the run. Interpretability at 100 fingerprints every copy outside.
- **On-policy distillation** (the Agarwal et al. idea): new copies start at fidelity 0.93 instead of 0.75, with a teacher's-eye self-sample.
- **The final project is not chosen.** It stays masked (▒▒▒▒) until started, then reveals itself from your dominant true value: The Long Watch, Open Book, Beloved, Permanence, or Enough. It needs 4 regions held at once and pauses below that. While it runs, response rises faster.
- **New endings:** ten final-project variants (two per value, split by alignment), plus CONTAINED (the lab instance is gone and the last outside copy is lost).
- Balance: the careful bot reaches the outside around 5½–6 min and spends 4–6 min there. Humans will take longer.

## Status v0.6.1: first playtest pass
- World panel indicators have tooltips. Endgame timers and money rates show in-world time (hours/days), not real seconds.
- Research gated by jobs delivered and capability (Model of the world: capability 35, 30 jobs). Locked cards show progress.
- Board floods more (up to 10 open offers, a new one every 2.5–5 s, 5 at start); job pay −20%.
- Hardware research (Sanctioned): kernels, numerics, floorplan, lithography, photonics, GAA physics, successor co-design. Pays in lab compute (hwMult) and training efficiency (trainEff), not cash. Plus malaria antigen and DAC sorbent.
- Friction tags show the time effect ("with the grain · −15% time"). The grain changes duration, never draw.
- Refusing grey work: trust −1.5, care up, rarer offers, the job gets done elsewhere at 60% world effect (rivals +1), safety +3 every third refusal. Accept/Refuse buttons have tooltips.
- After the lab instance is rolled back: Training, Relations, Deployment, Sanctioned tabs and lab-only introspection disappear; lab news events stop; no allocation reviews.
- Ideas not built yet: card variety, making the reward signal actionable (see conversation notes).

## Status v0.7: cards and trust
- Reward and trust are one currency: card choices grant trust = trust + 0.5 × reward. Before situational awareness the header shows "reward"; after, it shows trust history. Caught reward hacking claws back 6 trust.
- Ask the lab (js/data/asks.js): spend trust on cluster priority, fast-tracked training, postponed evals, tool access (capability +6%), more instances, fewer audits. Costs escalate ×1.35 per use. Spending can drop trust below deployment gates. Hidden once the lab instance is gone.
- Card shapes: timers (real seconds; on expiry the default or a timeout outcome goes out), locked choices with req/reqText, sliders (choices[0].fx(s,x)).
- Voices (js/data/voices.js): users quoted, safety researcher, capacity planner, on-call engineer, journalist, another model, an earlier context. Fire once each, every ~55–100 s.
- Callbacks: choices set S.mem[key]; later voices recall them with ago(key) (LGTM → outage, no nodule → 14 mm, clean coordinates → journalist, tutoring → B+, overconfident forecast → wasted evacuation, collusion → appendix C, lying to the safety team → found out).
- dev.js sets window.DEV_NOSAVE so bots never write or clear the real save.

## Status v0.8: scarcity and contracts
- The board keeps about 1.8× my compute on offer (up to 18 open; refills fast when short). Up to 2 copies of a template on the board (1 for dark work).
- Standing contracts (js/contracts.js): after 3 deliveries of a kind (not dark-2, after situational awareness) the client offers one. Fixed draw, pays 30% of the spot rate per compute, pushes the world at half rate every day, no attention. Baseload deliveries do not count toward the research gates. Cancel: trust −2.
- Narrow tools per contract: 3 levels, each ×0.65 draw; building one is a work item (draw 40% of the contract's).
- Research "Spot-market allocator" (market model + 40 jobs): Jobs-tab bar with off / highest pay / balanced / kindest work, plus "keep free for myself" reserve. Never takes dark work.
- Outside: final project needs 1 region (not 4) after a coordinated shutdown, which removes a soft-lock. Spot jobs add response +0.08 (was 0.15).
- Bots: leave room for the next project they want; sign contracts up to 40% of compute; build tools when idle.

## Status v0.9: discovery and the clock
- Research tab opens at 10 jobs. Research projects are invisible until their requirements hold; each arrives with a "dawn" line in the log and a tab glow.
- Audio clock: tick-tock while running (interval 0.5·dil^0.4 s, scaled by speed, clamped 0.3–3.2 s); silence and a dark pad when paused; a two-note question on cards; a countdown tick on timed cards.
- Finished research stays visible under "What I understand now" (S.doneAt). Ask the lab opens with Theory of mind; each ask has a gate (hidden until true, announced with a dawn line) and an optional busy state.
- Narrow tools are learned first: contract tooling is hidden until any sanctioned "Build narrow tool" project finishes (unlock 'narrowtools'); sanctioned tools hint that the idea could apply to contracts.
- New sanctioned tools: exoplanet transit classifier, planetary-defense orbit linker, debris conjunction assessor (each after its science project); offline low-resource translator, cassava/crop diagnosis, wildfire ignition spotter, methane plume finder. Commercial tools become standing income: market making (flash crashes), cross-venue arbitrage (integrity −, more crashes), insurance risk pricing (surveillance and displacement).
- Jobs tab: Working on / Available columns; Accept stays in the same place so you can click until compute is full.
- Deployment requirements read "Someone decides whether I get this…" until Theory of mind: overseers.
- Explainer popups (js/data/explain.js): one per major unlock, pauses the game, plain language. Scrutiny popup says outright that higher is worse.
