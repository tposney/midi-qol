# Rule recipes

How midi-next's existing rule actions and events already do common item needs. Search here (and in the wiki's
midi-next-Rule-Techniques page, `docs/api/rule-actions.md`, `docs/api/rule-events.md`, the sample items and overlays)
before proposing an engine change. Add a recipe whenever an item needs a new trick. Every action's parameters, and
where it can act: the wiki's [Action reference](https://github.com/tposney/midi-qol/wiki/midi-next-Action-Reference).

Each recipe has an example taken from a shipped item (midi-qol-content's SRD Items, sample items or overlays), in **rule
text** (the wiki's Rules page: plain keys unquoted). An example is used once; the same item appears again only to
contrast two outcomes of one recipe. Examples marked *illustrative* have no shipped item yet.

### Reading the ids in the examples

Rules name documents by **id**, never by a typed name, so a translated or renamed item still works:

- **An effect** (`what`, `dependsOn`, `hasEffect(..., { effect })`): the effect's 16-character `_id` on the item that
  owns the rule.
  - In an effect action you never type it: in the rules editor's outline its `what` and `dependsOn` keys are
    drop-downs of the item's effects by name, and the choice stores the id.
  - In a condition (`if`), which is typed text, copy it: open the effect's sheet from the item's Effects tab; the ID
    button in its header copies the id on a right-click (a click copies the uuid).
  - A rule you write for your own item may give the effect's name in `what` instead: midi tries it as an id, then as
    the name of one of the item's effects. Shipped content keeps ids (a translation renames effects).
- **A status**: its status id (`prone`, `grappled`, `concentrating`).
- **An activity** (an action's or rule's `activity`): the activity's `_id` on the same item, or its identifier (midi's
  identifier field, else the activity's name slugified: *Spirit Guardians Save* is `spirit-guardians-save`). In a
  condition `use.activity?.id` is only the `_id`; the identifier is `use.activity?.identifier`.
- **An item** (conditions, `cost.from`, `tags.target.fromSource`): its `system.identifier` (`monks-focus`, `hunters-mark`).

Each example says what its ids are.

### The names a rule reads

Inside a rule **no creature's data is at the top level: every creature is named.** A condition and every action's
formula read the same data (`x` in a condition is `@x` in a formula), and that data has:

- **the creatures**, each the same view: `self` (the rule's own creature, its bearer: always there), `source` (who does
  what the event is about), `target`, `origin` (whoever applied the effect the rule is on), `near` (a near rule's
  creature). A view has that creature's whole roll data (`self.attributes.hp.value`, `@self.prof`,
  `@origin.abilities.cha.mod`) and `actor`, `token`, `uuid`, `name`, `system`, `items`, `equippedItems`,
  `identifiedItems`, `effects` (each `{ name, origin, statuses }`), and how it stands to `self` (`isSelf`, `isAlly`,
  `isSeen`, `seesYou`, `distance`, `sizeRank`, `kinds`, `raceOrType`, `typeOrRace`, `isCombatTurn`). `target` also has
  the use's results for it (`saved`, `failedSave`, `isHit`...), `origin` the applying use (`dc`, `spellLevel`, `item`,
  `activity`), `self` its `economy`;
- **the use's**: `use`, `item` (the item used: absent with no use), `activity`, `a`, `mod`, `consumed`, `scaling`,
  `labels`, `trigger`, `workflow`, `tags`, `outcome`, `outcomes`, `targets`, `mastery`, `damageTypes`,
  `defaultDamageType`, `otherDamageActivity`, `isAttuned`, `options`;
