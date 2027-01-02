# Rule events

[midi-qol API](README.md) / Rule events

What a rule's `on` may name, besides `point:<id>` and `fact:<id>`.

| Id | Description | Defined in |
|---|---|---|
| `action` | An action a creature can take (the bearer, or one near it): listed at the bearer's turn start | module/lib/entries/activityActions.ts:611 |
| `acts` | The creature takes a generic action (event.action: its id; event.provider: what carried it out, none for the built in way) | module/lib/entries/hideSearchActions.ts:63 |
| `area.cover` | A use's line to a target crosses the area the activity placed: the target's cover from that use | module/lib/entries/areaEvents.ts:476 |
| `area.ended` | The area the activity placed ends | module/lib/entries/areaEvents.ts:475 |
| `area.entered` | A creature enters the area the activity placed (the caster the source, the creature the target) | module/lib/entries/areaEvents.ts:470 |
| `area.left` | A creature leaves the area the activity placed | module/lib/entries/areaEvents.ts:471 |
| `area.moved` | A creature moves into or within the area the activity placed (event.travelled: feet inside) | module/lib/entries/areaEvents.ts:474 |
| `area.turnEnd` | A creature ends its turn in the area the activity placed | module/lib/entries/areaEvents.ts:473 |
| `area.turnStart` | A creature starts its turn in the area the activity placed | module/lib/entries/areaEvents.ts:472 |
| `attacked` | The bearer is attacked: the roll is made, the result not yet known | module/lib/entries/useEvents.ts:929 |
| `attacks` | The bearer makes an attack | module/lib/entries/bearerEvents.ts:166 |
| `bloodied` | The bearer drops to half its hit points or fewer | module/lib/entries/bearerEvents.ts:160 |
| `casts` | The bearer casts a spell | module/lib/entries/bearerEvents.ts:167 |
| `combatEnd` | The combat ends (for each creature in it) | module/lib/entries/engine.ts:1954 |
| `combatStart` | The combat starts (for each creature in it) | module/lib/entries/engine.ts:1953 |
| `cover` | The cover question for a use: a target's cover from it, or cover the use ignores | module/lib/entries/serviceEvents.ts:80 |
| `damaged` | The bearer took damage (applied: a use's, a damage card's, another module's) | module/lib/entries/useEvents.ts:937 |
| `damaging` | The bearer is about to take a use's damage (event.damage: worked out, not applied) | module/lib/entries/useEvents.ts:935 |
| `dealsDamage` | The bearer's use deals damage | module/lib/entries/bearerEvents.ts:168 |
| `dies` | The bearer dies (the dead status) | module/lib/entries/bearerEvents.ts:161 |
| `droppedToZero` | The bearer drops to 0 hit points | module/lib/entries/bearerEvents.ts:159 |
| `ended` | The effect holding the entry ends (deleted or disabled; event.reason: why, event.expired: its time ran out) | module/lib/entries/bearerEvents.ts:185 |
| `entersDistance` | The creature's own move comes within the rule's distance | module/lib/entries/movementEvents.ts:299 |
| `entersSpace` | The creature's own move entered another creature's space (once each per move) | module/lib/entries/movementEvents.ts:301 |
| `gainingCondition` | The bearer is about to be given a condition by a use or a rule (event.status; abort: it isn't given) | module/lib/entries/bearerEvents.ts:163 |
| `gainsCondition` | The bearer gains a condition or status (event.status) | module/lib/entries/bearerEvents.ts:162 |
| `healing` | The bearer is about to be healed by a use | module/lib/entries/useEvents.ts:936 |
| `hit` | The bearer is hit by an attack | module/lib/entries/useEvents.ts:930 |
| `leavesDistance` | The creature's own move would take it beyond the rule's distance (abort: it stops there) | module/lib/entries/movementEvents.ts:298 |
| `losesCondition` | The bearer loses a condition or status (event.status): no effect of its own gives it any more | module/lib/entries/bearerEvents.ts:164 |
| `losingCondition` | A rule is about to end a condition this effect gives its bearer (event.status; abort: it isn't ended) | module/lib/entries/bearerEvents.ts:165 |
| `missed` | The bearer is missed by an attack | module/lib/entries/useEvents.ts:931 |
| `moves` | The creature moves (event.travelled: feet; event.forced for forced movement) | module/lib/entries/movementEvents.ts:300 |
| `originTurnEnd` | The turn of the creature whose use applied the effect ends | module/lib/entries/engine.ts:1956 |
| `originTurnStart` | The turn of the creature whose use applied the effect starts | module/lib/entries/engine.ts:1955 |
| `overtime.actionRoll` | The bearer rolls an action save from its card | module/lib/entries/overtime.ts:452 |
| `perception` | The perception question for a use: whether a creature gains from being Invisible | module/lib/entries/serviceEvents.ts:81 |
| `reachEntered` | A creature enters the bearer's reach (its own movement, in combat) | module/lib/entries/movementEvents.ts:296 |
| `reachLeft` | A creature leaves the bearer's reach (its own movement, in combat) | module/lib/entries/movementEvents.ts:297 |
| `reactionOffers` | The bearer's reaction prompt is made: what it offers (event.reaction: the trigger) | module/lib/entries/reactionOffers.ts:105 |
| `roll.postResult` | After the bearer's roll's result (bonuses) | module/lib/entries/useEvents.ts:941 |
| `roll.preResult` | The bearer's roll is made, before its result (bonuses) | module/lib/entries/useEvents.ts:940 |
| `roll.preRoll` | Before the bearer's roll (modifiers and bonuses) | module/lib/entries/useEvents.ts:939 |
| `roundStart` | A round starts (for each creature in the combat) | module/lib/entries/engine.ts:1952 |
| `saveFailed` | The bearer failed its save against a use | module/lib/entries/useEvents.ts:933 |
| `saveRequested` | The bearer is about to be asked to save against a use | module/lib/entries/useEvents.ts:932 |
| `saveSucceeded` | The bearer made its save against a use | module/lib/entries/useEvents.ts:934 |
| `spaceEntered` | Another creature's own move entered the creature's space (once per move) | module/lib/entries/movementEvents.ts:302 |
| `spendingReaction` | The bearer is about to spend its reaction, however (abort: it isn't spent) | module/lib/entries/bearerEvents.ts:169 |
| `started` | The effect holding the entry starts (applied, or switched back on) | module/lib/entries/bearerEvents.ts:189 |
| `targeted` | The bearer is targeted by a use | module/lib/entries/useEvents.ts:928 |
| `timePassed` | World time passes while the effect holding the entry lasts (event.minutes: whole minutes of its time completed) | module/lib/entries/bearerEvents.ts:187 |
| `turnEnd` | The bearer's turn ends | module/lib/entries/engine.ts:1951 |
| `turnStart` | The bearer's turn starts | module/lib/entries/engine.ts:1950 |
| `use.attack` | Before the use's attack roll | module/lib/entries/useEvents.ts:914 |
| `use.completed` | The use's card is complete (when Trigger Activity runs; a use: activity action queued earlier runs then) | module/lib/entries/useEvents.ts:922 |
| `use.configure` | A use starts, before its checks, targets and costs | module/lib/entries/useEvents.ts:912 |
| `use.damageRoll` | The use's damage is rolled (damage added here joins it) | module/lib/entries/useEvents.ts:917 |
| `use.damageRolled` | The use's damage was rolled | module/lib/entries/useEvents.ts:918 |
| `use.effects` | Before the use's effects are applied | module/lib/entries/useEvents.ts:920 |
| `use.end` | The use finished | module/lib/entries/useEvents.ts:921 |
| `use.hit` | The use's attack hit a target | module/lib/entries/useEvents.ts:915 |
| `use.missed` | The use's attack missed every target | module/lib/entries/useEvents.ts:916 |
| `use.saves` | Before the use's targets are asked to save | module/lib/entries/useEvents.ts:919 |
| `use.target.each` | Each of the use's targets, once the use is done | module/lib/entries/useEvents.ts:927 |
| `use.target.hit` | Each target the use's attack hit (the use's own entries; the target as target) | module/lib/entries/useEvents.ts:923 |
| `use.target.missed` | Each target the use's attack missed | module/lib/entries/useEvents.ts:924 |
| `use.target.saveFailed` | Each target that failed its save against the use | module/lib/entries/useEvents.ts:925 |
| `use.target.saveSucceeded` | Each target that made its save against the use | module/lib/entries/useEvents.ts:926 |
| `use.targeted` | The use's targets are chosen | module/lib/entries/useEvents.ts:913 |

## What each event gives its rules

`source` does what the event is about, `target` is who it is done to or happens to; either is absent where the event has none (never `self` by default). Everywhere: `self`, `origin`, `config`, `counts`, `entry`, `choices`, `takenSinceTurn`, `self.economy`. A use's `use`, `targets`, `outcomes`, `rolls`, `tags.use.*` and `tags.result.*` only where it says so; `tags.target.*` read the target, with or without a use.

| Event | source | target | event.* | Use |
|---|---|---|---|---|
| `action` | the creature taking the action | the effect's bearer | `effect`: the effect holding the rule; `outcome`: the result of a roll already made, when given | no |
| `acts` | the creature taking the action | the creature it acts on, when it acts on one | `action`: the action's id (midi-qol.hide, midi-qol.search...); `provider`: what carried it out (absent: the built in way); `variant`: the action's variant, when it has them | no |
| `area.cover` | the use's user | the target whose line crosses the area | `region`: the area's region (uuid) | yes |
| `area.ended` | the creature that placed the area | — | `region`: the area's region (uuid); `area`: `{ tokens, center, elevation, counts }` as it ended; `choices`: the choices the area's use made | no |
| `area.entered` | the creature that placed the area | the creature in the area | `region`: the area's region (uuid); `spellLevel`: the level the area was cast at; `choices`: the choices the area's use made; `moved`: it moved in (not placed); `appeared`: it was there as the area appeared (neither: the area moved onto it); `forced`: forced movement or a teleport; `teleported`: a teleport (it never passed the edge); `cancel`: on a move: a function, the move is undone | no |
| `area.left` | the creature that placed the area | the creature in the area | `region`: the area's region (uuid); `spellLevel`: the level the area was cast at; `choices`: the choices the area's use made; `moved`: it moved out; `forced`: forced movement or a teleport; `teleported`: a teleport (it never passed the edge); `cancel`: on a move: a function, the move is undone | no |
| `area.moved` | the creature that placed the area | the creature in the area | `region`: the area's region (uuid); `spellLevel`: the level the area was cast at; `choices`: the choices the area's use made; `travelled`: feet travelled inside; `forced`: forced movement | no |
| `area.turnEnd` | the creature that placed the area | the creature in the area | `region`: the area's region (uuid); `spellLevel`: the level the area was cast at; `choices`: the choices the area's use made | no |
| `area.turnStart` | the creature that placed the area | the creature in the area | `region`: the area's region (uuid); `spellLevel`: the level the area was cast at; `choices`: the choices the area's use made | no |
| `attacked` | the use's user | the bearer (the creature it is done to) | `roll`: the attack roll; `total`: the attack total; `ac`: the target's AC; `critical`: a critical hit; `fumble`: a fumble | yes |
| `attacks` | the use's user | — | — | yes |
| `bloodied` | — | the bearer | `hp`: `{ before, after, max }` | no |
| `casts` | the use's user | — | — | yes |
| `combatEnd` | — | each combatant in turn | — | no |
| `combatStart` | — | each combatant in turn | — | no |
| `cover` | the use's user | the target asked about (none: the use's own question) | — | yes |
| `damaged` | the use's user (none for damage applied outside a use) | the creature damaged | `total`: the damage in all; `hpLost`: the hit points it cost; `damage`: `{ rolled, applied }`, each by type (`taken`: what it took by type) | in a use |
| `damaging` | whoever deals it: the use's user, else the damage's source when known | the creature to be damaged | `total`: the damage (or healing) in all; `damage`: `{ rolled, applied }`, each by type: worked out, not yet applied | in a use |
| `dealsDamage` | the bearer (its use's user) | the creature damaged | — | yes |
| `dies` | — | the bearer | `effect`: the dead status's effect | no |
| `droppedToZero` | — | the bearer | `hp`: `{ before, after, max }` | no |
| `ended` | — | the effect's bearer | `effect`: the effect | no |
| `entersDistance` | the mover | the creature the distance is measured from | `within`: the distance (feet); `movementAction`: how it moves (walk, fly...); `cancel`: a function: the move stops there | no |
| `entersSpace` | the mover | the creature whose space it entered | `movementAction`: how it moves (walk, fly...) | no |
| `gainingCondition` | the creature giving it | the bearer | `status`: the condition; `cancel`: a function: the condition isn't given | no |
| `gainsCondition` | the creature whose item, activity or enchantment made the effect | the bearer | `effect`: the effect; `status`: the status it gained | no |
| `healing` | whoever heals it: the use's user, else the healing's source when known | the creature to be healed | `total`: the damage (or healing) in all; `damage`: `{ rolled, applied }`, each by type: worked out, not yet applied | in a use |
| `hit` | the use's user | the bearer (the creature it is done to) | `roll`: the attack roll; `total`: the attack total; `ac`: the target's AC; `critical`: a critical hit; `fumble`: a fumble | yes |
| `leavesDistance` | the mover | the creature the distance is measured from | `within`: the distance (feet); `movementAction`: how it moves (walk, fly...); `cancel`: a function: the move stops there | no |
| `losesCondition` | — | the bearer | `effect`: the effect that gave it; `status`: the status it lost | no |
| `losingCondition` | — | the bearer | `status`: the condition; `effect`: the effect that gives it; `cancel`: a function: the condition isn't ended | no |
| `missed` | the use's user | the bearer (the creature it is done to) | `roll`: the attack roll; `total`: the attack total; `ac`: the target's AC; `critical`: a critical hit; `fumble`: a fumble | yes |
| `moves` | the mover | — | `travelled`: feet moved; `cost`: movement spent; `movementAction`: how it moves (walk, fly...); `forced`: forced movement or a teleport; `from`: where it started; `to`: where it ended | no |
| `originTurnEnd` | — | — | — | no |
| `originTurnStart` | — | — | — | no |
| `overtime.actionRoll` | — | the effect's bearer | `roll`: the action's save or check; `rollFlags`: its flags | no |
| `perception` | the use's user | the target asked about (none: the use's own question) | — | yes |
| `reachEntered` | the mover | the bearer (whose reach it entered) | `movementAction`: how it moves (walk, fly...); `reach`: the bearer's reach (feet) | no |
| `reachLeft` | the mover | the bearer (whose reach it left) | `movementAction`: how it moves (walk, fly...); `reach`: the bearer's reach (feet) | no |
| `reactionOffers` | the creature the trigger comes from (the attacker, the mover, the caster) | the creature the trigger was done to (none for a cast) | `reaction`: the trigger (isHit, isAttacked, isMoved...); `triggerType`: midi's trigger type; `eventId`: the event it answers; `usedReaction`: the reactor has used its reaction; `cause`: what asked for an opportunity attack; `offers`: the offered reactions (changed by the action) | no |
| `roll.postResult` | the use's user, else the roller | the roll's target (an attack's); the roller when the use is another's (a save against a spell) | `kind`: attack, save, check, skill, tool, damage, death, concentration; `ability`: the ability; `skill`: the skill; `tool`: the tool; `mode`: at roll.preRoll: advantage, disadvantage or normal, as it stands when the rule is asked; `against`: the effect a save or check is against: `{ effect, name, statuses, origin }` (origin: whose item made it) | for a use's roll |
| `roll.preResult` | the use's user, else the roller | the roll's target (an attack's); the roller when the use is another's (a save against a spell) | `kind`: attack, save, check, skill, tool, damage, death, concentration; `ability`: the ability; `skill`: the skill; `tool`: the tool; `mode`: at roll.preRoll: advantage, disadvantage or normal, as it stands when the rule is asked; `against`: the effect a save or check is against: `{ effect, name, statuses, origin }` (origin: whose item made it) | for a use's roll |
| `roll.preRoll` | the use's user, else the roller | the roll's target (an attack's); the roller when the use is another's (a save against a spell) | `kind`: attack, save, check, skill, tool, damage, death, concentration; `ability`: the ability; `skill`: the skill; `tool`: the tool; `mode`: at roll.preRoll: advantage, disadvantage or normal, as it stands when the rule is asked; `against`: the effect a save or check is against: `{ effect, name, statuses, origin }` (origin: whose item made it) | for a use's roll |
| `roundStart` | — | each combatant in turn | — | no |
| `saveFailed` | the use's user | the bearer (the creature it is done to) | `total`: the save total; `dc`: the DC; `saved`: whether it saved; `critical`: a natural 20; `fumble`: a natural 1; `roll`: the save roll | yes |
| `saveRequested` | the use's user | the bearer (the creature it is done to) | `dc`: the save's DC; `kind`: save or check | yes |
| `saveSucceeded` | the use's user | the bearer (the creature it is done to) | `total`: the save total; `dc`: the DC; `saved`: whether it saved; `critical`: a natural 20; `fumble`: a natural 1; `roll`: the save roll | yes |
| `spaceEntered` | the mover | the creature whose space it entered | `movementAction`: how it moves (walk, fly...) | no |
| `spendingReaction` | the creature spending it | — | `cancel`: a function: the reaction isn't spent | no |
| `started` | — | the effect's bearer | `effect`: the effect | no |
| `targeted` | the use's user | the bearer (the creature it is done to) | — | yes |
| `turnEnd` | — | the creature whose turn it is | — | no |
| `turnStart` | — | the creature whose turn it is | — | no |
| `use.attack` | the use's user | — | — | yes |
| `use.completed` | the use's user | — | — | yes |
| `use.configure` | the use's user | — | `usage`: dnd5e's usage config (afterDialog when casting) | yes |
| `use.damageRoll` | the use's user | — | — | yes |
| `use.damageRolled` | the use's user | — | — | yes |
| `use.effects` | the use's user | — | — | yes |
| `use.end` | the use's user | — | — | yes |
| `use.hit` | the use's user | — | — | yes |
| `use.missed` | the use's user | — | — | yes |
| `use.saves` | the use's user | — | — | yes |
| `use.target.each` | the use's user | the target this step is about | — | yes |
| `use.target.hit` | the use's user | the target this step is about | — | yes |
| `use.target.missed` | the use's user | the target this step is about | — | yes |
| `use.target.saveFailed` | the use's user | the target this step is about | — | yes |
| `use.target.saveSucceeded` | the use's user | the target this step is about | — | yes |
| `use.targeted` | the use's user | — | — | yes |
