# Added activities: several other activities per use (plan, 2026-12-12)

Status: plan agreed in outline 2026-12-12 (decisions below), nothing built. Prefix `M:` = `src/module/`. Read against midi-next `8a1d6b19` plus today's
uncommitted work (`MidiQOL.usage`, roll bonus card notes).

## Goal

One mechanism for an activity that augments another activity's use, on that use's card:

- the item's own Other Activity (as now);
- the loaded ammunition's activity (as now, without its present compromises);
- activities chosen when the use hits, from any item: the smites, and later Eldritch Smite, poisons, CAT's riders.

Each contributes its own damage (added to, or replacing, the use's damage), its own save, its own effects, and its own
cost. Each is an **added activity**: an activity added to the base activity's use, on that use's card. (Not dnd5e's
riders, which are what an enchantment adds to the item it enchants; and not the bonus kind once called `rider`,
now `custom`.)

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

`workflow.addedActivities: AddedActivity[]`, in order: own, ammunition, then those added at the hit.

```ts
interface AddedActivity {
  id: string;                       // "own", "ammunition", "added:<activity uuid>"
  source: "own" | "ammunition" | "bonus";
  activity: Activity;               // resolved from activityUuid (ammunitionData when its last piece was destroyed)
  mode: "add" | "replace";          // replace: in place of the use's own damage, for the targets it applies to
  label: string;                    // its card label ("Shining Smite (2nd Level)")
  usage?: { config: object, slot?: string, scaling: number };   // chosen with MidiQOL.usage
  consumed?: object | false;        // dnd5e's deltas; false: declined
  damageMatches?: TokenDocumentSet; // its use condition, per target
  effectTargets / effectTargetsOnSave / activationMatches       // as the two lanes have now
}
```

Stored on the card as `system.midi.state.addedActivities` (id, source, activityUuid, mode, label, slot, scaling, consumed,
declined); damage matches per added activity id; rolls stay in `otherDamageRolls`, each tagged `options.midi-qol.added = id`.
A rebuilt workflow reads the list back. Old cards (`otherConsumed`, `otherScaling`, the two match keys, the
`ammunition` tag) are still read.

### One settle point

After the hits are known and before the damage roll, once: `settleAdded()` replaces the four
`checkOtherActivityConsumption` call sites.

1. Added activities are added: by a bonus of kind `activity` (below) and by `workflow.addActivity(activity, options)`.
2. Each one's use condition gives its targets; none: dropped.
3. Its cost: none, it rides without asking. With one, it is a row of the offer at the hit (those bonuses offer and
   the item's own other activity, in one dialog), with the slot or scaling select; taken, it is spent through
   `MidiQOL.usage.consume` (slot and consumption targets, dnd5e's hooks); automatic where configured. Refused or
   declined: dropped. A spell added this way also spends its activation (Bonus Action) and, when its spell
   concentrates, starts concentration (`actor.beginConcentrating(activity, { scaling })`, as `M:Workflow.ts:3824` does).

### Damage, saves, effects, macros

- **Damage**: `rollOtherDamage` already loops over sources; it loops over added activities, each rolled by its own activity at
  its scaling, critical as the use's. `otherDamageFor(token)` filters by each one's matches and its own save
  multiplier. The card's Other section lists each one's rolls under its label.
- **Replace**: midi tags the base part's roll (dnd5e marks it on the roll's config); in `targetDamageRecord`, a target
  that a `replace` one applies to does not take that roll (the activity's other parts and bonus damage stay). The
  card marks the replaced roll. dnd5e's own replacement of the weapon's base part by the
  ammunition's *base* damage (`system.damage.replace`) is dnd5e's and unchanged.
- **Saves, first**: unchanged rule: one save per use, the first of the activity's own, then the added activities in order.
- **Saves, later** (step 4, agreed): a further saving added activity rolls its save through the path rules' `save` action already uses
  (a roll noted in the card's saves section, `M:lib/entries/rollNotes.ts`), giving it its own failed set.
- **Effects**: the `other` and `ammunition` effect lanes (`M:Workflow.ts:3335-3610`) become a loop: each one's effects
  reach the targets hit (those who failed, when the use's save is its own), by its own effect condition.
- **Macros and rules**: the own other activity's and the ammunition's macros as now. An added activity's activity macro runs as the own
  other activity's does. The added activity's item's rules are collected for that use (so a rule on the smite at
  `use.target.saveFailed` runs).

### Offering an added activity: a kind of bonus

An added activity is offered through the existing optional bonus system (rollBonuses and its prompt), as a bonus effect kind
beside add, reroll and replace: there is no rule action of its own and no second offer dialog (decided 2026-12-13: the
bonus prompt already has the rows, the cost budget, the slot select, standing choices, automatic bonuses, third-party
approval and the CAT adapter path).

The rule is on the added activity's own item (the smite spell), never on the weapon: `who: self` makes it listen to every roll
of the creature that has the spell, so any melee weapon, a looted one or an unarmed strike offers it with nothing set
on them. Only the item's own Other Activity and the ammunition's activity are defined on the item used.

```js
{
  id: "smite",
  on: "roll.postResult",
  who: { is: "self" },
  offer: "ask",
  limit: { per: "turn" },
  activity: "<the smite's activity>",
  if: "event.kind === 'damage' && tags.use.attack === 'mwak' && !!tags.result.hit",
  do: [{ type: "bonus", kind: "activity", chooseSlot: true, rolls: "damage" }]
}
```

- Taken, the bonus adds the rule's activity to the use's added activities (`workflow.addActivity`, the slot from the row's
  `MidiQOL.usage` select) and rolls its damage; its save, effects and use condition are the added activity code's.
- The rule's `offer` decides, as for any bonus: absent or `"always"`, it always rides when the rule's condition holds,
  unasked; `"ask"`, a row of the bonus prompt (the roller's standing choice can make it Always or Never); `"toggle"`,
  while its owner has it switched on. One that always rides and has a cost spends it by itself (a spell: the lowest
  slot left); when it can't be paid it doesn't ride.
- The costs are the bonus's: the slot, the activity's consumption, its activation (several smites cost the Bonus
  Action: one is taken). A spell taken this way counts as cast (the `casts` event) and starts its concentration.
- The item's own other activity with a cost is a row of the same prompt; without one it rides unasked, as now.
- The damage bonus prompt opens after the damage roll: an added activity taken there rolls its damage just after the use's own.
  An added activity with nothing to choose is added before the roll, as automatic bonuses are.
- Divine Smite's Fiend/Undead die: a second `activity` bonus on its second activity, each with its own `if` on the
  target's type (as today's per-action `if`).

### Compatibility

Kept as views over the list, so macros, CAT (3 references) and CPR (1) see what they see now: `workflow.otherActivity`
(the own other activity's), `ammunitionActivity`, `otherDamageRolls` / `Detail` / `Total`, `otherDamageMatches`,
`otherConsumed`, `otherSaveActivity`, `otherEffectTargets`, `activity.otherActivity`, the `ammunition` roll tag and
`midiAmmunition`.

## Changes to present behaviour

| Now | After |
|---|---|
| The ammunition's effects share the other activity's targets; its save gates them only when the item has no other activity (the recorded compromise) | Each added activity has its own targets, gated only by its own save. `otherEffectTargets` is the own other activity's alone |
| The item's own other activity's cost: dnd5e's usage dialog, never a slot | A row in the offer at the hit, with the slot or scaling select; no cost: never asked, as now |
| One label for all other damage | A label per added activity |
| An ammunition activity's damage is always added | Added, or replacing the base damage part when the ammunition's `damage.replace` is set |
| A target failing the other activity's use condition takes no damage and rolls no save, but gets its effects | It gets nothing from it |
| A second augmenting activity needs a triggered use and its own card | Any number, on the use's card |
| `otherConsumed` / `otherDeclined` / `otherScaling` on the card | `state.addedActivities`; old cards read |

Nothing else is meant to change: an item with its own other activity, "of Slaying" ammunition, both together, the
attack-rider overlays (batch 199) and attack per target (batch 81) behave as now.

## Steps (each leaves the suite passing)

| Step | What | Size | Tests |
|---|---|---|---|
| 0 | Pin present behaviour before touching it: batches 40 (ammunition), 28 (other consumption), 15, 75, 81, 199, 77/98 pass; add tests for "own other and ammunition both with effects and a save" and "a card from before, rebuilt" | tests only | +4 |
| 1 | The list replaces the two lanes; `settleAdded`; no behaviour change beyond the ammunition's own effect targets | 250–350 lines touched in ~10 files, net about ±50 | the batches above; one full suite |
| 2 | Added activities at the hit: `addActivity` and the list on the card, the bonus kind `activity` (the existing prompt, slot select and cost budget), the cast level on the added activity's effects, concentration, the `casts` event, labels, `tags.use.added`. Content: Divine, Searing and Shining Smite as added activity bonuses | 60–90 new lines | new batch, ~10 |
| 3 | Replace: the mode, the per-target exclusion, the card mark; ammunition that replaces | 40–70 lines | 3–4 |
| 4 | A save per added activity (after a probe of the note-save path with a player-owned target) | 60–120 lines | 4–5 |

Steps 1–3: about 400–550 lines touched, about 200–280 net new. Step 1 is the risk: it is the most used block in the
module; the ammunition checkpoint (`~/Documents/midi-ammunition-checkpoint-2026-09-20.md`) records that splitting the
slot once broke ammunition damage silently while its batch stayed green (three consumers needed widening, not one), so
step 1 greps every consumer of each field it moves and step 0 comes first.

## Progress

- **Step 0** done (tests `c2304d2`): baseline of batches 40, 28, 15, 75, 81, 199 (83 tests); pins 40.3.10-40.3.13.
- **Step 1** done: `lib/addedActivities.ts` (`AddedActivity`), `workflow.addedActivities` / `workflow.addedActivity(id)`; the use conditions, the other
  damage roll (each roll tagged with its added activity), the damage detail (`midiAdded`), the per-target damage and save
  multiplier, the save behind the other damage and the effect functions loop over the added activities; the single names are the
  own other activity's. Decision 7 is in (pin 40.3.12 changed with it). Batches 40, 28, 15, 75, 81, 199, 10, 17, 87, 46, 101,
  126, 77: 267 pass. Left for step 2, where they are needed: the list on the card (`state.addedActivities`, generic match
  keys), the one settle point in place of the four consumption checks, a label per added activity on the card. Not yet run:
  the full suite.

- **Full suite** after step 1 (2026-12-13, 104 minutes): 2,940 pass, 41 fail, 42 pending. None traced to step 1:
  21 pass on a fresh reload (batches 202, 205, 213, 215, the cleanup-hook timeouts, 90.16, 191.10/11: long-run state);
  10 fail the same way on the build before step 1 (world 3.7, 30.1, 30.3, 47.10, 147.32, 159.6, 185.7, 214.9, 178.35,
  178.37: stale tests or world state); the rest are intermittent on old builds too (8.6/8.7, 76.6, 216.10, batch 27).
- **Step 2, first part** (2026-12-13): `workflow.addActivity(activity, { label, level, scaling, mode, critical, cast })`;
  the list on the card (`state.addedActivities`, each with the targets its use condition matched; a rebuilt use reads
  it back; the damage tray applies each by id); the bonus effect kind `activity` (the existing prompt, slot select,
  cost budget, standing choices; `onChosen` answering false = not paid, not added); the action's own `activity`; its
  damage rolled at its level with the use's other damage (once: a re-roll keeps it), `critical: "never"`; its effects
  at its cast level under its own concentration; the card's other damage label names it and its level; a same-type
  after-roll damage add follows the critical. Divine, Searing and Shining Smite are `activity` bonuses. Tests: new
  batch 221 (9), content 218.29, 218.37, 218.57, 218.58.
  Always taken after the damage roll (the bonus prompt's point), never before it. Left: the item's own other
  activity's cost as a row of the prompt and the one settle point; the `casts` event; `tags.use.added`; with a use
  that has its own save, contributors' damage bonuses are offered after the saves, so an activity added there brings
  no save of its own until step 4.
- **Step 2, second part** (2026-12-13): the item's own other activity's cost is a row of the damage roll's bonus
  prompt (`services/rollBonuses/otherActivityCost.ts`, contributor `midi-qol.otherActivity`; dnd5e's scaling value in
  the row; dnd5e's usage dialog no longer opens for it). Taken: dnd5e spends it. Not taken, or it can't be paid: the
  other activity is not used. Automatic consumption is unchanged, and one without a cost is never asked. Where the
  damage prompt didn't offer it (no hit known then), `checkOtherActivityConsumption` opens the prompt with that row
  alone at its old call sites, so those stay (the "one settle point" is not done: the four call sites remain, sharing
  one decision). Tests 28.8-28.11. Also: the bonus note follows the damage sections; an added activity's bonus is named
  after its item.
- **The cast** (2026-12-13, decision 3; `lib/addedCast.ts`): rules and reactions read a use, so the weapon's use is
  given to them as the spell's casting (a view: the spell's item, activity and level, no tags kept from the weapon's
  use, and a `fail` of its own). When the bonus is taken and before anything is paid: the `casts` event
  (`raiseCast`), then the cast reactions; a Counterspell's `fails: "triggering"` finds the view (`withCastView`) and
  fails the smite only. Countered: the Bonus Action is spent, nothing else, and a note on the card says so. Cast: it
  marks the turn's spell slot; a spell isn't offered this way when the turn's slot is already spent and the action
  economy is set to warn or enforce. Tests 221.13, 221.14, 188.6, 188.7.
- **Step 3** (2026-12-13): replace mode. The item's base damage part's roll is tagged (`options.midi-qol.base`, from
  dnd5e's roll config). Once the other damage is rolled and each added activity's targets are known
  (`settleBaseReplaced`, AllRollsComplete), the targets a replacing added activity applies to are kept on the card
  (`state.baseReplaced`) and take the use's damage without the base part (`damageDetailFor`; the damage tray the same);
  a note on the card names the roll replaced. Replacing: a bonus's `mode: "replace"`, `addActivity(..., { mode })`,
  and the ammunition's activity when the ammunition is set to replace the weapon's damage. Tests 221.11, 40.3.14.
  Known limit: for a replaced target the use's own damage is worked out from its rolls again, so a macro's edit of
  `workflow.damageDetail` does not reach that target.
- **Step 4** (2026-12-13): a save per added activity (`rollAddedSaves`, at AllRollsComplete). The use still rolls one
  save (its own, else its first saving added activity's); every other added activity with a save or check has it
  rolled by the targets it applies to, as a note in the card's saves section (the rule save path: `rollBy`, the request
  core for player owners, `lib/entries/rollNotes.ts`). Its damage (`midiSaved` on its damage entries) and its effects
  follow its own results; a bonus-added one's results are kept on the card. So an activity added to a use that has
  its own save now brings its save. Changed with it: pin 40.3.10 (the ammunition's save beside the own other
  activity's: each halves its own). Tests 221.12, 40.3.10. Not rolled with Auto Check Saves off. Limits: the damage
  tray (manual application) knows only the use's save; a rebuilt use reads back the results of bonus-added ones only.
- **Names** (2026-12-13): "rider activity" became "added activity" in code and here; the bonus kind `rider` (the
  bonus's own code does the work) became `custom`, rollBonuses contract 5.

## Decisions

Made (Tim, 2026-12-12); none open:

1. **Name**: added activity (first "rider activity"; changed 2026-12-13, as dnd5e's riders and midi's bonus kind
   `rider` were other things; that bonus kind is renamed `custom`).
2. **Cost prompt**: a added activity with a cost, the item's own other activity included, is offered as a row in the
   bonus prompt, with the slot or scaling select; dnd5e's usage dialog is no longer opened for it. One **without a
   cost is never asked: it always rides**, as now (a spider is not asked whether to inject its poison). Automatic
   consumption where it is configured stays automatic.
3. **A spell taken as an added activity counts as cast**, at step 2: its slot, its activation (Bonus Action) and its
   concentration. It is **a cast for rules and reactions too** (Tim, 2026-12-13, after the rules were checked: the 2024
   smites are spells, and the Sage Advice Compendium has "Counterspell works against any spell, regardless of a spell's
   casting time" and one spell slot per turn): the `casts` event, the one-slot-per-turn rule and the reactions to a
   spell being cast (Counterspell). Countered: it is not added, its slot isn't expended, its Bonus Action is spent,
   and the weapon's hit stands.
4. **Several saves per use** (step 4): through the note-save path.

5. **Replace, as dnd5e does**: a replacing added activity's damage takes the place of the base activity's base damage part
   only (its other parts and bonus damage stay), and the ammunition's own `system.damage.replace` says so for an
   ammunition's activity. For an added activity that is not ammunition, the rule's action says it (`mode: "replace"`).
6. **The old single names stay for good** (`workflow.otherActivity`, `otherDamageRolls`, `otherEffectTargets`...): they
   mean the item's own other activity (the roll list: every added activity's rolls), beside the new `workflow.addedActivities`. Nothing is
   deprecated.
7. **A use condition gates the whole added activity for that target**: a target the added activity's use condition excludes gets nothing
   from it, its effects included (today it still got the effects unless an effect condition was set too).

## Verified (2026-12-12)

- **Another item's activity as an added activity, with its own condition, save and effect** (probe): an undead target took its
  2d6, rolled its save and got its effect; a humanoid excluded by its use condition took none of its damage and rolled
  no save (but see decision 7).
- **A critical doubles an added activity's dice** (probe: 2d6 to 4d6). **Concentration does not start** by itself (probe): step 2
  calls `actor.beginConcentrating`.
- **The workflow's activity is not one object through a use** (probe: `_otherActivity` set on it at the start was gone
  by the attack roll; it is prepared again after updates). Added activities live on the workflow and the card, never on the
  activity.
- **The base damage part**: dnd5e marks it on the roll's config (`roll.base = true`, `AttackActivity#_processDamagePart`),
  not on the finished roll's options; midi sees the config before rolling and can tag that roll, so "replace the base
  part only" is possible.
- **A rule's save reaches a player-owned creature's owner**: `rollBy` (`M:lib/entries/activityActions.ts:210`) asks
  through the request core (its deadline, the GM able to roll) and notes the result in the card's saves section.
- **The added activity's item's rules**: a `who: self` rule is already collected for every use of its owner (how a smite's rule
  fires on a weapon's use), so nothing changes in collection; a new tag (`tags.use.added`, their items' identifiers)
  lets such a rule ask whether its item rides this use.

## An added activity's own rules (2026-12-17)

The rules stored on an added activity itself (the own other activity, the ammunition's, one a bonus added) are
gathered with each step of the use it rides, from when it is added (`lib/entries/engine.ts` `collectByWho`). Nothing
else decides when they run: a smite taken on the damage roll is attached before the use raises its damage-roll step,
so that step gathers its rules once. Damage such a rule adds is part of the added activity's damage
(`Workflow#contributeToAdded`): rolled at once and added to its rolls when its damage is already rolled, else kept and
rolled with it (`rolls/damage.ts`); critical and type as that activity's damage. A rule that changes the use (change,
modifier, abort) changes the use it rides. Tests 221.16, 221.17; Content 218.75 (Divine Smite: one activity, its own
rule gives the Fiend or Undead die on both routes).

