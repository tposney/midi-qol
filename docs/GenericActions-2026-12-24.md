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
{ on: "acts", who: { is: "near", of: "self", within: 60, filter: "!near.isAlly" }, if: "event.action === 'midi-qol.hide'", do: [...] }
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

## Progress and how to continue (written 2026-12-24, after stage 2)

Everything a later session needs to carry on, without the conversation that built it.

### Done and committed (nothing pushed)

| Stage | Repo | Commit | What |
|---|---|---|---|
| before | midi-qol-next | `f20c7451` | timePassed event, why an effect ended, search by take or unseen rolls, timed Search, skill chosen in the roll dialog |
| before | midi-qol-world | `2240920` | timed search (ends on a move), found-item card, Loot in sight lists emptied bodies and is not offered in a started combat |
| 1 | midi-qol-next | `82d562b6` | Dash, Disengage, Dodge are catalogue entries (`services/interactions/defaults.ts`, priorities 60, 59, 58, cost one action); the hub's special buttons removed |
| 2 | midi-qol-next | `8501cd8d` | providers chosen per action; the item provider for Hide and Search; the settings box |
| 2 | midi-qol-tests-next | `9b7e304` | 74.33 reworked, 74.35 and 167.8 new |
| 2 | midi-qol-world | `2eb0d75` | 6.10 chooses the item provider |
| doc | midi-qol-next | `24737591` | the rule pieces named by the rule naming (section above) |

Last server runs: stage 1 batches 167, 160, 178: 71 pass; stage 2 batches 74, 167, 198 and World 6: 46 pass, 1 pending;
no console errors. Unit tests 517 pass (midi), 18 (World).

### What exists to build on (stage 2, `services/interactions/registry.ts`)

- `MidiQOL.interactions.providers.register(actionId, providerId, { label, applies?, perform, chargesCost? })`,
  `.list(actionId)`, `.set(actionId, providerId | null)`; world setting `interactionProviders` (action id to provider
  id; the built in one is not stored).
- `runInteraction`: a chosen provider that applies performs in place of the definition's `run`; one with `chargesCost`
  pays its own cost (the item provider: the item's activity does).
- `ITEM_PROVIDER = "midi-qol.item"`, `ownChecks(actor, identifier)`, `useForAction(context, activity)` (a use marked
  `workflowOptions.genericAction = <action id>`; `hideAction` / `searchAction` in `lib/entries/hideSearchActions.ts`
  return at once for such a use, so the action alone hides or searches).
- Settings: `providerChoices()` feeds the Config panel's `actionProviders` box (generated layout:
  `tools/settings-layout/layout.py`, never `settingsLayout.ts` by hand); form names `midiActionProvider.<index>` are
  stripped before midi's own settings are stored.
- Another module adds an action with `MidiQOL.interactions.register(id, definition)` and a provider for any action
  with `providers.register`: the settings box lists every action that has a provider.

### Stage 3, built 2026-12-25 (uncommitted: awaiting the user's review)

- **`{ type: "act", action, to? }`** (`lib/entries/hideSearchActions.ts` `actAction`; model and sentence beside the
  others; lang `Entries.Action.act`, `Sentence.Action.act` / `actOn`, the field label reuses `Entries.Form.ActionType`).
  It calls `runInteraction(id, subject, onto, { paid: true })`: a paid run skips the budget check, the confirm and
  the spend, and a use made to carry it out (an activity-defined action, the item provider) carries
  `workflowOptions.costPaid`, which a cost contributor (`midi-qol.actionPaid`, registered in `registerInteractionBasics`)
  turns into no cost. A use marked `genericAction` with the same id does nothing in `act` (no loop when the creature's
  own item carries the action out and itself has an `act` rule).
- **Retired**: `{ type: "hide" }` and the `{ type: "search" }` form reading a use's check. `search` needs `take` or
  `rolls` now. Templates `Template.search.take` / `.rolls`; `Template.hide.*`, `Entries.Action.hide`, `Field.hideDC` gone.
- **Content**: the six action items (Dash, Disengage, Hide, Search, Attack, Magic) and `scripts/cat/actions/attack.mjs`,
  `magic.mjs` removed; packs compiled. Mount and Make Miss stay in the Actions folder.
