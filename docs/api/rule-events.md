# Rule events

[midi-qol API](README.md) / Rule events

What a rule's `on` may name, besides `point:<id>` and `fact:<id>`.

| Id | Description | Defined in |
|---|---|---|
| `action` | An action a creature can take (the bearer, or one near it): listed at the bearer's turn start | module/lib/entries/activityActions.ts:331 |
| `attacked` | The bearer is attacked: the roll is made, the result not yet known | module/lib/entries/useEvents.ts:625 |
| `attacks` | The bearer makes an attack | module/lib/entries/bearerEvents.ts:73 |
| `bloodied` | The bearer drops to half its hit points or fewer | module/lib/entries/bearerEvents.ts:70 |
| `casts` | The bearer casts a spell | module/lib/entries/bearerEvents.ts:74 |
| `cover` | The cover question for a use: a target's cover from it, or cover the use ignores | module/lib/entries/serviceEvents.ts:78 |
| `damaged` | The bearer took a use's damage | module/lib/entries/useEvents.ts:633 |
| `damaging` | The bearer is about to take a use's damage (event.damage: worked out, not applied) | module/lib/entries/useEvents.ts:631 |
| `dealsDamage` | The bearer's use deals damage | module/lib/entries/bearerEvents.ts:75 |
| `dies` | The bearer dies (the dead status) | module/lib/entries/bearerEvents.ts:71 |
| `droppedToZero` | The bearer drops to 0 hit points | module/lib/entries/bearerEvents.ts:69 |
| `ended` | The effect holding the entry ends (deleted or disabled) | module/lib/entries/bearerEvents.ts:78 |
| `entersReach` | A creature enters the bearer's reach (its own movement, in combat) | module/lib/entries/movementEvents.ts:199 |
| `entersSpace` | The creature's own move entered another creature's space (once each per move) | module/lib/entries/movementEvents.ts:202 |
| `gainsCondition` | The bearer gains a condition or status (event.status) | module/lib/entries/bearerEvents.ts:72 |
| `healing` | The bearer is about to be healed by a use | module/lib/entries/useEvents.ts:632 |
| `hit` | The bearer is hit by an attack | module/lib/entries/useEvents.ts:626 |
| `leavesReach` | A creature leaves the bearer's reach (its own movement, in combat) | module/lib/entries/movementEvents.ts:200 |
| `missed` | The bearer is missed by an attack | module/lib/entries/useEvents.ts:627 |
| `moved` | The creature has moved (event.forced for forced movement) | module/lib/entries/movementEvents.ts:201 |
| `originTurnEnd` | The turn of the creature whose use applied the effect ends | module/lib/entries/engine.ts:1550 |
| `originTurnStart` | The turn of the creature whose use applied the effect starts | module/lib/entries/engine.ts:1549 |
| `overtime.actionRoll` | The bearer rolls an action save from its card | module/lib/entries/overtime.ts:436 |
| `perception` | The perception question for a use: whether a creature gains from being Invisible | module/lib/entries/serviceEvents.ts:79 |
| `reactionOffers` | The bearer's reaction prompt is made: what it offers (event.reaction: the trigger) | module/lib/entries/reactionOffers.ts:116 |
| `roll.postResult` | After the bearer's roll's result (bonuses) | module/lib/entries/useEvents.ts:636 |
| `roll.preResult` | The bearer's roll is made, before its result (bonuses) | module/lib/entries/useEvents.ts:635 |
| `roll.preRoll` | Before the bearer's roll (modifiers and bonuses) | module/lib/entries/useEvents.ts:634 |
| `roundStart` | A round starts (for each creature in the combat) | module/lib/entries/engine.ts:1548 |
| `saveFailed` | The bearer failed its save against a use | module/lib/entries/useEvents.ts:629 |
| `saveRequested` | The bearer is about to be asked to save against a use | module/lib/entries/useEvents.ts:628 |
| `saveSucceeded` | The bearer made its save against a use | module/lib/entries/useEvents.ts:630 |
| `spaceEntered` | Another creature's own move entered the creature's space (once per move) | module/lib/entries/movementEvents.ts:203 |
| `targeted` | The bearer is targeted by a use | module/lib/entries/useEvents.ts:624 |
| `turnEnd` | The bearer's turn ends | module/lib/entries/engine.ts:1547 |
| `turnStart` | The bearer's turn starts | module/lib/entries/engine.ts:1546 |
| `use.attack` | Before the use's attack roll | module/lib/entries/useEvents.ts:610 |
| `use.completed` | The use's card is complete (when Trigger Activity runs; a use: activity action queued earlier runs then) | module/lib/entries/useEvents.ts:618 |
| `use.configure` | A use starts, before its checks, targets and costs | module/lib/entries/useEvents.ts:608 |
| `use.damageRoll` | The use's damage is rolled (damage added here joins it) | module/lib/entries/useEvents.ts:613 |
| `use.damageRolled` | The use's damage was rolled | module/lib/entries/useEvents.ts:614 |
| `use.effects` | Before the use's effects are applied | module/lib/entries/useEvents.ts:616 |
| `use.end` | The use finished | module/lib/entries/useEvents.ts:617 |
| `use.hit` | The use's attack hit a target | module/lib/entries/useEvents.ts:611 |
| `use.missed` | The use's attack missed every target | module/lib/entries/useEvents.ts:612 |
| `use.saves` | Before the use's targets are asked to save | module/lib/entries/useEvents.ts:615 |
| `use.target.each` | Each of the use's targets, once the use is done | module/lib/entries/useEvents.ts:623 |
| `use.target.hit` | Each target the use's attack hit (the use's own entries; the target as target) | module/lib/entries/useEvents.ts:619 |
| `use.target.missed` | Each target the use's attack missed | module/lib/entries/useEvents.ts:620 |
| `use.target.saveFailed` | Each target that failed its save against the use | module/lib/entries/useEvents.ts:621 |
| `use.target.saveSucceeded` | Each target that made its save against the use | module/lib/entries/useEvents.ts:622 |
| `use.targeted` | The use's targets are chosen | module/lib/entries/useEvents.ts:609 |
