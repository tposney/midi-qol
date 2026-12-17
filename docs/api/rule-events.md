# Rule events

[midi-qol API](README.md) / Rule events

What a rule's `on` may name, besides `point:<id>` and `fact:<id>`.

| Id | Description | Defined in |
|---|---|---|
| `action` | An action a creature can take (the bearer, or one near it): listed at the bearer's turn start | module/lib/entries/activityActions.ts:482 |
| `area.cover` | A use's line to a target crosses the area the activity placed: the target's cover from that use | module/lib/entries/areaEvents.ts:391 |
| `area.ended` | The area the activity placed ends | module/lib/entries/areaEvents.ts:390 |
| `attacked` | The bearer is attacked: the roll is made, the result not yet known | module/lib/entries/useEvents.ts:823 |
| `attacks` | The bearer makes an attack | module/lib/entries/bearerEvents.ts:101 |
| `bloodied` | The bearer drops to half its hit points or fewer | module/lib/entries/bearerEvents.ts:98 |
| `casts` | The bearer casts a spell | module/lib/entries/bearerEvents.ts:102 |
| `cover` | The cover question for a use: a target's cover from it, or cover the use ignores | module/lib/entries/serviceEvents.ts:80 |
| `damaged` | The bearer took damage (applied: a use's, a damage card's, another module's) | module/lib/entries/useEvents.ts:831 |
| `damaging` | The bearer is about to take a use's damage (event.damage: worked out, not applied) | module/lib/entries/useEvents.ts:829 |
| `dealsDamage` | The bearer's use deals damage | module/lib/entries/bearerEvents.ts:103 |
| `dies` | The bearer dies (the dead status) | module/lib/entries/bearerEvents.ts:99 |
| `droppedToZero` | The bearer drops to 0 hit points | module/lib/entries/bearerEvents.ts:97 |
| `ended` | The effect holding the entry ends (deleted or disabled) | module/lib/entries/bearerEvents.ts:110 |
| `entersDistance` | The creature's own move comes within the rule's distance | module/lib/entries/movementEvents.ts:280 |
| `entersReach` | A creature enters the bearer's reach (its own movement, in combat) | module/lib/entries/movementEvents.ts:277 |
| `entersSpace` | The creature's own move entered another creature's space (once each per move) | module/lib/entries/movementEvents.ts:282 |
| `gainsCondition` | The bearer gains a condition or status (event.status) | module/lib/entries/bearerEvents.ts:100 |
| `healing` | The bearer is about to be healed by a use | module/lib/entries/useEvents.ts:830 |
| `hit` | The bearer is hit by an attack | module/lib/entries/useEvents.ts:824 |
| `leavesDistance` | The creature's own move would take it beyond the rule's distance (abort: it stops there) | module/lib/entries/movementEvents.ts:279 |
| `leavesReach` | A creature leaves the bearer's reach (its own movement, in combat) | module/lib/entries/movementEvents.ts:278 |
| `missed` | The bearer is missed by an attack | module/lib/entries/useEvents.ts:825 |
| `moved` | The creature has moved (event.forced for forced movement) | module/lib/entries/movementEvents.ts:281 |
| `originTurnEnd` | The turn of the creature whose use applied the effect ends | module/lib/entries/engine.ts:1627 |
| `originTurnStart` | The turn of the creature whose use applied the effect starts | module/lib/entries/engine.ts:1626 |
| `overtime.actionRoll` | The bearer rolls an action save from its card | module/lib/entries/overtime.ts:429 |
| `perception` | The perception question for a use: whether a creature gains from being Invisible | module/lib/entries/serviceEvents.ts:81 |
| `reactionOffers` | The bearer's reaction prompt is made: what it offers (event.reaction: the trigger) | module/lib/entries/reactionOffers.ts:104 |
| `roll.postResult` | After the bearer's roll's result (bonuses) | module/lib/entries/useEvents.ts:835 |
| `roll.preResult` | The bearer's roll is made, before its result (bonuses) | module/lib/entries/useEvents.ts:834 |
| `roll.preRoll` | Before the bearer's roll (modifiers and bonuses) | module/lib/entries/useEvents.ts:833 |
| `roundStart` | A round starts (for each creature in the combat) | module/lib/entries/engine.ts:1625 |
| `saveFailed` | The bearer failed its save against a use | module/lib/entries/useEvents.ts:827 |
| `saveRequested` | The bearer is about to be asked to save against a use | module/lib/entries/useEvents.ts:826 |
| `saveSucceeded` | The bearer made its save against a use | module/lib/entries/useEvents.ts:828 |
| `spaceEntered` | Another creature's own move entered the creature's space (once per move) | module/lib/entries/movementEvents.ts:283 |
| `spendingReaction` | The bearer is about to spend its reaction, however (abort: it isn't spent) | module/lib/entries/bearerEvents.ts:104 |
| `started` | The effect holding the entry starts (applied, or switched back on) | module/lib/entries/bearerEvents.ts:112 |
| `targeted` | The bearer is targeted by a use | module/lib/entries/useEvents.ts:822 |
| `turnEnd` | The bearer's turn ends | module/lib/entries/engine.ts:1624 |
| `turnStart` | The bearer's turn starts | module/lib/entries/engine.ts:1623 |
| `use.attack` | Before the use's attack roll | module/lib/entries/useEvents.ts:808 |
| `use.completed` | The use's card is complete (when Trigger Activity runs; a use: activity action queued earlier runs then) | module/lib/entries/useEvents.ts:816 |
| `use.configure` | A use starts, before its checks, targets and costs | module/lib/entries/useEvents.ts:806 |
| `use.damageRoll` | The use's damage is rolled (damage added here joins it) | module/lib/entries/useEvents.ts:811 |
| `use.damageRolled` | The use's damage was rolled | module/lib/entries/useEvents.ts:812 |
| `use.effects` | Before the use's effects are applied | module/lib/entries/useEvents.ts:814 |
| `use.end` | The use finished | module/lib/entries/useEvents.ts:815 |
| `use.hit` | The use's attack hit a target | module/lib/entries/useEvents.ts:809 |
| `use.missed` | The use's attack missed every target | module/lib/entries/useEvents.ts:810 |
| `use.saves` | Before the use's targets are asked to save | module/lib/entries/useEvents.ts:813 |
| `use.target.each` | Each of the use's targets, once the use is done | module/lib/entries/useEvents.ts:821 |
| `use.target.hit` | Each target the use's attack hit (the use's own entries; the target as target) | module/lib/entries/useEvents.ts:817 |
| `use.target.missed` | Each target the use's attack missed | module/lib/entries/useEvents.ts:818 |
| `use.target.saveFailed` | Each target that failed its save against the use | module/lib/entries/useEvents.ts:819 |
| `use.target.saveSucceeded` | Each target that made its save against the use | module/lib/entries/useEvents.ts:820 |
| `use.targeted` | The use's targets are chosen | module/lib/entries/useEvents.ts:807 |