- **Tests**: batch 74 no longer needs Content: searches go through the Search action (`search(skill)`), the item
  provider's tests build their own Hide / Search items (check activities, no rule, as CPR's), 74.31 is a feature with
  an `act` rule in a combat (hides with the Stealth total, refused in the open, a failed check doesn't hide, the
  action's own cost not charged). World 6.10 builds its own Search item.
- **`ownChecks` stays exact**: the item provider matches `system.identifier` only, not the slugged name (a hand-made
  "Hide" would start being used).
- **Docs**: rule recipes (*A feature that grants an action*), the wiki's action reference (`act` added, `hide` removed,
  `search` rewritten; local checkout, uncommitted), `docs/surface.json` regenerated (entryActions +act -hide).
- **Runs** (:30005, quench-test; midi built to dist and copied, never `tools/stage.sh` while tp-game-v5 runs from
  `stage`): unit tests 549 pass; batches 74, 167, 198 and World 6: 46 pass, 1 pending, 0 fail (74 alone 22 pass).
- **Follow-ups done 2026-12-25** (midi-qol-content): the overlay *Cunning Action* (`overlays/Classes/Rogue`): its Hide
  takes the Hide action (`act`), and dnd5e's own Hiding effect is taken off the activity by an overlay change
  (`system.activities.<id>.effects` = `[]`; an overlay's `removes` only suppresses the effect on the item, which does
  not stop an activity applying its copy). Content's batch 212 used the removed Dash and Disengage items by name:
  212.1 and 212.2 now take the actions, 212.11 tests the overlay; 212: 11 pass. In the page the sentences read
  "take the Hide action", "take the Help attack action on the target", "search, taking 20 on the die", "When the owner
  takes an action…"; `act` is listed among the actions and `hide` is not.

### Stage 3 as planned

1. **The `act` rule action**: `{ type: "act", action: "<action id>", to? }`. Register with `registerAction`, a model in
   `lib/entries/actionModels.ts`, sentence wording beside the other actions (`actionSentences.ts`), language keys
   (look for ones to reuse first). It runs the catalogue entry for the rule's creature (`run.found.actor`) with the
   catalogue cost waived: the feature's own activity has paid. `runInteraction` needs a way to run with no cost
   (an option, not a second code path); the provider chosen for the action still applies.
2. **Drop the six content pack action items** (`midi-qol-content/pack-src/sampleitems/Actions/`: Dash, Disengage,
   Hide, Search, Attack, Magic) and the two CAT macros Attack and Magic launch. The Search item is a registered CAT
   automation (`flags.cat.automation`): dropping it removes that offer. Compile the packs with the world shut down.
3. **Retire the from-a-check rule forms** in `hideSearchActions.ts`: `{ type: "hide" }` and the `{ type: "search" }`
   branch that reads the use's check. Keep `search` with `take`, `rolls` and `passive` (World's Searching status uses
   `{ on: "ended", if: "event.expired", do: [{ type: "search", passive: true }] }`). No aliases before release.
   The item provider then needs its own way to hide or search from the item's roll (it already does: `hideWithItem`,
   `searchWithItem`), so `workflowOptions.genericAction` and its codec key can go if nothing else reads them.
4. **Tests**: 8 tests of batch 74 use the content items (74.31 uses the Hide item from the sheet): move them to the
   action or to an item built in the test with an `act` rule. The user has agreed to reworking these tests.
5. Estimate from the sizing table: about +90 / -150 lines in midi, 6 item files and 2 macros removed, 8 tests moved.

### Stage 4, the `acts` event: built 2026-12-25 (uncommitted: awaiting the user's review)

- Raised by `runInteraction` after an action is done, whichever way it was carried out (`raiseActs` in
  `services/interactions/registry.ts`; the hook `midi-qol.interaction` is unchanged): `source` the acting creature,
  `target` the creature it acted on when it acted on one, `event.action`, `event.provider` (absent for the built in
  way), `event.variant`. Registered in `hideSearchActions.ts`, described in `eventFields.ts`, grouped with
  `attacks` / `casts` (`eventVocabulary.ts`), lang `Event.acts.label` / `.sentence`. No new top-level name.
