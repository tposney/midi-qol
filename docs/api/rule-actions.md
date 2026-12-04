# Rule actions

[midi-qol API](README.md) / Rule actions

What a rule's `do` may contain (`type`). The description is the handler's doc comment; an action's fields are in lib/entries/actionModels.ts.

| Id | Description | Defined in |
|---|---|---|
| `abort` | `{ abort: reason }`: the use stops (at use.configure, before anything is spent) | module/lib/entries/useEvents.ts:639 |
| `actionSave` | An action save (`actionSave=dialog\|roll`): the bearer repeats the save by spending its action. Dialog: asked at its turn start; roll: a prompt card at its turn start, the roll from it answered at actionRoll, the cards cleared at its turn end. The effect's tick then runs without a save (the save is the action's), and a success ends the effect. | module/lib/entries/overtime.ts:438 |
| `ask` | `{ ask: { id, label?, options } }`: the player picks one of the options when the action runs (an entry's own `choose` is asked as the entry is taken: this one after what came before it, a failed save's "then you may"). Kept on the use as choices[<id>] for the actions after it; closed: nothing picked. | module/lib/entries/engine.ts:1527 |
| `bonus` | `{ bonus: BonusEffect, rolls? }` at a use or target event: applied to the use's attack roll as it stands (at `attacked`, a target giving the attacker disadvantage: 2024 Lucky; at `use.missed`, a reroll). A roll event's bonus is a rollBonuses candidate instead (lib/entries/rollBonuses.ts). | module/lib/entries/useEvents.ts:640 |
| `change` | `{ type: "change", activation?, range?, duration?, components?, school?, spellLevel?, retype?: { from?, to }, damageDie? }` | module/lib/entries/useChanges.ts:521 |
| `check` | *no description* | module/lib/entries/overtime.ts:447 |
| `count` | A count: `{ type: "count", counts: "saves" \| "fails", max, mode, replacement, reset }`. Converted OverTime counts down `flags.midi-qol.overtime.savesRemaining` / `failsRemaining`; reaching it applies `replacement` (a status, effect uuid or macro), then ends the effect (`mode: "remove"`) or makes it permanent. `reset`: a consecutive count of the other kind starts again. `only: "reset"` resets without counting. No `max` on a save: the effect ends unless permanent (a converted spec with only a fail count). | module/lib/entries/overtime.ts:450 |
| `cover` | *no description* | module/lib/entries/serviceEvents.ts:80 |
| `damage` | *no description* | module/lib/entries/overtime.ts:449 |
| `damageChange` | `{ type: "damageChange", stage, amount?, multiplier?, damageTypes?, for? }`: a change to the damage a target takes (the event's target, else every target) | module/lib/entries/useEvents.ts:638 |
| `effect` | *no description* | module/lib/entries/useChanges.ts:523 |
| `enchant` | `{ type: "enchant", item: "<identifier or name>" }`: an enchantment of the use's enchant activity (else the entry's item's) put on that item of the owner's. `profile`: which enchantment, by name. `remove: true` takes the activity's enchantment off. | module/lib/entries/useChanges.ts:522 |
| `end` | *no description* | module/lib/entries/engine.ts:1534 |
| `fails` | `{ type: "fails", which: "triggering" \| "use", for? }` | module/lib/entries/castReactions.ts:89 |
| `grantAttacks` | *no description* | module/lib/entries/economyActions.ts:39 |
| `heal` | *no description* | module/lib/entries/useEvents.ts:642 |
| `macro` | *no description* | module/lib/entries/macroAction.ts:96 |
| `modifier` | `{ type: "modifier", mode, rolls?, for? }` at a use or target event: on the rolls of the use it names (default: the entry's actor) | module/lib/entries/useEvents.ts:637 |
| `move` | *no description* | module/lib/entries/movementEvents.ts:204 |
| `moveArea` | *no description* | module/lib/entries/areaMove.ts:79 |
| `opportunityAttack` | `{ opportunityAttack: true }`: the bearer's melee attacks offered against event.creature, as its reaction | module/lib/entries/movementEvents.ts:205 |
| `perception` | *no description* | module/lib/entries/serviceEvents.ts:81 |
| `reactionOffers` | *no description* | module/lib/entries/reactionOffers.ts:117 |
| `restoreSlots` | *no description* | module/lib/entries/slotActions.ts:110 |
| `retarget` | *no description* | module/lib/entries/redirection.ts:251 |
| `roll` | `{ type: "roll", formula, as }`: rolled and shown; `rolls.<as>` for the entry's later actions | module/lib/entries/slotActions.ts:111 |
| `save` | *no description* | module/lib/entries/overtime.ts:446 |
| `state` | `{ type: "state", values: { key: value } }`: the entry's state on its effect (`@entry.counts.<key>` in its formulas and conditions): a number sets, "+n" / "-n" adds (Mirror Image's destroyed duplicates). | module/lib/entries/redirection.ts:252 |
| `table` | `{ type: "table", uuid?, find?, formula?, rows?, id? }`: drawn, and the drawn row's actions run as this entry's | module/lib/entries/useChanges.ts:525 |
| `tally` | `{ type: "tally", name, add: formula, per?: "turn" \| "round" }`: added to the bearer's running total for this turn (or round) | module/lib/entries/engine.ts:1526 |
| `transfer` | `{ type: "transfer", to, amount?, keep?, damageType? }` at `damaging`: some of the damage the target is about to take goes elsewhere. `to`: "origin" (the effect's origin: Warding Bond's caster), "bearer", a token uuid, or "pool" (the entry's activity's or item's uses: Arcane Ward). `amount`: "all" (default), "half" (rounded down: the target keeps the larger half) or a formula, at most the damage. `keep`: the target still takes it all (Warding Bond's "you take the same amount"). `damageType`: the type the other creature takes it as ("none": in full, no resistance); else the target's damage types in proportion, through the other creature's own resistances. | module/lib/entries/redirection.ts:249 |
| `use` | ActivityOverTime: a use of the named activity (the applying item's, or by uuid) | module/lib/entries/overtime.ts:439 |
