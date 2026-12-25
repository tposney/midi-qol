# Tags

[midi-qol API](README.md) / Tags

Named facts about a use or target that conditions read (`tags.<name>`).

| Id | Description | Defined in |
|---|---|---|
| `relation.alliesAdjacent` | The source's allies within 5 ft of the target (the source excepted) | module/lib/tags.ts:371 |
| `relation.canSee` | The source sees the target | module/lib/tags.ts:365 |
| `relation.canSense` | The source senses the target | module/lib/tags.ts:367 |
| `relation.distance` | Distance to the target | module/lib/tags.ts:363 |
| `relation.sizeDifference` | Target's size rank minus the source's | module/lib/tags.ts:379 |
| `relation.targetCanSee` | The target sees the source | module/lib/tags.ts:369 |
| `result.critical` | Critical | module/lib/tags.ts:389 |
| `result.damaged` | Took damage | module/lib/tags.ts:392 |
| `result.droppedToZero` | Dropped to 0 hit points | module/lib/tags.ts:393 |
| `result.fumble` | Fumble | module/lib/tags.ts:390 |
| `result.hit` | Hit | module/lib/tags.ts:388 |
| `result.saved` | Saved | module/lib/tags.ts:391 |
| `target.armor` | Armour worn | module/lib/tags.ts:267 |
| `target.bloodied` | Bloodied | module/lib/tags.ts:259 |
| `target.charge` | Feet the source moved straight toward it just before | module/lib/tags.ts:253 |
| `target.concentrating` | Concentrating | module/lib/tags.ts:275 |
| `target.cover` | Cover from the use (none, half, threeQuarters, total) | module/lib/tags.ts:353 |
| `target.flying` | Flying (the fly status, or a hover/fly speed while not prone) | module/lib/tags.ts:355 |
| `target.fromSource` | *no description* | module/lib/tags.ts:257 |
| `target.hpPercent` | Hit points (percent) | module/lib/tags.ts:263 |
| `target.shield` | Shield | module/lib/tags.ts:274 |
| `target.size` | Size | module/lib/tags.ts:246 |
| `target.sizeRank` | Size rank (tiny 0 to gargantuan 5) | module/lib/tags.ts:247 |
| `target.statuses` | Statuses (conditions) | module/lib/tags.ts:255 |
| `target.type` | Creature type | module/lib/tags.ts:240 |
| `use.activation` | Activation (action, bonus, reaction...) | module/lib/tags.ts:317 |
| `use.added` | Items whose activities are added to the use (its other activity's, the ammunition's, a smite taken on the hit), by identifier: tags.use.added.has('searing-smite') | module/lib/tags.ts:351 |
| `use.ammunition` | The ammunition's identifier | module/lib/tags.ts:348 |
| `use.area` | Has an area | module/lib/tags.ts:334 |
| `use.attack` | Attack (mwak, rwak, msak, rsak) | module/lib/tags.ts:281 |
| `use.cantrip` | Cantrip | module/lib/tags.ts:297 |
| `use.casts` | The casting of a spell (not a leap, a tick, an area's turn or a slotless activity) | module/lib/tags.ts:339 |
| `use.cause` | How it came about: direct, reaction, triggered (Then, an entry's use), chain (a leap), overTime, area (a creature in it) | module/lib/tags.ts:336 |
| `use.class` | Spellcasting class | module/lib/tags.ts:305 |
| `use.costlyMaterial` | A spell with a material component that has a cost or is consumed | module/lib/tags.ts:343 |
| `use.damageTypes` | Damage types | module/lib/tags.ts:289 |
| `use.flanking` | The attack is flanking (the flanking rule) | module/lib/tags.ts:347 |
| `use.hasDamage` | Has damage (the activity's own damage, rolled or not) | module/lib/tags.ts:290 |
| `use.hasSave` | Has a save (its own, or its other activity's) | module/lib/tags.ts:291 |
| `use.healedOthers` | Creatures other than the source the use restored hit points to | module/lib/tags.ts:330 |
| `use.kind` | Kind of use | module/lib/tags.ts:277 |
| `use.magicAction` | The Magic action: a magic item's power used as an action (not an attack, not a spell) | module/lib/tags.ts:311 |
| `use.magical` | Magical | module/lib/tags.ts:298 |
| `use.mastery` | Weapon mastery | module/lib/tags.ts:288 |
| `use.projectile` | An ordinary projectile: an Ammunition weapon's attack, or a Thrown weapon thrown (not natural, improvised or siege); the item's flags.midi-qol.projectile decides when set (Wind Wall) | module/lib/tags.ts:335 |
| `use.properties` | Item properties | module/lib/tags.ts:286 |
| `use.quiet` | A use automation launched, the source's other automation kept out of it: "" (not quiet), others (the used item's own still runs), all (its onUse macros too) | module/lib/tags.ts:338 |
| `use.reaction` | The reaction trigger it answers (isOpportunity, isCast, isHit...) | module/lib/tags.ts:341 |
| `use.rollsDamage` | Its damage will be rolled (an attack that hit, a save, or no attack) | module/lib/tags.ts:292 |
| `use.school` | Spell school | module/lib/tags.ts:294 |
| `use.spellLevel` | Spell level as cast | module/lib/tags.ts:295 |
| `use.spellSlot` | Spell slot level spent (0: none) | module/lib/tags.ts:322 |
| `use.statuses` | Statuses the use's effects apply (with their riders) | module/lib/tags.ts:321 |
| `use.targetsScale` | A spell whose number of targets rises with the level cast | module/lib/tags.ts:342 |
