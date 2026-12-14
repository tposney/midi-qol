# Rule recipes

How midi-next's existing rule actions and events already do common item needs. Search here (and in the wiki's
midi-next-Rule-Techniques page, `docs/api/rule-actions.md`, `docs/api/rule-events.md`, the sample items and overlays)
before proposing an engine change. Each recipe names the item it was worked out on; add one whenever an item needs a
new trick.

## Effects and durations

- **End an effect at the start of the bearer's next turn** (Cloak of Displacement's suppression): a rule on the item
  or effect, `{ on: "turnStart", do: [{ type: "effect", mode: "remove", what: "<effect id>", to: "self" }] }`.
  Don't rely on `expiry` for this: an `effect apply` copy keeps its source effect's own rounds.
- **Until the start of the caster's next turn** (Protection's Protected): `effect apply` with `expiry: "sourceStart"`,
  for a source effect with no duration of its own.
- **An effect that ends with another** (Vow of Enmity's mark, Slayer's Prey): `effect apply ... "dependsOn": "<own
  effect id>"`; with the caster's concentration: `dependsOn: "concentration"`.
- **Remove this item's copies wherever they are** (Vow of Enmity, Emboldening Bond): `effect remove <id>`, `to: "anyone"`.
- **Combat timing in tests**: an effect applied before a combat starts has no combat start, so dnd5e never ends it at a
  turn event; start the combat first.

## Naming things: ids and identifiers, never names

- `what` / `dependsOn` take effect ids and status ids only.
- Conditions: `hasEffect(creature, 'identifier')`, `hasEffect(creature, { effect: '<id>', origin: '<uuid>', item: 'identifier' })`;
  `use.item?.system?.identifier`; `tags.target.fromUser.has('identifier')` at per-target events.
- A base item's effect: its id in dnd5e's pack, which is the same in the PHB's for SRD content (spells, class features,
  feats). Different base items with one identifier (the Protection feat and the monster feature) have different ids:
  the overlay carries its own effect flagged `overlayReplaces`, always added with its own id.
