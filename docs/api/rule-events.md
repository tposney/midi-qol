# Rule events

[midi-qol API](README.md) / Rule events

What a rule's `on` may name, besides `point:<id>` and `fact:<id>`.

| Id | Description | Defined in |
|---|---|---|
| `action` | An action a creature can take (the bearer, or one near it): listed at the bearer's turn start | module/lib/entries/activityActions.ts:463 |
| `area.cover` | A use's line to a target crosses the area the activity placed: the target's cover from that use | module/lib/entries/areaEvents.ts:379 |
| `area.ended` | The area the activity placed ends | module/lib/entries/areaEvents.ts:378 |
| `attacked` | The bearer is attacked: the roll is made, the result not yet known | module/lib/entries/useEvents.ts:775 |
| `attacks` | The bearer makes an attack | module/lib/entries/bearerEvents.ts:101 |
| `bloodied` | The bearer drops to half its hit points or fewer | module/lib/entries/bearerEvents.ts:98 |
| `casts` | The bearer casts a spell | module/lib/entries/bearerEvents.ts:102 |
| `cover` | The cover question for a use: a target's cover from it, or cover the use ignores | module/lib/entries/serviceEvents.ts:80 |
| `damaged` | The bearer took damage (applied: a use's, a damage card's, another module's) | module/lib/entries/useEvents.ts:783 |
| `damaging` | The bearer is about to take a use's damage (event.damage: worked out, not applied) | module/lib/entries/useEvents.ts:781 |
| `dealsDamage` | The bearer's use deals damage | module/lib/entries/bearerEvents.ts:103 |
| `dies` | The bearer dies (the dead status) | module/lib/entries/bearerEvents.ts:99 |
| `droppedToZero` | The bearer drops to 0 hit points | module/lib/entries/bearerEvents.ts:97 |
| `ended` | The effect holding the entry ends (deleted or disabled) | module/lib/entries/bearerEvents.ts:110 |
| `entersDistance` | The creature's own move comes within the rule's distance | module/lib/entries/movementEvents.ts:275 |
| `entersReach` | A creature enters the bearer's reach (its own movement, in combat) | module/lib/entries/movementEvents.ts:272 |
| `entersSpace` | The creature's own move entered another creature's space (once each per move) | module/lib/entries/movementEvents.ts:277 |
| `gainsCondition` | The bearer gains a condition or status (event.status) | module/lib/entries/bearerEvents.ts:100 |
| `healing` | The bearer is about to be healed by a use | module/lib/entries/useEvents.ts:782 |
| `hit` | The bearer is hit by an attack | module/lib/entries/useEvents.ts:776 |
| `leavesDistance` | The creature's own move would take it beyond the rule's distance (abort: it stops there) | module/lib/entries/movementEvents.ts:274 |
| `leavesReach` | A creature leaves the bearer's reach (its own movement, in combat) | module/lib/entries/movementEvents.ts:273 |
| `missed` | The bearer is missed by an attack | module/lib/entries/useEvents.ts:777 |
| `moved` | The creature has moved (event.forced for forced movement) | module/lib/entries/movementEvents.ts:276 |
| `originTurnEnd` | The turn of the creature whose use applied the effect ends | module/lib/entries/engine.ts:1591 |
| `originTurnStart` | The turn of the creature whose use applied the effect starts | module/lib/entries/engine.ts:1590 |
| `overtime.actionRoll` | The bearer rolls an action save from its card | module/lib/entries/overtime.ts:429 |
| `perception` | The perception question for a use: whether a creature gains from being Invisible | module/lib/entries/serviceEvents.ts:81 |
| `reactionOffers` | The bearer's reaction prompt is made: what it offers (event.reaction: the trigger) | module/lib/entries/reactionOffers.ts:104 |
| `roll.postResult` | After the bearer's roll's result (bonuses) | module/lib/entries/useEvents.ts:787 |
| `roll.preResult` | The bearer's roll is made, before its result (bonuses) | module/lib/entries/useEvents.ts:786 |
| `roll.preRoll` | Before the bearer's roll (modifiers and bonuses) | module/lib/entries/useEvents.ts:785 |
| `roundStart` | A round starts (for each creature in the combat) | module/lib/entries/engine.ts:1589 |
| `saveFailed` | The bearer failed its save against a use | module/lib/entries/useEvents.ts:779 |
| `saveRequested` | The bearer is about to be asked to save against a use | module/lib/entries/useEvents.ts:778 |
| `saveSucceeded` | The bearer made its save against a use | module/lib/entries/useEvents.ts:780 |
| `spaceEntered` | Another creature's own move entered the creature's space (once per move) | module/lib/entries/movementEvents.ts:278 |
| `spendingReaction` | The bearer is about to spend its reaction, however (abort: it isn't spent) | module/lib/entries/bearerEvents.ts:104 |
| `started` | The effect holding the entry starts (applied, or switched back on) | module/lib/entries/bearerEvents.ts:112 |
| `targeted` | The bearer is targeted by a use | module/lib/entries/useEvents.ts:774 |
| `turnEnd` | The bearer's turn ends | module/lib/entries/engine.ts:1588 |
| `turnStart` | The bearer's turn starts | module/lib/entries/engine.ts:1587 |
| `use.attack` | Before the use's attack roll | module/lib/entries/useEvents.ts:760 |
| `use.completed` | The use's card is complete (when Trigger Activity runs; a use: activity action queued earlier runs then) | module/lib/entries/useEvents.ts:768 |
| `use.configure` | A use starts, before its checks, targets and costs | module/lib/entries/useEvents.ts:758 |
| `use.damageRoll` | The use's damage is rolled (damage added here joins it) | module/lib/entries/useEvents.ts:763 |
| `use.damageRolled` | The use's damage was rolled | module/lib/entries/useEvents.ts:764 |
| `use.effects` | Before the use's effects are applied | module/lib/entries/useEvents.ts:766 |
| `use.end` | The use finished | module/lib/entries/useEvents.ts:767 |
| `use.hit` | The use's attack hit a target | module/lib/entries/useEvents.ts:761 |
| `use.missed` | The use's attack missed every target | module/lib/entries/useEvents.ts:762 |
| `use.saves` | Before the use's targets are asked to save | module/lib/entries/useEvents.ts:765 |
| `use.target.each` | Each of the use's targets, once the use is done | module/lib/entries/useEvents.ts:773 |
| `use.target.hit` | Each target the use's attack hit (the use's own entries; the target as target) | module/lib/entries/useEvents.ts:769 |
| `use.target.missed` | Each target the use's attack missed | module/lib/entries/useEvents.ts:770 |
| `use.target.saveFailed` | Each target that failed its save against the use | module/lib/entries/useEvents.ts:771 |
| `use.target.saveSucceeded` | Each target that made its save against the use | module/lib/entries/useEvents.ts:772 |
| `use.targeted` | The use's targets are chosen | module/lib/entries/useEvents.ts:759 |
