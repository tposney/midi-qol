# Rule recipes

How midi-next's existing rule actions and events already do common item needs. Search here (and in the wiki's
midi-next-Rule-Techniques page, `docs/api/rule-actions.md`, `docs/api/rule-events.md`, the sample items and overlays)
before proposing an engine change. Each recipe names the item it was worked out on; add one whenever an item needs a
new trick.

## Effects and durations

- **End an effect at the start of the bearer's next turn** (Cloak of Displacement's suppression): a rule on the item
  or effect, `{ "on": "turnStart", "do": [{ "type": "effect", "mode": "remove", "what": "<effect id>", "to": "self" }] }`.
  Don't rely on `expiry` for this: an `effect apply` copy keeps its source effect's own rounds.
- **Until the start of the caster's next turn** (Protection's Protected): `effect apply` with `"expiry": "sourceStart"`,
  for a source effect with no duration of its own.
- **An effect that ends with another** (Vow of Enmity's mark, Slayer's Prey): `effect apply ... "dependsOn": "<own
  effect id>"`; with the caster's concentration: `"dependsOn": "concentration"`.
- **Remove this item's copies wherever they are** (Vow of Enmity, Emboldening Bond): `effect remove <id>`, `"to": "anyone"`.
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
  `"on": "use.targeted", "who": { "is": "self" }`, condition over `use.targets` (`tags.target` is not set there),
  `modifier` advantage `rolls: "attack"`.
- **Disadvantage on attacks against the bearer, before the roll** (Protection from Evil and Good): `"on": "targeted"`,
  `modifier` disadvantage `for: "attacker"`. `attacked` comes after the d20 is rolled: it takes `bonus` mode changes (Lucky,
  Cloak of Displacement).
- **Abort a use** (Transfer Vow with no vow): `"on": "use.configure"` → `{ "type": "abort", "reason": "..." }`.
- **Offer something on the owner's melee hit, cast as part of it** (Divine Smite, Searing Smite): an item entry
  `"on": "use.target.each", "who": { "is": "self" }, "offer": "ask", "limit": { "per": "turn" }`,
  `"if": "!!outcome?.attack?.hit && tags.use.attack === 'mwak'"`, `use` of the spell's activity: a triggered use, so it
  counts as a cast, spends the slot (dnd5e's dialog) and the Bonus Action, and inherits the hit's critical.
- **Damage added at a use-wide event** (`use.damageRoll`: Divine Smite's Fiend/Undead die): no `to` (`to: "target"`
  needs a per-target event); conditions read `use.targets`; the dice land in `workflow.bonusDamageRolls`.
- **A triggered use on creatures around the target** (Ice Knife's burst): `"to": "near", "near": { "within": 5, "of":
  "target", "withTarget": true, "max": "all" }`.
- **Several attacks from one count, shared among targets** (Eldritch Blast): attack activity `strikes: true`.
- **Damage on a miss** (Acid Arrow's splash, Graze): `"on": "use.target.each"`, `"if": "!!outcome?.attack && !outcome.attack.hit"`,
  `damage` to the target. Not `use.target.missed`: damage there joins the use's damage, which a miss never rolls.
- **A smite's damage doubled by the hit's critical**: the triggered use inherits the critical, but dnd5e's data must allow
  it: the activity's `damage.critical.allow: true` (dnd5e ships Shining and Searing Smite with it off).
- **Push on a failed save** (Thunderwave): `use.target.saveFailed` → `{ "type": "move", "push": 10, "from": "user", "to": "target" }`.

## Roll bonuses

- **Paid by a spell**: the entry's `activity` is the spell's activity → the lowest slot left is spent; the bonus action
  with `"chooseSlot": true` → the prompt's level control picks the slot, `@bonus.scaling` its level; a Bonus Action
  activation also costs the bonus action.
- **A level chosen in the prompt, the cost following it**: a candidate's `scaling` + `configure` (rollBonuses service).

## Areas

- **Something happens on entering or ending a turn in the area** (Moonbeam, Grease): the activity's
  `regionBehavior.rules`: `[{ "trigger": "entry" | "turnEnd", "action": "useActivity", "targetId": "<activity id>" }]`.

## Summoned creatures and senses

- **Rules on a summoned creature** (Flaming Sphere's sphere): dnd5e's summon creates its actor (dnd5e's actors24) with its
  features; an overlay on a feature, narrowed with `itemIds: ["<the feature's id>"]` (a generic identifier like `flames`),
  carries the rule. Something happening around it: `"who": { "is": "near", "within": 5, "of": "self" }` (here
  `on: "turnEnd"` → `{ "type": "save", "activity": "<its save>", "to": "event.creature" }`).
- **Seeing invisible creatures** (See Invisibility): an effect turns on core's detection mode,
  `token.detectionModes.seeInvisibility.enabled` / `.range`. The token shows the invisible creature (glow outline) and midi's
  visibility checks drop the invisibility Advantage/Disadvantage. Blindsight and Truesight also see them but give more
  (darkness, illusions, while Blinded). Tests of invisibility need midi's `optionalRules.invisAdvantage` on (the test world has it off).

## Other

- **A stored actor or token field set once** (Spare the Dying's death saves): `update`.
- **Damage or healing outside a use** (a turn-start tick): `damage` / `heal` with a formula.
- **Temporary Hit Points each turn** (Heroism): `"on": "turnStart"` → `heal`, `"healingType": "temphp"`, formula
  `@entry.origin.actor.system.attributes.spell.mod`.
