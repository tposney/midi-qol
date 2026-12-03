# Concentration: facts and the save point (midi-next 14.20)

Part of the module writer documentation: the general guide is `FactsAndPoints-2026-12-03.md`. Written 2026-12-03 against the three-contracts stage I build
(dnd5e 6.1). Source: `lib/worldFacts.ts`, `lib/creaturePoints.ts`, `lib/creatureRules.ts`, `Hooks.ts`
(`preUpdateActor`), `patching.ts` (`challengeConcentration`).

## What a module can use

| Kind | Id | Use it to |
|---|---|---|
| Fact | `concentration.started` | know a creature began concentrating |
| Fact | `concentration.ended` | know its concentration ended, however it ended |
| Fact | `concentration.rolled` | know a concentration save was rolled and how it went |
| Point | `concentration.check` | change the DC of a save damage is about to cause, or cancel it |

A fact is raised after the event; a handler cannot change or stop anything. A point runs before the event and is
waited for; a handler can change what the point allows.

## Facts

Register with `MidiQOL.facts.register(factId, handlerId, handler, { on })`. What it returns unregisters.

`on` says which client runs the handler: `"gm"` (the active GM; the default), `"owner"` (the creature's active
player owner, else the active GM), `"user"` (the user whose action caused it), `"all"` (every client). Each fact is
raised on every client, so pick one place or the handler runs once per connected client.

Payloads are plain data (uuids and numbers), the same on every client.

### `concentration.started`, `concentration.ended`

```js
{ actorUuid, userId, effectUuid, originUuid? }
```

- `effectUuid`: the concentration effect. On `concentration.ended` it is already deleted, so the uuid no longer resolves.
- `originUuid`: the effect's origin, the activity or item concentrated on, when it has one.
- `userId`: the user who created or deleted the effect.

Raised from the concentration effect (the one carrying dnd5e's concentrating status) being created or deleted on an
actor. So `concentration.ended` covers every way it ends: a failed save, 0 hit points, an incapacitating condition,
the duration running out, a second concentration spell, `actor.endConcentration()`, or someone deleting the effect.
The fact does not say which.

Disabling the effect without deleting it raises neither fact.

### `concentration.rolled`

```js
{ actorUuid, userId, dc, total, success }
```

Raised from dnd5e's `dnd5e.rollConcentration`, on the client that rolled, and passed to the others. `success` is
false when the roll is below its target. It is raised for every concentration save, whoever asked for it (damage, a
macro calling `actor.rollConcentration()`, a click on a request card).

With the *Concentration check* setting on `"item"` the save is a use of midi's Concentration Check item. midi
routes that save through `actor.rollConcentration()`, so by the code the fact is raised for it too; this has not
been checked in the game.

## The point `concentration.check`

Register with `MidiQOL.interception.register("concentration.check", handlerId, handler, { priority })`.

```js
MidiQOL.interception.register("concentration.check", "my-module.steady", context => {
  if (context.actor.flags["my-module"]?.steady) context.dc = Math.min(context.dc, 10);
});
```

| Field | Meaning |
|---|---|
| `actor` | the concentrating creature |
| `dc` | the save's DC (dnd5e's `getConcentrationDC` of the damage); may be assigned |
| `cancelled` | whether a handler has cancelled |
| `cancel()` | no save is asked; the creature keeps concentrating; handlers after this one don't run |

It runs when damage to a concentrating creature is about to cause a save, on the client that made the hit point
update, and is waited for. Handlers run by priority, higher first. midi has no handler of its own on it.

Sequence:

1. Hit points (or temporary hit points, with *Temp HP damage concentration check* on) go down on a concentrating creature.
2. midi's `preUpdateActor` decides whether that calls for a save. Not the point: it is synchronous, because it sets
   dnd5e's own update options.
3. The point runs.
4. The save is asked for as the *Concentration check* setting says: `"chat"` / `"chatOnly"` dnd5e's prompt card at
   the DC the point left; `"item"` a use of midi's Concentration Check item at that DC.

The point does not run when:

- the save is rolled directly (`actor.rollConcentration()`, the roll on an existing card): only `concentration.rolled` follows;
- concentration ends without a save (0 hit points, an incapacitating condition): `concentration.ended` follows;
- no save is called for: the setting is `"none"`, dnd5e's concentration is disabled, the update carries
  `noConcentrationCheck` or `dnd5e.concentrationCheck: false`, or the creature is incapacitated with
  *Incapacitated condition check* on.

The handler is told the DC, not the damage. To act on the damage itself use the fact `creature.damaged`.

## What midi does itself

These are handlers of the facts above, each run once, on the client responsible for the creature (`"owner"`), and
only with *Remove concentration* on:

| When | midi does | Handler id |
|---|---|---|
| `creature.hp.changed` leaves 0 hit points | ends concentration | `midi-qol.concentration.zeroHP` |
| `concentration.rolled` with `success: false` (not in `"item"` mode, where the item's use ends it) | ends concentration | `midi-qol.concentration.failedSave` |

Unchanged and not on a fact or point:

- A condition that incapacitates ends concentration from the effect's pre-create wrapper, so it has finished before
  the condition exists (*Incapacitated condition check*).
- Advantage, disadvantage and bonuses on the save: `flags.midi-qol.advantage.concentration`,
  `disadvantage.concentration` and dnd5e's `system.attributes.concentration.roll`.
- The statistics cue `concentration.rolled` (a cue, separate from the fact of the same name).

## Replacing older ways

| Before | Now |
|---|---|
| `Hooks.on("dnd5e.rollConcentration")` to react to a save | fact `concentration.rolled` (works from any client, pick where it runs) |
| `Hooks.on("dnd5e.endConcentration")` to react to it ending | fact `concentration.ended` (also raised when the effect is deleted without `endConcentration()`) |
| wrapping `challengeConcentration` or passing `noConcentrationCheck` to stop a save | point `concentration.check`, `context.cancel()` |

The dnd5e hooks still fire; nothing was removed.

## Tested

tests module batch 208: 208.2 (started / ended), 208.3 (0 hit points), 208.4 (a save made and a save failed),
208.5 (the point in `"chat"` mode: the DC told, cancelling). Changing the DC is covered by a unit test
(`test/creaturePoints.test.ts`), not in the game; the point in `"item"` mode is not tested.