- A creature's own rule needs no `who`; a watcher's is `who: { is: "near", of: "self", within: N }` (`of: "bearer"`
  is refused with a warning). An `effect` action outside a use needs `mode: "apply"`.
- Test 74.36: the hider's own rule and a watcher's rule run for Hide and not for Dodge.
- Runs (:30005): unit tests 549 pass; batches 74, 167, 198 and World 6: 47 pass, 1 pending, 0 fail (74 rerun alone
  after correcting the test's watcher rule: 23 pass).

### Stage 4b, Hide as the 2024 rules: built 2026-12-25

Revised twice on 2026-12-25 at the user's direction. Per observer hiding stays in midi-next (the released lines have
had it since 14.6.5, as the default, so a 14.7 world's stored choice must keep working with no other module); the
2024 hide is one more choice of the Hidden setting. Nothing of it is in Midi QOL World.

- **The perception service says what a hide is** (`services/perception/service.ts`): a provider's `hideForm()`
  ("invisible", "perObserver", "none") and `hiddenFrom`; the service is `setBy` the Hidden setting and Force vision
  when checking. midi's provider answers from the Hidden setting (`optionalRules.hiddenAdvantage`): `invisible` (new,
  a new world's default: the hide carries the Invisible status, for every other creature alike, its allies included),
  `none` (as stored by the releases: per observer on the map only, now labelled so), `perObserver`,
  `perObserverPassive`, `perceptive` (form "none": the Perceptive rule, `rules/hiddenAdvantage.ts`). Stored values are
  untouched and mean what they meant; a world that had the retired Optional rules switch off still gets `none`.
- **`lib/hiding.ts`**: with the form "invisible", `markHidden` adds the Invisible status, and a hide made by
  something else (the token HUD, CPR's Hide, a macro) gets it in `preCreateActiveEffect`; with DAE's dependent
  conditions the actor also gets dnd5e's Invisible condition effect while the hide lasts. The two libWrapper detection
  patches are registered the first time the form is "perObserver" (looked at on `midi-qol.ConfigSettingsChanged` and
  as a hide is created) and pass every call straight on while it isn't. They are never unregistered: libWrapper finds
  a wrapper by its target's path, and unregistering `CONFIG.Token.documentClass.prototype.hasStatusEffect` failed
  ("no such wrapper has been registered") on the first switch after a load. `MidiQOL.hiding.perObserver()` says
  whether hiding is per observer.
- **Tests**: batch 74 as before 4b (per observer), plus 74.37 (the Invisible choice: enemy and ally alike stop seeing
  the hider). 167.3 left Orc2 Prone (it cancelled a later test's disadvantage): its cleanup removes it.
- **Runs** (:30005): midi unit tests 549; batches 74, 167, 198, 102, 128, 180 and World 6: 73 pass, 1 pending,
  0 fail, no console errors.
- **A 14.7 world moved to midi-next** (settings compared by reading both lines): stored values carry over. Open: 14.7
  roll statistics (`RollStats`) are not adopted by Midi Roll Statistics; the nearbyFoe fallback after the defaults
  merge never runs.
- Not done: a conversion of hides already on tokens when the setting changes; the wiki; the setup wizard.

### Stage 4 as planned

- **The `acts` event**: called from `runInteraction` after a run (where the hook `midi-qol.interaction` is called now),
  with the acting creature as the event's `source`, what it acted on as `target`, `event.action` and
  `event.provider`. Register with `registerEvent`, `eventFields.ts`, `eventVocabulary.ts`, and
  `midi-qol.Event.acts.label` / `.sentence` (`test/eventVocabulary.test.ts` requires them).
- **4b, Hide's base as the 2024 rules** (the Invisible condition, DC kept, hiding-spot rule) with today's per-observer
  behaviour moved to Midi QOL World as a provider: size it properly first (sketch in *Hide: base and plugin*).

### Stage 5

The rename to Generic Actions across midi, World, DAS HUD and the tests in one pass, stored keys converted by an
in-page script, when the shared tree has no uncommitted work of another session's. The user also wants the settings
more prominent than today's Interactions tab (their own tab, or a place in Mechanics).

### Constraints that apply to this work

- Another session (midi-qol-14x-81) works in the same trees. On 2026-12-24 it had uncommitted work in `utils.ts`,
  `lib/entries/engine.ts`, `bareNames.ts`, `config.ts`, `conditionPhrases.ts`, `entryModel.ts`,
  `apps/ConditionEditor.ts` and tests 229: ask it before touching those, and commit only one's own files.
- The user approves each stage and each commit. After a midi change: `npm test`, `npm run build`, `tools/stage.sh`,
  `npm run surface`, then the narrow batches (74, 167, 198, the hub batches; World 1, 3, 6) on quench-test, never a
  combat or time advance in tp-game-v5.
- Open, offered and not asked for: a canvas control on lootable bodies; dropping midi's "found something" line when
  every find has a card; folding World's `lootProvider` setting into the general provider choice; telling CPR's
  author that its Search finds nothing.

### From the other session, 2026-12-24 (its work committed, HEAD 7bbc08d4; the rules engine files are free)

- **Rules fail noisily.** An unknown top-level name in a rule's condition or formula, a condition that throws, and a
  formula reference to nothing under `self`/`source`/`target`/`origin`/`near`/`item`/`entry.item` are each reported
  once per rule per session (console error, toast, `MidiQOL.entries.problems`). A new top-level name in a rule's data
  (from the `acts` event or the `act` action) must be added to `RULE_NAMES` in `lib/entries/bareNames.ts`; names under
  `event.*` need nothing. A select field named `filter` is fine unless the action model declares it a ConditionField.
- **Stand-in tokens** (`tokenFor(actor, { create: true })`) are no longer among `actor.getDependentTokens()`: find one
  with `tokenFor`. (Core applied special statuses to the stand-in and threw in `prepareData` when the actor became
  invisible, which Hide does.)
- **Identifier lookups** (`identifiedItems`, `effectSource.ts` `itemIdentifier`) fall back to the slugged name for an
  item with no stored identifier. `services/interactions/registry.ts` `ownChecks` was left alone on purpose (a
  hand-made "Hide" would start matching `hide`): to decide in stage 3.

### Stage 5 done (2026-12-25, not committed when written)

The rename, by the user's choices: code name `genericActions`; one word everywhere, Midi QOL World's entries included;
the settings on their own tab, moved forward.

- **midi-next**: `services/genericActions/` (was `services/interactions/`), `MidiQOL.genericActions`, the services
  `genericActionReach` / `genericActionAccess` / `genericActionTarget`, the hooks `midi-qol.genericAction` and
  `midi-qol.genericActionTargetChanged`, the config setting `genericActions`, the world settings `genericActionReach`
  and `genericActionProviders`, lang keys `midi-qol.GenericActions.*`. `MIDI_API_VERSION` was not raised (2.0.0,
  unreleased).
- **Settings window**: the old Movement & Interactions tab is two tabs. *Generic Actions* comes straight after Rules
  (the switch, Grapple / Hide / Search settings, how each action is carried out, reach and sight); *Movement* keeps
  movement, opportunity attacks, click to attack, the free object interaction and overlapping tokens. Changed in
  `tools/settings-layout/layout.py` and `table.json`, never in the generated files.
- **Not renamed**: the rules' free object interaction (`objectInteractions`, the economy's `objectInteraction`
  counter), World's stored `interactable` record, core's own names.
- **Stored settings**: `tools/world-generic-actions.js`, run once per world with the renamed midi loaded (lists by
  default; `globalThis.__dryRun = false` converts). Run on quench-test (:30005). tp-game-v5 needs it when the rename is
  staged there.
- **Other repos**: Midi QOL World (`src/genericActions/`, strings, README), DAS HUD (the model's `genericActions`), both
  test modules (166, 167, 198 renamed), Content's batch 212, the setup wizard's README, the wiki.
- **Open**: the settings pictures in `GettingStartedPics/settings/` were renamed to the new tab ids but still show the
  old tab; French strings for the renamed keys are the old translations; DAS HUD has two failing unit tests about its
  manifest addresses that are not from this work.
