# Engine changes made while turning ember-packs into overlays (2026-12-07/08)

Tim asked for ember-packs' items to become midi-next overlays of Ember's own items (branch `midi-next` of
ember-packs, worktree `modulesrc/ember-packs-next`, linked into :30004's modules). Each gap found was fixed in the
engine, for all content, not in ember-packs' data. Everything here is uncommitted midi-next work, staged on :30004.
The shelved damage change `into` is in `DerivedDamage-2026-12-07.md`.

## Overlays

| Change | Where | Why |
|---|---|---|
| A part the overlay removes doesn't count as present: the overlay's part of that name replaces it | `overlays.ts` missingParts, `overlayMerge.ts` | Most Ember items change the base's own effects and damage lists, which changes can't set |
| `overlayDiff` carries an effect or activity that differs whole (an activity also when its applied effects or a list differ), removes the base's, gives the carried part a new id and rewrites what names it | `overlays.ts` overlayDiff, withOwnIds | The carried part goes beside the base's (hidden/suppressed) one; ids can't collide |
| Change ids ignored when comparing effects | `overlays.ts` effectData | dnd5e 6 gives id-less changes a new id each time they are built: every effect looked changed |
| Removals carry the base part's id; matched by id when given | `rules.ts` OverlayRemoval, `overlayMerge.ts` removalMatches | Two unnamed parts of one type (Death Burst's two saves) can't be told apart by name |
| `overlayDiff` pairs parts by id first; reports `replaces` (base id to carried id); the carried part says `flags.midi-qol.overlayReplaces`, and is added in its place, never matched by name | `overlays.ts`, `overlayMerge.ts` | The same: a replacement was taken for the other unnamed save and never added |
| An effect an overlay added, applied to a creature, loses `overlayPart` and its bare-id `dependentOn` (the marker) | `overlays.ts` preCreateActiveEffect | dnd5e's dependents registry threw when the copy was deleted |
| Scope `itemIds`: an item id, or `<actor id>.<item id>`; a leftover identifier (`feature`, `new-item`) is matched only by a narrowed rule or overlay (`isNarrowed`, `identifierMatchable`) | `rules.ts`, `overlays.ts` overlayFor | Ember's passive features have no activities to narrow by, and their identifiers are copy leftovers; item ids are reused across Ember's creatures |
| Creature settings from another source: `MidiQOL.rules.registerCreatureSettings(source, { identifier, byCreature })`, or an overlay-pack item flagged `flags.midi-qol.creatureSettings`; read before the field's own `byCreature`; a creature is also keyed by its own id | `config.ts`, `overlays.ts` registerOverlayPack | Ember's swallowers' Swallow values without putting Ember into midi-qol-content |
| `MidiQOL.rules.overlayDiff` exposed | `midi-qol.ts` | The generator diffs in a page, where dnd5e migrates Ember's old data |

## Rules

