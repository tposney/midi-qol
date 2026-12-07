# Facts

[midi-qol API](README.md) / Facts

Raised once after something happened; a handler can't change or cancel it. `MidiQOL.facts.register(id, handlerId, handler)`; `MidiQOL.facts.list()` at run time.

| Id | Description | Defined in |
|---|---|---|
| `activity.used` | A creature used an activity (the item, the activity and its type) | module/lib/worldFacts.ts:120 |
| `attack.rolled` | A creature rolled an attack, from a use or dnd5e's own card (the item and activity, the roll's total) | module/lib/worldFacts.ts:119 |
| `concentration.ended` | A creature's concentration ended, however: a failed save, 0 hit points, its duration, another spell, the effect deleted | module/lib/worldFacts.ts:129 |
| `concentration.rolled` | A creature rolled a save to keep concentrating (the DC, the total, whether it kept it) | module/lib/worldFacts.ts:130 |
| `concentration.started` | A creature started concentrating (its concentration effect and what it concentrates on) | module/lib/worldFacts.ts:128 |
| `creature.damaged` | A creature took damage (amount, by type when applied as damage; a direct change of hit points has no types) | module/lib/worldFacts.ts:116 |
| `creature.healed` | A creature regained hit points (amount, by type when applied as healing; temporary hit points are creature.tempHealed) | module/lib/worldFacts.ts:117 |
| `creature.hp.changed` | A creature's hit points or temporary hit points changed, however (hp and temp before and after, delta) | module/lib/worldFacts.ts:115 |
| `creature.tempHealed` | A creature was given temporary hit points (amount: as applied, kept only when more than it had; as gained when set directly) | module/lib/worldFacts.ts:118 |
| `deathSave.rolled` | A creature rolled a death save (the total, successes and failures after it, and the outcome if it decided anything) | module/lib/worldFacts.ts:131 |
| `rule.action.ran` | A rule's action ran: the action as it ran, the rule it belongs to and its result. | module/lib/entries/engine.ts:1261 |
| `spell.cast` | A creature cast a spell: a spell's use it chose, of an activity that spends a slot (not an area's, a tick's or a follow-up's use), with the level it was cast at | module/lib/worldFacts.ts:121 |
| `use.attackRolled` | A use's attack is rolled (the total, critical, fumble): who, what with, its card and its targets, those hit and those that failed a save, as known then. Raised where the hook midi-qol.AttackRollComplete is called. An attack rolled any way at all, with or without a use, is attack.rolled | module/lib/worldFacts.ts:124 |
| `use.completed` | A use finished (not aborted): who, what with, its card and its targets, those hit and those that failed a save, as known then. Raised where the hook midi-qol.RollComplete is called | module/lib/worldFacts.ts:126 |
| `use.damageRolled` | A use's damage is rolled (the total): who, what with, its card and its targets, those hit and those that failed a save, as known then. Raised where the hook midi-qol.DamageRollComplete is called | module/lib/worldFacts.ts:125 |
| `use.ended` | A use is over, however it ended (aborted says which): who, what with, its card and its targets, those hit and those that failed a save, as known then. The last thing raised about a use: once handlers narrowed to it that haven't run are dropped after it | module/lib/worldFacts.ts:127 |
