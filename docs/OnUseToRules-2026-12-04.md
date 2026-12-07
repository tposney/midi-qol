# From on-use macros to rules (midi-qol 14.20)

For module and macro authors. Part of the module writer documentation: what rules can do is
the wiki's [Rules](https://github.com/tposney/midi-qol/wiki/midi-next-Rules) page, the general guide for module code `FactsAndPoints-2026-12-03.md`; dates of removal are in `Deprecations-2026-12-03.md`. Written 2026-12-04 against
midi-next (dnd5e 6.1). Source: `lib/onUseTable.ts`, `lib/entries/onUseRules.ts`, `lib/entries/onUseConvert.ts`,
`lib/entries/givenEntries.ts`, `lib/entries/macroAction.ts`.

## What changes

| | 14.20.0 and 14.21.x | 14.22.0 |
|---|---|---|
| `flags.midi-qol.onUseMacroName` stored on an item or actor | still read; its lines run as before; warns once | no longer read |
| An effect change to `flags.midi-qol.onUseMacroName` | still read; warns once; no longer offered in DAE's key list | no longer read |
| `workflow.onUseMacros` | a read-only view (`items`, `getMacros`); warns | gone |
| `actor.flags["midi-qol"].onUseMacroParts` | a read-only view; warns | gone |
| `item.flags["midi-qol"].onUseMacroParts`, `workflow.ammunitionOnUseMacros`, the on-use macro windows on item and actor sheets, the setting *Add actor on use macro to sheet* | gone in 14.20.0 | |

Until 14.22.0 nothing a macro is told changes: the same `macroPass`, tag and arguments, at the same moment in the use.
What replaces the table is a **rule**: data on the item or effect, which midi runs itself.

## A rule

Rules are an array in `flags.midi-qol.entries` (on an activity: its `midiEntries` field). One that runs a macro:

```js
{
  id: "my-module.ward",                 // unique on its document
  on: "point:target.isHit",             // when: a point or a fact (FactsAndPoints)
  who: { is: "self" },                  // whose events (see below)
  do: [{ type: "macro", name: "ItemMacro", tag: "TargetOnUse", pass: "isHit" }]
}
```

The macro action's fields:

| Field | Meaning |
|---|---|
| `name` | `"ItemMacro"`, `"ActivityMacro"`, a world macro's name or uuid, or `function.<path>`. Left out: the item's own |
| `tag`, `pass` | What the macro is told it was called for (`args[0].tag`, `args[0].macroPass`). With a tag, the macro gets the arguments an on-use macro always got; with none, `tag` is `"Entry"` and `macroPass` is `entry.<event>` |
| `ownMacro: true` | The used activity's macro if it has one, else the item's (a table line with a blank name) |

A macro is one action among many. A rule can roll a save, deal damage, apply an effect or change the roll without any
macro: see the action list in the entry editor, or `MidiQOL.entries.actions()`.

## Most macros don't need to stay macros

Converting the table keeps your macros running. Many on-use macros only check a condition and then deal damage,
apply an effect, ask for a save or change a roll, and a rule says that directly. Then there is no code to maintain, and the editor shows it as a
sentence. The full guide, with where rules
can live (actors, activities, items, effects, world objects, overlays) and many more examples, is
the wiki's [Rules](https://github.com/tposney/midi-qol/wiki/midi-next-Rules) page. Typical macros and the rules that replace them:

