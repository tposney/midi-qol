# Tags

[midi-qol API](README.md) / Tags

Named facts about a use or target that conditions read (`tags.<name>`).

| Id | Description | Defined in |
|---|---|---|
| `relation.alliesAdjacent` | The source's allies within 5 ft of the target (the source excepted) | module/lib/tags.ts:358 |
| `relation.canSee` | The source sees the target | module/lib/tags.ts:352 |
| `relation.canSense` | The source senses the target | module/lib/tags.ts:354 |
| `relation.distance` | Distance to the target | module/lib/tags.ts:350 |
| `relation.sizeDifference` | Target's size rank minus the source's | module/lib/tags.ts:366 |
| `relation.targetCanSee` | The target sees the source | module/lib/tags.ts:356 |
| `result.critical` | Critical | module/lib/tags.ts:375 |
| `result.damaged` | Took damage | module/lib/tags.ts:378 |
| `result.droppedToZero` | Dropped to 0 hit points | module/lib/tags.ts:379 |
| `result.fumble` | Fumble | module/lib/tags.ts:376 |
| `result.hit` | Hit | module/lib/tags.ts:374 |
| `result.saved` | Saved | module/lib/tags.ts:377 |
| `target.armor` | Armour worn | module/lib/tags.ts:263 |
| `target.bloodied` | Bloodied | module/lib/tags.ts:255 |
| `target.charge` | Feet the source moved straight toward it just before | module/lib/tags.ts:249 |
| `target.concentrating` | Concentrating | module/lib/tags.ts:269 |
| `target.cover` | Cover from the use (none, half, threeQuarters, total) | module/lib/tags.ts:341 |
| `target.flying` | Flying (the fly status, or a hover/fly speed while not prone) | module/lib/tags.ts:343 |
| `target.fromSource` | *no description* | module/lib/tags.ts:253 |
| `target.hpPercent` | Hit points (percent) | module/lib/tags.ts:259 |
| `target.shield` | Shield | module/lib/tags.ts:268 |
| `target.size` | Size | module/lib/tags.ts:243 |
| `target.sizeRank` | Size rank (tiny 0 to gargantuan 5) | module/lib/tags.ts:244 |
| `target.statuses` | Statuses (conditions) | module/lib/tags.ts:251 |
| `target.type` | Creature type | module/lib/tags.ts:239 |
| `use.activation` | Activation (action, bonus, reaction...) | module/lib/tags.ts:305 |
| `use.added` | Items whose activities are added to the use (its other activity's, the ammunition's, a smite taken on the hit), by identifier: tags.use.added.has('searing-smite') | module/lib/tags.ts:339 |
| `use.ammunition` | The ammunition's identifier | module/lib/tags.ts:336 |
| `use.area` | Has an area | module/lib/tags.ts:321 |
| `use.attack` | Attack (mwak, rwak, msak, rsak) | module/lib/tags.ts:275 |
| `use.cantrip` | Cantrip | module/lib/tags.ts:287 |
| `use.casts` | The casting of a spell (not a leap, a tick, an area's turn or a slotless activity) | module/lib/tags.ts:326 |
| `use.cause` | How it came about: direct, reaction, triggered (Then, an entry's use), chain (a leap), overTime, area (a creature in it) | module/lib/tags.ts:323 |
| `use.class` | Spellcasting class | module/lib/tags.ts:294 |
| `use.costlyMaterial` | A spell with a material component that has a cost or is consumed | module/lib/tags.ts:330 |
| `use.damageTypes` | Damage types | module/lib/tags.ts:281 |
| `use.flanking` | The attack is flanking (the flanking rule) | module/lib/tags.ts:334 |
| `use.hasDamage` | Has damage (the activity's own damage, rolled or not) | module/lib/tags.ts:282 |
| `use.hasSave` | Has a save (its own, or its other activity's) | module/lib/tags.ts:283 |
| `use.healedOthers` | Creatures other than the source the use restored hit points to | module/lib/tags.ts:317 |
| `use.identifier` | The item's identifier | module/lib/tags.ts:335 |
| `use.kind` | Kind of use | module/lib/tags.ts:271 |
| `use.magicAction` | The Magic action: a magic item's power used as an action (not an attack, not a spell) | module/lib/tags.ts:300 |
| `use.magical` | Magical | module/lib/tags.ts:288 |
| `use.mastery` | Weapon mastery | module/lib/tags.ts:280 |
| `use.projectile` | An ordinary projectile: an Ammunition weapon's attack, or a Thrown weapon thrown (not natural, improvised or siege); the item's flags.midi-qol.projectile decides when set (Wind Wall) | module/lib/tags.ts:322 |
| `use.properties` | Item properties | module/lib/tags.ts:279 |
| `use.quiet` | A use automation launched, the source's other automation kept out of it: "" (not quiet), others (the used item's own still runs), all (its onUse macros too) | module/lib/tags.ts:325 |
| `use.reaction` | The reaction trigger it answers (isOpportunity, isCast, isHit...) | module/lib/tags.ts:328 |
| `use.rollsDamage` | Its damage will be rolled (an attack that hit, a save, or no attack) | module/lib/tags.ts:284 |
| `use.school` | Spell school | module/lib/tags.ts:285 |
| `use.spellLevel` | Spell level as cast | module/lib/tags.ts:286 |
| `use.spellSlot` | Spell slot level spent (0: none) | module/lib/tags.ts:310 |
| `use.statuses` | Statuses the use's effects apply (with their riders) | module/lib/tags.ts:309 |
| `use.targetsScale` | A spell whose number of targets rises with the level cast | module/lib/tags.ts:329 |