- A copy of this item's effect, this casting only: `hasEffect(t, { effect: '<id>', origin: entry.origin.item?.uuid })`
  (a rule's `effect apply` copies have the item as origin).

## Uses and attacks

- **Advantage on the bearer's attacks against one creature** (Vow of Enmity): on the bearer's effect,
  `on: "use.targeted", who: { is: "self" }`, condition over `use.targets` (`tags.target` is not set there),
  `modifier` advantage `rolls: "attack"`.
- **Disadvantage on attacks against the bearer, before the roll** (Protection from Evil and Good): `on: "targeted"`,
  `modifier` disadvantage `for: "attacker"`. `attacked` comes after the d20 is rolled: it takes `bonus` mode changes (Lucky,
  Cloak of Displacement).
- **Abort a use** (Transfer Vow with no vow): `on: "use.configure"` → `{ type: "abort", reason: "..." }`.
- **Offer something on the owner's melee hit, cast as part of it** (Divine Smite, Searing Smite): an item entry
  `on: "use.target.each", who: { is: "self" }, offer: "ask", limit: { per: "turn" }`,
  `if: "!!outcome?.attack?.hit && tags.use.attack === 'mwak'"`, `use` of the spell's activity: a triggered use, so it
  counts as a cast, spends the slot (dnd5e's dialog) and the Bonus Action, and inherits the hit's critical.
- **Damage added at a use-wide event** (`use.damageRoll`: Divine Smite's Fiend/Undead die): no `to` (`to: "target"`
  needs a per-target event); conditions read `use.targets`; the dice land in `workflow.bonusDamageRolls`.
- **A triggered use on creatures around the target** (Ice Knife's burst): `"to": "near", "near": { "within": 5, "of":
  "target", "withTarget": true, "max": "all" }`.
- **Several attacks from one count, shared among targets** (Eldritch Blast): attack activity `strikes: true`.
- **Damage on a miss** (Acid Arrow's splash, Graze): `on: "use.target.each"`, `if: "!!outcome?.attack && !outcome.attack.hit"`,
  `damage` to the target. Not `use.target.missed`: damage there joins the use's damage, which a miss never rolls.
- **A smite's damage doubled by the hit's critical**: the triggered use inherits the critical, but dnd5e's data must allow
  it: the activity's `damage.critical.allow: true` (dnd5e ships Shining and Searing Smite with it off).
- **Push on a failed save** (Thunderwave): `use.target.saveFailed` → `{ type: "move", push: 10, from: "user", to: "target" }`.

- **A target drops what it holds** (Command's Drop, Fear): at `use.target.saveFailed`, `choose` `{ "kind": "items", "ask":
  "subject", "filter": "<equipped weapon, shield or focus>", "selected": "held(subject).has(item.id)" }` →
  `{ type: "drop", what: "@choices.drop", to: "target" }`. Its owner ticks the items (what its hand set holds
  ticked to start, taken on a time-out); the itemDrop service drops them (midi: unequipped; Midi QOL World: on a free
  square beside it).
- **A later use at the level first cast** (Vampiric Touch's Touch Again): the cast applies a self effect
  (`selfTarget`, `selfTargetAlways`; it ends with concentration and records the cast level as `castData`); a rule on that
  effect at `use.configure`, `if` the later activity, `change` `spellLevel: "@entry.origin.spellLevel"`. The later
  activity aborts at `use.configure` without the effect (`!hasEffect(self, { effect: '<id>' })`: `self`, the rule's owner; `actor` in a rule's condition is the actor's data, not the Actor).

## Roll bonuses

- **Paid by a spell**: the entry's `activity` is the spell's activity → the lowest slot left is spent; the bonus action
  with `chooseSlot: true` → the row's slot select picks it from dnd5e's options (`MidiQOL.usage`, lib/usage.ts: the
  spell's level or higher, pact and method slots, empty ones disabled), `@bonus.scaling` its level; dnd5e spends the
  slot (`activity.consume`); a Bonus Action activation also costs the bonus action. No slot left: not offered.
- **Options that can't all be paid for are one choice**: nothing to write. A prompt's rows carry the pools they draw
  on (lib/promptCosts.ts: an action kind's budget, uses, a slot, a rule's `cost`), from the bonus's cost, the reaction
  activity or the offer; rows on one pool are ticked together only while it covers them (`wirePools`), and are drawn as
  radio buttons when no two fit. A Bonus Action or reaction cost is offered only while one is left: no `limit` needed
  to stop a second one in a turn.
- **A level chosen in the prompt, the cost following it**: a candidate's `scaling` + `configure` (rollBonuses service).
- **An activity added to its owner's hit** (the smites: its own damage, use condition, save and effects on the weapon's
  card; lib/addedActivities.ts): a rule on the spell, `on: "roll.postResult"`, `who: { is: "self" }`,
  `offer: "ask"` (none: always, unasked, the lowest slot), the spell's `activity`,
  `if: "event.kind === 'damage' && tags.use.attack === 'mwak' && !!tags.result.hit"`; a `bonus` action
  `kind: "activity", chooseSlot: true, rolls: "damage"`. Taken, the slot (and Bonus Action) is spent, the
  activity's damage is rolled at the slot's level as the use's other damage (doubled by a critical unless
  `critical: "never"`), its effects reach the target at that level and a concentration spell starts concentrating.
  An action's own `activity` and `if` pick between activities (Divine Smite's Fiend or Undead damage,
  `tags.target.type`). From a macro: `workflow.addActivity(activity, { level, label })` (nothing is spent).
  `mode: "replace"` on the action: its damage in place of the item's base damage part for the targets it applies to.
- **A formula as a bonus on its owner's damage roll**: `on: "roll.postResult"`, `offer: "ask"`, the spell's
  `activity`, `if: "event.kind === 'damage' && tags.use.attack === 'mwak' && !!tags.result.hit"` (a roll bonus's
  condition sees the roll's single target); a `bonus` action `"kind": "add", "formula": "(@bonus.scaling + 1)d8",
  "damageType": "radiant", "chooseSlot": true, "rolls": "damage"`. A typed add is its own roll on the use's card (dnd5e's
  critical doubling applies). An action's own `if` picks between variants (`tags.target.type`). A bonus with a slot to
  choose is offered after the damage roll (the bonus prompt), never before it.
- **What a roll's bonuses added, on the card**: automatic, for every bonus a use's attack, damage or save roll takes
  (rollBonuses/notes.ts): a note on that roll's section, a spell with the level cast at. Not for a roll with no use card.

## Areas

- **Something happens on entering, starting or ending a turn in the area** (Moonbeam, Grease, Stinking Cloud): the activity's
  `regionBehavior.rules`: `[{ trigger: "entry" | "turnStart" | "turnEnd", action: "useActivity", targetId: "<activity id>" }]`.
  On an item's activity it is a list; only an overlay's `changes` carry it as a JSON string (a string on the item is dropped).
- **Light or darkness over the area** (Daylight, Darkness): the activity's `regionLight: { enabled, bright, dim, negative }`;
  `negative: true` makes it a darkness source.
- **A caster inside its own area** (Hypnotic Pattern): it saves too; a failure that incapacitates it ends its concentration
  and every effect depending on it. Tests place such areas away from the caster.

## Summoned creatures and senses

- **Rules on a summoned creature** (Flaming Sphere's sphere): dnd5e's summon creates its actor (dnd5e's actors24) with its
  features; an overlay on a feature, narrowed with `itemIds: ["<the feature's id>"]` (a generic identifier like `flames`),
  carries the rule. Something happening around it: `who: { is: "near", within: 5, of: "self" }` (here
  `on: "turnEnd"` → `{ type: "save", activity: "<its save>", to: "event.creature" }`).
- **Seeing invisible creatures** (See Invisibility): an effect turns on core's detection mode,
  `token.detectionModes.seeInvisibility.enabled` / `.range`. The token shows the invisible creature (glow outline) and midi's
  visibility checks drop the invisibility Advantage/Disadvantage. Blindsight and Truesight also see them but give more
  (darkness, illusions, while Blinded). Tests of invisibility need midi's `optionalRules.invisAdvantage` on (the test world has it off).

## Action economy

midi's economy service (`services/economy/`, `MidiQOL.economy`) counts each creature's action, Bonus Action and
Reaction per turn on a window effect (the markers), and refuses or warns on a use that has none left. Reactions and
Bonus Actions are counted only as the `enforceReactions` / `enforceBonusActions` settings say; the action always.
Items change it with effect changes and rules, not code:

- **Budgets** (Slow, Stinking Cloud): effect changes on `flags.midi-qol.actions.<budget>`, numbers starting at 1, 0 meaning
  none: `actionsMax`, `bonusActionsMax`, `reactionsMax`, `attacksMax` (the Attack action's attacks). Stinking Cloud's
  Poisoned: `actionsMax` 0 and `bonusActionsMax` 0. Slow: `reactionsMax` 0, `attacksMax` 1.
- **A limit against a feature that raises it**: Extra Attack raises `attacksMax` with an upgrade at priority 40; a limit
  must apply after it. Slow's `attacksMax` is an override of 1 (an override's default priority is 50), so it wins
  whatever else the creature has.
- **When a budget resets**: `flags.midi-qol.actions.reactionsReset` (`eachTurn`, `onTurnStart`, `rest`, `never`);
  `actionsReset` / `bonusActionsReset` likewise.
- **One kind or the other, not both** (Slow's action or Bonus Action): a rule on the effect,
  `on: "use.configure", who: { is: "self" }`, `if` the use's activation (`tags.use.activation`) is one kind while
  `actor.economy.used` shows the other spent → `abort` with a reason. `actor.economy` in conditions: `used` and `left`
  (`action`, `bonus`, `reaction`), `movement` (spent, allowed, remaining, dashes).
- **A use that costs something else** (Cunning Action, Quickened Spell): a cost contributor
  (`MidiQOL.economy.costContributors`); a kind of its own (a module's): `MidiQOL.economy.registerKind`.
- **Attacks granted outside the Attack action** (Flurry of Blows, Two-Weapon Fighting): `MidiQOL.economy.grantAttacks`.

## Choices made as a spell is cast (Metamagic)

The Sorcerer's Metamagic options are overlays (`overlays/Classes/Sorcerer/Metamagic Options`), one rule each, on the
feature's identifier. The patterns carry over to any "pay something to change this use" feature (manoeuvres).

- **Offered in the cast dialog**: `offer: "casting"` puts the rule in dnd5e's usage dialog as a use option (a section per
  `group`; the small prompt when no dialog shows). Choosing it pays; a `use.configure` rule then runs on the use's copy
  before anything is consumed and before the Bonus Action / Reaction checks; a rule at a later event runs there.
- **Offered after a roll**: `offer: "ask"` at the event (Empowered `use.damageRolled`, Seeking `use.missed`);
  `stacks: true` lets it go with another Metamagic already chosen.
- **One per spell**: `group: "metamagic"` + `groupLimit` (a formula: 2 with Sorcery Incarnate while Innate Sorcery
  is on, else 1).
- **Paid from a pool**: `cost: { amount: 1, from: ["metamagic-adept", "font-of-magic"] }`: identifiers of the items
  whose uses pay (Metamagic Adept's uses, Sorcery Points); the offer is shown only while their uses left cover it.
- **Changing the use** (`change` at `use.configure`; `@value` is the current value):
  - Quickened: `activation: "bonus"` (the Bonus Action is then charged, not the action).
  - Distant: `range: { units: "ft", value: 30 }` for Touch, `range: "@value * 2"` otherwise.
  - Extended: `duration: "min(@value * 2, 14400)"` per unit; plus, at `use.end`, an `effect apply` on the caster
    `dependsOn: "concentration"` whose change gives Advantage on concentration saves
    (`system.attributes.concentration.roll.mode` add 1).
  - Subtle: `components: ["vocal", "somatic"]` removed (and `material` unless `tags.use.costlyMaterial`).
  - Twinned: `spellLevel: "+1"` when `tags.use.targetsScale` (the spell's scaling adds a target).
- **Choosing creatures**: `choose: { kind: "targets", max: "max(1, @abilities.cha.mod)" }` at `use.saves`, then
  `for: "<rule id>"` limits each action to the chosen ones. Careful: `modifier` `success` on their save and
  `damageChange` `multiplier: 0` when the save halves; Heightened: `modifier` `disadvantage` on one target's save.
  `keep: { per: "turn" }` remembers the choice for the turn's later saves.
- **Choosing a damage type**: `choose: { kind: "damageType", options: [...] }`, then
  `change` `retype: { from: [...], to: "@choices.<rule id>" }` (Transmuted, at `use.damageRolled`).
- **Rerolling dice**: `bonus` `kind: "reroll"`: Empowered picks damage dice (`dice: "choose"`, `max` Cha mod,
  `keep: "new"`); Seeking rerolls the attack (`rolls: "attack"`).

- **Creatures set apart before a use has targets** (Spirit Guardians' creatures it doesn't affect): a rule at
  `use.configure` with `choose: { kind: "creatures", min: 0 }` and `do: [{ type: "designate", for: "<rule id>" }]`.
  The kind says who is targeted to start with, with the user's own targets: `creatures` the one choosing can see,
  `allies` those of its side, `enemies` those of another. It is asked in the target confirmation, where any creature
  is added or removed by targeting; `min: 0`: none is an answer. A use that confirms no targets
  (`workflowOptions.targetConfirmation: "none"`) is not asked and takes those it starts with. The chosen are the use's
  chosen creatures: `target.chosen` in its target condition (`!target.chosen`) and in the rules of the area it makes,
  for as long as the area lasts. A caller gives the answer as `workflowOptions.choices: { "<rule id>": [uuids] }`.

## Limits and checks midi already has

- **A spell's components fail** (Slow's somatic chance): `flags.midi-qol.fail.spell.somatic` (`verbal`, `material`, `all`);
  its value is a condition checked at the cast. A chance: `random() < 0.25` (DAE's approved expressions refuse `new`;
  names fall back to `Math`).
- **Only creatures that can see something** (Hypnotic Pattern: only creatures that see the pattern save): the
  activity's `midiProperties.targetCondition` filters the area's creatures before the save, here
  `seesPoint(target, w?.template?.object?.center)`. `seesPoint(creature, point)` is a condition helper
  (`CONDITION_HELPERS`, beside `canSee` for a creature) using midi's `canSeePoints`: the creature's own senses, walls
  and darkness, so a Blinded creature, one with a wall between it and the point, or one in magical darkness without the sense
  for it fails. A creature filtered out is not a target: no save, no effect. Any point works (`w.template.object.center`
  is the placed area's centre; a token's `center` for a creature). Tested: 218.51 (a Blinded creature in the area isn't
  hypnotized). Seeing a creature instead: `canSee(target, source)`.

## Formulas

- Roll formulas can't use `??` or other JavaScript: `floor(@taken.necrotic / 2)`, not `floor((@taken.necrotic ?? 0) / 2)`
  (the whole formula fails and the action does nothing). Conditions (`if`) are JavaScript and can.
- **Healing from damage dealt** (Vampiric Touch): at `use.target.each`, `@taken.<type>` is what the target took (after
  resistances); `heal` with `to: "self"`.
- **Maximised healing received** (Beacon of Hope): `flags.midi-qol.grants.max.damage.heal` on the creature healed.

## Other

- **Order between rules of different items or effects**: `priority: 10` on an entry (higher runs first; default 0,
  equal ones in the order found). It never stops the others running. Rules on one item run in their stored order already.
- **When a creature rests, equips or attunes, or summons** (Resourceful's Heroic Inspiration): `on: "fact:creature.rested"`
  (`event.rest` short/long, `event.newDay`), `fact:item.equipped` / `item.unequipped` / `item.attuned` /
  `item.unattuned` (`event.itemUuid`), `fact:creature.summoned` (`event.tokens`). Any fact is a rule event this way.
- **A module's own event**: `MidiQOL.facts.define("my-module.thing", "What happened")` → `.raise({ actorUuid, ... })`;
  rules use `on: "fact:my-module.thing"` (declared any time; the rules naming it are connected when it is declared).
- **Two areas of the same spell on one creature** (two Spirit Guardians): only the more potent one's area events run for
  it (higher cast level, else placed first), as the Combining Effects rule says. Nothing to write.

- **A stored actor or token field set once** (Spare the Dying's death saves): `update`.
- **Damage or healing outside a use** (a turn-start tick): `damage` / `heal` with a formula.
- **Temporary Hit Points each turn** (Heroism): `on: "turnStart"` → `heal`, `healingType: "temphp"`, formula
  `@entry.origin.actor.system.attributes.spell.mod`.