| The macro did | The rule |
|---|---|
| at `postDamageRoll`, added 3d6 when the target is a dragon | `{ "id": "slayer", "on": "use.target.hit", "if": "isA(target, 'dragon')", "do": [{ "type": "damage", "formula": "3d6", "to": "target" }] }` |
| at `postActiveEffects`, applied Prone to targets that failed the save | `{ "id": "prone", "on": "use.target.saveFailed", "do": [{ "type": "effect", "mode": "apply", "what": "prone", "to": "target" }] }` |
| at `isHit` on the target's effect, added the caster's 1d6 (Hex) | on the effect: `{ "id": "hex", "on": "hit", "if": "source.actor?.uuid === origin.actor?.uuid", "do": [{ "type": "damage", "formula": "1d6", "damageType": "necrotic", "to": "target" }] }` |
| once a turn, extra damage on a hit (a flag tracked by hand) | add `"limit": { "per": "turn" }` to the rule |
| at `preambleComplete`, swapped radiant for necrotic for an evil caster | `{ "id": "evil", "on": "use.configure", "if": "/evil/i.test(details.alignment ?? '')", "do": [{ "type": "change", "retype": { "from": ["radiant"], "to": "necrotic" } }] }` |
| an OverTime change: a save at turn end, ending the effect | on the effect: `{ "id": "escape", "on": "turnEnd", "do": [{ "type": "save", "ability": ["con"], "dc": "15", "then": [{ "type": "end" }] }] }` |
| a reaction macro reducing damage taken by 5 | `{ "id": "ward", "on": "damaging", "offer": "reaction", "do": [{ "type": "damageChange", "stage": "flatReduction", "amount": "-5" }] }` |
| `isDamaged` on an actor's feature, healing at turn start unless fire hit it | on the effect: `{ "id": "regen", "on": "turnStart", "if": "!((takenSinceTurn.fire ?? 0) > 0)", "do": [{ "type": "heal", "formula": "10", "to": "self" }] }` |
| asked the player for a damage type with a dialog | `"choose": { "kind": "damageType", "options": ["fire", "cold"] }`, then `"@choices.<id>"` in the actions |

