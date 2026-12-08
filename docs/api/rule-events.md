# Rule events

[midi-qol API](README.md) / Rule events

What a rule's `on` may name, besides `point:<id>` and `fact:<id>`.

| Id | Description | Defined in |
|---|---|---|
| `action` | An action a creature can take (the bearer, or one near it): listed at the bearer's turn start | module/lib/entries/activityActions.ts:369 |
| `area.ended` | The area the activity placed ends | module/lib/entries/areaEvents.ts:310 |
| `attacked` | The bearer is attacked: the roll is made, the result not yet known | module/lib/entries/useEvents.ts:693 |
| `attacks` | The bearer makes an attack | module/lib/entries/bearerEvents.ts:87 |
| `bloodied` | The bearer drops to half its hit points or fewer | module/lib/entries/bearerEvents.ts:84 |
| `casts` | The bearer casts a spell | module/lib/entries/bearerEvents.ts:88 |
| `cover` | The cover question for a use: a target's cover from it, or cover the use ignores | module/lib/entries/serviceEvents.ts:80 |
| `damaged` | The bearer took damage (applied: a use's, a damage card's, another module's) | module/lib/entries/useEvents.ts:701 |
| `damaging` | The bearer is about to take a use's damage (event.damage: worked out, not applied) | module/lib/entries/useEvents.ts:699 |
| `dealsDamage` | The bearer's use deals damage | module/lib/entries/bearerEvents.ts:89 |
| `dies` | The bearer dies (the dead status) | module/lib/entries/bearerEvents.ts:85 |
| `droppedToZero` | The bearer drops to 0 hit points | module/lib/entries/bearerEvents.ts:83 |
| `ended` | The effect holding the entry ends (deleted or disabled) | module/lib/entries/bearerEvents.ts:96 |
| `entersDistance` | The creature's own move comes within the rule's distance | module/lib/entries/movementEvents.ts:258 |
| `entersReach` | A creature enters the bearer's reach (its own movement, in combat) | module/lib/entries/movementEvents.ts:255 |
| `entersSpace` | The creature's own move entered another creature's space (once each per move) | module/lib/entries/movementEvents.ts:260 |
| `gainsCondition` | The bearer gains a condition or status (event.status) | module/lib/entries/bearerEvents.ts:86 |
| `healing` | The bearer is about to be healed by a use | module/lib/entries/useEvents.ts:700 |
| `hit` | The bearer is hit by an attack | module/lib/entries/useEvents.ts:694 |
| `leavesDistance` | The creature's own move would take it beyond the rule's distance (abort: it stops there) | module/lib/entries/movementEvents.ts:257 |
| `leavesReach` | A creature leaves the bearer's reach (its own movement, in combat) | module/lib/entries/movementEvents.ts:256 |
| `missed` | The bearer is missed by an attack | module/lib/entries/useEvents.ts:695 |
| `moved` | The creature has moved (event.forced for forced movement) | module/lib/entries/movementEvents.ts:259 |
| `originTurnEnd` | The turn of the creature whose use applied the effect ends | module/lib/entries/engine.ts:1553 |
| `originTurnStart` | The turn of the creature whose use applied the effect starts | module/lib/entries/engine.ts:1552 |
| `overtime.actionRoll` | The bearer rolls an action save from its card | module/lib/entries/overtime.ts:436 |
| `perception` | The perception question for a use: whether a creature gains from being Invisible | module/lib/entries/serviceEvents.ts:81 |
| `reactionOffers` | The bearer's reaction prompt is made: what it offers (event.reaction: the trigger) | module/lib/entries/reactionOffers.ts:117 |
| `roll.postResult` | After the bearer's roll's result (bonuses) | module/lib/entries/useEvents.ts:705 |
| `roll.preResult` | The bearer's roll is made, before its result (bonuses) | module/lib/entries/useEvents.ts:704 |
| `roll.preRoll` | Before the bearer's roll (modifiers and bonuses) | module/lib/entries/useEvents.ts:703 |
| `roundStart` | A round starts (for each creature in the combat) | module/lib/entries/engine.ts:1551 |
| `saveFailed` | The bearer failed its save against a use | module/lib/entries/useEvents.ts:697 |
| `saveRequested` | The bearer is about to be asked to save against a use | module/lib/entries/useEvents.ts:696 |
| `saveSucceeded` | The bearer made its save against a use | module/lib/entries/useEvents.ts:698 |
| `spaceEntered` | Another creature's own move entered the creature's space (once per move) | module/lib/entries/movementEvents.ts:261 |
| `spendingReaction` | The bearer is about to spend its reaction, however (abort: it isn't spent) | module/lib/entries/bearerEvents.ts:90 |
| `started` | The effect holding the entry starts (applied, or switched back on) | module/lib/entries/bearerEvents.ts:98 |
| `targeted` | The bearer is targeted by a use | module/lib/entries/useEvents.ts:692 |
| `turnEnd` | The bearer's turn ends | module/lib/entries/engine.ts:1550 |
| `turnStart` | The bearer's turn starts | module/lib/entries/engine.ts:1549 |
| `use.attack` | Before the use's attack roll | module/lib/entries/useEvents.ts:678 |
| `use.completed` | The use's card is complete (when Trigger Activity runs; a use: activity action queued earlier runs then) | module/lib/entries/useEvents.ts:686 |
| `use.configure` | A use starts, before its checks, targets and costs | module/lib/entries/useEvents.ts:676 |
| `use.damageRoll` | The use's damage is rolled (damage added here joins it) | module/lib/entries/useEvents.ts:681 |
| `use.damageRolled` | The use's damage was rolled | module/lib/entries/useEvents.ts:682 |
| `use.effects` | Before the use's effects are applied | module/lib/entries/useEvents.ts:684 |
| `use.end` | The use finished | module/lib/entries/useEvents.ts:685 |
| `use.hit` | The use's attack hit a target | module/lib/entries/useEvents.ts:679 |
| `use.missed` | The use's attack missed every target | module/lib/entries/useEvents.ts:680 |
| `use.saves` | Before the use's targets are asked to save | module/lib/entries/useEvents.ts:683 |
| `use.target.each` | Each of the use's targets, once the use is done | module/lib/entries/useEvents.ts:691 |
| `use.target.hit` | Each target the use's attack hit (the use's own entries; the target as target) | module/lib/entries/useEvents.ts:687 |
| `use.target.missed` | Each target the use's attack missed | module/lib/entries/useEvents.ts:688 |
| `use.target.saveFailed` | Each target that failed its save against the use | module/lib/entries/useEvents.ts:689 |
| `use.target.saveSucceeded` | Each target that made its save against the use | module/lib/entries/useEvents.ts:690 |
| `use.targeted` | The use's targets are chosen | module/lib/entries/useEvents.ts:677 |
