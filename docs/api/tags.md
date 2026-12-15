# Tags

[midi-qol API](README.md) / Tags

Named facts about a use or target that conditions read (`tags.<name>`).

| Id | Description | Defined in |
|---|---|---|
| `relation.alliesAdjacent` | The actor's allies within 5 ft of the target (the actor excepted) | module/lib/tags.ts:335 |
| `relation.canSee` | The actor sees the target | module/lib/tags.ts:331 |
| `relation.distance` | Distance to the target | module/lib/tags.ts:329 |
| `relation.sizeDifference` | Target's size rank minus the actor's | module/lib/tags.ts:343 |
| `relation.targetCanSee` | The target sees the actor | module/lib/tags.ts:333 |
| `result.critical` | Critical | module/lib/tags.ts:353 |
| `result.damaged` | Took damage | module/lib/tags.ts:356 |
| `result.droppedToZero` | Dropped to 0 hit points | module/lib/tags.ts:357 |
| `result.fumble` | Fumble | module/lib/tags.ts:354 |
| `result.hit` | Hit | module/lib/tags.ts:352 |
| `result.saved` | Saved | module/lib/tags.ts:355 |
| `target.armor` | Armour worn | module/lib/tags.ts:226 |
| `target.bloodied` | Bloodied | module/lib/tags.ts:218 |
| `target.charge` | Feet the user moved straight toward it just before | module/lib/tags.ts:213 |
| `target.concentrating` | Concentrating | module/lib/tags.ts:233 |
| `target.conditions` | Conditions | module/lib/tags.ts:215 |
| `target.cover` | Cover from the use (none, half, threeQuarters, total) | module/lib/tags.ts:318 |
| `target.flying` | Flying (the fly status, or a hover/fly speed while not prone) | module/lib/tags.ts:320 |
| `target.fromUser` | Identifiers of the user's items whose effects are on it | module/lib/tags.ts:217 |
| `target.hpPercent` | Hit points (percent) | module/lib/tags.ts:222 |
| `target.shield` | Shield | module/lib/tags.ts:232 |
| `target.size` | Size | module/lib/tags.ts:206 |
| `target.sizeRank` | Size rank (tiny 0 to gargantuan 5) | module/lib/tags.ts:207 |
| `target.type` | Creature type | module/lib/tags.ts:200 |
| `use.activation` | Activation (action, bonus, reaction...) | module/lib/tags.ts:272 |
| `use.added` | Items whose activities are added to the use (its other activity's, the ammunition's, a smite taken on the hit), by identifier: tags.use.added.has('searing-smite') | module/lib/tags.ts:316 |
| `use.ammunition` | The ammunition's identifier | module/lib/tags.ts:311 |
| `use.area` | Has an area | module/lib/tags.ts:297 |
| `use.attack` | Attack (mwak, rwak, msak, rsak) | module/lib/tags.ts:239 |
| `use.cantrip` | Cantrip | module/lib/tags.ts:252 |
| `use.casts` | The casting of a spell (not a leap, a tick, an area's turn or a slotless activity) | module/lib/tags.ts:302 |
| `use.cause` | How it came about: direct, reaction, triggered (Then, an entry's use), chain (a leap), overTime, area (a creature in it) | module/lib/tags.ts:299 |
| `use.class` | Spellcasting class | module/lib/tags.ts:260 |
| `use.costlyMaterial` | A spell with a material component that has a cost or is consumed | module/lib/tags.ts:306 |
| `use.damageTypes` | Damage types | module/lib/tags.ts:247 |
| `use.flanking` | The attack is flanking (the flanking rule) | module/lib/tags.ts:310 |
| `use.healedOthers` | Creatures other than the user the use restored hit points to | module/lib/tags.ts:293 |
| `use.kind` | Kind of use | module/lib/tags.ts:235 |
| `use.magicAction` | The Magic action: a magic item's power used as an action (not an attack, not a spell) | module/lib/tags.ts:266 |
| `use.magical` | Magical | module/lib/tags.ts:253 |
| `use.mastery` | Weapon mastery | module/lib/tags.ts:246 |
| `use.projectile` | An ordinary projectile: an Ammunition weapon's attack, or a Thrown weapon thrown (not natural, improvised or siege); the item's flags.midi-qol.projectile decides when set (Wind Wall) | module/lib/tags.ts:298 |
| `use.properties` | Item properties | module/lib/tags.ts:244 |
| `use.quiet` | A use automation launched, the user's other automation kept out of it: "" (not quiet), others (the used item's own still runs), all (its onUse macros too) | module/lib/tags.ts:301 |
| `use.reaction` | The reaction trigger it answers (isOpportunity, isCast, isHit...) | module/lib/tags.ts:304 |
| `use.school` | Spell school | module/lib/tags.ts:249 |
| `use.spellLevel` | Spell level as cast | module/lib/tags.ts:250 |
| `use.spellSlot` | Spell slot level spent (0: none) | module/lib/tags.ts:285 |
| `use.statuses` | Statuses the use's effects apply | module/lib/tags.ts:276 |
| `use.targetsScale` | A spell whose number of targets rises with the level cast | module/lib/tags.ts:305 |
