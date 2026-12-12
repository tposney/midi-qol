# Several other activities per use: plan for review (2026-12-12)

Status: proposal, nothing built. Prefix `M:` = `src/module/`. Read against midi-next `8a1d6b19` plus today's
uncommitted work (`MidiQOL.usage`, roll bonus card notes).

## Goal

One mechanism for an activity that augments another activity's use, on that use's card:

- the item's own Other Activity (as now);
- the loaded ammunition's activity (as now, without its present compromises);
- activities chosen when the use hits, from any item: the smites, and later Eldritch Smite, poisons, CAT's riders.

Each contributes its own damage (added to, or replacing, the use's damage), its own save, its own effects, and its own
cost. Called a **rider** below; the name is decision 1.

## What exists (verified by reading and by two probes on quench-test)

- Two hard-coded lanes: `activity.otherActivity` (one activity of the same item, `M:activities/activityPrototype.ts:155`)
  and `activity.ammunitionActivity` (the loaded ammunition's, `:150`). About 270 + 55 referencing lines in 29 files.
- Per lane, in parallel: per-target damage condition (`otherDamageMatches`, `ammunitionDamageMatches`), effect targets,
  activation matches, macros. Shared: one roll list (`otherDamageRolls`, the ammunition's rolls tagged
  `options.midi-qol.ammunition`), one damage detail (entries tagged `midiAmmunition`), one card section.
- Cost: only the item's own other activity (`Workflow#checkOtherActivityConsumption`, `M:Workflow.ts:3201`): after the
  hit is known, dnd5e's usage dialog or automatic, `spellSlot: false`; declined drops its damage. Called from four
  places (damage roll deferral, saves step, damage step, effect selection).
- Save: one per use (`saveActivity`: the activity's own, else the other activity's, else the ammunition's). A lane's
  damage follows that save only when it is its own (`damageSaveMultipliers`, `:1349`).
- Per-target damage is assembled in one place: `targetDamageRecord` (`M:utils.ts:822`), from the default, other
  (`otherDamageFor(token)`) and bonus buckets.
- Probes (an attack's `_otherActivity` set to a smite's activity of another item in `midi-qol.preItemRoll`):
  Searing Smite: 1d6 fire in the card's Other section, applied with the weapon damage in one application, Seared applied
  with the smite's activity as origin. Shining Smite on a critical: 2d6 doubled to 4d6, Shining applied;
  **concentration did not start**.
- CPR's `attackRider`: damage as a bonus from a config formula, plus a separate real use of the activity (own card).
  CAT's `RollBonus.defaultCosts` reads costs from the activity. Neither puts the activity's own damage on the attack.

## Design

### The list

`workflow.riders: Rider[]`, in order: own, ammunition, then those added at the hit.

```ts
interface Rider {
  id: string;                       // "own", "ammunition", "rider:<activity uuid>"
  source: "own" | "ammunition" | "rider";
  activity: Activity;               // resolved from activityUuid (ammunitionData when its last piece was destroyed)
  mode: "add" | "replace";          // replace: in place of the use's own damage, for the targets it applies to
  label: string;                    // its card label ("Shining Smite (2nd Level)")
  usage?: { config: object, slot?: string, scaling: number };   // chosen with MidiQOL.usage
  consumed?: object | false;        // dnd5e's deltas; false: declined
  damageMatches?: TokenDocumentSet; // its use condition, per target
  effectTargets / effectTargetsOnSave / activationMatches       // as the two lanes have now
}
```

Stored on the card as `system.midi.state.riders` (id, source, activityUuid, mode, label, slot, scaling, consumed,
declined); damage matches per rider id; rolls stay in `otherDamageRolls`, each tagged `options.midi-qol.rider = id`.
A rebuilt workflow reads the list back. Old cards (`otherConsumed`, `otherScaling`, the two match keys, the
`ammunition` tag) are still read.

### One settle point

After the hits are known and before the damage roll, once: `settleRiders()` replaces the four
`checkOtherActivityConsumption` call sites.

1. Riders are added: by rules at `use.hit` (a new action, below) and by `workflow.addRider(activity, options)`.
2. Each rider's use condition gives its targets; none: dropped.
3. Its cost: with a `usage` (chosen in the offer row), spent through `MidiQOL.usage.consume` (slot and consumption
   targets, dnd5e's hooks); without one, as now (automatic, or dnd5e's dialog for the item's own other activity).
   Refused or declined: dropped. A spell rider also spends its activation (Bonus Action) and, when its spell
   concentrates, starts concentration (`actor.beginConcentrating(activity, { scaling })`, as `M:Workflow.ts:3824` does).

### Damage, saves, effects, macros

- **Damage**: `rollOtherDamage` already loops over sources; it loops over riders, each rolled by its own activity at
  its scaling, critical as the use's. `otherDamageFor(token)` filters by each rider's matches and its own save
  multiplier. The card's Other section lists each rider's rolls under its label.
- **Replace**: in `targetDamageRecord`, a target that a `replace` rider applies to does not take the use's own damage
  (bonus damage stays). The card marks the replaced roll. dnd5e's own replacement of the weapon's base part by the
  ammunition's *base* damage (`system.damage.replace`) is dnd5e's and unchanged.
- **Saves, first**: unchanged rule: one save per use, the first of the activity's own, then the riders in order.
- **Saves, later** (step 4): a further saving rider rolls its save through the path rules' `save` action already uses
  (a roll noted in the card's saves section, `M:lib/entries/rollNotes.ts`), giving that rider its own failed set.
- **Effects**: the `other` and `ammunition` effect lanes (`M:Workflow.ts:3335-3610`) become a loop: each rider's effects
  reach the targets hit (those who failed, when the use's save is its own), by its own effect condition.
- **Macros and rules**: the own rider's and the ammunition's macros as now. A rider's activity macro runs as the own
  other activity's does. The rider's item's rules are collected for that use (so a rule on the smite at
  `use.target.saveFailed` runs).

### Offering a rider from a rule

The rule is on the rider's own item (the smite spell), never on the weapon: `who: self` makes it listen to every use
of the creature that has the spell, so any melee weapon, a looted one or an unarmed strike offers it with nothing set
on them. Only the item's own Other Activity and the ammunition's activity are defined on the item used.

On the smite, replacing its triggered `use`:

```json
{ "id": "smite", "on": "use.hit", "who": { "is": "self" }, "offer": "ask", "limit": { "per": "turn" },
  "if": "tags.use.attack === 'mwak'",
  "do": [{ "type": "rider", "activity": "<id>", "chooseSlot": true }] }
```

Offered in the existing rule-offers dialog (several smites: one dialog), each row with the slot select from
`MidiQOL.usage` (a prompt control). Taken: `addRider` with that usage. Divine Smite's Fiend/Undead die: its second
activity as a second rider with a use condition on the target's type, or a `damage` rule at `use.damageRoll`.

### Compatibility

Kept as views over the list, so macros, CAT (3 references) and CPR (1) see what they see now: `workflow.otherActivity`
(the own rider's), `ammunitionActivity`, `otherDamageRolls` / `Detail` / `Total`, `otherDamageMatches`,
`otherConsumed`, `otherSaveActivity`, `otherEffectTargets`, `activity.otherActivity`, the `ammunition` roll tag and
`midiAmmunition`.

## Changes to present behaviour

| Now | After |
|---|---|
| The ammunition's effects share the other activity's targets; its save gates them only when the item has no other activity (the recorded compromise) | Each rider has its own targets, gated only by its own save. `otherEffectTargets` is the own rider's alone |
| The item's own other activity's cost: dnd5e's dialog, never a slot | Unchanged by default; with a usage supplied, no dialog and slots allowed |
| One label for all other damage | A label per rider |
| An ammunition activity's damage is always added | Added, or replacing the use's own damage (decision 2) |
| A second augmenting activity needs a triggered use and its own card | Any number, on the use's card |
| `otherConsumed` / `otherDeclined` / `otherScaling` on the card | `state.riders`; old cards read |

Nothing else is meant to change: an item with its own other activity, "of Slaying" ammunition, both together, the
attack-rider overlays (batch 199) and attack per target (batch 81) behave as now.

## Steps (each leaves the suite passing)

| Step | What | Size | Tests |
|---|---|---|---|
| 0 | Pin present behaviour before touching it: batches 40 (ammunition), 28 (other consumption), 15, 75, 81, 199, 77/98 pass; add tests for "own other and ammunition both with effects and a save" and "a card from before, rebuilt" | tests only | +4 |
| 1 | The list replaces the two lanes; `settleRiders`; no behaviour change beyond the ammunition's own effect targets | 250–350 lines touched in ~10 files, net about ±50 | the batches above; one full suite |
| 2 | Riders at the hit: `addRider`, the `rider` rule action, the slot select in the offers dialog, cost through `MidiQOL.usage`, Bonus Action, concentration, labels, the rider's item's rules. Content: Divine, Searing and Shining Smite as rider rules; today's Divine Smite bonus rule removed | 120–160 new lines | new batch, ~10 |
| 3 | Replace: the mode, the per-target exclusion, the card mark; ammunition that replaces | 40–70 lines | 3–4 |
| 4 | A save per rider (after a probe of the note-save path with a player-owned target) | 60–120 lines | 4–5 |

Steps 1–3: about 400–550 lines touched, about 200–280 net new. Step 1 is the risk: it is the most used block in the
module; the ammunition checkpoint (`~/Documents/midi-ammunition-checkpoint-2026-09-20.md`) records that splitting the
slot once broke ammunition damage silently while its batch stayed green (three consumers needed widening, not one), so
step 1 greps every consumer of each field it moves and step 0 comes first.

## Decisions

1. **Name**: "rider" in rules and code, "Other activities" in the UI? (Core dnd5e has no word for it.)
2. **Replace**: (a) what is replaced: all of the use's own damage, or only its base part as dnd5e does for the
   ammunition's base damage (needs the base part identified in the roll: to check); (b) where it is said: a property
   of the activity ("as a rider, my damage replaces"), with the rule action able to override: recommended; or read
   from the ammunition's own `damage.replace`.
3. **The own other activity's cost prompt**: stays dnd5e's dialog (no change), or moves to the same row-with-select
   offer as riders at step 2?
4. **A spell taken as a rider counts as cast** (the `casts` event, so reactions to a cast can answer): at step 2, or
   later?
5. **`otherEffectTargets`** and the other single-lane names: kept as views indefinitely, or deprecated towards
   `workflow.riders`?
6. **Several saves per use** (step 4): through the note-save path (cheaper, proposed), or the main save step run per
   rider (the saves section then shows a row per target and rider)?

## Not verified yet

- A rider's per-target use condition and a save, when its activity is another item's (the ammunition case suggests yes).
- Whether dnd5e marks the base damage part on the rolled damage (decision 2a).
- That a note-save reaches a player-owned target's owner (step 4).
- The rules engine's collection point for "the used item's rules", for adding the rider's item.
