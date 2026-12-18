# Steps, reactions and requests in midi-next (for module authors, 2026-11-19)

midi-next runs a use as a list of named steps. A module can add its own steps to a use, replace or wrap midi's, or
remove them; offer reactions without its own prompt; and ask a player something with a deadline midi keeps. This is
what M3 built. The examples run as written on the midi-next branch.

## Steps

midi's steps are named `midi-qol.<State>`: `midi-qol.AttackRollComplete`, `midi-qol.WaitForSaves`,
`midi-qol.AllRollsComplete`, `midi-qol.ApplyDynamicEffects`, `midi-qol.RollFinished`... `MidiQOL.flows.list()` gives
each flow's list; `MidiQOL.flows.preview(activity)` shows what a use of an activity would run.

### A step of your own

```js
MidiQOL.steps.register({
  id: "my-module.drain",
  name: "Drain",                 // its points: use.preDrain / use.postDrain (MidiQOL.interception)
  writes: ["damageList"],        // its contract (optional): fields it promises to write
  run: async ({ workflow }) => {
    // … work with the workflow …
    // return nothing: the use goes on to where it was going
    // return a step id: the use goes there instead ("midi-qol.RollFinished")
  }
});
```

A step that has to wait (a dialog) can return `"midi-qol.Suspend"`; resuming the workflow runs it again.

midi's own steps are registered the same way (their bodies are in `src/module/workflowSteps/`), so replacing or
wrapping one changes it in every flow: the trap, saves-first, active-defence and damage-only flows run their own
variant of some steps under the same id. `workflow.currentStep` is the id of the step a use is in.
`workflow.WorkflowState_<name>()` still runs a step for old code, with a deprecation warning.

### Changing every use (the global layer)

```js
// After a step; `when` limits it to the uses it is for
MidiQOL.steps.insert({ step: "my-module.drain", after: "midi-qol.AllRollsComplete", source: "my-module",
  when: workflow => workflow.item?.name === "Vampire Bite" });

// Instead of midi's step: return the step to go to (nothing: the step after the replaced one)
MidiQOL.steps.replace({ target: "midi-qol.ApplyDynamicEffects", step: "my-module.myEffects", source: "my-module" });

// Around midi's step: `next()` runs it and gives where it goes
MidiQOL.steps.register({ id: "my-module.timer", run: async ({ next }) => {
  const started = Date.now();
  const to = await next();
  console.log("saves took", Date.now() - started);
  return to;
} });
MidiQOL.steps.wrap({ target: "midi-qol.WaitForSaves", wrapper: "my-module.timer", source: "my-module" });

// Not at all: the use goes on to the step after it in its flow
MidiQOL.steps.remove({ target: "midi-qol.ConfirmRoll", source: "my-module" });

// Undo everything a source added
MidiQOL.steps.removeChanges("my-module");
```

An insert may also name a coarse step: `after: "midi-qol.damage"` runs after the last of the damage steps,
`before: "midi-qol.saves"` before the first save step (`MidiQOL.flows.coarseStepOf(id)`). Replace, wrap and remove need
a fine step.

### One use, an item, an activity

The same changes can be data:

```js
// One use: the call layer
await MidiQOL.completeActivityUse(activity, { midiOptions: {
  steps: [{ kind: "insert", step: "my-module.drain", after: "midi-qol.AllRollsComplete" }]
} });

// Every use of an item, or of one activity: stored on the document
await item.setFlag("midi-qol", "steps", [{ kind: "insert", step: "my-module.drain", after: "midi-qol.AllRollsComplete" }]);
await item.update({ [`system.activities.${activity.id}.midiSteps`]: [{ kind: "remove", target: "midi-qol.ConfirmRoll" }] });
```

Only the used activity and its item count (not the other activity, the ammunition, a cast activity's spell).

### Who wins

Narrowest wins: the call, then the activity, the item, then global changes; within one, the higher `priority`, then
the earlier. Inserts and wraps all run, broadest first. When two changes replace or remove the same step, the loser is
listed in midi's TroubleShooter, as is a replacement whose `writes` leaves out a field the replaced step writes.

### Reloads

A use's changes are worked out at its first step and stored on its chat card. A use rebuilt after a reload keeps them;
if a step it needs isn't registered on that client (your module isn't active there), it stops and says which step.
A use waiting in a step you inserted (it returned `"midi-qol.Suspend"`) is rebuilt waiting there: resuming runs that
step again, then the rest of the inserts, then the step the use was going to.

## Reactions

### Offering a reaction

midi asks a creature about its reactions when it is attacked, hit, missed, damaged, healed, makes a save, when a
creature leaves its reach (an opportunity attack) or moves, and when a spell is cast near it. The
candidates come from the `responses` service's contributors; midi's own (`midi-qol.items`) offers the creature's
reaction items whose reaction condition is met. Register yours and stop prompting yourself:

```js
Hooks.once("midi-qol.registerServices", services => {
  services.register("responses", "my-module.parry", {
    for({ target, actor, trigger, workflow }) {
      // target: the reacting token (a TokenDocument); trigger: isHit, isMissed, isAttacked, isDamaged, isSaveFail...
      if (trigger !== "isHit") return [];
      const parry = actor.items.getName("Parry")?.system.activities.contents[0];
      return parry ? [{
        activityUuid: parry.uuid,
        // optional: not offered when it couldn't change the result
        wouldChange: () => workflow.attackTotal < actor.system.attributes.ac.value + 3
      }] : [];
    }
  }, { label: "My Module: Parry" });
});
```

midi puts every contributor's candidates in one prompt to the creature's player (or the GM), with the reaction timeout.

### Changing what is offered

