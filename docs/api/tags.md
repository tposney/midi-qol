# Tags

[midi-qol API](README.md) / Tags

Named facts about a use or target that conditions read (`tags.<name>`).

| Id | Description | Defined in |
|---|---|---|
| `relation.alliesAdjacent` | The actor's allies within 5 ft of the target (the actor excepted) | module/lib/tags.ts:319 |
| `relation.canSee` | The actor sees the target | module/lib/tags.ts:315 |
| `relation.distance` | Distance to the target | module/lib/tags.ts:313 |
| `relation.sizeDifference` | Target's size rank minus the actor's | module/lib/tags.ts:327 |
| `relation.targetCanSee` | The target sees the actor | module/lib/tags.ts:317 |
| `result.critical` | Critical | module/lib/tags.ts:337 |
| `result.damaged` | Took damage | module/lib/tags.ts:340 |
| `result.droppedToZero` | Dropped to 0 hit points | module/lib/tags.ts:341 |
| `result.fumble` | Fumble | module/lib/tags.ts:338 |
| `result.hit` | Hit | module/lib/tags.ts:336 |
| `result.saved` | Saved | module/lib/tags.ts:339 |
| `target.armor` | Armour worn | module/lib/tags.ts:220 |
| `target.bloodied` | Bloodied | module/lib/tags.ts:212 |
| `target.charge` | Feet the user moved straight toward it just before | module/lib/tags.ts:207 |
| `target.concentrating` | Concentrating | module/lib/tags.ts:227 |
| `target.conditions` | Conditions | module/lib/tags.ts:209 |
| `target.cover` | Cover from the use (none, half, threeQuarters, total) | module/lib/tags.ts:302 |
| `target.flying` | Flying (the fly status, or a hover/fly speed while not prone) | module/lib/tags.ts:304 |
| `target.fromUser` | Identifiers of the user's items whose effects are on it | module/lib/tags.ts:211 |
| `target.hpPercent` | Hit points (percent) | module/lib/tags.ts:216 |
| `target.shield` | Shield | module/lib/tags.ts:226 |
| `target.size` | Size | module/lib/tags.ts:200 |
| `target.sizeRank` | Size rank (tiny 0 to gargantuan 5) | module/lib/tags.ts:201 |
| `target.type` | Creature type | module/lib/tags.ts:194 |
| `use.activation` | Activation (action, bonus, reaction...) | module/lib/tags.ts:259 |
| `use.ammunition` | The ammunition's identifier | module/lib/tags.ts:297 |
| `use.area` | Has an area | module/lib/tags.ts:284 |
| `use.attack` | Attack (mwak, rwak, msak, rsak) | module/lib/tags.ts:233 |
| `use.cantrip` | Cantrip | module/lib/tags.ts:246 |
| `use.casts` | The casting of a spell (not a leap, a tick, an area's turn or a slotless activity) | module/lib/tags.ts:288 |
| `use.cause` | How it came about: direct, reaction, triggered (Then, an entry's use), chain (a leap), overTime, area (a creature in it) | module/lib/tags.ts:285 |
| `use.class` | Spellcasting class | module/lib/tags.ts:254 |
| `use.costlyMaterial` | A spell with a material component that has a cost or is consumed | module/lib/tags.ts:292 |
| `use.damageTypes` | Damage types | module/lib/tags.ts:241 |
| `use.flanking` | The attack is flanking (the flanking rule) | module/lib/tags.ts:296 |
| `use.healedOthers` | Creatures other than the user the use restored hit points to | module/lib/tags.ts:280 |
| `use.kind` | Kind of use | module/lib/tags.ts:229 |
| `use.magical` | Magical | module/lib/tags.ts:247 |
| `use.mastery` | Weapon mastery | module/lib/tags.ts:240 |
| `use.properties` | Item properties | module/lib/tags.ts:238 |
| `use.quiet` | A use automation launched, the user's other automation kept out of it: "" (not quiet), others (the used item's own still runs), all (its onUse macros too) | module/lib/tags.ts:287 |
| `use.reaction` | The reaction trigger it answers (isOpportunity, isCast, isHit...) | module/lib/tags.ts:290 |
| `use.school` | Spell school | module/lib/tags.ts:243 |
| `use.spellLevel` | Spell level as cast | module/lib/tags.ts:244 |
| `use.spellSlot` | Spell slot level spent (0: none) | module/lib/tags.ts:272 |
| `use.statuses` | Statuses the use's effects apply | module/lib/tags.ts:263 |
| `use.targetsScale` | A spell whose number of targets rises with the level cast | module/lib/tags.ts:291 |