| Change | Where | Why |
|---|---|---|
| Sentence view: a rule on several events whose actions name their event shows each event as a heading with its actions; a `use` action outside a use's events says neither "when the use is complete" nor "the user" | `sentences.ts`, `actionSentences.ts` | The Hydral's regeneration read as if every action ran at both events |
| Form view: a section with nothing stored is folded under its heading; an action's condition is its first field | `entriesFields.ts` foldUnlessSet, `entryModel.ts` actionFields | Tim: the form was hard to read |
| Condition phrases: missing hit points, taken (a type's) damage since its last turn started | `conditionVocabulary.ts` | |
| `who.of: "self"` is the bearer | `engine.ts` nearEntries | `EntryWho` declares it; it was skipped with a warning (content's Sentinel overlay uses it) |
| `to: "near"` with `near { within, disposition, max }` for `use`/`save`/`check` at any event (no `max`: all of them), shared with triggered activities (`chain.ts` nearCandidates, `evaluateChainLimit` moved there) | `activityActions.ts` nearSubjects | Auras on the owner's turn and bursts on death |
| `to: "target"` where there is no use warns once | `useEvents.ts` actorsFor | It resolved to nobody silently (the first aura form) |
| `damage` (and `heal`) to the target at `use.target.each`, `use.end`, `use.completed` dealt at once | `useEvents.ts` useDamageAction | Life Drain by `@taken`; before, it went into a use whose damage was done and gave hit points back |
| `applyTokenDamage` / `applyTokenDamageMany` option `note: { label }`: with `workflow`, after applying it adds a card note on the use's card under the label, saying what each creature took (names as each viewer may see them, `tokenNameMarkup`; the damage card's own words, "7 dealt", "3 healed"; maximum and temporary hit points). The rule's apply-now `damage`/`heal` (`applyNow`) use it: each gets its own damage card linked to the use, its note, and the card's undo (the heal was a bare actor update). The use card's DAMAGE line and tray stay the use's own | `utils.ts` addDamageNote, `useEvents.ts` applyNow | Tim's design after the cards were seen: a damage-only workflow on the use card summed the drain and heal into its DAMAGE line (13 shown, 7 taken). Tested: 145.28 (the note), 145.30 (an immune target: nothing taken, no maximum lost, no note) |

## Damage

| Change | Where | Why |
|---|---|---|
| `damaged` raised when damage is applied, once: a midi request's (use, tray, applyTokenDamage) by the requesting client from the GM's reply (`applied`), with its workflow; any other `applyDamage` (dnd5e's card, a midi damage card's buttons, other modules) from the `creature.damaged` fact on the GM (`RULES_RAISED_OPTION` marks the request's own; undo raises none). One `raiseDamaged(target, damage, workflow?)`; a creature's own `damaged` rules don't re-raise for damage they deal it | `GMAction.ts` requestReverseDamageCard, `useEvents.ts` | It was raised as the damage was worked out: with auto apply off the rules ran though nothing was applied, and tray, card and dnd5e damage raised none (probed on :30004) |
| `takenByType`: what counts as damage taken (healing, temp HP, midi-none, vitality, maximum left out); `taken` reads the event's own damage | `damage/application.ts`, `conditionData.ts` | One rule for `taken`, `takenSinceTurn` and the fact path |
| `takenSinceTurn.<type>` / `.total` in conditions: damage in combat since the creature's last turn started, written with the damage's own update (dnd5e.preApplyDamage), cleared after its turn-start handlers and on leaving combat | `lib/takenSinceTurn.ts` | "If it took fire damage since its last turn" (regeneration) without a damaged rule and state |
| A maximum loss larger than the current value no longer raises it; midi's value replaces dnd5e's in the update | `utils.ts` hpChangeFromDetail, `GMAction.ts` | dnd5e 6.1's `Actor5e#applyDamage` clamps with crossed bounds (125 HP, 250 maximum lost: 250 HP). Raise with dnd5e's author |

## Grapples

A Grappled effect from another creature's item (not midi's status grapple, not CAT's) becomes that creature's grapple:
marked with its token and the item's Escape Check DC (else 8 + Str + prof), the grappler given Grappling; dragging,
Escape, Let go and the grapple's end work as for the Grapple interaction (`grapple.ts` adoptItemGrapple,
grappledEffect finds a marked effect).

## Tests

- vitest: `overlayMerge.test.ts` (replace, removal by id, overlayReplaces among unnamed saves); 444 pass.
- Quench (midi-qol-tests-next): 151.30 (itemIds), 151.31 (replace on an actor's item; itemIds), 151.32 (overlayDiff:
  whole parts, new ids, `replaces`, `overlayReplaces`), 151.33 (creature settings), 151.27 (removal ids), 168.8 (an
  item's grapple), 145.27 (`of: "self"`), 145.28 (damage after the use), 145.29 (`to: "near"` at a turn; the
  `to: "target"` warning), 34.8 (a maximum loss past the value). Batches 34, 145, 151, 168, 186 pass.
- Live on :30004, Ember originals with their generated world overlays: Crystal Staff and Shield Bash pushes; Tail
  grapple (DC 18 from its Escape Check); Vampyre Spawn's Life Drain (maximum lowered by the necrotic taken); Fear Aura
  (Frightened on a failure, immune on a success); Death Burst (Blinded & Poisoned on its death); Voidfire Aura
  (damage at its owner's turn end). An instantaneous activity's region stays unless *Auto remove instantaneous
  template* is on, as for any area use.

## ember-packs (branch midi-next)

`tools/overlays/build-overlays.py` + `family_rules.py` build `pack-src/overlays` from in-page diffs (265 items: one
per Ember creature item narrowed by `<actor>.<item>`, one per player option, a creature-settings item for Swallow).
midi's flag-driven CAT macros are converted to rules (forced movement, grapple on hit, Life Drain, target
restriction, target grappled, regeneration, auras, Fear Aura) and CAT's condition resistance to a `saveRequested`
rule. Still to do: ember-packs' own CAT macros (about 20 items), 12 player items with no Ember base, Mootap's
swallow on a Tentacle hit; the content module's Sentinel test with `of: "self"`.