After every contributor has offered, each contributor with `adjust` (contract 3) gets the whole list and returns what
is offered instead (fewer, more or other candidates; `undefined` leaves it). `query.source` is the creature the trigger
comes from (the attacker, the mover, the caster):

```js
services.register("responses", "my-module.onlyMagicWeapons", {
  adjust(query, candidates) {
    if (query.trigger !== "isOpportunity") return undefined;
    return candidates.filter(c => !c.activityUuid || fromUuidSync(c.activityUuid)?.item?.system.properties?.has("mgc"));
  }
});
```

Rules do the same at the `reactionOffers` event (raised for the reacting creature while its prompt is made;
`event.reaction` the trigger, `source` the creature it comes from (the attacker, the mover, the caster), `target`
the creature it was done to (none for a cast), `event.cause` what asked for an opportunity
attack: `leavesReach`, or a rule's event such as `entersReach`) with the `reactionOffers` action: `replace` drops the
activities offered, `keep` / `remove` filter them, `add` offers the creature's own activities it can use now. Each
condition reads `offered.activity`, `offered.item`, `offered.castingTime` and `offered.singleTarget`. War Caster's
overlay:

```js
{
  on: "reactionOffers",
  if: "event.reaction === 'isOpportunity' && event.cause === 'leavesReach'",
  do: [
    {
      type: "reactionOffers",
      add: "offered.item.type === 'spell' && offered.castingTime === 'action' && offered.singleTarget"
    }
  ]
}
```

Whatever is taken from a reaction prompt is the creature's reaction, whatever its activation: a spell that takes an
action spends the reaction, not the action.

### Changing how a reaction is asked

Each trigger is a step: `midi-qol.reaction.attacked`, `.hit`, `.missed`, `.damaged`, `.healed`, `.save`,
`.saveSuccess`, `.saveFail`, `.preAttack`. Insert around, replace, wrap or remove them like any step. midi's own fire no
hooks; steps you insert there do. A replacement returns the reaction result (`{ name, uuid, ac }`, or `{}` for none);
`ctx.reaction` says who reacts to what:

```js
MidiQOL.steps.register({ id: "my-module.noReactionsForMinions", run: async ({ reaction, next }) =>
  reaction.target.actor?.flags["my-module"]?.minion ? {} : next() });
MidiQOL.steps.wrap({ target: "midi-qol.reaction.hit", wrapper: "my-module.noReactionsForMinions", source: "my-module" });
```

## Asking a player (the request core)

midi asks reactions and players' saves through Foundry's `User#query`. The asking client keeps the deadline and decides
when it passes; the player's dialog shows it and can pause it; the first answer wins (the player, a GM from the player
list, the time-out, a disconnect). A module can use the same core:

```js
// On every client: what the asked client does
MidiQOL.requests.registerHandler("my-module.pick", async (data, request) => {
  const countdown = request.countdown();          // the requester's deadline, to show (attach to your dialog)
  const choice = await myDialog(data, countdown);  // close it if request.onSettled(...) fires first
  if (!await request.claim()) return undefined;   // answered for them already: drop it
  return choice;
});

// The asking client
const { value, how } = await MidiQOL.requests.ask(user, {
  type: "my-module.pick", data: { options: ["a", "b"] }, kind: "pick", label: "Pick one",
  timeoutMs: 30_000, fallback: () => "a",
  gmChoices: { none: () => "a" }                   // optional: the GM can answer from the player list
}).settled;
```

Hooks: `midi-qol.requestStarted(request)`, `midi-qol.requestSettled(request, how)`.

## Saves and checks (the rollRequests service)

One request per use (docs/RollRequests-2026-12-05.md). Each target goes to one adapter: a module's that claims it and
can say the request (its `supports`), else the one midi's settings name (the player's dialog, a chat card, Monk's
TokenBar, Flash Rolls, Epic Rolls); every other target, and the targets of an adapter that is missing or throws, get
midi's automatic roll (reported to the TroubleShooter). An adapter is asked once with all of its targets.

```js
MidiQOL.services.register("rollRequests", "my-module.rolls", {
  supports: { kinds: ["save", "check"], choices: "one", tools: false, hiddenDC: true },
  claims: (request, target) => fromUuidSync(target.actorUuid)?.hasPlayerOwner,   // optional: take these targets
  send: (request, targets, context) => targets.map(target => ({ answer: myModuleRoll(request, target) }))
}, { available: () => game.modules.get("my-module")?.active });
```

An adapter that waits for roll messages listens through `context.listen(hook, key, fn)`, removed once every answer is
in. `MidiQOL.rollRequests` has `request(request)` (asked, waited for and decided: results with `success` from the
saveOutcome service), `registerKind(id, kind)` (a module's own roll), `midiAdapter(id)` (to hand a target to one of
midi's) and `adapters` (midi's ids). Monk's TokenBar and Flash Rolls have no deadline: the save waits for the module's
roll, which a GM can make for the player from the chat log.

## Still socketlib

`MidiQOL.socket()` and its handler names stay for modules that call them (`chooseReactions` among them). midi itself
uses Foundry queries:
- for what it asks a player through the request core: reactions, saves and checks (the player's dialog, or rolled on
  their client), Active Defence's roll, a failed save's bonus, concentration in chat mode, contested rolls; a bonus
  offered inside such a roll runs on the save deadline and a GM can skip it from the player list;
- for its GM actions (effects, flags, moves, teleport, regions, undo, stats, combat round...) and the commands it sends
  one user's client (cancel or remove a workflow, complete a use, apply effects, the player waits), through one
  query, `midi-qol.call`, naming the handler.

Over-time saves still go through socketlib (`rollActionSave`, `localActivityOverTimeEffect`); they move to the request
core in a later wave.
