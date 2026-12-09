# Facts and points: reacting to what midi does (midi-qol 14.20)

For module and macro authors. This replaces the `midi-qol.*` hooks as the way for code to react to, or step into,
what happens in a game. The hooks still work; which are deprecated and when they go is in
`Deprecations-2026-12-03.md`.

## 1. Which to use

| You want to | Use | Section |
|---|---|---|
| change or prevent something | a **point** | 3 |
| react after something happened | a **fact** | 2 |
| give an item its own behaviour, without code | a **rule** on the item (the item's sentence view), or its onUse macro table | not here |
| answer a question midi asks (a bonus, a cover value) | a **service** (`MidiQOL.services`) | not here |

| | Point | Fact |
|---|---|---|
| When | before it happens | after it happened |
| Can change or cancel | yes, what the point allows | no |
| Is waited for | yes, each handler in turn | no: the raiser carries on, handlers run after |
| Handler receives | a live context (for a use, the workflow) | a frozen plain payload: uuids and numbers |
| Runs on | the client where it is happening | every client; the handler says which one runs it |
| Raised by | what midi is doing | anything: a use, dnd5e's own card, a sheet edit, another module |

A handler that throws is reported on the console and the next handler runs.

Worked examples of both are in section 9.

## 2. Facts

```js
const stop = MidiQOL.facts.register(factId, handlerId, payload => { … }, options);
stop();   // unregister
```

`handlerId` is your own, unique per fact (`"my-module.thing"`); registering it again replaces the handler.
`MidiQOL.facts.list()` gives every fact with its description and roles.

### Options

| Option | Meaning | Default |
|---|---|---|
| `on` | which client runs the handler (below) | `"gm"` |
| `about` | narrow to one actor, item, use... (section 4) | everything |
| `priority` | higher runs first | 0 |

`on`, since every fact is raised on every client:

| `on` | Runs on |
|---|---|
| `"gm"` | the active GM's client |
| `"owner"` | the client of the creature's active player owner, else the active GM's |
| `"user"` | the client of the user whose action caused it |
| `"all"` | every client |

Pick one. A handler that writes to a document its client doesn't own still has to ask the GM.

### The facts

Every payload has `actorUuid` (the creature it is about) and `userId` (whose action caused it), and, whenever they are
known, its links:

- `messageUuid?`: the chat message it comes from or is about (a use's card, a damage card, a roll's message);
- `workflowId?`: the midi workflow behind it (its card's uuid; a workflow with no card of its own has a generated id,
  found only while it is in memory).

The same fact may have them on one raise and not on another: a sheet edit has neither, dnd5e's own card only a message.
See [Getting the use from a fact](#getting-the-use-from-a-fact).

**A creature's hit points.** Roles: `actor`.

| Fact | Raised when | Also in the payload |
|---|---|---|
| `creature.hp.changed` | hit points or temporary hit points changed, however | `hp: { before, after, max }`, `temp: { before, after }`, `delta`, `applied` (through applyDamage: one of the three below follows; then the application's links) |
| `creature.damaged` | it took damage | `amount` (before its hit points clamp it), `types` (by damage type), `direct` (hit points set directly: no types). Links: the message applied from (a damage card) else the use's card, and the use's workflow |
| `creature.healed` | it regained hit points | as `creature.damaged` |
| `creature.tempHealed` | it was given temporary hit points | as `creature.damaged` |

**What a creature did, with or without a use of midi's.** Roles: `actor`, `item`, `activity`.

| Fact | Raised when | Also in the payload |
|---|---|---|
| `attack.rolled` | it rolled an attack, from a use or dnd5e's own card | `itemUuid?`, `activityUuid?`, `total` |
| `activity.used` | it used an activity | `itemUuid`, `activityUuid`, `activityType` |
| `spell.cast` | it cast a spell (a casting it chose, not an area's or a follow-up's use) | as `activity.used`, and `level` |

**A use.** Roles: `actor`, `token`, `item`, `activity`, `use`, `target`.

All four carry `id` (the use's, once its card exists), `ids` (its key and every id it has had), `tokenUuid?`, `itemUuid?`, `activityUuid?`, the links (`messageUuid` its card, `workflowId` its workflow), and
`targets`, `hitTargets`, `failedSaves` (token uuids, as known at that point).

| Fact | Raised when | Also in the payload |
|---|---|---|
| `use.attackRolled` | the use's attack is rolled | `attack: { total, critical, fumble }` |
| `use.damageRolled` | the use's damage is rolled | `damage: { total }` |
| `use.completed` | the use finished. Not raised for an aborted use | |
| `use.ended` | the use is over, however it ended. Always the last fact of a use | `aborted` |

**Concentration and death saves.** See also `Concentration-2026-12-03.md`.

| Fact | Raised when | Also in the payload | Roles |
|---|---|---|---|
| `concentration.started` | a creature started concentrating | `effectUuid`, `originUuid?`; links: the use that began it | `actor`, `effect` |
| `concentration.ended` | its concentration ended, however | `effectUuid` (already deleted), `originUuid?`; links: the use that ended it, when the deletion came from one | `actor`, `effect` |
| `concentration.rolled` | it rolled a save to keep concentrating | `dc`, `total`, `success` | `actor` |
| `deathSave.rolled` | it rolled a death save | `total`, `success`, `critical`, `fumble`, `successes`, `failures` (after this save), `outcome?` (`"death"`, `"stable"`, `"revive"`) | `actor` |

**Rules.** Raised on the client that ran the rule only; `on` does not apply. Roles: `holder`, `actor`.

| Fact | Raised when | Payload |
|---|---|---|
| `rule.action.ran` | a rule's action ran | `type`, `action` (as it ran), `eventId`, `entry`, `document` (holding the rule), `actor`, `context` (its `workflow` the live use, when it ran in one), `success`; links: the use it ran in |

### Getting the use from a fact

A fact handler is given plain data, never a workflow: the payload is the same on every client. Read the use from
its `workflowId`, on any client:

```js
const workflow = payload.workflowId ? MidiQOL.Workflow.cardView(payload.workflowId) : undefined;
const activity = workflow?.activity; // as the use ran it: scaled, changed by its rules and macros
```

- `cardView` gives the workflow in memory, else a read-only copy rebuilt from its card, whoever made it and whether or
  not it has ended. The copy's activity is dnd5e's scaled activity from the card with the use's own changes (a rule's
  or macro's) on it. It doesn't run or write.
- The workflow in memory may have moved on since the fact was raised: the payload is how things stood then. A copy is
  as the card stood when the fact was carried with it.
- `activityUuid` in a payload is the item's own activity, not the use's.
- With no `workflowId` (a use midi didn't run), the message's activity:
  `fromUuidSync(payload.messageUuid)?.getAssociatedActivity({ scaled: true })`.
- An aborted use deletes its card: the lookup may return nothing. A workflow with no card of its own is found only
  while it is in memory.
- `MidiQOL.Workflow.getWorkflow(id)` is for the live use: for its author it rebuilds a running one from the card, and
  returns nothing once the use has ended.

If you need the workflow exactly as it is at that point, or need midi to wait for you, use the point of the same
place (section 3).

## 3. Points

```js
const stop = MidiQOL.interception.register(pointId, handlerId, async context => { … }, options);
```

Handlers run higher priority first and each is awaited. `MidiQOL.interception.list()` gives every point with its
description and roles.

| Option | Meaning | Default |
|---|---|---|
| `priority` | higher runs first | 0 |
| `about` | narrow to one actor, item, use... (section 4) | everything |
| `on` | target points only: `"owner"` runs the handler on the client responsible for the target | the client running the use |

Where a point can be cancelled, `context.cancel()` does it and the handlers after yours don't run;
`context.cancelled` says whether one already has.

### The points of a use

Roles for all of them: `actor`, `token`, `item`, `activity`, `use`, `target` (any of the use's targets).

**Before and after each step: `use.pre<Step>` and `use.post<Step>`.**
Context: `workflow`, `step`, `phase` (`"pre"` / `"post"`), `pass` (`pre<Step>`), `inline`, `cancel()` (cancels the
use, as a hook returning false did).

Steps: `Start`, `NoAction`, `ValidateRoll`, `PreambleComplete`, `AwaitTemplate`, `TemplatePlaced`, `PlaceEmanation`,
`AoETargetConfirmation`, `Choices`, `ConfirmRoll`, `RollConfirmed`, `WaitForAttackRoll`, `AttackRollComplete`,
`WaitForDamageRoll`, `DamageRollStarted`, `DamageRollComplete`, `WaitForSaves`, `SavesComplete`,
`WaitForUtilityRoll`, `UtilityRollComplete`, `RollTable`, `Transform`, `AllRollsComplete`, `ApplyDynamicEffects`,
`RollFinished`, `Cleanup`, `Completed`, `Suspend`, `Abort`, `Cancel`.

midi's own work at a step point is four handlers, in this order (`MidiQOL.interception.useOrder`):

| Priority | midi's handler |
|---|---|
| 400 | the onUse macro pass |
| 300 | the rules' events |
| 200 | cues |
| 100 | the `midi-qol.pre<Step>` / `post<Step>` hooks |

A handler with no priority runs after all four. Give a priority between two of them to run there.

**At each onUse macro pass: `use.<pass>`.**
Context: `workflow`, `pass`, `data`, `cancel()`. midi's handlers there, in order: the hook that has always been
called just before the pass's macros (priority 450), then the macros (400). A handler with no priority runs after
both.

| Point | Hook that is midi's handler there |
|---|---|
| `use.preTargeting` | `midi-qol.preTargeting`, `midi-qol.preTargetingV2` |
| `use.preItemRoll` | `midi-qol.preItemRoll`, `midi-qol.preItemRollV2` |
| `use.preAttackRollConfig` | `midi-qol.preAttackRollConfig` |
| `use.preCheckHits` | `midi-qol.preCheckHits` |
| `use.preDamageRollConfig` | `midi-qol.preDamageRoll` (the hook's name differs from the point's) |
| `use.preTeleport`, `use.postTeleport` | `midi-qol.preTeleport`, `midi-qol.postTeleport` |
| `use.postActiveEffects` | `midi-qol.postActiveEffects` |

Three hooks are still called on their own, not at a point: `midi-qol.preAttackRoll` (before advantage is worked
out), `midi-qol.preTargetSave` and `midi-qol.preTargetDamageApplication`.

A hook that says no (returns false, or aborts the use) cancels its point: the pass's macros and the handlers after
it don't run. This is the same at every pass. Before 14.20.0 `midi-qol.preTargeting` was the exception: its macros
still ran for a use the hook had cancelled.

| Point | When | `data` | `cancel()` |
|---|---|---|---|
| `use.preTargeting` | about to work out targets | usage, dialog, message | the use doesn't start |
| `use.preItemRoll` | about to start, targets known | usage, dialog, message | the use is aborted |
| `use.templatePlaced` | the template is placed | | |
| `use.preAttackRollConfig` | attack roll about to be configured | | |
| `use.preAttackRoll` | attack roll about to be made | | |
| `use.preCheckHits` | attack rolled, hits about to be checked | | |
| `use.postAttackRoll` | attack rolled and hits checked | | |
| `use.preDamageRollConfig` | damage roll about to be configured | config, dialog, message | no damage roll |
| `use.preDamageRoll` | damage about to be rolled | | |
| `use.postDamageRoll` | damage rolled | | |
| `use.preSave` | targets about to save | | |
| `use.postSave` | targets have saved | | |
| `use.preDamageApplication` | damage about to be applied to a target; it may be changed | damages, target | |
| `use.preActiveEffects` | effects about to be applied | | no effects are applied |
| `use.postActiveEffects` | effects applied | | |
| `use.preTeleport` | about to teleport | teleport | no teleport |
| `use.postTeleport` | teleported | teleport, with results | |

**Where a use's attack, its damage and the use itself are done.** These replace the three hooks like for like:
waited for, with the workflow. A handler that only observes can use the fact instead.

| Point | Fact raised after it | Old hook (midi's handler at 400) |
|---|---|---|
| `use.attackRollComplete` | `use.attackRolled` | `midi-qol.AttackRollComplete` |
| `use.damageRollComplete` | `use.damageRolled` | `midi-qol.DamageRollComplete` |
| `use.rollComplete` | `use.completed` | `midi-qol.RollComplete` |

### What happens to a target: `target.<pass>`

Run once per target. Context: `target` (its token), `actor` (its creature), `pass`, `data`, `use` (the use in plain
terms: `id`, `actorUuid`, `tokenUuid`, `itemUuid`, `activityUuid`, `attackTotal`, `critical`, `fumble`, `hit`,
`saved`), `workflow`, `remote`, `cancel()`. midi's handler (priority 400) runs the target's own onUse macros.

Roles: `target` (this target), and the use's `actor`, `token`, `item`, `activity`, `use`.

Passes: `isTargeted`, `preAttack`, `isAttacked`, `isHit`, `isMissed`, `isAboutToSave`, `preTargetSave`, `isSave`,
`isSaveSuccess`, `isSaveFailure`, `preTargetDamageApplication`, `isDamaged`, `isHealed`,
`postTargetEffectApplication`.

With `on: "owner"` the handler runs on the client responsible for the target (its active player owner, else the
GM). When that is another client, it is asked and the use waits for it, up to
`MidiQOL.configSettings().targetOwnerTimeout` seconds (5). There `context.remote` is true, `context.workflow` is a
read-only copy or undefined, `data` holds only what could be sent, and the handler can observe and cancel, nothing
else. Read `context.use`, which is the same on either client.

### Outside a use

| Point | When | Context | `cancel()` | Roles |
|---|---|---|---|---|
| `concentration.check` | a concentrating creature is about to be asked to save | `actor`, `dc` (may be changed) | no save; it keeps concentrating | `actor` |
| `deathSave.roll` | a creature is about to roll a death save | `actor` | no roll | `actor` |
| `opportunity.provoke` | a creature leaving a hostile's reach is about to provoke | `mover`, `reactor` (tokens), `movementAction`, `attackedThisTurn` | it doesn't provoke | `mover`, `reactor` |
| `rule.action` | a rule's action is about to run | `type`, `action` (a copy: what you change it to is what runs), `eventId`, `entry`, `document`, `actor`, `context` | the action doesn't run | `holder`, `actor` |

midi's own rules sit on these as handlers at priority 300 (`deathSave.roll`: `flags.midi-qol.noDeathSaves`) or
300 / 200 / 100 (`opportunity.provoke`: Disengage, `flags.midi-qol.noOpportunityAttacks`, the hook
`midi-qol.preOpportunityAttack`).

## 4. Narrowing: `about`

What a hook named with a uuid (`midi-qol.RollComplete.<itemUuid>`) did.

```js
MidiQOL.facts.register("use.completed", "my-module.x", handler, { about: { item: item.uuid } });
MidiQOL.interception.register("use.preDamageRoll", "my-module.y", handler, { about: { activity: activity.uuid } });
```

- Each fact and point has **roles**: who and what it is about. They are listed in sections 2 and 3 and in
  `list()`.
- `about` maps a role to a uuid. For the role `use` it is the use's key (`workflow.key`), which it has from its
  first point to its end. Its id (`workflow.id`, its chat card's uuid) also matches, but a use has no id until its
  card exists. A use fact's `payload.ids` lists both.
- A role given nothing (`about: { use: undefined }`) is refused with an error.
- Give several roles and all must match.
- A role holding several (a use's `target`) matches if the uuid is any of them.
- A role the fact or point doesn't have is refused with an error when you register.

## 5. Once

The equivalent of `Hooks.once`: the handler runs the first time it matches and is then removed. No handler id.

```js
const stop = MidiQOL.facts.once("use.completed", payload => { … }, { about: { use: workflow.key } });
const stop2 = MidiQOL.interception.once("use.preItemRoll", context => { … }, { about: { item: item.uuid } });
```

`stop()` removes it before it has run. Calling it afterwards, or twice, does nothing.

A once handler that can no longer run is dropped, which `Hooks.once` never did:

| Narrowed to | Dropped when it hasn't run |
|---|---|
| a use (`about: { use }`) | after that use's `use.ended` |
| an actor, token, item, activity or effect | when that document is deleted |
| anything, with `timeout` (milliseconds) | when the time has passed |
| nothing, no `timeout` | never |

`stop()`, the handler running, and a drop each cancel the timer. You are not told when a handler is dropped.

### Waiting with a promise

```js
const payload = await MidiQOL.facts.next("use.completed", { about: { use: workflow.key }, timeout: 30000 });
if (!payload) return;   // the wait was dropped: the use ended without it, or the time passed
```

`next` takes the options of `once` and always settles: with the payload, or with `undefined` when the wait is
dropped.

## 6. Moving from hooks

midi awaited its hooks: an async listener finished before the use went on, and could change the workflow. **A point
does the same; a fact does not.** A listener that does awaited work, changes the workflow, or must be finished when
`completeItemUse()` returns moves to a point. Only a listener that merely observes (an animation, a log) should move
to a fact.

| Hook | Now |
|---|---|
| `midi-qol.pre<Step>` / `midi-qol.post<Step>`, and `midi-qol.premades.…` | point `use.pre<Step>` / `use.post<Step>` |
| a hook returning `false` to stop the use | `context.cancel()` |
| `midi-qol.AttackRollComplete` | point `use.attackRollComplete` (like for like); fact `use.attackRolled` only to observe |
| `midi-qol.DamageRollComplete` | point `use.damageRollComplete`; fact `use.damageRolled` only to observe |
| `midi-qol.RollComplete` | point `use.rollComplete`; fact `use.completed` only to observe |
| `midi-qol.<hook>.<itemUuid>` or `.<activityUuid>` | `about: { item }` / `about: { activity }` |
| `Hooks.once("midi-qol.RollComplete." + uuid, …)` | `MidiQOL.interception.once("use.rollComplete", …, { about })`; `MidiQOL.facts.once("use.completed", …)` only to observe |
| `midi-qol.preOpportunityAttack` | point `opportunity.provoke` |
| `dnd5e.rollConcentration` / `dnd5e.endConcentration` to follow concentration | facts `concentration.rolled` / `concentration.ended` |
| watching `updateActor` for hit points | fact `creature.hp.changed` (or `creature.damaged` / `creature.healed`) |

A deprecated hook warns once, and only when something listens to it. The hooks at an onUse pass
(`midi-qol.preItemRoll`, `midi-qol.preTargetDamageApplication`...) are not deprecated; most are now midi's handler
on their pass's point (the table under "At each onUse macro pass").

## 7. Quiet uses

A use that automation launched (a follow-up activity, damage applied by a macro) can be marked quiet, so that the
user's other automation doesn't treat it as a fresh use: no loops, no feature firing twice.

```js
await MidiQOL.completeActivityUse(activity, { midiOptions: { workflowOptions: { quiet: "others" } } });
```

| `workflowOptions.quiet` | Stays out of the use |
|---|---|
| `"others"` | the actor's onUse macros, and the rules of the user's other items and effects |
| `"all"` | the rules of the user's other items and effects, and the onUse macros (item's and actor's) of most passes |

`"all"` is what `noOnUseMacro` always did, pass for pass: it leaves the macros out of every step's pass and of
`templatePlaced`, `preAttackRoll`, `preAttackRollConfig`, `preCheckHits`, `postAttackRoll`, `preDamageRoll`,
`postDamageRoll`, `preSave`, `postSave`, `preActiveEffects`, `postActiveEffects`, `preTeleport`, `postTeleport`. It
has never left them out of `preTargeting`, `preItemRoll`, `preDamageRollConfig` or `preDamageApplication`.

What each value leaves out is one table in midi (`lib/useCause.ts` `QUIET_PROFILES`): the passes whose macros are
not called, whether the actor's macros are among those called, and whether the user's other rules answer. Nothing
else decides it.

What a quiet use still does:

- the used item's own rules run (they may be how the item works);
- anything midi asks as a contribution is answered (cover, a roll bonus, damage bonus macros and flags);
- targets and other creatures react as ever (their macros, rules and reactions);
- points run and facts are raised. A handler is told: `context.quiet` at a use's points, `context.use.quiet` at a
  target's, `payload.quiet` in the use facts, and the tag `use.quiet` in a rule's condition. A handler that reacts to
  uses in general should leave a quiet one alone.

midi marks every damage-only workflow (`new MidiQOL.DamageOnlyWorkflow(…)`) quiet: "all".

The old options still work and warn: `noOnUseMacro` is quiet: "all", `onlyOnUseItemMacros` is quiet: "others".
`noTargetOnUseMacro` is unchanged: it leaves out the targets' onUse macros only.

## 8. Things to know

- **Points always run.** There is no setting that turns them off. A use asked for without macros
  (`workflowOptions.noOnUseMacro`, `noTargetOnUseMacro`) leaves out midi's macro handler only; your handlers still run.
- **Facts are not awaited.** Don't use one to do something the use depends on.
- **A fact only one client knows of** (a use's, damage applied, a save rolled) is passed to the other clients that
  have a handler for it. A client that has just connected may miss one raised in its first moments.
- **A point holds the use up.** Keep handlers quick; a handler asked of another client (`on: "owner"`) can cost up to
  the timeout.
- **Handlers are per client and per session.** Register at load (`init` or `midi-qol.ready`); nothing is stored.
- **Order between your handlers and midi's** is by priority only. Registration order breaks ties.
- **A critical roll and a critical hit are different things.** The attack roll is critical when its die says so
  (a natural 20, the attacker's own range or flags, a use called as critical). Each target then decides whether the
  hit on *it* is critical: its `grants.critical` / `grants.noCritical`, its `grants.criticalThreshold`, its active
  defence roll, and the rules and `checkHitTarget` handlers run for it. Adamantine armor (`grants.noCritical`) is the
  example: a natural 20 against two orcs, one in adamantine, is a critical roll, a critical hit on the other orc and
  an ordinary hit on the armored one. Fumbles work the same way. Read a target's result with
  `workflow.criticalAgainst(target)`, `workflow.fumbleAgainst(target)` or `workflow.outcomeFor(target)` (hit, critical,
  fumble and what decided them), or the sets `workflow.criticalHits` / `workflow.fumbleAttacks`.
  `workflow.isCritical` is the target's own while its hit is checked (in `checkHitTarget` and the target's events),
  then a critical against any target hit. Damage is still one roll for every target, so it is critical when the hit
  on any target is: with mixed targets the armored orc takes critical damage too, for now. Assigning
  `workflow.isCritical` decides for every target. `midiOptions.isCritical` calls a use critical: an attack's roll, or
  the damage of a use with no attack roll (a rider started by a critical hit); it is not passed on to the uses it starts.
- **Reaction triggers `isTargeted`, `isCrit`, `isFumble`** are asked only of a target with a reaction whose condition
  names them (`reaction === "isCrit"`), on an attack roll and with active defence alike.

## 9. Examples

Each registers in `Hooks.once("ready", …)` (or later). Handler ids are your own; registering one again replaces it.
For an item's own behaviour a rule is usually simpler than code (`WhichMechanism-2026-11-20.md`); these are for
module code.

### Facts: react after something happened

**Tell the GM when a creature is bloodied** (runs on the GM's client, the default `on`):

```js
MidiQOL.facts.register("creature.hp.changed", "my-module.bloodied", async ({ actorUuid, hp }) => {
  const half = hp.max / 2;
  if (!(hp.before > half && hp.after <= half && hp.after > 0)) return;
  const actor = fromUuidSync(actorUuid);
  await ChatMessage.create({ content: `${actor.name} is bloodied.`, whisper: ChatMessage.getWhisperRecipients("GM") });
});
```

**Ping a critical hit on every screen** (`on: "all"`: each client runs it for itself):

```js
MidiQOL.facts.register("use.attackRolled", "my-module.critPing", ({ attack, tokenUuid }) => {
  const token = attack.critical && tokenUuid ? fromUuidSync(tokenUuid)?.object : undefined;
  if (token) canvas.ping(token.center);
}, { on: "all" });
```

**Tell a player their concentration ended** (`on: "owner"`: the creature's player, else the GM):

```js
MidiQOL.facts.register("concentration.ended", "my-module.concentrationLost", ({ actorUuid }) => {
  ui.notifications.info(`${fromUuidSync(actorUuid)?.name} is no longer concentrating.`);
}, { on: "owner" });
```

**Read the use behind a fact** (on any client):

```js
MidiQOL.facts.register("use.completed", "my-module.log", payload => {
  const workflow = payload.workflowId ? MidiQOL.Workflow.cardView(payload.workflowId) : undefined;
  console.log(`${workflow?.item?.name}: hit ${payload.hitTargets.length} of ${payload.targets.length}`);
}, { on: "user" });
```

### Points: step in before something happens

**Stop a use** (a house rule: no spells with a verbal component while gagged, a status the world adds):

```js
MidiQOL.interception.register("use.preItemRoll", "my-module.gagged", context => {
  const { workflow } = context;
  const verbal = workflow.item?.type === "spell" && workflow.item.system.properties?.has("vocal");
  if (verbal && workflow.actor?.statuses.has("gagged")) {
    ui.notifications.warn(`${workflow.actor.name} is gagged and can't speak the spell.`);
    context.cancel();
  }
});
```

**Do something after a use's effects, for one item** (what an item's `postActiveEffects` macro did, from module
code). `about` narrows to one document by uuid; to cover every copy of an item, check it in the handler instead:

```js
MidiQOL.interception.register("use.postActiveEffects", "my-module.flameBlade", async ({ workflow }) => {
  if (workflow.item?.system.identifier !== "flame-blade") return;
  // … the item's extra work, with the live workflow …
});
```

**Run between midi's own handlers**: a step point runs onUse macros (400), the rules (300), cues (200), then the
hooks (100); a handler with no priority runs after all of them. At 250 this one runs after the rules and before any
animation cue:

```js
MidiQOL.interception.register("use.postDamageRollComplete", "my-module.beforeCues", ({ workflow }) => {
  // … adjust what the cues will show …
}, { priority: 250 });
```

**Mobile (2014): attacking a creature means it gets no opportunity attack** (a point outside a use):

```js
MidiQOL.interception.register("opportunity.provoke", "my-module.mobile", context => {
  const mobile = context.mover.actor?.items.some(i => i.system.identifier === "mobile");
  if (mobile && context.attackedThisTurn) context.cancel();
});
```

**Change a concentration save's DC**:

```js
MidiQOL.interception.register("concentration.check", "my-module.frightenedFocus", context => {
  if (context.actor.statuses.has("frightened")) context.dc += 2;
});
```

**Change what a rule does as it runs** (`context.action` is a copy: what you leave in it is what runs):

```js
MidiQOL.interception.register("rule.action", "my-module.potentHealer", context => {
  const potent = context.actor?.items.some(i => i.system.identifier === "potent-healer");
  if (context.type === "heal" && potent) context.action.formula = `(${context.action.formula}) + 2`;
});
```

**Play a sound for the player whose creature was hit** (a target point, run on that player's client; the use waits
for it, so keep it quick):

```js
MidiQOL.interception.register("target.isHit", "my-module.hitSound", () => {
  foundry.audio.AudioHelper.play({ src: "sounds/combat/hit.ogg", volume: 0.8 }, false);
}, { on: "owner" });
```

### Once, and waiting

**Act once on the next use of an activity, before that use's card is finished** (registered before the use starts,
since `completeActivityUse` returns only once the use is over; dropped after a minute if the activity isn't used):

```js
MidiQOL.interception.once("use.rollComplete", async ({ workflow }) => {
  if (workflow.hitTargets.size) { /* … it hit someone … */ }
}, { about: { activity: activity.uuid }, timeout: 60000 });
await MidiQOL.completeActivityUse(activity, {}, {}, {});
```

To only observe, `MidiQOL.facts.next("use.completed", { about: { activity: activity.uuid }, timeout })` gives a
promise of the payload; start waiting before the use, as here.