- **the rule's and the event's**: `event`, `rolls`, `taken`, `takenSinceTurn`, `counts`, `choices`, `config`, `entry`
  (`entry.id`, `entry.self`: the document holding the rule, `entry.item`: the rule's own item, whatever is used),
  `effect`, `stackCount` (on the bearer's token), `combat`, and where an action adds them `offered`, `offer`, `subject`,
  `option`, `value`, `bonus`;
- **globals and helpers**: `worldTime`, `CONFIG`, `CONST`, `humanoid`, `isProvider`, and the functions (`nearby`,
  `bearing`, `holding`, `hasEffect`, `inside`, `fitsInside`, `light`, `dice`, `canSee`, `isA`, `getDistance`...).

A creature's roll data key (`attributes`, `abilities`, `prof`, `details`, `flags`, `name`...), `items`,
`equippedItems`, `identifiedItems`, `tokenUuid`, `tokenId`, `actorUuid` or `actor` written bare is an **error**: the
name is nothing in a rule (undefined in a condition, 0 in a formula). The rule still runs, and midi reports it once a
session when the rule first comes up (a console error and a notification naming the item or effect, the rule and what
to write: `self.<name>`, `source.uuid` for `tokenUuid`, `source.actor.uuid` for `actorUuid`);
`MidiQOL.entries.problems(rules)` lists the same without running anything.

**What else is reported, the same way** (a console error and an error notification naming the item or effect, the rule
and the reference, once a session for each rule; the rule still runs):

- **a name that is none of a rule's** at the top level of a condition or formula (`sefl.prof`, `@entry_item.uses`), and
  a name `entry` lacks (`entry.origin`): when the rule first comes up, and by `MidiQOL.entries.problems`. Known: the
  names above, the condition helpers, `Math`'s (`max`, `floor`), a choice's option document (`token`, `item`, `effect`
  in its `filter`), an arrow function's parameters, and whatever a module puts in the data as the rule runs;
- **a name conditions read before 14.20** (`targetUuid`, `raceOrType`, `combatRound`, `hasAttack`, `isDeathSave`, `w`…):
  a rule's data has none of them, and the report says what each is now (`target.uuid`, `target.raceOrType`,
  `combat.round`, `tags.use.attack`, `event.kind === 'death'`, `workflow`). A flag's or an activity's condition still
  reads them, with a deprecation warning; `canSee(a, b)` and `canSense(a, b)` are helpers and stay;
- **the same in a setting's text** the rule's data evaluates: a field that is a setting whole (`formula:
  "@config.formula"`, whose default may be `@self.prof`) and a condition's `@config.<key>`. The report names the
  setting (`config.formula`); `MidiQOL.entries.problems(rules, settings)` (the item, or its `configSpec`) reads each
  default and `byCreature` value. A part or checkbox setting holds no text; `config.<key>` read as a value is not text;
- **a rule's condition that throws** (`event.nothing.deeper`): with the error, and the condition reads false. Probe
  what may be absent with `?.`: a condition is never reported for a deep path that is merely undefined;
- **a formula's reference to what no creature or item has**, under a creature (`@self.attributes.hp.vlaue`), the use's
  item (`@item.uses.vlaue`) or the rule's (`@entry.item…`): when the action runs; it is still 0.

Deliberately **not** reported: a reference under `rolls`, `taken`, `takenSinceTurn`, `counts`, `choices`, `config`,
`event`, `outcome`, `outcomes`, `tags`, `use` or `workflow` (legitimately absent at times); a creature the event does
not have (`@origin.dc` with no origin, `@target…` with no target: a rule may run at several events); a path that is
there with no value; and a name that some creature or item could have though this one does not (`@self.details.cr` on
a character, `@self.classes.wizard.levels`, `@self.identifiedItems.<an item it lacks>`, anything under `flags`), judged
by the types' data models and the world's own actors and items.

What does **not** read the rule's data: the formulas of an activity a rule uses (dnd5e's, the activity's own roll
data), `formula: "activity"`, an applied effect's change values (DAE's; the rule fills only `@rolls.<as>`,
`@counts.<name>`, `@taken.<type>` and the use's `@choices.<id>`), a rule's `cost.amount` (the bearer's roll data: `@scale.…` bare), and an OverTime
flag's spec, which keeps the bearer's roll data at the top level until it is converted to rules. Flag conditions,
activity conditions and target filters are not rules: bare names there are the user's, as always.

## Effects and durations

- **End an effect at the start of the bearer's next turn**: the effect's own duration, no count and dnd5e's
  `expiry: "targetStart"` (the start of the affected creature's turn, skipping the turn it was applied on). Not core's
  `turnStart`: that fires on the turn of whichever combatant was acting when the effect was applied, so an effect
  applied on an attacker's turn ends at the attacker's next turn, a round late, whatever its count (1 round, 1 turn or
  none; probed with dnd5e alone and with midi and DAE, 2026-12-21). "1 turn" with no expiry event ends at the very next
  turn, anyone's. `targetStart` and `sourceStart` (below) with no count end on the right turn however the effect is
  applied: on the user's own turn, on another creature's turn, as a reaction or an opportunity attack. As something to
  attach: the recipe *An effect until the target's next turn, or the user's* (MidiQOL Recipes, Ending an effect; the
  ending is its `ends` setting, written as `expiry: "@config.ends"`).

  Example (Cloak of Displacement sample item; `LeHRRFBeh8gH0Us8` is its *Displacement Suppressed* effect, whose
  duration is `{ value: null, units: "turns", expiry: "targetStart" }`):
  ```js
  { id: "suppress", on: "damaged", if: "!hasEffect(self.actor, { effect: 'LeHRRFBeh8gH0Us8' })",
    do: [{ type: "effect", mode: "apply", what: "LeHRRFBeh8gH0Us8", to: "self" }] }
  ```
  Contrast, a base item's effect an overlay can't change (dnd5e ships the cloak's as 1 round + `turnStart`): a rule at
  `turnStart` removes it (the Cloak of Displacement overlay):
  ```js
  { id: "restore", on: "turnStart", do: [{ type: "effect", mode: "remove", what: "LeHRRFBeh8gH0Us8", to: "self" }] }
  ```

- **Until the start of the caster's next turn**: `effect apply` with `expiry: "sourceStart"`, for a source effect with
  no count of its own. A count delays it: with "1 round" the effect skips the source's turn in the round it was applied
  (a reaction or opportunity attack before the source's own turn) and ends a round late; the same for `sourceEnd` and
  `targetStart` (probed 2026-12-21).

  Example (Protection overlay; `mqeProtected0000` is the overlay's own *Protected* effect, put on the ally attacked.
  The PHB feat's *Protected* is 1 round + `turnStart`, so the overlay takes it away, `removes: [{ kind: "effect", name:
  "Protected", id: "oSby0tJpvySxGrjY" }]`, and carries its own under another id):
  ```js
  { type: "effect", mode: "apply", what: "mqeProtected0000", to: "target", expiry: "sourceStart" }
  ```

- **An effect that ends with another**: `dependsOn: "<own effect id>"`; the copy goes when that effect goes.

  Example (Slayer's Prey, item rule; `slayersPreyRngr0` is the ranger's own *Slayer's Prey* effect, `4YzIMnzXG4F9fNLa`
  the *Marked* effect put on the prey). Both are effects on the Slayer's Prey item, and you don't type either id: in the
  rules editor each effect action's `what` drop-down lists the item's effects by name (with the statuses), and its
  `dependsOn` drop-down lists them again with Concentration. Picking *Marked* for `what` and *Slayer's Prey* for
  `dependsOn` stores the two ids below.
  ```js
  { id: "mark", on: "use.targeted", do: [
    { type: "effect", mode: "apply", what: "slayersPreyRngr0", to: "self" },
    { type: "effect", mode: "apply", what: "4YzIMnzXG4F9fNLa", to: "targets", dependsOn: "slayersPreyRngr0" }
  ] }
  ```
  Marking a new prey ends the old mark: the ranger's *Slayer's Prey* effect is set not to stack (DAE's *Stacking*: one
  per origin and name, `flags.dae.stackable: "noneName"`), so applying it again replaces the old copy, and the old prey's
  *Marked* goes with it (it ends with that effect). `effect apply` never replaces a copy itself: for an effect that
  stacks, remove the old copy first (`{ type: "effect", mode: "remove", what: "<id>", to: "self" }`).
  Contrast, ending with the caster's concentration instead (Shadow Arts overlay; `mqeShadowSight00` is its *Shadow Arts:
  Darkness* effect):
  ```js
  { type: "effect", mode: "apply", what: "mqeShadowSight00", to: "self", dependsOn: "concentration" }
  ```
  Contrast, ending with a condition the owner has, whatever gave it: `dependsOn: "<status id>"` (the copy is not
  applied when the owner hasn't the condition). A status as `what` with `expiry` or `dependsOn` is applied as an
  effect of its own giving that status (origin the rule's item), not toggled.
  *Illustrative* (blindness passed on for as long as the owner's own lasts):
  ```js
  { type: "effect", mode: "apply", what: "blinded", to: "target", dependsOn: "blinded" }
  ```

- **Remove this item's effects from everyone on the scene**: `effect remove` with `to: "anyone"` (every creature on the
  scene of the rule's creature; other scenes are not reached). `what: { origin: "this item" }` takes every effect the
  item applied; an id takes only that effect's copies.

  Example (Emboldening Bond: bonding again ends the earlier bond on everyone):
  ```js
  { id: "rebond", on: "use.effects", do: [{ type: "effect", mode: "remove", what: { origin: "this item" }, to: "anyone" }] }
  ```

- **Combat timing in tests**: a `turnStart` rule runs at its creature's turn whether the effect it removes was applied
  before the combat started or during it; a test need not start the combat first for the rule's sake.

## Naming things in conditions

- An item: `use.item?.system?.identifier`; at events with a target `tags.target.fromSource.has('<identifier>')` (the
  target has an effect from one of the source's items with that identifier).
- An effect: `hasEffect(target, '<identifier>')`, or `hasEffect(target, { effect: '<id>', origin: '<uuid>', item:
  '<identifier>' })`, or by what it is, the filter an effect removal takes (`{ statuses, fromTypes, spell, maxLevel,
  changes }`: Hallow's ward, `hasEffect(target, { statuses: ['charmed', 'frightened'], fromTypes: choices.ward })`).
  An empty `fromTypes` means any creator: guard a chosen list with `choices.ward?.length &&`.
- **A copy of this item's effect, applied by this creature's item**: `hasEffect(t, { effect: '<id>', origin:
  origin.item?.uuid })` (a rule's `effect apply` copies have the item as origin, whichever use applied them; an item
  that should mark one creature at a time removes its earlier copies first, as Vow of Enmity's `mark` rule does).

  Example (Vow of Enmity, on its *Vow of Enmity* effect: Advantage only against the creature this vow marked;
  `vowTargetMark000` is the item's *Marked by Vow of Enmity* effect):
  ```js
  { id: "advantage", on: "use.attack", who: { is: "self" },
    if: "use.targets.some(t => hasEffect(t, { effect: 'vowTargetMark000', origin: origin.item?.uuid }))",
    do: [{ type: "modifier", mode: "advantage", rolls: "attack" }] }
  ```
  (`on: "use.attack"` with `who: self`: the bearer's own attacks, before the roll; the condition reads `use.targets`
  because that event has no `target`, so `tags.target` reads nothing.)

- A base item's effect: its id in dnd5e's pack, the same in the PHB's for SRD content (spells, class features, feats).
  An overlay's effect with a base effect's id is merged into that effect (the base's duration and changes stay; the
  overlay's rules are added); on a base item without that id it is added. To replace a base effect (a duration that
  doesn't suit: Protection, above), the overlay removes it (`removes`, by id) and carries its own effect under a new
  id. An overlay effect flagged `flags.midi-qol.overlayReplaces` is always added with its own id, for different base
  items sharing one identifier (no shipped overlay uses the flag yet).

  Example (Sentinel overlay; `B0d2x2p98X9D3vRh` is the *Halted* effect's id on the PHB's Sentinel feat; dnd5e's SRD
  pack has no Sentinel):
  ```js
  { type: "effect", mode: "apply", what: "B0d2x2p98X9D3vRh", to: "target" }
  ```

## Uses and attacks

- **Disadvantage (or Advantage) on the bearer's attacks, by target**: on the bearer's effect, `on: "use.attack"`,
  `who: { is: "self" }`, a condition over `use.targets`, `modifier` with `rolls: "attack"`.

  Example (Compelled Duel overlay, on the *Compelled* effect: attacking anyone but the caster has Disadvantage):
  ```js
  { id: "compelled-duel.disadvantage", on: "use.attack", who: { is: "self" },
    if: "use.targets.some(t => t.actor?.uuid !== origin.actor?.uuid)",
    do: [{ type: "modifier", mode: "disadvantage", rolls: "attack" }] }
  ```

- **Disadvantage on attacks against the bearer, before the roll**: `on: "targeted"`, `modifier` with `to: "source"`.

  Example (Protection from Evil and Good, on its *Protected* effect):
  ```js
  { id: "warded", on: "targeted",
    if: "!!tags.use.attack && isA(source, ['aberration', 'celestial', 'elemental', 'fey', 'fiend', 'undead'])",
    do: [{ type: "modifier", mode: "disadvantage", rolls: "attack", to: "source" }] }
  ```
  (`isA` tests a creature's type, subtypes and species. Not `source.raceOrType`: it gives a species name ahead of the
  type, so a player character whose species is a Fey is not a "fey" to it.)
  Contrast, after the d20 is rolled: `attacked` takes `bonus` mode changes, offered to the bearer (Lucky; `luckyDisadvanta0`
  is its activity that spends a Luck Point):
  ```js
  { id: "disadvantage", on: "attacked", offer: "ask", activity: "luckyDisadvanta0",
    do: [{ type: "bonus", kind: "mode", mode: "disadvantage", rolls: "attack" }] }
  ```

- **Advantage the roller chooses, before the d20**: when only the player knows whether it applies (what a check is
  for), `on: "roll.preRoll"` with `offer: "ask"` and a `modifier`. The roller's owner is asked before the roll; taken,
  it is ordinary Advantage (shown with its label). `offer: "toggle"` instead applies it while the sheet toggle is on.

  Example (Hunter's Mark, on the caster's *Hunting* effect, which ends with the spell):
  ```js
  { id: "find", on: "roll.preRoll", offer: "ask", label: "Hunter's Mark: Advantage (finding the marked creature)",
    if: "['prc', 'sur'].includes(event.skill)",
    do: [{ type: "modifier", mode: "advantage", rolls: "skill" }] }
  ```
  Contrast, a bonus that depends on where the roller is (Pass without Trace, on *Concealed*: +10 Stealth only within
  30 feet of the caster, the caster included by targeting themselves):
  `{ on: "roll.preResult", if: "event.kind === 'skill' && event.skill === 'ste' && (self.actor?.uuid === origin?.actor?.uuid || nearby({ within: 30 }).some(a => a.uuid === origin?.actor?.uuid))", do: [{ type: "bonus", kind: "add", formula: "10", rolls: "skill" }] }`.

- **Advantage on saves against a kind of effect**: `on: "roll.preRoll"` (or `roll.preResult`, `roll.postResult`) with
  `event.against`, the effect a save or check is for (a rule's save, an effect's turn save, an old OverTime save): its
  `effect`, `name`, `statuses` and `origin` (the actor whose item made it: its type is
  `event.against.origin?.system.details.type.value`). `isA(event.against.origin, "fiend")` also matches subtypes and
  species.

  Example (Protection from Evil and Good, on its *Protected* effect: saves against a charm or fright by those types):
  ```js
  { id: "save-advantage", on: "roll.preRoll",
    if: "!!event.against && ['charmed', 'frightened'].some(s => event.against.statuses.includes(s)) && isA(event.against.origin, ['aberration', 'celestial', 'elemental', 'fey', 'fiend', 'undead'])",
    do: [{ type: "modifier", mode: "advantage", rolls: "save" }] }
  ```
  `event.against` is only there when the effect already exists (a repeat save). The first save, against a use that
  would apply the condition, is told by the use's tag instead; a rule that should cover both tests both (tested in play,
  Griffon's Saddlebag 7.20 and 7.24):
  `if: "event.kind === 'save' && ((event.against?.statuses ?? []).includes('frightened') || !!tags.use?.statuses?.has('frightened'))"`.

- **A bonus the player may add to a check or a skill**: `on: "roll.preResult"`, `offer: "ask"`, a `bonus` action
  `kind: "add"` per roll kind. It is asked in the roll's bonus prompt, after the d20 is seen (a `modifier` offered at
  `roll.preRoll` is asked before the roll, in the offers dialog; a `bonus` at `roll.preRoll` is not offered). A skill
  roll's event has `skill` and no `ability`, so "a Charisma check" names its skills too. *Illustrative* (tested in play,
  Griffon's Saddlebag 7.11):
  ```js
  { id: "fey-charisma", on: "roll.preResult", who: { is: "self" }, offer: "ask", label: "+3 (dealing with fey)",
    if: "(event.kind === 'check' && event.ability === 'cha') || (event.kind === 'skill' && ['dec', 'itm', 'prf', 'per'].includes(event.skill))",
    do: [{ type: "bonus", kind: "add", formula: "3", rolls: "check", if: "event.kind === 'check'" },
         { type: "bonus", kind: "add", formula: "3", rolls: "skill", if: "event.kind === 'skill'" }] }
  ```

- **Can't gain a condition from some creatures**: `on: "gainsCondition"` (`event.status`, `event.effect`;
  `source` is the creature whose item, activity or enchantment made the effect: `source.details.type.value` its type,
  `isA(source, ...)` for subtypes and species), then `effect` `remove` with `what: "event.effect"`: only the effect that brought it, removed as
  it lands. Contrast `what: { statuses, fromTypes }` (Dispel Evil and Good), which ends every matching effect.

  Example (Protection from Evil and Good, on *Protected*):
  ```js
  { id: "no-charm", on: "gainsCondition",
    if: "['charmed', 'frightened'].includes(event.status) && isA(source, ['aberration', 'celestial', 'elemental', 'fey', 'fiend', 'undead'])",
    do: [{ type: "effect", mode: "remove", what: "event.effect" }] }
  ```

- **Cover from an area for some uses**: `on: "area.cover"` on the activity that places the area, or on its item (one
  rule for every activity of the item that places one): raised for each of a
  use's targets whose line from the user crosses the area (one end inside, or straight through it), the use as the use
  and the target as `target` (`source` the use's user); a `cover` action gives that target cover from the use. An
  attack against total cover misses (the card shows the target's AC as ∞).

  Example (Wind Wall, an item rule serving both its wall activities; `tags.use.projectile`: an Ammunition weapon's attack or a Thrown weapon
  thrown, not natural, improvised or siege, so a giant's boulder passes; an item's `flags.midi-qol.projectile` decides
  for it):
  ```js
  { id: "projectiles", on: "area.cover", if: "tags.use.projectile", do: [{ type: "cover", level: "total" }] }
  ```
  The area is shown to everyone with the activity's region settings on and its visibility Always (no rules needed).

- **Can't stand up from Prone**: an effect change `flags.midi-qol.movement.standCost` = `"none"` (override, a high
  priority so it beats Athlete's 5). The Stand up button refuses whatever *Standing up from prone* is set to, and the
  creature's moves stay crawls. Example: Hideous Laughter's *Uncontrollable Laughter*.

- **Tell a player something**: `{ type: "tell", text, to?, page? }` sends a chat message to the GMs and the owners of
  `to`'s creatures (default the rule's creature; on an object, the creature using it); `to: "gm"` only the GMs,
  `to: "all"` everyone. `page` is a journal page (uuid) shown after the text, and an object's rule speaks as the
  object (lib/entries/tellAction.ts). `value` is an expression (the condition editor's), put where `text` says `{{value}}`, else
  after it; any other `{{ expression }}` in `text` is evaluated in place. A list gives one item per line, a line break
  starts a new line, and a condition comes out as 1 or 0, so say it with a ternary. Nothing is sent when the text comes
  out blank and there is no page. `nearby({ within, wallsBlock: true })` leaves out creatures a movement wall separates from the bearer;
  `bearing(a, b)` says where b is from a: `distance`, `units`, `heading` (degrees clockwise from north, null
  when they share a centre) and `point` (the nearest of 8 compass points, "here" when they share a centre); as text
  it reads "20 ft north-east".

  Example (Detect Evil and Good's *Sense* activity; the caster's effect uses it at `["started", "turnStart"]`; the
  types are the item's setting `types`, `flags.midi-qol.configSpec`: a multi-select of `creatureTypes`):
  ```js
  { id: "sense", on: "use.end", label: "Detect Evil and Good", do: [{ type: "tell", text: "You sense:\n{{value}}",
    value: "nearby({ within: 30, wallsBlock: true, filter: a => [config.types ?? []].flat().includes(a.system.details?.type?.value) }).map(a => ({ a, b: bearing(self.actor, a) })).map(x => (canSee(self.actor, x.a) ? '' : 'unseen ') + x.a.system.details.type.value + ' ' + x.b.distance + ' ' + x.b.units + ' ' + x.b.point).join('\\n') || 'nothing'" }] }
  ```

- **Rules that don't know the item's ids**: a setting of type `activity` or `effect` (`configSpec`, optional `filter`
  per part, `config` in the filter to narrow by another setting) and `"@config.<key>"` where the rule names an activity,
  effect, status or enchant profile. The same rules twice on one item: the settings' `scope` and the rules' `settings`
  (batch 223; lib/entries/config.ts `settingRef`).
- **Abort a use**: `on: "use.configure"` → `{ type: "abort", reason }`.

  Example (Counter Mage, on its *Antimagic Shot* effect: the target can't cast):
  ```js
  { id: "antimagic-shot", on: "use.configure", who: { is: "self" },
    if: "tags.use.kind === 'spell' || tags.use.magicAction",
    do: [{ type: "abort", reason: "Antimagic Shot: no spells or Magic action" }] }
  ```

- **Offer a triggered use on the owner's hit**: an item rule `on: "use.target.each"`, `who: { is: "self" }`,
  `offer: "ask"`, `limit: { per: "turn" }`, a condition on the hit, and a `use` of the item's activity on the target.
  A cost on a pool is the rule's `cost`.

  Example (Stunning Strike; `Xto99a8Zt46VLwaR` is the feature's save activity, `monks-focus` the identifier of the item
  whose uses pay):
  ```js
  { id: "stunning-strike", on: "use.target.each", who: { is: "self" }, offer: "ask", limit: { per: "turn" },
    cost: { amount: 1, from: ["monks-focus"] },
    if: "!!outcome?.attack?.hit && use.item?.system?.identifier === 'unarmed-strike'",
    do: [{ type: "use", activity: "Xto99a8Zt46VLwaR", to: "target", consume: false, configure: false }] }
  ```
  (The shipped condition also accepts monk weapons.) A spell taken on a hit, paying its slot, is the smites' recipe under
  Roll bonuses.

- **Damage added at a use-wide event** (`use.damageRoll`): no `to`, or `to: "targets"` (`to: "target"` names nobody at
  an event about no one target). Conditions read `use.targets`. The dice join the use's bonus damage
  (`workflow.bonusDamageRolls`) when the rule's activity is the one used; when that activity was added to another use (a
  smite's Cast on a weapon hit) they join the added activity's damage, the use's other damage.

  Example (Divine Smite's Cast activity: 1d8 more against a Fiend or Undead):
  ```js
  { id: "unholy", on: "use.damageRoll",
    if: "use.targets.some(t => isA(t.actor, 'fiend', 'undead'))",
    do: [{ type: "damage", formula: "1d8", damageType: "radiant" }] }
  ```

- **A triggered use on creatures around the target**: `to: "near"` with `near: { within, of: "target", withTarget, max }`.
  With a number for `max` the holder's player picks them in the target confirmation, on their own screen whoever's
  client runs the rule: the nearest are targeted to start with and others are added by targeting them. `withSelf: true`
  lets the holder be one of them (Lifeburst's heal around the creature hit).
  Walls between leave a creature out; `wallsBlock: false` in `near` takes those behind walls too (every creature of a
  kind on the map: a large `within`).

  Example (Ice Knife's attack activity; `dnd5eactivity100` is the spell's *Shard Explosion* save activity):
  ```js
  { id: "burst", on: "use.completed", do: [{ type: "use", activity: "dnd5eactivity100", to: "near",
    near: { within: 5, of: "target", withTarget: true, max: "all" }, consume: false, configure: false }] }
  ```

- **Several attacks from one count, shared among targets**: the attack activity's `strikes: true`. Example: Eldritch
  Blast's attack activity (`bs1cjAs0zaHB959h`) has `strikes: true`; its beams (one per tier) are attacks on the targets
  chosen.

- **A reaction that answers being hit, or gaining a condition from someone**: an item rule `on: "hit"` (or
  `"gainsCondition"`) with `offer: "reaction"` and the rule's `activity` (its activation and uses are the cost: the
  Reaction, one use). At `hit` the offer is in the reaction prompt; at `gainsCondition`, outside any use, it is asked in
  its own prompt and still spends the Reaction. `source` and `self` are tokens there (`source.uuid !== self.uuid`: made
  by another creature); `event.effect` is the effect that brought the condition. Damage dealt back may be a formula
  or `formula: "activity"` (the rule's activity's own damage parts, dealt at once to `to: "source"` or `to: "self"`).
  Conditions can't call `String()`.
  A `move` with `from: "source"` pushes away from the attacker at `hit`, and outside a use from the event's source (the
  grappler at `gainsCondition`); with no `from` and no use it is measured from the rule's holder.

  *Illustrative* (Armor of the Reef Warden, a private item: 3d4 force to a melee attacker and 5 feet away; the same
  against a grappler, ending the grapple; `gsbReefPuffer000` is its reaction activity with one use a day):
  ```js
  { id: "pufferfish-hit", on: "hit", offer: "reaction", activity: "gsbReefPuffer000",
    if: "['mwak', 'msak'].includes(tags.use.attack)", do: [
      { type: "damage", formula: "3d4", damageType: "force", to: "source" },
      { type: "move", push: 5, from: "source", to: "self" }] }
  { id: "pufferfish-grappled", on: "gainsCondition", offer: "reaction", activity: "gsbReefPuffer000",
    if: "event.status === 'grappled' && !!source && source.uuid !== self.uuid", do: [
      { type: "damage", formula: "3d4", damageType: "force", to: "source" },
      { type: "effect", mode: "remove", what: "event.effect" },
      { type: "move", push: 5, from: "source", to: "self" }] }
  ```

- **Damage on a miss**: `on: "use.target.each"`, `if` the attack missed, `damage` to the target. Not `use.target.missed`:
  damage there joins the use's damage, which a miss never rolls.

  Example (Acid Arrow's attack activity: half damage on a miss):
  ```js
  { id: "splash", on: "use.target.each", if: "!!outcome?.attack && !outcome.attack.hit",
    do: [{ type: "damage", formula: "floor((@item.level + 2)d4 / 2)", damageType: "acid", to: "target" }] }
  ```

- **Push on a failed save**: `use.target.saveFailed` → `move` (away from the use's user, the creature that failed: the
  defaults of `from` and `to`). `from` names a creature as an action's `to` does (`source`, `self`, `target`, `origin`,
  `choices.<id>`), or `area` (the area's centre: the area the use placed, or at an area's own event that area, as
  Control Water's whirlpool pulling a creature that starts its turn in it: `{ type: "move", pull: 10, from: "area" }`).

  Example (Thunderwave):
  ```js
  { id: "push", on: "use.target.saveFailed", do: [{ type: "move", push: 10 }] }
  ```

- **An activity's own save or check from a rule**: `use`, not `save` / `check` (those roll an ability against a DC of
  the rule's own, or the applying save). At a use event it is a triggered use run when the use completes: give
  `to` (`hitTargets`, `targets`; `target` only at an event about one target, such as `use.target.each`),
  `consume: false`, `configure: false`. Elsewhere it is used at once, nothing consumed. `ifSaved` when every
  subject saved, `ifFailed` when any failed (a check activity: `ifPassed` / `ifFailed`). An attack: `ifHit` /
  `ifMissed`; an attack that also has a save is judged by its save, or by the hit when the action has only
  `ifHit` / `ifMissed`.

- **What a rule's use spends**: `consume: false` spends nothing (an item's own follow-up: the use that triggered it
  paid); `true`, what the activity costs (none given: as `true` at a use event, as `false` elsewhere); or by part, dnd5e's `action`, `resources`, `spellSlot` and midi's
  `bonusAction`, `reaction`, each `false` to skip it (and its economy check) and the rest as the activity costs;
  `reaction: true` makes the use the creature's reaction whatever its casting time. A reaction offer pays the
  reaction once something it offered happened: its use costs no reaction, action or bonus action (its resources and
  slot as the rule says), and a refused use spends nothing. Another item's attack that is part of a spell (True Strike's weapon): `consume: { action: false }`, so the
  weapon's own costs are spent but not the Action.

  Example (Menacing Attack, on the hit: its damage, then its Wisdom save activity on the creature hit):
  ```js
  { id: "menacing", on: "use.hit", who: { is: "self" }, offer: "ask", activity: "mqeMenaceDamage0", do: [
    { type: "damage", formula: "activity" },
    { type: "use", activity: "mqeMenaceSave000", to: "hitTargets", consume: false, configure: false }
  ] }
  ```
  Example (Petrifying Bite, on the effect: the second save at the bearer's turn end, `F1PtXI8qWCDVPDGz` its activity):
  ```js
  { id: "stage2", on: "turnEnd", limit: { per: "effect" }, do: [{ type: "use", activity: "F1PtXI8qWCDVPDGz" }, { type: "end" }] }
  ```

- **A target drops what it holds**: at `use.target.saveFailed`, `choose` items (`ask: "subject"`: its owner ticks them,
  what its hands hold ticked to start, taken on a time-out) → `drop`. The itemDrop service drops them (midi: unequipped;
  Midi QOL World: on a free square beside it).

  Example (Fear's save activity):
  ```js
  { id: "drop", on: "use.target.saveFailed",
    choose: { kind: "items", ask: "subject", label: "Drop what it holds",
      filter: "item.system.equipped && (item.type === 'weapon' && item.system.type?.value !== 'natural' || item.system.type?.value === 'shield' || item.system.properties?.has('foc'))",
      selected: "held(subject).has(item.id)" },
    do: [{ type: "drop", what: "@choices.drop", to: "target" }] }
  ```

- **A later use at the level first cast**: the cast applies a self effect (`selfTarget`, `selfTargetAlways`; it ends with
  concentration and records the cast level); a rule on that effect at `use.configure`, `if` the later activity, `change`
  `spellLevel: "@origin.spellLevel"`. The later activity aborts without the effect. In a condition `self` is the
  rule's holder (a creature: `self.actor` is the Actor); `actor` is the actor's data, not the Actor.

  Example (Vampiric Touch; `mqsVampiricTouch` is the spell's self effect, `mqsVampTouchAgn0` its *Touch Again* activity).
  On the effect:
  ```js
  { id: "cast-level", on: "use.configure", if: "use.activity?.id === 'mqsVampTouchAgn0'",
    do: [{ type: "change", spellLevel: "@origin.spellLevel" }] }
  ```
  On the Touch Again activity:
  ```js
  { id: "lasting", on: "use.configure", if: "!hasEffect(self, { effect: 'mqsVampiricTouch' })",
    do: [{ type: "abort", reason: "Vampiric Touch has ended" }] }
  ```

## Roll bonuses

- **Standing Advantage or Disadvantage on a check that passive scores should follow** (2024: ±5 on the passive
  score): not a rule and not midi's `flags.midi-qol.advantage/disadvantage.skill.*`, which apply only when the check is
  rolled. Use dnd5e's own roll mode, an effect change `system.skills.<skill>.roll.mode` (or
  `system.abilities.<ability>.check.roll.mode`; for every check `system.rolls.ability.check.mode`, every skill
  `system.rolls.ability.skill.mode`), type `add`, value `1` or `-1`. dnd5e adds it to the passive score;
  midi reads the same fields on every roll and names the effect as their source. Keep midi's flags for conditional
  ones (a condition is evaluated per roll) and for one roll only (Help, GM Inspiration). Standing Advantage or
  Disadvantage on saves (`system.abilities.<ability>.save.roll.mode`, `system.rolls.ability.save.mode`) and attacks
  (`system.rolls.attack.mode`, `.mwak`/`.rwak`/`.msak`/`.rsak` under it, or by ability
  `system.abilities.<ability>.attack.roll.mode`) take the same form (Heat Metal, Foresight, Ray of Enfeeblement, Otto's
  Irresistible Dance); dnd5e's rule change (`attack`, type `dnd5e.advantage`, `+1`) also works and is what Ember's own
  data uses. There is no dnd5e field for advantage granted to attackers, so `grants.*` stays midi's.
  A rule change can carry a condition (a dnd5e filter on the roll's data). For a save in a workflow midi adds what it
  is against, `roll.against.type` (the item's type) and `roll.against.school`, to the data of the save's advantage
  rules only (dnd5e works out save bonus, minimum and maximum rules from its own roll data). Example (Ember's *Abyssal
  Resistance*: Advantage on saves against Necromancy spells):
  ```json
  { "key": "save", "type": "dnd5e.advantage", "value": "+1", "phase": "initial", "conditions": "{\"k\": \"roll.against.school\", \"v\": \"nec\"}" }
  ```
  Conditions can't see the target, positions or the combat, so Pack Tactics, Grappler and the like stay midi's flags.
- **AC that depends on wearing no armour (or no shield)**: a condition on the effect change. dnd5e sets
  `attributes.ac.equippedArmor` / `equippedShield` (the item, or null) before effects apply, so a change's condition
  can test them; a list of conditions means all of them. Probed on dnd5e 6.1.2 with and without armour and a shield.
  A bonus (+2 AC with no armour and no shield):
  ```json
  { "key": "system.attributes.ac.bonus", "type": "add", "value": "2",
    "conditions": "[{\"k\": \"attributes.ac.equippedArmor\", \"v\": null}, {\"k\": \"attributes.ac.equippedShield\", \"v\": null}]" }
  ```
  A calculation (14 + Dex with no armour, a shield allowed): dnd5e uses the highest formula that applies.
  ```json
  { "key": "system.attributes.ac.formulas", "type": "add", "value": "14 + @abilities.dex.mod",
    "conditions": "{\"k\": \"attributes.ac.equippedArmor\", \"v\": null}" }
  ```
  A bonus that depends on the AC itself (+1 only while the AC without it is odd): not a change condition (dnd5e
  checks those before it works out the AC, and they have no arithmetic). A plain `+1` change on an effect with DAE's
  disable condition, which DAE evaluates on the prepared actor and which counts every other bonus:
  `flags.dae.disableCondition: "(@attributes.ac.value - (effect.disabled ? 0 : 1)) % 2 === 0"` (the effect's own +1
  taken off while it is on). DAE re-evaluates on an actor, item or effect update and an effect's creation or deletion,
  not when an item is created or deleted. Probed on dnd5e 6.1.2 (armour, a shield, another effect's +1).
  The value must be the formula as text: a JSON object (`{ formula, armored }`) as the value is not applied.
- **Damage that ignores immunity and resistance**: an activity's Ignore Traits (`midiProperties.ignoreTraits`: `idi`,
  `idr`, `idv`, `ida`, `idm`, or one type as `idr.fire`) cover that use's own damage. A rule's `damage` action dealt at
  once has no such option, so put the damage on a damage activity and have the rule `use` it (Griffon's Claws of
  Ursine Fury: the Maimed effect's `turnStart` rule uses a 1d6 necrotic activity with `["idi", "idr"]`). Not tried
  with temporary hit points.

  Example (Ember's *Cursed Vision*, Abyssal Remains: Disadvantage on Wisdom (Perception) checks):
  ```json
  { "key": "system.skills.prc.roll.mode", "type": "add", "value": -1, "phase": "initial" }
  ```

- **Paid by a spell**: the rule's `activity` is the spell's activity. The row's slot select picks the slot from dnd5e's
  options (`MidiQOL.usage`: the spell's level or higher, pact and method slots, empty ones disabled), starting at the
  lowest left, which is also what an unasked rule spends. The rule reads the choice as dnd5e's `scaling`
  (`@scaling.increase`: the levels above the spell's own). dnd5e spends the slot; a Bonus Action activation also costs
  the Bonus Action. No slot left: not offered.

- **Paid by charges, as many as the player picks** (an extra die per charge): the rule's `activity` spends the item's
  uses with dnd5e's consumption scaling allowed (the activity sheet's Consumption: scaling allowed, a maximum such as
  `@item.uses.value`; as a wand's charges). Nothing in the rule turns it on. At a roll event the row picks the scaling
  value; at any other event the offer's row does. dnd5e spends the charges, and the rule reads the choice as dnd5e's
  `scaling` in its bonus formula, its actions and the effects it applies (`@scaling.value`: the number picked, from 1;
  `@scaling.increase`: those above the first). The rule's own `if` is decided before the choice: there `scaling` is
  still the use's (also `item.flags.dnd5e.scaling`). Tests 153.17, 153.18, 145.54.
  ```js
  // A check outside a use: 1d6 for each charge
  { id: "flourish", on: "roll.preResult", who: { is: "self" }, offer: "ask", activity: "chargeActivity000",
    if: "event.skill === 'prf'", do: [{ type: "bonus", kind: "add", formula: "(@scaling.value)d6", rolls: ["skill"] }] }
  // Damage on a hit: the activity's own damage added, its dice scaled by its damage part's scaling (no formula)
  { id: "shock", on: "roll.postResult", who: { is: "self" }, offer: "ask", activity: "chargeDamage0000",
    if: "event.kind === 'damage' && !!tags.result.hit", do: [{ type: "bonus", kind: "activity", rolls: "damage" }] }
  ```

  Example (Searing Smite, item rule; `M4KS57lcf4K6fUMU` is the spell's *Damage* activity):
  ```js
  { id: "smite", on: "roll.postResult", who: { is: "self" }, offer: "ask", activity: "M4KS57lcf4K6fUMU",
    if: "tags.use.attack === 'mwak' && !!tags.result.hit",
    do: [{ type: "bonus", kind: "activity", rolls: "damage" }] }
  ```

- **Each scaling value once a day** (each slot level, each number of charges): the rule's `scalingIf`, a condition
  tried for every value on offer with that value as `scaling`; a value it refuses is shown but can't be picked, and
  with none left the rule is not offered. What makes a value used is an effect the rule applies to its holder: the copy
  records the value it was applied at (`flags.midi-qol.scaling`), and lasts until the next new day (the effect's own
  `duration.expiry: "newDay"`: the calendar's sunrise or a rest that starts a new day, by DAE). Give the effect DAE's
  *Stacking* "multi" (one copy per value) and *Expiry Mode* Delete (`flags.dae.expiryMode: "delete"`), so a spent mark
  never lingers disabled. Once a day with no scaling is the same mark and `if: "!hasEffect(self, { effect: '<id>' })"`
  (Geas, Content test 218.116); `limit: { per: "day" }` counts midnight to midnight instead. Test 145.57.

  Example (Griffon's Saddlebag Lifeburst, item rule; `gsbLifeburst0000` is its heal, whose cost is a spell slot scaled
  by level, 1st to 3rd; `gsbLifeUsed00000` its *Level Used* effect):
  ```js
  { id: "lifeburst", on: "use.target.each", offer: "ask", activity: "gsbLifeburst0000", if: "!!outcome?.attack?.hit",
    scalingIf: "!self.actor.effects.some(e => e.active && e.flags?.['midi-qol']?.fromEffect === 'gsbLifeUsed00000' && e.flags['midi-qol'].scaling === scaling.value)",
    do: [{ type: "use", activity: "gsbLifeburst0000", to: "near", near: { within: 5, of: "target", max: 4, disposition: "ally", withSelf: true }, consume: false },
         { type: "effect", mode: "apply", what: "gsbLifeUsed00000", to: "self" }] }
  ```

- **Options that can't all be paid for are one choice**: nothing to write. A prompt's rows carry the pools they draw on
  (an action kind's budget, uses, a slot, a rule's `cost`); rows on one pool are ticked together only while it covers
  them, and are radio buttons when no two fit. A Bonus Action or reaction cost is offered only while one is left: no
  `limit` needed to stop a second one in a turn. Example: a paladin who knows Searing Smite and Shining Smite hits with a
  longsword; both are offered, as radio buttons, because each costs the one Bonus Action.

- **A level chosen in the prompt, the cost following it**: a roll-bonus contribution's `scaling` and `configure`
  (rollBonuses service). *Illustrative* (from test 153.2): an attack bonus whose row picks 1 to 3, read as
  `@bonus.scaling` (a module's or macro's contributor; a rule's `bonus` action has no `scaling`):
  ```js
  MidiQOL.services.register("rollBonuses", "my-module.surge", { kinds: ["attack"], for: () => [
    { id: "surge", label: "Surge", phases: ["preResult"], optional: true,
      effect: { kind: "add", formula: "@bonus.scaling" }, scaling: { max: 3 } }] });
  ```

- **An activity added to its owner's hit** (its own damage, use condition, save and effects on the weapon's card): a rule
  on the spell, `on: "roll.postResult"`, `who: { is: "self" }`, `offer: "ask"` (none: always, unasked, the lowest slot),
  the spell's `activity`, a `bonus` action `kind: "activity", rolls: "damage"`. Taken, the slot (and
  Bonus Action) is spent, the activity's damage is rolled at the slot's level as the use's other damage, its effects reach
  the target at that level and a concentration spell starts concentrating. The damage is doubled by a critical unless
  `critical: "never"`, and only if dnd5e's data allows it: the activity's `damage.critical.allow: true` (dnd5e's SRD
  pack ships Shining and Searing Smite with it off, the PHB's with it on; midi's SRD Items turn it on). From a macro:
  `workflow.addActivity(activity, { level, label })` (nothing is spent; `cast: true` to start a concentration spell
  concentrating). `mode: "replace"` on the action (typed in rule text; the form's select doesn't list it): its damage in
  place of the item's base damage part for the targets it applies to.

  Example: Searing Smite's rule under Paid by a spell is this recipe. Shining Smite and Divine Smite ship the same rule
  with their own activity (`dnd5eactivity000`, `dnd5eactivity200`); Divine Smite's extra die against a Fiend or Undead
  is the `unholy` rule on that activity (Damage added at a use-wide event).
  An action may carry its own `activity` and `if`, to pick between activities by target. *Illustrative* (`plainDamage00000`
  and `banefulDamage000` stand for two activity ids; the rule's `activity` is the first):
  ```js
  do: [
    { type: "bonus", kind: "activity", rolls: "damage", if: "!['fiend', 'undead'].includes(tags.target.type)" },
    { type: "bonus", kind: "activity", activity: "banefulDamage000", rolls: "damage", if: "['fiend', 'undead'].includes(tags.target.type)" }
  ]
  ```

- **A formula as a bonus on its owner's damage roll**: `on: "roll.postResult"`, `offer: "ask"`, the spell's `activity`,
  a condition on the roll (a roll bonus's condition sees the roll's single target), a `bonus` action `kind: "add"` with a
  `damageType`. An add of another damage type than the roll's is its own roll on the use's card (dnd5e's critical
  doubling applies); one of the roll's own type is merged into it. A bonus with a slot to
  choose is offered after the damage roll, never before it. *Illustrative* (a radiant smite whose dice grow with the slot;
  `spellDamage00000` stands for the spell's activity id):
  ```js
  { id: "radiant", on: "roll.postResult", who: { is: "self" }, offer: "ask", activity: "spellDamage00000",
    if: "event.kind === 'damage' && tags.use.attack === 'mwak' && !!tags.result.hit",
    do: [{ type: "bonus", kind: "add", formula: "(@scaling.increase + 2)d8", damageType: "radiant", rolls: "damage" }] }
  ```

- **What a roll's bonuses added, on the card**: automatic, for every bonus a use's attack, damage or save roll takes: a
  note on that roll's section, a spell with the level cast at. Not for a roll with no use card. Example: a longsword hit
  that takes Searing Smite at 2nd level shows "Searing Smite (2nd Level)" after the use's damage sections.

### A reaction to another creature's roll, decided by its save (cancel its advantage unless it saves)

A `near` rule at `roll.preRoll`, `offer: "reaction"`: its holder is asked before the d20, the reaction is spent, then
the rule's actions run. A `modifier` under a save's or a use's `ifFailed` joins the roll. `roller` names the creature
making the roll (the event's `source`, or its `target` when it saves against someone else's use). The rule is not
asked again by the save it makes.

```js
{ id: "equalize", on: "roll.preRoll", who: { is: "near", within: 30, of: "self" }, offer: "reaction",
  if: "event.mode === 'advantage' && event.kind === 'check'",
  do: [{ type: "save", by: "roller", ability: "cha", dc: 16, ifFailed: [{ type: "modifier", mode: "noAdvantage" }] }] }
```

An item's own save activity: `{ type: "use", activity: "<id>", to: "roller", consume: false, ifFailed: [...] }`.

## Areas

- **Something happens on entering, starting or ending a turn in the area**: an activity rule `on: "area.entered"`,
  `"area.left"`, `"area.turnStart"` or `"area.turnEnd"`. The activity needs `regionBehavior.enabled` (its settings say
  whom the area affects: `dispositionFilter`, `excludeSource`, `oncePerTurn`). The creature in the area is `target`, in
  an action's `to` and in a condition alike (`target.actor`), and `source` is the creature that placed the area; `use` of
  an activity is the area's use on it, at the level cast.

  Example (Spirit Guardians' *Cast Spell* activity; `spirit-guardians-save` is the identifier of its *Spirit Guardians
  Save* activity, from the name):
  ```js
  { id: "guardians", on: ["area.entered", "area.turnEnd"], do: [{ type: "use", activity: "spirit-guardians-save" }] }
  ```
  Contrast, an effect while inside rather than a use (Silence; `mqsSilenceZone00` is the item's *Silenced* effect).
  Applied on entry with no condition, it is removed on leaving and when the area goes (dnd5e's apply-effect behaviour):
  ```js
  { id: "silenced", on: "area.entered", do: [{ type: "effect", mode: "apply", what: "mqsSilenceZone00", to: "target" }] }
  ```
  Older items keep the first form, `regionBehavior.rules: [{ trigger: "entry" | "turnStart" | "turnEnd", action:
  "useActivity", targetId: "<activity id>" }]`; it still runs, and the Rules tab offers to convert it (Stinking Cloud,
  converted: `{ id: "cloud", on: "area.turnStart", do: [{ type: "use", activity: "pyaS54TcG7kx15V2" }] }`, its *Start of
  Turn Save*).

- **Something happens per distance moved through the area**: `on: "area.moved"`, raised for each move into or within it
  with `event.travelled`, the feet travelled inside (teleports not counted; `event.forced` for forced movement). Make the
  activity a utility activity so casting deals nothing.

  Example (Spike Growth's Cast activity):
  ```js
  { id: "spikes", on: "area.moved",
    do: [{ type: "damage", formula: "(2 * floor(@event.travelled / 5))d4", damageType: "piercing", to: "target" }] }
  ```

- **A creature can't enter (or leave) the area**: `abort` in an `area.entered` (or `area.left`) rule. Foundry stops the
  move at the area's edge (its region events split a move there) and midi puts the creature back on the move's previous
  waypoint, outside (or inside). `event.moved` is false for a creature there as the area appeared (`event.appeared`) and for one the area moved onto
  (neither set: Antilife Shell ends when its caster moves the barrier onto a creature; at `area.left` with
  `event.moved` false the area moved off it); `event.teleported` is true for a teleport, which never passes the edge
  (a barrier stops a push, not a teleport: `event.moved && !event.teleported`); `event.forced` is true
  for a push or a teleport, which a rule usually lets through. Effects the area gives (`effect` at `area.entered`) carry
  the cast's choices, so their rules read `choices.<id>` too.
  The step back is not an entry or exit of its own: no rules run for it, and an effect the area gave on entry stays on
  a creature turned back from leaving (Control Water's whirlpool: `area.left` aborts unless it has pulled away).

  Example (Magic Circle's cast; `types` its choice of creature types, `multi`; the reversed cast uses `area.left`):
  ```js
  { id: "barred", on: "area.entered",
    if: "event.moved && !event.forced && isA(target, choices.types ?? [])",
    do: [{ type: "abort" }] }
  ```

- **Moving through the area costs more**: no rule. The activity's area behaviours (dnd5e's list, beside Difficult
  Terrain) take *Modify Movement Cost*, with a multiplier; midi adds it, and the area gets Foundry's movement cost
  behaviour for every movement action. Example (Plant Growth's Overgrowth): `behaviors: [{ type: "movementCost",
  config: { multiplier: 4 } }]`. Its duration is permanent (`units: "perm"`), so the area stays until removed.

- **When the area ends**: `on: "area.ended"`; `to: "area"` uses an activity on the creatures in it as it ended.

  Example (Delayed Blast Fireball; `dbfTriggerExpl00` is its explosion activity):
  ```js
  { id: "explode", on: "area.ended", do: [
    { type: "effect", mode: "remove", what: { origin: "this item" }, to: "self" },
    { type: "use", activity: "dbfTriggerExpl00", to: "area" }] }
  ```
  The first action ends the spell with its area: what the item applied to its caster (the concentration on it, its
  Charging effect) and no other concentration, before the explosion, so the caster's own blast asks for no
  concentration save. Removing `concentrating` instead would end whatever the caster concentrates on by then.

- **A count kept on the area**: `counter` with `where: "area"`, kept on the event's area (at an area event) or on the areas
  the effect's applying activity placed. The area's rules read it at `area.ended` as `counts.<name>` (or
  `event.area.counts.<name>`; the other area events don't carry the area's counts); a use the area makes with
  `to: "area"` reads it as `@trigger.area.counts.<name>`.

  Example (Delayed Blast Fireball: the caster's effect charges the bead each turn; the explosion activity's damage is
  `(12 + @trigger.area.counts.charge)d6`):
  ```js
  { id: "charge", on: "turnEnd", do: [{ type: "counter", name: "charge", add: "1", where: "area" }] }
  ```

- **A heavily obscured area**: the activity's `regionObscures: { enabled: true, seeThrough: [<detection mode ids>] }`.
  Every other detection mode's line of sight into, out of or through the area fails (core's detection test, so the map
  and midi's unseen attacker/target rules agree); the ground inside stays visible. Example (Fog Cloud, Sleet Storm,
  Stinking Cloud): `regionObscures: { enabled: true, seeThrough: ["blindsight", "feelTremor"] }` (Blindsight and
  Tremorsense see through). Contrast, magical Darkness is a darkness source instead (`regionLight.negative`, below),
  which also darkens the map and which Devil's Sight and Truesight see through with CAT.


- **A condition that resists being cured, or that a creature refuses**: four events, the `-ing` ones before and
  refusable with `abort`, the others after.
  - `gainingCondition` (the creature's rules, `event.status`): a use's effects and statuses and a rule's `effect`
    action ask before giving it a condition; refused, the effect that would give it isn't applied. A condition given
    any other way (by hand, another module) is not asked about.
  - `gainsCondition`: it has the condition (`event.status`, `event.effect`).
  - `losingCondition` (the rules of each effect that gives the condition, `event.status`): raised when a rule ends
    the condition (`effect` remove of a status, or of a filter that names statuses). Refused by any of them, nothing
    is ended. Contagion: `{ id: "resists", on: "losingCondition", if: "event.status === 'poisoned'", do: [{ type:
    "save", ability: ["con"], dc: "@origin.dc", to: "self", ifFailed: [{ type: "abort" }], ifSaved: [{ type: "end" }] }] }`.
  - `losesCondition`: no effect of its own gives it the condition any more (`event.status`, `event.effect`).

- **A lightly obscured area**: a reminder only. The area's rule applies one of the item's effects carrying the status
  `lightlyObscured` (`{ on: "area.entered", do: [{ type: "effect", mode: "apply", what: "<effect id>", to: "target" }] }`;
  Insect Plague). Nothing is changed for its creature: when a Search finds or misses it, the GM's confirmation and log
  name the effect beside its DC, and the GM unticks the finds that should not stand.
- **One creature at a time, and other questions about what a casting has applied**: `applied(effect)` in a condition
  is how many creatures have that effect of the rule's item (its id or its name) from this casting. Read from what the
  casting's own effect keeps (the caster's concentration, else the effect lasting the spell's duration), so no other
  creature is looked at; an effect an area's activity applies is kept there. Example (Conjure Elemental: "if the spirit
  has no creature Restrained"): `if: "!applied('Restrained by the Spirit') && canSee(source.actor, target.token)"`.
- **An area's turn rules are judged as the turn begins (or ends)**: before the creature's own rules run, on how things
  stood then; they act when core raises the area's turn event, after those rules and after effects ending at that
  boundary are gone. A creature whose own turn-start rule frees it from a spell is not caught by that spell's area in
  the same turn start. A check that must hold when the rule acts goes on the action (a `use`'s `condition`).
- **An area placed without asking**: the activity's *Place the template* (`midiProperties.templatePlacement`):
  `default` (the player places it; an emanation goes on the caster), `caster`, `target` (its first target), or `area`
  (the area already placed by the use that set this activity off). Placed there centred, squares included, and then
  as any placed template is: recorded, cleaned up, its creatures targeted and its area's rules attached. A point given
  to the use (a rule's `place: "area"`, `templateLocation` from code) is the same placement. A second area around a
  first (Conjure Elemental: the spirit's 10-foot space the player places, and the 20 feet around it): the second
  activity has `templatePlacement: "area"` and its own area rules, and a rule at the cast's `use.end` uses it,
  `{ type: "use", activity: "<id>", consume: false, configure: false }`. It is handed the cast's damage type (a
  damage part with several types: asked once, as the first area is made), and both areas end with the concentration.

- **A trap: the area goes off once, in a bigger area of its own** (Glyph of Warding's explosive rune): `use` with
  `place: "area"` uses an area activity with its own template placed at the event's area's centre, as a trap's use
  (nothing asked, nothing consumed, the stored damage type and level); its targets are those inside that template.
  `end` at an area's event ends the area. `event.moved` (area.entered) is false for a creature there as the area
  appeared. The cast's choices (`midiChoices`) are kept on the area (`flags.midi-qol.choices` on the region, as on an
  effect): its rules read `choices.<id>` and its uses are given them. `regionVisibility: 1` (GAMEMASTER) hides the area
  however it was placed. A multi-type damage part of a used activity is chosen once at the cast (the area's damage type).

  Example (Glyph of Warding's *Inscribe Explosive Rune* activity, a 5-foot-radius circle; `dnd5eactivity100` is the
  *Explosive Rune* save, a 20-foot-radius sphere; `creatures` its choice of creature types, `multi`):
  ```js
  { id: "explode", on: "area.entered",
    if: "event.moved && (!choices.creatures?.length || isA(target, choices.creatures))",
    do: [{ type: "use", activity: "dnd5eactivity100", place: "area" }, { type: "end" }] }
  ```
  From code: `completeActivityUse(activity, { midiOptions: { templateLocation: { x, y, removeDelay? } } })` is the same
  awaitable trap use (a TrapWorkflow run as any use is).

- **The caster isn't affected by its own area**: `"-self"` in the target's `affects.special`. Example (Entangle: "each
  creature other than you"): `system.target.affects.special: "-self"`.

- **Light or darkness over the area**: the activity's `regionLight: { enabled, bright, dim, negative }`.

  Example (Daylight): `regionLight: { enabled: true, bright: 60, dim: 120 }`. Contrast, a darkness source (Darkness):
  `regionLight: { enabled: true, negative: true, bright: 15, dim: 15 }`.

- **A caster inside its own area** saves too; a failure that incapacitates it ends its concentration and every effect
  depending on it. Example: Hypnotic Pattern placed over its own caster can end itself. Tests place such areas away from
  the caster.

- **An area centred on one creature or object, following it** (Daylight cast on an object, a light on an ally): an
  emanation (`target.template.type: "radius"`) with a range of Self (`range: { override: true, units: "self" }`, so it
  is placed at once), `target.affects: { type: "creature", count: "1" }`, `midiProperties.autoTargetAction: "none"` (the
  area doesn't replace the target with the creatures in it) and `regionBehavior.attachToken: "target"`. The player
  targets the creature before casting, or a use is given it (`completeActivityUse`'s targets: an area that doesn't
  auto-target keeps them); the emanation is seated on it and moves with it. Nothing new to write.

  Example (Daylight's *Daylight (Object)* activity, `mqsDaylightObjct`: the light behaviour on that emanation).

## Summoned creatures and senses

- **Rules on a summoned creature**: dnd5e's summon creates its actor (dnd5e's actors24) with its features; an overlay on
  a feature, narrowed with `itemIds: ["<the feature's id>"]` when the identifier is generic, carries the rule. Something
  happening around it: `who: { is: "near", within: 5, of: "self" }`.

  Example (Flaming Sphere's sphere, the *Flames* overlay; `dnd5eactivity000` is the feature's save activity):
  ```js
  { id: "flames", on: "turnEnd", who: { is: "near", within: 5, of: "self" },
    do: [{ type: "use", activity: "dnd5eactivity000", to: "target" }] }
  ```

- **Ending what a thing depends on, and whoever holds it**: `effect remove` with `what: "dependsOn"` ends the effect
  the rule's thing depends on (dnd5e's `flags.dnd5e.dependentOn`): the rule's own effect or item, the event's area,
  else its creature's token (a summoned creature: the summoner's concentration, or the effect midi gives the summoner
  for the spell's duration under *Auto remove summoned creatures*; with that setting off a summoned token depends on
  nothing and the action does nothing). It needs no `to`: the effect is found wherever it is, and what depends on it
  goes with it, as when the spell ends. `sustainer` is the creature holding that effect: a `to` for any action, and a
  creature in conditions (`sustainer.token.disposition`). A summoned creature's own disposition may be Secret (dnd5e's
  Guardian of Faith), so "an enemy" is tested against its sustainer's side (`near.isAlly` is by the creature's own).

  Example (Guardian of Faith's guardian, the *Guarded Area* overlay: each save's damage comes off the feature's 60 uses,
  and when they are spent the summoning ends and the guardian is removed):
  ```js
  { id: "guard-turn", on: "turnStart", who: { is: "near", within: 10, of: "self" },
    if: "self.identifiedItems['guarded-area']?.uses?.value > 0 && (near.token?.disposition ?? 0) * (sustainer?.token?.disposition ?? 1) < 0",
    do: [{ type: "use", activity: "dnd5eactivity000", to: "target" }] }
  { id: "pool", on: "use.target.each", do: [{ type: "update", document: "item", field: "system.uses.spent",
      value: "min(60, @item.uses.spent + @outcome.damage.hp + @outcome.damage.temp)" }] }
  { id: "spent", on: "use.completed", if: "self.identifiedItems['guarded-area']?.uses?.value <= 0",
    do: [{ type: "effect", mode: "remove", what: "dependsOn" }] }
  ```
- **A summoned creature that disappears at 0 hit points**: the `dismiss` action removes the rule's creature's token
  (`to` for another's), never its actor. Only that token goes: other creatures from the same cast and the caster's
  effect stay, and when the last thing depending on that effect is dismissed the effect ends too (the concentration,
  or midi's summon effect). The rule travels on an effect of the spell listed in the summon activity's applied
  effects: dnd5e copies those onto every creature the activity summons, whatever the stat block, so no overlay per
  creature is needed, and a summon that should stay at 0 hit points does not list it. The token is deleted behind the
  actor's queued effect changes, so midi's Dead status at 0 hit points is not sent for a token already gone.
  Example (Giant Insect, the spell's *Summoned* effect; tests 215.24 with two creatures, Content 218.102):
  ```js
  { id: "gone", on: "droppedToZero", do: [{ type: "dismiss" }] }
  ```

- **Seeing invisible creatures**: an effect turns on core's detection mode. The token shows the invisible creature and
  midi's visibility checks drop the invisibility Advantage/Disadvantage (under `RAW2014` an attack on an Invisible
  creature keeps its Disadvantage whatever the attacker sees). Blindsight and Truesight also see them but give more.
  Tests of invisibility need midi's `optionalRules.invisAdvantage` set to `RAW2024` or `RAW2014` (the test world has
  `none`).

  Example (See Invisibility's effect changes):
  ```js
  [
    { key: "token.detectionModes.seeInvisibility.enabled", type: "override", value: "true" },
    { key: "token.detectionModes.seeInvisibility.range", type: "upgrade", value: "9999" }
  ]
  ```

## Action economy

midi's economy service (`services/economy/`, `MidiQOL.economy`) counts each creature's action, Bonus Action and
Reaction per turn on a window effect (the Reaction's and Bonus Action's are the markers), and refuses or warns on a
use that has none left. Reactions and Bonus Actions are counted only as the `enforceReactions` / `enforceBonusActions`
settings say; the action is always counted, and refused or warned as `enforceActions` says.
Items change it with effect changes and rules, not code:

- **Budgets**: effect changes on `flags.midi-qol.actions.<budget>`, numbers starting at 1, 0 meaning none: `actionsMax`,
  `bonusActionsMax`, `reactionsMax`, `attacksMax` (the Attack action's attacks).

  Example (Stinking Cloud's *Stinking Poison*: no action and no Bonus Action):
  ```js
  [
    { key: "flags.midi-qol.actions.actionsMax", type: "override", value: "0" },
    { key: "flags.midi-qol.actions.bonusActionsMax", type: "override", value: "0" }
  ]
  ```

- **A limit against a feature that raises it**: the limit must apply after the raise. Example (Extra Attack) raises
  `attacksMax` with an upgrade, in the initial phase (a change's default; 40 is an upgrade's default priority):
  ```js
  { key: "flags.midi-qol.actions.attacksMax", type: "upgrade", value: "2", priority: 40 }
  ```
  Contrast (Slow's *Slowed*): an override of 1 in the final phase. Core applies every initial-phase change before any
  final-phase one, so it wins whatever else the creature has (within one phase an override's default priority, 50,
  also puts it after an upgrade):
  ```js
  { key: "flags.midi-qol.actions.attacksMax", type: "override", value: "1", phase: "final" }
  ```

- **When a budget resets**: `flags.midi-qol.actions.reactionsReset` (`eachTurn`, `rest`, `never`; unset, or any other
  value, is the default: at the start of the creature's turn); `actionsReset` / `bonusActionsReset` likewise. Whatever
  the flag, a rest gives all three back, and so does time passing while the creature is out of combat (for `rest` and
  `never`: the creatures on the GM's scene).
  *Illustrative* (a creature that gets its reaction back every turn, anyone's):
  `{ key: "flags.midi-qol.actions.reactionsReset", type: "override", value: "eachTurn" }`.

- **One kind or the other, not both**: a rule on the effect, `on: "use.configure"`, `who: { is: "self" }`, `if` the use's
  activation is one kind while `self.economy.used` shows the other spent → `abort`. `self.economy` in conditions:
  `used` and `left` (`action`, `bonus`, `reaction`), `movement` (spent, allowed, remaining, dashes).

  Example (Slow, on *Slowed*):
  ```js
  { id: "one-action", on: "use.configure", who: { is: "self" },
    if: "(tags.use.activation === 'bonus' && self.economy?.used?.action) || (tags.use.activation === 'action' && self.economy?.used?.bonus)",
    do: [{ type: "abort", reason: "Slowed: an action or a Bonus Action this turn, not both" }] }
  ```

- **A use that costs something else**: when only the kind changes, a rule's `change` of the use's `activation` is
  enough, no code. Example: Quickened Spell's rule changes the cast's activation to `bonus` (below), and the economy
  then charges the Bonus Action rather than the action. A cost worked out in code is a cost contributor
  (`MidiQOL.economy.costContributors.register`; midi's multiattack is the one registered); a kind of its own (a
  module's): `MidiQOL.economy.registerKind`.

- **Attacks granted outside the Attack action** (Flurry of Blows, Two-Weapon Fighting): `{ type: "grantAttacks", count,
  filter?, kind?, spends? }` (`filter`: weapon, unarmed or light; `kind`: the action, Bonus Action or Reaction they are
  made in, default the use's). From code: `MidiQOL.economy.grantAttacks`.

  Example (Monk's Focus, on its *Flurry of Blows* activity: two Unarmed Strikes, apart from the Attack action's count):
  ```js
  { id: "flurry-of-blows", on: "use.end", do: [{ type: "grantAttacks", count: 2, filter: "unarmed" }] }
  ```

- **A creature spends its action, Bonus Action or Reaction** (one an effect forces): `{ type: "spend", kind, to }`
  (`kind`: action, bonus, reaction; `to` default the bearer). It succeeds when each had it left, so what depends on it
  goes in `then`. Counted only as the enforce settings say (untracked: a success, unless the creature's budget for that
  kind is 0).

  Example (Dissonant Whispers: a target that fails flees using its Reaction, and stays without one):
  ```js
  { id: "flee", on: "use.target.saveFailed", do: [{ type: "spend", kind: "reaction", to: "target",
    then: [{ type: "move", push: "@target.attributes.movement.walk", from: "source", to: "target" }] }] }
  ```

### A feature that grants an action (Cunning Action, a monster's bonus-action Hide)

No copy of the action in the feature: its activity costs what the feature costs (a bonus action), and its rule takes
the action from the catalogue (`MidiQOL.genericActions.list()`), already paid for.
```js
{ id: "cunning-hide", on: "use.end", do: [{ type: "act", action: "midi-qol.hide" }] }
{ id: "cunning-dash", on: "use.end", do: [{ type: "act", action: "midi-qol.dash" }] }
```
The action is carried out the way the GM chose for it (Config, the action providers box: built in, or the creature's
own Hide / Search item), with its own refusals (nowhere to hide, out of reach) and nothing more spent: a use the
provider makes for it costs no action either (`workflowOptions.costPaid`). `to` names what it acts on, for an action
that acts on something (`{ type: "act", action: "midi-qol.helpAttack", to: "target" }`). `then` / `else`: done, or
refused. There is no `{ type: "hide" }` and no `{ type: "search" }` reading a use's check any more: the Hide and
Search actions roll their own checks.

**Grapple and Shove** from an item (an Unarmed Strike's options, a weapon that shoves on a hit): `midi-qol.grapple` and
`midi-qol.shove` with `to: "target"`, at an event that has a target (`use.target.each`, `use.target.hit`; not
`use.end`). They spend one attack of the Attack action themselves, so the activity that offers them is free.
```js
{ id: "grapple", on: "use.target.each", if: "use.activity?.id === '<the Grapple activity>'", do: [{ type: "act", action: "midi-qol.grapple", to: "target" }] }
```

### Reacting to an action a creature takes (a sentry that notices a Hide)

The event `acts` is raised after a generic action is done: `source` is the creature that acted, `target` the creature
it acted on (when it acted on one), `event.action` the action's id, `event.provider` what carried it out (absent for
the built in way).
```js
// The creature's own rule (an item's rule with no who is its owner's here)
{ id: "after-hide", on: "acts", if: "event.action === 'midi-qol.hide'", do: [{ type: "effect", mode: "apply", what: "…", to: "self" }] }
// A watcher: any creature within 60 ft of the rule's creature that takes the Hide action
{ id: "sentry", on: "acts", who: { is: "near", of: "self", within: 60 }, if: "event.action === 'midi-qol.hide' && !near.isAlly", do: [...] }
```

### An activity that takes time (it lasts until it is done or dropped)

No engine concept: an effect on the creature, applied when the activity starts, that says everything.

- **How long**: the effect's duration. It ends as world time passes.
- **Dropped**: DAE special durations. *Combat Starts* and *Joins Combat* (a fight), *Turn Action* and *Bonus Action*
  (it takes an action: uses and generic actions both end them), *Is Moved* (it walks off). Give it *Expiry Mode* Delete so it is deleted, not marked
  expired, whatever the world's settings.
- **The result, only when the time ran out**: the effect's own rule (the effect's `flags.midi-qol.entries`, not a
  change, which would be its bearer's rule) on `ended`, with `if: "event.expired"`. `event.reason` is DAE's expiry
  reason (`duration-expired:…` when time ran out; `combat-start`, `join-combat`, `midi-qol:Turn Action`… otherwise).
- **Something as its time passes**: the effect's own rule on `timePassed`, raised each time the world's clock advances
  while the effect lasts. `event.minutes` is the whole minutes of its time completed by the advance (30 seconds twice:
  0, then 1; ten minutes at once: 10; never beyond its duration). The `ended` rule runs after the last `timePassed` one.

Example (Midi QOL World's Searching: 10 minutes, a check each minute, a line at the end; its Searching thoroughly is 20
minutes with the one rule `{ on: "ended", if: "event.expired", do: [{ type: "search", take: "20" }] }`):
```js
{
  duration: { value: 10, units: "minutes" },
  flags: {
    dae: { specialDuration: ["combatStart", "joinCombat", "Turn Action", "Bonus Action", "isMoved"], expiryMode: "delete" },
    "midi-qol": { entries: [
      { id: "searching", on: "timePassed", if: "event.minutes > 0", do: [{ type: "search", rolls: "@event.minutes" }] },
      { id: "searched", on: "ended", if: "event.expired", do: [{ type: "tell", to: "all", text: "Has finished searching." }] }
    ] }
  }
}
```
`{ type: "search", rolls: N }` makes N checks with each skill allowed for searching, with no check message; the best
counts and only a find is said. `{ type: "search", take: 20 }` makes no check: 20 plus each skill's bonus. Midi's
Search, out of combat, gives the searcher the status with id `searching` when one is defined (`CONFIG.statusEffects`),
as an ordinary effect, in place of a check. Add or remove a status by id (`CONFIG.statusEffects.searching = …`,
`delete CONFIG.statusEffects.searching`), never with `splice`: Foundry 14's list drops the id of every status after
one spliced out, and `ActiveEffect.fromStatusEffect` then fails for them.

To stop the creature acting meanwhile instead of letting an action end the effect, there is no rules-only way out of
combat: budgets (`flags.midi-qol.actions.actionsMax` override `0`) are only enforced in a fight.

## Choices made as a spell is cast (Metamagic)

The Sorcerer's Metamagic options are overlays (`overlays/Classes/Sorcerer/Metamagic Options`), one rule each, on the
feature's identifier. The patterns carry over to any "pay something to change this use" feature (manoeuvres). The
options chosen as the spell is cast share this frame (Quickened Spell shown; each has its own `cost.amount`, and the
shipped `cost` also has a `label`). Empowered and Seeking are offered after a roll instead (`offer: "ask"`,
`stacks: true`, no `groupLimit`):

```js
{ id: "quickened", who: { is: "self" }, offer: "casting", group: "metamagic",
  groupLimit: "self.actor.items.some(i => i.identifier === 'sorcery-incarnate') && hasEffect(self.actor, 'innate-sorcery') ? 2 : 1",
  cost: { amount: 2, from: ["metamagic-adept", "font-of-magic"] },
  on: "use.configure", if: "tags.use.kind === 'spell' && tags.use.activation === 'action'",
  do: [{ type: "change", activation: "bonus" }] }
```

- **Offered in the cast dialog**: `offer: "casting"` puts the rule in dnd5e's usage dialog as a use option (a section per
  `group`; the small prompt when no dialog shows). Choosing it pays; a `use.configure` rule then runs on the use's copy
  before anything is consumed and before the Bonus Action / Reaction checks. Example: Quickened Spell, above.
- **Offered after a roll**: `offer: "ask"` at the event; `stacks: true` lets it go with another Metamagic already chosen.
  Example (Seeking Spell; its `group`, `cost` and `if` not shown): `{ id: "seeking", offer: "ask", on: "use.missed",
  stacks: true, do: [{ type: "bonus", kind: "reroll", keep: "new", rolls: "attack" }] }`.
- **One per spell**: `group: "metamagic"` + `groupLimit` (a formula). Example: the frame's `groupLimit`, 2 with Sorcery
  Incarnate while Innate Sorcery is on, else 1.
- **Paid from a pool**: `cost: { amount, from: [<identifiers>] }`, the items whose uses pay; an asked offer is shown only
  while their uses left cover it, and a cast-dialog option is listed disabled. Example: the frame's `cost`, Metamagic Adept's uses, then Sorcery Points (`font-of-magic`).
- **Changing the use**: a `change` action at `use.configure` alters the use's own copy of the spell (the item is
  untouched). In a formula `@value` is the current value of the thing changed. Each option below is the frame above
  with its own `if` (when it is offered) and `do`; the two are shown in full.
  `use.configure` runs before the slot is chosen: `tags.use.spellLevel` is 0 there. A rule that needs the level cast at
  reads it at `use.targeted` or later.

  **Quickened** (a spell cast with an action is cast with a Bonus Action):
  ```js
  if: "tags.use.kind === 'spell' && tags.use.activation === 'action'",
  do: [{ type: "change", activation: "bonus" }]
  ```

  **Distant** (a touch spell reaches 30 feet; a range in feet is doubled). Two changes, each with its own `if`, so
  exactly one of them runs:
  ```js
  if: "tags.use.kind === 'spell' && (use.activity.range.units === 'touch' || (use.activity.range.units === 'ft' && use.activity.range.value >= 5))",
  do: [{ type: "change", range: { units: "ft", value: 30 }, if: "use.activity.range.units === 'touch'" },
       { type: "change", range: "@value * 2",               if: "use.activity.range.units === 'ft'" }]
  ```

  **Extended** (a duration of a minute or longer is doubled, to at most 24 hours; and the caster has Advantage on
  saves to keep concentration on it). `@value` is a count of the duration's own unit, so the 24-hour limit is a
  different number for each unit and there is one change per unit. The Advantage is not a change to the use: it is an
  effect on the caster, so the rule also listens at `use.end` and applies it there. Each action's `on` keeps it to one
  of the rule's two events.
  ```js
  on: ["use.configure", "use.end"],
  if: "tags.use.kind === 'spell' && (['minute', 'hour', 'day'].includes(use.activity.duration.units) || (use.activity.duration.units === 'round' && use.activity.duration.value >= 10))",
  do: [{ type: "change", on: "use.configure", duration: "min(@value * 2, 14400)", if: "use.activity.duration.units === 'round'" },
       { type: "change", on: "use.configure", duration: "min(@value * 2, 1440)",  if: "use.activity.duration.units === 'minute'" },
       { type: "change", on: "use.configure", duration: "min(@value * 2, 24)",    if: "use.activity.duration.units === 'hour'" },
       // Only for a concentration spell: the overlay's own effect "Extended Spell: Concentration", put on the caster
       { type: "effect", mode: "apply", on: "use.end", if: "use.item.system.properties.has('concentration')",
         what: "mqeExtConcentr00", to: "self", dependsOn: "concentration" }]
  ```
  `what` is the id of an effect the overlay carries. That effect has one change, `system.attributes.concentration.roll.mode`
  add 1, which is how dnd5e records Advantage on concentration saves. `dependsOn: "concentration"` ties the effect to
  the concentration this cast started, so it ends when that concentration ends and does not carry over to the caster's
  next spell.

  **Subtle** (cast without Verbal or Somatic components, and without Material ones unless they are consumed or have a
  cost). `components` lists the components taken off the use:
  ```js
  if: "tags.use.kind === 'spell' && (['vocal', 'somatic'].some(c => tags.use.properties.has(c)) || (tags.use.properties.has('material') && !tags.use.costlyMaterial))",
  do: [{ type: "change", components: ["vocal", "somatic"] },
       { type: "change", components: ["material"], if: "!tags.use.costlyMaterial" }]
  ```

  **Twinned** (a spell that targets one more creature when cast with a higher slot targets one more, without the
  slot). `tags.use.targetsScale` is true for such a spell; the change casts it one level higher, which is what adds
  the target, and the slot spent stays the one chosen:
  ```js
  if: "tags.use.kind === 'spell' && tags.use.targetsScale",
  do: [{ type: "change", spellLevel: "+1" }]
  ```

  Everything `change` can alter, and at which events, is in the wiki's action reference (`change`).
- **Choosing creatures**: `choose: { kind: "targets", max }` at `use.saves`, then `to: "choices.<rule id>"`
  limits each action to the chosen ones. `keep: true` makes the choice go with the cast: to the areas the use placed,
  for as long as each lasts (a creature entering Spirit Guardians later), and to the uses it launches (a Then
  activity, a rule's `use`, a chain's leap), which take it by themselves, already paid. A new cast starts without it.

  Example (Careful Spell: chosen creatures succeed, and take no damage where the save halves):
  ```js
  { id: "careful", on: "use.saves",
    choose: { kind: "targets", max: "max(1, @self.abilities.cha.mod)", keep: true },
    do: [{ type: "modifier", mode: "success", rolls: "save", to: "choices.careful" },
         { type: "damageChange", stage: "complete", multiplier: 0, to: "choices.careful", if: "(workflow.saveActivity ?? use.activity).damage?.onSave === 'half'" }] }
  ```
  Contrast (Heightened Spell: one chosen creature saves at Disadvantage):
  `choose: { kind: "targets", max: 1 }`, `do: [{ type: "modifier", mode: "disadvantage", rolls: "save", to: "choices.heightened" }]`.
- **Choosing a damage type**: `choose: { kind: "damageType", options }`, then `change` `retype: { from, to:
  "@choices.<rule id>" }`. Example (Transmuted Spell, at `use.damageRolled`): `choose: { kind: "damageType", options:
  ["acid", "cold", "fire", "lightning", "poison", "thunder"] }`, `do: [{ type: "change", retype: { from: ["acid", "cold",
  "fire", "lightning", "poison", "thunder"], to: "@choices.transmuted" } }]`.
- **Rerolling dice**: `bonus` `kind: "reroll"`. Example (Empowered Spell, at `use.damageRolled`): `{ type: "bonus", kind:
  "reroll", dice: "choose", max: "max(1, @self.abilities.cha.mod)", keep: "new" }` (the caster picks the damage dice).
  Contrast, Seeking Spell above rerolls the attack (`rolls: "attack"`).

- **Creatures set apart before a use has targets**: a rule at `use.configure` with `choose: { kind: "creatures" | "allies"
  | "enemies", min: 0 }` and `do: [{ type: "designate", to: "choices.<rule id>" }]`. It is asked in the target
  confirmation; a use that confirms no targets (`workflowOptions.targetConfirmation: "none"`) is not asked and takes
  those it starts with. The chosen are `target.chosen` in the activity's target condition (`!target.chosen`) and in the
  rules of the area it makes, for as long as the area lasts. A caller gives the answer as
  `workflowOptions.choices: { "<rule id>": [uuids] }`.

  Example (the Spirit Guardians overlay; `tevaatMC9LZxVPLS` is the spell's *Cast Spell* activity):
  ```js
  { id: "unaffected", on: "use.configure", if: "use.activity?.id === 'tevaatMC9LZxVPLS'",
    choose: { kind: "allies", min: 0, label: "Spirit Guardians: creatures not affected" },
    do: [{ type: "designate", to: "choices.unaffected" }] }
  ```

## Limits and checks midi already has

- **A spell's components fail**: `flags.midi-qol.fail.spell.<component>` (`vocal`, `somatic`, `material`, `all`); its
  value is a condition checked at the cast.

  Example (Silence's *Silenced*: a spell with a Verbal component always fails):
  `{ key: "flags.midi-qol.fail.spell.vocal", type: "override", value: "1" }`. Contrast, a chance (Slow's *Slowed*: a
  somatic spell fails one time in four): `{ key: "flags.midi-qol.fail.spell.somatic", type: "override", value:
  "random() < 0.25" }` (DAE's approved expressions refuse `new`; names fall back to `Math`).

- **Only creatures that can see something**: the activity's `midiProperties.targetCondition` filters the area's
  creatures before the save. `seesPoint(creature, point)` uses midi's `canSeePoints`: the creature's own senses, walls
  and darkness, so a Blinded creature, one behind a wall or one in magical darkness without the sense for it fails. A
  creature filtered out is not a target: no save, no effect. Seeing a creature instead: `canSee(target, source)`.

  Example (Hypnotic Pattern: only creatures that see the pattern save; tested by 218.51):
  `midiProperties.targetCondition: "seesPoint(target, workflow?.template?.object?.center)"`.

## Formulas

- **What `self`, `source` and `target` are in a condition**: a view of the creature's token with `uuid`, `name`, `actor`
  and `token` (the token document), not the document itself: `target.disposition` and `target.document` are empty.
  A hostile creature is `target.token?.disposition !== self.token?.disposition`; the distance helpers take the uuids
  (`checkDistance(source.uuid, self.uuid, 5)`; given the views they answer false, so a reaction rule is never offered).
  A list is ordered with `toSorted` (`sort` changes its list and is refused). Found by play tests of Griffon's Saddlebag
  items (Midnight Smoke, Hrethi Cloak of Shielding, Great Owl's Crown).

- **Light where a creature stands**: `light(self)`, `light(target)`: `"bright"`, `"dim"` or `"dark"` (inside darkness:
  dark), on the scene the client running the rule is viewing. Example: `if: "light(target) !== 'bright'"`.
- **The dice of a roll**: `dice.faces(roll, size?)` is the numbers showing on the dice that count (of `size` faces, or
  all): of a roll or rolls (`workflow.damageRolls`), or of a rule's named damage by its `as` name.
  `dice.duplicates(roll, size?)` is whether two show the same. Example (a rule's `1d8` cold `as: "frost"` showing
  7 or 8): `if: "dice.faces('frost', 8).some(f => f >= 7)"`.
- **Whether the attack had advantage**: `outcome.attack.mode` is `"advantage"`, `"disadvantage"` or `"normal"` (both
  cancel to normal), read from the attack roll itself (dnd5e's `advantageMode`). Example:
  `if: "outcome?.attack?.hit && outcome.attack.mode === 'advantage'"`.
- **Where a target's outcome comes from** (`outcome` at an event about a target, `outcomes[<token uuid>]`,
  `MidiQOL.outcomes(workflow)`). Each field is worked out when read. Checked by probe (2026-12-24: an attack with
  Advantage redirected to another target, and a save for half damage; the values in flight, from a workflow rebuilt
  from its card, and after a page reload were identical; midi tests 229.14 pins `mode`):

  | Field | Read from | Survives a rebuild from the card | Survives a reload |
  |---|---|---|---|
  | `attack.hit` | the use's hit targets (kept on the card) | yes | yes |
  | `attack.critical`, `attack.fumble` | the use's critical and fumble (its attack state on the card): the use's, the same for every target | yes | yes |
  | `attack.mode` | the attack roll's `options.advantageMode` (the roll is on the card) | yes | yes |
  | `attack.natural`, `attack.total` | the attack roll: its kept d20, its total | yes | yes |
  | `attack.ac`, `attack.by` | the card's target entry (the AC the attack was checked against); `by` is total less AC | yes | yes |
  | `save.success`, `save.critical`, `save.fumble` | the use's save sets (on the card) | yes | yes |
  | `save.natural`, `save.total` | the target's save roll (on the card) | yes | yes |
  | `save.dc` | the save roll's target, else the use's save DC | yes | yes |
  | `save.ability` | the use's save details (the first ability) | yes | yes |
  | `damage` (`rolled`, `applied`, `prevented`, `hp`, `temp`, `healed`, `droppedToZero`) | the use's damage list for the target; a rebuilt use reads it from its damage cards | yes, while the damage cards exist | yes, while they exist |
  | `effects` | the target's effects **as they are now** whose origin names the use's card | not a record: an effect since ended is not listed | the same |
  | `redirectedFrom` | the use's redirections (on the card) | yes | yes |

  `attack` is absent without an attack roll, `save` without a save, `damage` until damage is applied to the target. A
  use whose item has been deleted can't be rebuilt at all (`MidiQOL.Workflow.getWorkflow` gives nothing), so it has
  no outcomes after a reload. A critical and a fumble (the attack's, and a save's natural 20 and 1) were checked in
  flight against a rebuild in the same session, not after a reload.

- **What a condition may call**: the safe evaluator has a list of names: an inline arrow called on the spot
  (`(d => d <= 5)(getDistance(...))`) is refused, and a name not on the list (`Number(...)`) fails when called. Either
  way the condition is false, and in a choice filter no option passes; only an activity's target condition lets the
  creature in when it can't be evaluated (it is reported). Compare directly (`option <= castLevel` converts the text) and repeat
  a value rather than binding it (`getDistance(a, b) >= 0 && getDistance(a, b) <= 5`), or use a helper that does both
  (Ice Knife: `checkDistance(a, b, 5, { wallsBlock: true, includeCover: false })`).

- Roll formulas can't use `??` or other JavaScript (the whole formula fails and the action does nothing). Conditions
  (`if`) are JavaScript and can. Example (Life Drain): the condition guards with `(taken?.necrotic ?? 0) > 0`, and the
  formula is plain `@taken.necrotic`:
  ```js
  { id: "life-drain", on: "use.target.each", if: "(taken?.necrotic ?? 0) > 0",
    do: [{ type: "damage", damageType: "maximum", formula: "@taken.necrotic", to: "target" }] }
  ```
  (The shipped rule also checks which of the creature's attacks was used.)
- **Healing from damage dealt**: at `use.target.each`, `@taken.<type>` is what the target took (after resistances);
  `heal` with `to: "self"`. Example (Vampiric Touch's attack activity):
  ```js
  { id: "drain", on: "use.target.each", if: "!!outcome?.attack?.hit",
    do: [{ type: "heal", formula: "floor(@taken.necrotic / 2)", healingType: "healing", to: "self" }] }
  ```
  (Vampiric Touch's other recipe, under Uses and attacks, is a different mechanism of the same spell.)
- **Maximised healing received**: `flags.midi-qol.grants.max.damage.heal` on the creature healed. Example (Beacon of
  Hope's *Hopeful*): `{ key: "flags.midi-qol.grants.max.damage.heal", type: "override", value: "1" }`.

## Other

- **Rolling and spending Hit Point Dice** (Arcane Vigor): `{ type: "hitDice", count, as?, to? }` rolls and spends up to
  `count` of the creature's largest dice through dnd5e's hit die roll (its hooks run; no Constitution, no hit points
  regained) and keeps their total as `rolls.<as>` (default `hitDice`) for the next actions; it fails with none left.

  Example (Arcane Vigor: `dice` its cast choice of how many, `option <= castLevel`):
  ```js
  { id: "vigor", on: "use.completed", do: [{ type: "hitDice", count: "@choices.dice",
    then: [{ type: "heal", formula: "@rolls.hitDice + @mod", to: "self" }] }] }
  ```

- **Order between rules of different items or effects**: `priority: 10` on an entry (higher runs first; default 0, equal
  ones in the order found). It never stops the others running. Rules on one item run in their stored order already.
  *Illustrative*: a ward that must reduce damage before another effect's rule reads it gets `priority: 10`.
- **When a creature rests, equips or attunes, or summons**: `on: "fact:creature.rested"` (`event.rest` short/long,
  `event.newDay`), `fact:item.equipped` / `item.unequipped` / `item.attuned` / `item.unattuned` (`event.itemUuid`),
  `fact:creature.summoned` (`event.tokens`). Any fact is a rule event this way.

  Example (Resourceful overlay: Heroic Inspiration on a long rest):
  ```js
  { id: "heroic-inspiration", on: "fact:creature.rested", who: { is: "self" }, if: "event.rest === 'long'",
    do: [{ type: "update", to: "self", field: "system.attributes.inspiration", value: "true" }] }
  ```
- **A module's own event**: `MidiQOL.facts.define("my-module.thing", "What happened")` → `.raise({ actorUuid, ... })`;
  rules use `on: "fact:my-module.thing"` (declared any time; the rules naming it are connected when it is declared).
  *Illustrative*: a crafting module defines `crafting.itemMade` and raises it with the crafter's `actorUuid`; a
  feature's rule `on: "fact:crafting.itemMade"` gives the crafter Inspiration.
- **Two areas of the same spell on one creature**: only the more potent one's area events run for it (higher cast level,
  else placed first), as the Combining Effects rule says. Nothing to write. Example: two clerics' Spirit Guardians, cast
  at 3rd and 4th level, overlap on a creature; only the 4th-level one's save runs for it.
- **A stored actor or token field set once**: `update`. Example (Spare the Dying: the target's death saves reset):
  ```js
  { id: "reset-death-saves", on: "use.target.each", do: [
    { type: "update", field: "system.attributes.death.success", value: "0" },
    { type: "update", field: "system.attributes.death.failure", value: "0" }
  ] }
  ```
- **The rule's own item changed or destroyed**: `update` with `document: "item"` sets a stored field of the item the
  rule is on (whoever the action's creatures are); with `delete: true` the item is deleted. An `update` value is a
  formula on the rule's data (`@self.…`, `@target.…`, `@entry.item.…`, `@rolls.<as>`, `@counts.<name>`); with
  `to: "targets"` each target is `target` for its own value. dnd5e's own
  *Destroy on empty* covers the unconditional case. *Illustrative* (a wand that crumbles on a 1 once its last charge
  is spent; a blade that loses 1d3 charges at the end of a fight):
  ```js
  { id: "crumble", on: "use.end", if: "entry.item.uses?.value === 0", do: [{ type: "roll", formula: "1d20", as: "fate" },
    { type: "update", document: "item", delete: true, if: "rolls.fate === 1" }] }
  { id: "fade", on: "combatEnd", do: [{ type: "roll", formula: "1d3", as: "lost" },
    { type: "update", document: "item", field: "system.uses.spent", value: "min(@entry.item.uses.max, @entry.item.uses.spent + @rolls.lost)" }] }
  ```
  The charges left are read through `entry.item` (the rule's own item as it is now, with or without a use; `item` is
  the use's item, its copy for the use: absent at an event with no use such as `combatEnd`, and like `use.item` it
  still shows the charge unspent at `use.end`). A spell cast from the item is another
  item's use: its rule needs `who: self` and a condition on the cast spell's `flags.dnd5e.cachedFor`. Played in
  Griffon's Saddlebag batch 8 (Solar Staff, Wand of Steam, Robe of Cunning); the `combatEnd` form in Ramp-Up Ring.
- **When a combat starts or ends**: `on: "combatStart"` / `on: "combatEnd"`, raised for each creature in the combat
  (as `roundStart`; a standing rule of an item that needs attunement runs only while attuned). `combatStart` is raised
  as round 1 starts, after initiative is rolled; advantage on initiative itself is a roll mode (Roll bonuses).
  An effect applied at `combatStart` to last "until the end of your first turn": `expiry: "targetEnd"` is dnd5e's
  end of the creature's *next* turn, so on the creature that acts first (its turn has begun) it lasts a round too
  long. Give that effect a rule `{ on: "turnEnd", do: [{ type: "end" }] }` as well (Griffon's Saddlebag's King-Crab
  Claymore, batch 8.11).
- **Whose items a rule reads**: a creature's items are read under its name: `self.identifiedItems['<identifier>']`,
  `self.items` and `self.equippedItems` are the rule's own creature's, at its own use and at another creature's (a
  ward's rule at `damaging` reads the warded creature's items); `source.items`, `target.identifiedItems[...]` and
  `origin.items` are the others'. `item` is the use's item; `entry.item` the rule's own. An `update` value reads the
  same data (midi tests 215.21, 229.1-229.5).
- **A bonus that is given once, then gone**: a roll rule's other actions run when its bonus is taken, so
  `do: [{ type: "bonus", ... }, { type: "end" }]` on an effect's rule ends the effect with its first use (215.22).
  A damage bonus may be written at `roll.preResult` or `roll.postResult`: both are taken once the damage is rolled.
- **A number the rule rolled, in the effect it applies**: a change value of the item's effect may name `@rolls.<as>`,
  `@counts.<name>` or `@taken.<type>`; the `effect` action fills it as the copy is applied (a name the rule has no
  number for is left as written). A cast's choice goes in the same way, as text: `@choices.<id>`, filled by the
  `effect` action and by an area's effects (Hallow's Resistance: `{ key: "system.traits.dr.value", type: "add",
  value: "@choices.damageType" }`; a list or unanswered choice is left as written). The use's own totals are DAE's (`@damageApplied`, `@damageTotal`,
  `@utilityRollTotal`). *Illustrative* (a bite that saps Strength by the d4 rolled):
  ```js
  { id: "sap", on: "use.target.each", if: "!!outcome?.attack?.hit", do: [{ type: "roll", formula: "1d4", as: "sap" },
    { type: "effect", mode: "apply", what: "Sapped", to: "target" }] }
  // the item's "Sapped" effect: { key: "system.abilities.str.value", type: "add", value: "-@rolls.sap" }
  ```
  The rule's `rolls` are also carried on the copy (`flags.midi-qol.rolls`): the applied effect's own rules read them as
  `rolls.<as>` in conditions and `@rolls.<as>` in formulas (batch 215.20). *Illustrative* (the Sapped effect's rule
  dealing the same number each turn): `{ id: "ache", on: "turnStart", do: [{ type: "damage", formula: "@rolls.sap", damageType: "necrotic" }] }`.
  Only `rolls` are carried (a roll, Hit Dice, a rule's named damage, a push's feet); to carry another number, roll it
  under a name first (`{ type: "roll", formula: "@taken.necrotic", as: "drained" }`, which also shows a roll card).
  A rule's named damage (`damage` with `as`) is rolled with the use's damage, not when the action runs: its total is
  `rolls.<as>` only for rules that run after the damage roll, and an effect the same rule applies before then does not
  carry it. To carry the number, `roll` it under a name first and give the damage `formula: "@rolls.<as>"`.
- **`damaging` needs damage**: damage that works out to none (immunity, a save for no damage, Evasion) raises no
  `damaging` rule and offers no damage reaction; a rule about being attacked or hit goes on `attacked` or `hit`.
- **How far a push moved the creature**: `as` on `move` keeps the feet moved as `rolls.<as>` (the least, of several
  creatures), so a later action can tell a push that was stopped short. *Illustrative* (2d6 for hitting something):
  ```js
  { id: "slam", on: "use.target.each", do: [{ type: "move", push: 15, to: "target", as: "pushed" },
    { type: "damage", formula: "2d6", damageType: "bludgeoning", to: "target", if: "rolls.pushed < 15" }] }
  ```
  What stopped it (a wall, another creature) is not known to the rule.
- **Count something between events**: `counter` (`name`, `add` a formula, default 1, or `set`), read as `counts.<name>`
  in conditions and `@counts.<name>` in formulas. `where: "effect"` (the default on an effect's rule) keeps it on the
  effect for this rule; `where: "area"` on the use's area; `where: "creature"` (the default elsewhere) on the rule's creature
  for this turn, or with `per: "round"` this round. `counts` merges the creature's, the event's area's and the rule's
  effect's. `else` runs when nothing was counted (no name, or adding 0).

  Example (Mirror Image: a destroyed duplicate counted on the effect, which ends at the third):
  ```js
  { id: "duplicates", on: "hit", do: [{ type: "table", id: "duplicates", formula: "(3 - @counts.destroyed)d6kh", rows: [
    { range: [3, 6], label: "A duplicate is hit and destroyed", do: [
      { type: "retarget", to: "none" },
      { type: "counter", name: "destroyed" },
      { type: "end", if: "counts.destroyed >= 3" }] }] }] }
  ```
  Example (Regeneration, Troll: `set` marks the turn's healing stopped by acid or fire, and clears it at the turn start):
  `{ type: "counter", name: "stopped", set: 1, if: "!!event.damage && ((taken?.acid ?? 0) > 0 || (taken?.fire ?? 0) > 0)" }`.
  Example (the Swallow overlay: damage the swallower takes this turn, kept on the creature):
  `{ type: "counter", name: "swallowedDamage", add: "@event.total", where: "creature" }`, then a `save` with
  `if: "(counts.swallowedDamage ?? 0) >= config.regurgitate"`.
- **An amount from another item of the creature** (its uses, level, charges): `@self.identifiedItems.<identifier>.<field>`
  in a formula, `self.identifiedItems['<identifier>']` in a condition (the first item of that identifier, its roll data;
  the target's as `target.identifiedItems`). A missing item leaves the `@` path unreplaced and the roll fails, so give
  the rule an `if` for it. Example (Regeneration, Vespian Hydral: 2d6 per active head, the Active Heads item's uses):
  ```js
  { type: "heal", formula: "(2 * @self.identifiedItems.active-heads.uses.value)d6", to: "self", if: "!!self.identifiedItems['active-heads']" }
  ```
- **Hide a token from players, or show it**: `show` (`to`, `hidden`: true by default, `false`, or `"toggle"`). With
  Midi QOL World an object's rule also hides or shows the scene's documents (`documents`, `hidden: "follow"`).

  Example (Finger of Death: the corpse hidden as the zombie rises in its place):
  ```js
  { id: "rise", on: "originTurnStart", do: [{ type: "use", activity: "bfoGmw7iFaVObnn6", place: "target" }, { type: "show" }, { type: "end" }] }
  ```
- **Damage and a save at an effect's own event**: one `save` with `damage` (a formula), `damageType`, `onSave` (`full`:
  the damage whatever the save; `half`; none) and `damageFirst` (the damage before the save); `ifSaved` ends the effect.
  Damage or healing alone: `damage` / `heal` with a formula. Example (Searing Smite's *Seared*, at the start of each of
  the creature's turns: it burns, then saves to end it):
  ```js
  { id: "burning", on: "turnStart", do: [
    { type: "save", ability: ["con"], dc: "@origin.dc", damage: "(@origin.spellLevel)d6", damageType: "fire",
      onSave: "full", damageFirst: true, ifSaved: [{ type: "end" }] }
  ] }
  ```
  (Searing Smite's other recipe, Paid by a spell, is its item rule.)
- **Temporary Hit Points each turn**: `on: "turnStart"` → `heal` with `healingType: "temphp"`. Example (Heroism's
  *Bravery*):
  ```js
  { id: "bravery", on: "turnStart",
    do: [{ type: "heal", formula: "@origin.actor.system.attributes.spell.mod", healingType: "temphp" }] }
  ```
