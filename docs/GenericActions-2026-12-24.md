# Generic actions: what any creature can do (plan, 2026-12-24)

Status: design agreed in outline 2026-12-24 (decisions below), sized, nothing built. Prefix `M:` = `src/module/`, `W:` = `midi-qol-world/src/`. Read against
midi-next `08362041` plus the uncommitted timed-search work, Midi QOL World master, CPR 2.2.1, Argon
(enhancedcombathud-dnd5e 6.1.3) and dnd5e 6.1.2.

## The question

dnd5e starts everything from an item: an activity on an item or feature. The rules also give every creature things it
can do with no item at all: Dash, Disengage, Dodge, Help, Hide, Ready, Search, Study, Influence, Utilize, Grapple,
Shove, and at the table also looting a body, picking a lock, opening a door. These act on the creature, on other
creatures and on the world.

midi-next grew an answer piecemeal (interactions). It works, but Hide and Search each have two paths (midi's own roll,
or the creature's Hide / Search item when it has one), Dash and Disengage live somewhere else again, and every other
module has its own, different answer. This document proposes one general shape: **generic actions as a service**, which
can then be carried out in different ways.

## What exists

### midi-next

- **A registry of interactions** (`M:services/interactions/registry.ts`): `MidiQOL.interactions.register(id, definition)`.
  A definition has a label, icon and hint, the kinds of target it acts on (`self`, `creature`, `door`, `wall`, `tile`,
  and kinds a module registers), range and sight (overridable per interaction by the GM on the Interactions tab), a
  cost in the action economy (charged only in a started combat), `relevant` (offered at all here), `available` (the
  reason it can't be done now), `run`, a listing priority and optional variants.
- **Listed by** the Token HUD's Interactions palette (`M:services/interactions/hud.ts`), the hub's Actions tab
  (`M:apps/hub/midiSections.ts`), Midi QOL World's canvas controls (objects only), and any HUD that reads
  `MidiQOL.interactions.available` (midi-das-hud). After one runs, the hook `midi-qol.interaction` is called
  (`registry.ts:526`). No rule event is raised: an item's rule cannot respond to "a creature takes the Hide action".
- **Registered today.** midi: Hide, Search, Stabilize, Help with a check, Help attack, Grapple, Shove, Escape, Let go,
  Attack (click to attack), the hands' switch and pick-up. Midi QOL World: Loot, Loot in sight, Search thoroughly, Pick
  up and Take from (ground items), the lock actions (open, close, lock, unlock, pick, force, find trap, disarm…),
  Use (object behaviours), Pickpocket, Drop shield.
- **Not in the registry.** Dash and Disengage are two special buttons in the hub (`midiSections.ts`, shown when the
  movement budget is on) calling `takeDash` / `takeDisengage` in `M:services/economy/movement.ts`. Dodge and Ready have
  no entry. Midi QOL Content also ships action *items*: Attack, Dash, Disengage, Hide, Magic, Mount, Search.
- **Two paths for Hide and Search.** The definition's `activity` hook: `hideActivity` (`defaults.ts:41`) and
  `searchActivity` (`search.ts:106`) look on the creature for an item whose `system.identifier` is `hide` / `search`
  and, when there is one, the interaction uses that item's check activity instead of rolling. The item's own rule
  (`{ on: "use.end", do: [{ type: "hide" }] }` / `{ type: "search" }`, `M:lib/entries/hideSearchActions.ts`) then
  resolves it from the item's roll. Both paths end in the same code (`markHidden`, `resolveSearch`). The search that
  takes time ignores the item path.
- **A provider model already in use for one action.** Loot is one interaction; *how* it is carried out is the `loot`
  service's provider, chosen by a World setting: the module's own window, or Item Piles (`W:loot.ts`,
  `W:providers/own.ts`, `W:providers/itemPiles.ts`).
- **Outcome policing already in use for one action.** A hide is dnd5e's Hiding status with
  `flags.midi-qol.hidden.dc`. Whoever applies it, midi holds it to where the creature stands as it is created, tells
  the GM, and ends it on an attack, a verbal spell or being found (`M:lib/hiding.ts:179`). Dashing set by hand counts
  as one Dash; Disengaged also honours Gambit's Premades' flag (`movement.ts:65`, `:130`).

### dnd5e 6.1.2

- No actor-level actions. It ships icons under `icons/svg/action/` (attack, dash, disengage, dodge, help, hide,
  influence, magic, ready, search, study, utilize…) that its code never references (they are for content), rule
  reference pages (`CONFIG.DND5E.rules`), and the Dodging and Hiding statuses. Dodging has system behaviour; Hiding has
  none.
- The 2024 SRD's Unarmed Strike carries Grapple and Shove as activities.
- Its tracker: [#3917](https://github.com/foundryvtt/dnd5e/issues/3917) "Consider adding item type or subtype to
  represent rules actions" (open, low priority, no milestone); [#5236](https://github.com/foundryvtt/dnd5e/issues/5236)
  a sheet overview of generic actions (open; a comment suggests one "Basic Actions" feature holding them as
  activities); [#747](https://github.com/foundryvtt/dnd5e/issues/747) and
  [#6191](https://github.com/foundryvtt/dnd5e/issues/6191) closed as duplicates of those;
  [#7397](https://github.com/foundryvtt/dnd5e/issues/7397) reports that the 2024 Hide features apply `hiding`, which
  does nothing, where the rules say Invisible. If dnd5e acts it is most likely items with activities, and it is not
  scheduled.

### CPR 2.2.1

- Real items in its Misc packs' Actions folder, one per action. A **Generic Actions** item (added to tokens on creation
  by the `addActions` setting; in tp-game-v5 ten actors carry it) lists them and rolls the chosen one as a temporary
  item through the full use pipeline (`scripts/macros/all/actions/genericActions.mjs`). It needs a
  `createActiveEffect` hook to repair effect origins that point at the temporary item.
- **Hide**: a Stealth check activity (DC 15) with a macro on roll completion: Hiding status, the total written to
  `flags.midi-qol.hidden.dc`, ends on the next attack (`scripts/macros/generic/hide.mjs`). No sight or cover check.
- **Search**: four plain check activities (Insight, Medicine, Perception, Survival). No macro: it finds nothing.

### Argon (enhancedcombathud-dnd5e 6.1.3)

- A hard-coded table of item-shaped data (`ECHItems`: Disengage, Dodge, Ready, Hide, Dash, Shove…; 2024: Help,
  Influence, Search, Study, Utilize), changeable through the hook `enhanced-combat-hud.dnd5e.initConfig`.
- A button uses the actor's item **of the same name** when there is one; otherwise it posts a description card and
  toggles a status. It tracks its own action pips.
- 2024 Hide: Stealth DC 15, then the **Invisible** status (its own flag `fromHide`), ended on an attack or a verbal
  spell. Disengage: its own Disengaged status, removed at the turn's end. Search and the other 2024 actions: a
  description card only.

### What this shows

- Four implementations, three different outcomes for Hide (Hiding with a DC; Invisible; an inert status).
- midi's registry is most of a generic-actions service already. It is unfinished (Dash, Disengage, Dodge, Ready are
  outside it) and inconsistent (the implicit item lookups).
- A latent fault: a creature carrying CPR's Search item would have midi's Search hand the roll to that item's
  Perception activity, and nothing would then resolve the finds. It doesn't happen in tp-game-v5 only because CPR's
  Generic Actions keeps its action items off the sheet.

## Proposal

Three separate things, which today are mixed in one definition.

### 1. The catalogue: what can be done

One registry holding every generic action: id, label, icon, rules reference, the kinds of target, default cost, when
it is offered and why it can't be done now. This is the existing registry, finished:

- Dash, Disengage, Dodge and Ready become entries; the hub's two special buttons go (the hub lists the catalogue).
- HUDs list the catalogue and nothing else. Other modules read it (`available`) or add to it (`register`), as now.
- A rule event when an action is taken, beside the existing hook, so an item's rule can respond to it. (To be
  designed with the three contracts: a fact, not an interception, unless a need for refusing an action appears.)

### 2. The implementation: how it is carried out (providers)

Each action is carried out by a **provider**, as Loot already is:

- midi's built-in provider is the default for every action.
- Other providers: "the creature's own item" (what `hideActivity` / `searchActivity` hard-code today), "CPR's action
  item", later "dnd5e's action item" if #3917 lands.
- The GM chooses, per action or for all (a setting, as `lootProvider`), with `auto` meaning midi's.
- A provider **declares** which actions it carries out. An item that merely has the identifier `search` is never
  picked up by accident: that removes the latent fault above.
- Where a provider only supplies the roll (an item's check activity, with its card, cost and bonuses), the action's
  own resolution still runs on the result. So "use my Search item" still searches.

As built (stage 2, 2026-12-24): a small provider registry beside the catalogue, not a service per action, so that any
module can add a provider to any action, its own or another module's:

```ts
MidiQOL.interactions.register("my-module.wave", { label: "Wave", targets: "self", cost: { action: 1 }, run });   // a new action
MidiQOL.interactions.providers.register("midi-qol.hide", "my-module.hide", {                                    // another way of doing one
  label: "My Module",
  applies: ({ subject }) => true,          // whether it can do it here; when it can't, the action's own way is used
  perform: async context => { /* ... */ }, // false: nothing was done
  chargesCost: false                       // true: it charges what it costs itself (an item's use)
});
MidiQOL.interactions.providers.list("midi-qol.hide");   // [{ id, label, chosen }]
await MidiQOL.interactions.providers.set("midi-qol.hide", "my-module.hide");   // null: built in
```

- **The GM's choice is per action**, in the box *Generic actions: carried out by* near the top of the settings'
  Interactions tab: a choice field for each action that has more than its built-in way (whoever registered the action
  or the providers), generated from the catalogue when the panel is drawn (no hand-written rows). Stored in the world
  setting `interactionProviders` (action id -> provider id; "built in" is not stored).
- **midi's item provider** (`midi-qol.item`, "The creature's own item") is registered for Hide and Search: the
  creature's item with the identifier `hide` / `search` supplies the roll (its check activity, its card, its cost);
  what the result does stays the action's. The use is marked (`workflowOptions.genericAction`), so the item's own
  `hide` / `search` rule stands down; a hide the item's own automation already applied (CPR's) is left as it is.
- The registry's `activity` hand-over remains for Attack only.

### 3. The outcome contract: what counts as having done it

For actions whose result is a state, the state is the contract, so an action started any other way (CPR's item,
Argon's button, a macro, a GM's status toggle) lands the same:

| Action | Contract (what midi recognises and polices) |
|---|---|
| Hide | the Hiding status with `flags.midi-qol.hidden.dc` (already policed) |
| Dodge | dnd5e's Dodging status |
| Dash | the Dashing status and the turn's Dash count (already honoured) |
| Disengage | the Disengaged status, or another module's equivalent flag (already honoured for Gambit's) |
| Ready | to be decided with readied-actions |
| Help | the Helped effect (midi's) |

Actions whose result is not a state (Search, Loot, Pick a lock, Open) have no such contract: the action itself is the
only route. This matches the decision of 2026-12-24 that a Perception roll is just a roll.

### Items that perform an action

An item may legitimately perform a generic action at its own cost: Cunning Action (Dash, Disengage or Hide as a bonus
action), Step of the Wind, Fast Hands. The clean form is a rule action on the feature:

```js
{ on: "use.end", do: [{ type: "act", action: "midi-qol.hide" }] }
```

The feature's activity pays its own activation (the bonus action); the generic action runs with its catalogue cost
waived. This is general for every action. It replaces today's special `hide` and `search` rule forms that resolve
from an item's own check (the `take` / `rolls` forms of `search`, used by the timed search effect, stay).

Direction of delegation, as a rule: **an item may start an action; an action never reaches for an item except through
a provider the GM chose.**

### How the rule pieces are named (rule naming of 2026-12-24)

Since `ed37c547` a rule's data holds no creature's values at the top level: a creature is read by name (`self`,
`source`, `target`, `origin`, `near`, one shape for all), and a bare creature name is an error (rule recipes, *The names
a rule reads*). No event, action type or action field was renamed. The two rule pieces of this design follow it:

- **The action** is `{ type: "act", action: "<action id>" }`. Who acts is the rule's creature; `to` names what it acts
  on with the creature words every other action uses (`target`, `targets`, `self`...). It has a model in
  `actionModels.ts`; a field holding a condition is declared a ConditionField there, so the bare-name report and
  `MidiQOL.entries.problems` read it. Any formula it takes is read from the rule's data only (`run.conditionData`).
- **The event** is `acts` (a verb for what the creature does, as `attacks`, `casts`, `moves`). The acting creature is
  the event's `source`, what it acts on is `target`, the rule's own creature is `self` (for a bearer's own rule
  `source` is `self`; a nearby creature's rule reads the actor as `near`). They are passed as the event's creatures,
  never as uuids. The event's own values are plain and under `event`: `event.action` (the action's id),
  `event.provider` (the provider that carried it out, absent for the built in one). No new top-level name.
  It is registered with its fields (`eventFields.ts`), its group (`eventVocabulary.ts`) and its label and sentence
  (`midi-qol.Event.acts.label` / `.sentence`, unless an existing key says it).

```js
// Cunning Action's Hide: the feature's bonus action pays, the catalogue cost is waived
{ on: "use.end", do: [{ type: "act", action: "midi-qol.hide" }] }
// A sentry that notices: a nearby enemy takes the Hide action
{ on: "acts", who: { is: "near", within: 60, filter: "!near.isAlly" }, if: "event.action === 'midi-qol.hide'", do: [...] }
```

The stored rules this work already wrote read only `event.…` (World's Searching status: `if: "event.expired"`), so
nothing shipped needs converting.

## What changes, piece by piece

- **Hide and Search.** The implicit item lookups go; "the creature's item" becomes a provider, off by default. One
  skill question at most (the roll dialog's, as decided 2026-12-24).
- **Dash, Disengage.** Catalogue entries whose `run` is `takeDash` / `takeDisengage`; the hub's special buttons go.
- **Dodge.** A catalogue entry applying dnd5e's Dodging until the start of the creature's next turn.
- **Ready.** An entry provided by readied-actions when it is active.
- **Midi QOL Content's action items** (Dash, Disengage, Hide, Search…): become launchers (`act`) or are dropped. To
  decide.
- **Midi QOL World.** Nothing structural: it already registers into the catalogue and Loot already has providers.
- **Argon adapter** (`M:services/turnModel/argon.ts`): could feed Argon's `ECHItems` buttons from the catalogue so its
  Hide and Search are midi's. Later, optional.
- **CPR.** Nothing needed for Hide. Worth raising with its author: Search finds nothing; Generic Actions could launch
  midi's actions when midi-next is present (add to the module author notes).

## Alternatives considered

- **Always midi-initiated, never an item** (my first suggestion, 2026-12-24). Right about the fault, too blunt: it
  drops tables that want CPR's items with their cards and animations, and features that grant an action at another
  cost. Providers and `act` keep both, explicitly.
- **Items only** (dnd5e's likely direction, CPR's model). Every creature, NPCs included, must carry them; doors,
  tiles and walls don't fit activity targeting; a search lasting minutes is a state, not an item use.
- **Temporary items through the full use pipeline** (Argon, CPR's Generic Actions). One pipeline for everything, but
  heavy for opening a door, and temporary items are fragile (CPR's origin-repair hook).
- **Wait for dnd5e.** Unscheduled, and an item subtype would still not cover world targets or timed activities. The
  provider layer is how midi adopts dnd5e's version later.

## Decisions (user, 2026-12-24)

1. **The name: Generic Actions.** The API, files, settings and strings are renamed (stage 5).
2. **Hide: the base is the 2024 rules; the house rule is a Midi QOL World plugin** (revised 2026-12-24). midi's Hide:
   a DC 15 Stealth check where the rules allow hiding (heavily obscured, or behind three-quarters or total cover, out
   of every enemy's sight), then the **Invisible condition** while hidden, the check's total kept as the DC to find
   the hider; ended by an attack roll, a spell with a Verbal component, or being found. The present behaviour
   (dnd5e's Hiding status acting as Invisible per observer: allies see the hider, and optionally a passive Perception
   at least the DC does) becomes an optional provider in Midi QOL World. It is also the first test of plugging an
   alternate behaviour into a generic action.
3. **Providers are chosen per action.**
4. **Content's action items are dropped**: Dash, Disengage, Hide, Search, and Attack and Magic too (confirmed
   2026-12-24). Attack and Magic are launchers through CAT macros (pick an equipped weapon / an action spell or a
   magic item, and use it): what they launch is already on the sheet and in every HUD, and the catalogue has Attack.
   Their CAT macros (`midi-qol-content/scripts/cat/actions/attack.mjs`, `magic.mjs`) go with them. Mount has effects
   and a save and stays.
5. **A rule event for an action taken, and a rule action that does a generic action** (`act`).
6. **Tests are reworked as needed.**

## Sizing (estimates from reading and counts, 2026-12-24; nothing built)

Lines are source lines added / removed. Counts of what exists are measured; what would be written is estimated.

| Stage | midi-next | Midi QOL World | Content | Tests |
|---|---|---|---|---|
| 1. Dash, Disengage, Dodge in the catalogue | +30 / −8 (`defaults.ts`, `midiSections.ts`, lang) | none | none | +3 new (167) |
| 2. Providers, per action | +110 / −40 (`registry.ts`, `defaults.ts`, `search.ts`, `configSection.ts`, settings, lang) | optional: Loot's own provider setting folded in, +10 / −30 | none | 74.33 and World 6.10 reworked; +3 new |
| 3. `act`; items dropped; from-a-check forms retired | +35 / −30 (`hideSearchActions.ts`, `actionModels.ts`, `registry.ts`, lang, recipes doc) | none | −757 (6 items) and 2 CAT macros (about 40 lines) | 8 tests of batch 74 move from the items to the action |
| 4. Rule event | +50 / −0 (`registry.ts`, event vocabulary and fields, lang) | none | none | +3 new |
| 4b. Hide: 2024 base, house rule a World provider (rough, not measured) | +30 / −120 (`hiding.ts`, `hiddenAdvantage`, settings) | +130 | none | 6 tests move to World's module; +3 new |
| 5. Rename to Generic Actions | about 150 lines changed in 45 files (79 API/key lines, 71 strings), 9 files moved | about 50 lines changed | none | about 125 lines changed in 2 test modules; DAS HUD 3 |

Totals: about +255 / −200 in midi-next, +140 / −30 in World, about 760 lines of content JSON, and a rename that
changes about 330 lines without adding any. Net source: roughly +165 lines across midi and World for the whole of it, midi itself about +55.

What is removed, by name: `hideActivity` (7 lines), `searchActivity` (17), the item-activity skill question (8), the
hub's Dash / Disengage buttons and handlers (6), `hideAction` and `ownCheck` (18), `search`'s from-a-check branch (4),
their models and strings, four content items, and optionally World's `lootProvider` setting and its selector.

What stays: the registry's `activity` hand-over itself. The Attack action uses it legitimately
(`M:services/clickToAttack/service.ts:160`: the creature's default attack): it is the model of an action whose
provider is by nature an item. `search`'s `take` / `rolls` forms stay (the timed search effect).

Server runs: midi batches 74, 167, 198 and the hub batches after stages 1 to 4; World batches 1, 3 and 6 after stages 2
and 3; both suites' affected batches again after the rename.

Not sized: Ready with readied-actions (that module is untested), the Argon feed (optional, about 30 lines), the wiki
page.

## Stages

1. Dash, Disengage and Dodge into the catalogue (costing the action: a fix, confirmed 2026-12-24); the hub lists it;
   the special buttons go. Small, self-contained.
2. Providers, per action: the interface, midi's default, the item provider replacing `hideActivity` /
   `searchActivity`; the per-action setting. Removes the two-path code.
3. The `act` rule action (named as above); Content's action items dropped; the old `hide` / `search` from-a-check
   forms retired (no aliases before release).
4. The rule event `acts` (named as above). 4b: Hide's base as the 2024 rules, the house rule a World provider. Later: Ready with
   readied-actions, the Argon feed.
5. The rename to Generic Actions, in one pass across midi, World, DAS HUD and the tests.

## Hide: base and plugin (sketch, to be sized properly before it starts)

- **What moves to Midi QOL World**: the per-observer part of `M:lib/hiding.ts` (the two libWrapper patches that make a
  hider report Invisible to an observer that doesn't perceive it; `hiddenFrom`), the `hiddenAdvantage` options
  `perObserver` / `perObserverPassive` (13 references), the GM note's "perceived by" list, and the tests of them
  (74.13 to 74.16, 74.21, 74.23). The perception service already lets a provider answer `hiddenFrom`
  (`M:services/perception/service.ts:110`): that is the plug point.
- **What stays in midi**: the hiding-spot rule (`M:lib/hidingSpot.ts`, the rules' own requirement), the DC kept on the
  hide, its endings, Search finding a hider, the Hide Requirement setting.
- **The outcome contract changes**: the base's hide is the Invisible condition carrying midi's hide data. A Hiding
  status with a DC applied by something else (CPR's Hide, dnd5e's 2024 features: dnd5e #7397) is recognised and
  treated as a hide by whichever provider is active.
- **Known cost of the base**: Invisible is all or nothing, so on the map a hidden creature's allies don't see its
  token either (the reason the house rule exists). Worth saying in the setting's hint.

## Other impacts

- **Dash and Disengage from the hub are free today.** `takeDash` records the Dash without spending the action
  (`movement.ts:112`, `count: 0`), and Disengage spends nothing. As catalogue entries they cost the action like every
  other one. A behaviour change, arguably a fix: to confirm.
- **CAT.** midi's Search item is a registered CAT automation (`flags.cat.automation`), so CAT offers it for an item
  with the identifier `search` (CPR's). Dropping it removes that offer. The Hide item is not registered.
- **tp-game-v5.** No actor carries a Hide or Search item; ten carry CPR's Generic Actions, which keeps working (its
  Hide through the status contract; its Search stays a plain roll). The rename changes stored keys in midi's world
  settings (`interactions`, the reach rows): converted by an in-page script, no aliases before release.
- **The uncommitted timed-search work** (midi-next, World, DAE, both test modules) touches the same files
  (`search.ts`, `registry.ts`, `hideSearchActions.ts`): commit it before stage 1.
- **The other session.** The rename moves 9 files and touches 45 in midi-next; it has to happen when the shared tree
  has no uncommitted work of the other session's, so it is last and agreed with it first.
- **Midi QOL Editor.** No reference to interactions; it lists rule actions from midi's models, so `act` appears and
  `hide` / the from-a-check `search` disappear there (to check when built). No shipped recipe or overlay uses them:
  only the two dropped items do.
- **DAS HUD** (3 lines of API use) and the **setup wizard** (1 line): the rename only.
- **Docs.** World's README (46 lines mention interactions), midi's rule recipes, five wiki pages, `docs/surface.json`
  regenerated.
- **"Object interaction" stays.** It is the rules' free object interaction (the economy's fourth kind), not this
  catalogue. World's stored `interactable` record on placeables stays too.

## Later

A page in the midi-next wiki (`midi-qol-wiki`) once the design is settled: what generic actions are, the list, how a
GM chooses providers, how a module adds an action or a provider, how an item performs one.