What still needs a macro: logic no action expresses (drawing a custom dialog, changing another module's data). Keep
those as `macro` actions. The rest of the rule (when, whose, whether, limits) is still data.

## Each old form and its rule

### 1. A table on an item: `[preAttackRoll]ItemMacro`

A rule on the same item, about uses of that item (no `who`, or `{ is: "this" }`):

```js
{ id: "onUse.0", on: "point:use.preAttackRoll", do: [{ type: "macro", name: "ItemMacro", tag: "OnUse", pass: "preAttackRoll" }] }
```

- By hand: the item's Midi QOL settings, *Rules*, the **Convert to rules** button. The lines that can be said as
  rules leave the table; the rest stay and are named.
- In code: `MidiQOL.entries.fromOnUse(text)` (below), then store `rules` in the item's `flags.midi-qol.entries`.
- An item created in code (a temporary item for a spell's follow-up): put `entries` in its flags where it had
  `onUseMacroName`.

Use passes (`point:use.<pass>`): preTargeting, preItemRoll, templatePlaced, preAttackRoll, preAttackRollConfig,
preCheckHits, postAttackRoll, preDamageRoll, preDamageRollConfig, postDamageRoll, preSave, postSave,
preDamageApplication, preActiveEffects, postActiveEffects, preTeleport, postTeleport. `[all]` becomes one rule on all
of them.

### 2. An effect change: key `flags.midi-qol.onUseMacroName`, value `ItemMacro, isHit`

An effect change that gives its creature a rule:

- **Key** `flags.midi-qol.entries`, **mode** Add, **value** the rule, or a list of rules, as JSON (an object is
  accepted too).

```js
{ key: "flags.midi-qol.entries", type: "add",
  value: [{ id: "my-module.ward", on: "point:target.isHit", who: { is: "self" }, do: [{ type: "macro", name: "ItemMacro", tag: "TargetOnUse", pass: "isHit" }] }] }
```

- An effect on a creature, or an item's passive effect: the rule is the creature's while the effect applies. An
  enchantment: the rule is the enchanted item's.
- Nothing is stored on the actor; `actor.flags["midi-qol"].entries` is the prepared list.
- `"ItemMacro"` and `"ActivityMacro"` in a given rule are the effect's own item's macro and the macro of the activity
  that applied it, whatever item is in use. No uuid is needed.
- In DAE's change dialog the value has a JSON editor, and the button beside it opens midi's rule form on the change.
- Give each rule an id of your own (`my-module.<name>`): two effects' rules meet on one creature.

Target passes (`point:target.<pass>`, the creature being the target): isTargeted, preAttack (was `isPreAttacked`),
isAttacked, isHit, isMissed, isAboutToSave, preTargetSave, isSave, isSaveSuccess, isSaveFailure,
preTargetDamageApplication, isDamaged, isHealed, postTargetEffectApplication. A use pass in a creature's rule
(`who: { is: "self" }`, `on: "point:use.preAttackRoll"`) is about anything the creature uses.

### 3. `MidiQOL.entries.fromOnUse(text, { home, id })`

Returns `{ rules, problems, change }`:

```js
MidiQOL.entries.fromOnUse("[preAttackRoll]ItemMacro,[postActiveEffects]My Macro");
// rules: two rules about uses of the item they are stored on
MidiQOL.entries.fromOnUse("ItemMacro, isHit", { id: "my-module.ward" });
// rules: the creature's rule at point:target.isHit; change: the effect change that gives it
```

- `text`: a table (`"[pass]macro,[pass]macro"`) or an effect change's value (`"macro, pass"`).
- `home`: `"item"` (a table's default) or `"actor"` (a change value's default). An enchantment's change: `"item"`.
- `id`: the rules' ids (`<id>`, `<id>.1`, ...).
- `problems`: the lines that have no rule, each with the reason.
- `change`: `{ key: "flags.midi-qol.entries", type: "add", value: rules }`, ready to put in an effect's changes.

It converts text; it changes no document.

## What is not the same

- **What the macro returns.** `false` cancels the point, as an on-use macro's `false` did, and so does
  `{ haltEffectsApplication: true }`. Nothing else it returns reaches midi from a rule at a point. A macro that
  returned rolls or values at a pass has to do its work on the workflow instead, or stay a table line until it is
  rewritten.
- **Damage bonus lines** (`[damageBonus]`) have no rule: `problems` names them. `flags.dnd5e.DamageBonusMacro` is
  unchanged, and the rollBonuses service (`MidiQOL.services`) is the way to add damage without a macro.
- **Order.** A rule at a point runs after the use's remaining table lines at that pass, before the pass's hooks.
- **A target's pass in an item's table** never ran and has no rule: put it on an effect (form 2).
- **Lines are not listed as rules.** Until converted, a table's lines run but `MidiQOL.entries.listening(actor)` does
  not show them.

## If you used the table for something else

- **Your own pass names** (a line such as `[tpr.isHit]ItemMacro`, read back from `onUseMacroParts` or
  `workflow.onUseMacros.getMacros("myPass")`): midi never ran these; it only listed them. The lists are read-only
  views until 14.22.0. Keep such data under your own flag (an effect change to `flags.<your-module>.<key>`), or, if
  midi can run it, as a rule.
- **Reading an item's stored text** (`item.getFlag("midi-qol", "onUseMacroName")?.includes(...)`): the stored flag is
  still there to read for as long as you write it, but midi stops acting on it in 14.22.0. Mark your items with a flag
  of your own.
- **Writing `workflow.onUseMacros`** to add a line during a use: no longer possible. Run the macro yourself at the
  point (`MidiQOL.interception.register("use.<pass>", ...)`), or give the item a rule.

## Tested

tests module: batch 4 (table lines on items, `function.` macros, blank names, effect changes), 210.5 and 210.6
(*Convert to rules*), 210.8 (a creature's lines, stored and from an effect; the deprecated views), 210.10 and 210.11
(rules given by an effect's change: a creature's effect, a passive effect, an enchantment), 210.12 (`fromOnUse`; a
given rule's `ItemMacro`), 211.1 (Midi Item Showcase Community's third-party reactions, read from the deprecated view).
Not tested: `fromOnUse` with `home: "item"` on an enchantment's change, and `ActivityMacro` in a given rule.
