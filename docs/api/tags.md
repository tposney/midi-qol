# Tags

[midi-qol API](README.md) / Tags

Named facts about a use or target that conditions read (`tags.<name>`).

| Id | Description | Defined in |
|---|---|---|
| `relation.alliesAdjacent` | The actor's allies within 5 ft of the target (the actor excepted) | module/lib/tags.ts:333 |
| `relation.canSee` | The actor sees the target | module/lib/tags.ts:329 |
| `relation.distance` | Distance to the target | module/lib/tags.ts:327 |
| `relation.sizeDifference` | Target's size rank minus the actor's | module/lib/tags.ts:341 |
| `relation.targetCanSee` | The target sees the actor | module/lib/tags.ts:331 |
| `result.critical` | Critical | module/lib/tags.ts:351 |
| `result.damaged` | Took damage | module/lib/tags.ts:354 |
| `result.droppedToZero` | Dropped to 0 hit points | module/lib/tags.ts:355 |
| `result.fumble` | Fumble | module/lib/tags.ts:352 |
| `result.hit` | Hit | module/lib/tags.ts:350 |
| `result.saved` | Saved | module/lib/tags.ts:353 |
| `target.armor` | Armour worn | module/lib/tags.ts:225 |
| `target.bloodied` | Bloodied | module/lib/tags.ts:217 |
| `target.charge` | Feet the user moved straight toward it just before | module/lib/tags.ts:212 |
| `target.concentrating` | Concentrating | module/lib/tags.ts:232 |
| `target.conditions` | Conditions | module/lib/tags.ts:214 |
| `target.cover` | Cover from the use (none, half, threeQuarters, total) | module/lib/tags.ts:316 |
| `target.flying` | Flying (the fly status, or a hover/fly speed while not prone) | module/lib/tags.ts:318 |
| `target.fromUser` | Identifiers of the user's items whose effects are on it | module/lib/tags.ts:216 |
| `target.hpPercent` | Hit points (percent) | module/lib/tags.ts:221 |
| `target.shield` | Shield | module/lib/tags.ts:231 |
| `target.size` | Size | module/lib/tags.ts:205 |
| `target.sizeRank` | Size rank (tiny 0 to gargantuan 5) | module/lib/tags.ts:206 |
| `target.type` | Creature type | module/lib/tags.ts:199 |
| `use.activation` | Activation (action, bonus, reaction...) | module/lib/tags.ts:271 |
| `use.added` | Items whose activities are added to the use (its other activity's, the ammunition's, a smite taken on the hit), by identifier: tags.use.added.has('searing-smite') | module/lib/tags.ts:314 |
| `use.ammunition` | The ammunition's identifier | module/lib/tags.ts:309 |
| `use.area` | Has an area | module/lib/tags.ts:296 |
| `use.attack` | Attack (mwak, rwak, msak, rsak) | module/lib/tags.ts:238 |
| `use.cantrip` | Cantrip | module/lib/tags.ts:251 |
| `use.casts` | The casting of a spell (not a leap, a tick, an area's turn or a slotless activity) | module/lib/tags.ts:300 |
| `use.cause` | How it came about: direct, reaction, triggered (Then, an entry's use), chain (a leap), overTime, area (a creature in it) | module/lib/tags.ts:297 |
| `use.class` | Spellcasting class | module/lib/tags.ts:259 |
| `use.costlyMaterial` | A spell with a material component that has a cost or is consumed | module/lib/tags.ts:304 |
| `use.damageTypes` | Damage types | module/lib/tags.ts:246 |
| `use.flanking` | The attack is flanking (the flanking rule) | module/lib/tags.ts:308 |
| `use.healedOthers` | Creatures other than the user the use restored hit points to | module/lib/tags.ts:292 |
| `use.kind` | Kind of use | module/lib/tags.ts:234 |
| `use.magicAction` | The Magic action: a magic item's power used as an action (not an attack, not a spell) | module/lib/tags.ts:265 |
| `use.magical` | Magical | module/lib/tags.ts:252 |
| `use.mastery` | Weapon mastery | module/lib/tags.ts:245 |
| `use.properties` | Item properties | module/lib/tags.ts:243 |
| `use.quiet` | A use automation launched, the user's other automation kept out of it: "" (not quiet), others (the used item's own still runs), all (its onUse macros too) | module/lib/tags.ts:299 |
| `use.reaction` | The reaction trigger it answers (isOpportunity, isCast, isHit...) | module/lib/tags.ts:302 |
| `use.school` | Spell school | module/lib/tags.ts:248 |
| `use.spellLevel` | Spell level as cast | module/lib/tags.ts:249 |
| `use.spellSlot` | Spell slot level spent (0: none) | module/lib/tags.ts:284 |
| `use.statuses` | Statuses the use's effects apply | module/lib/tags.ts:275 |
| `use.targetsScale` | A spell whose number of targets rises with the level cast | module/lib/tags.ts:303 |
