# midi-qol (midi-next) to-do

What is open on midi-next, for us and for module authors following the roadmap. Tick an item (`- [x]`) when it is done
and move it out at the next release; add new ones under their heading with where they came from. Companion modules keep
their own: Midi QOL World, Content, Editor, DAS HUD, setup wizard (each repo's `TODO.md`).

Marks: **Decision** needs the maintainer's call; *(partly done)* says what is left.

## Release 14.20.0

- [ ] **Decision**: foundryvtt.com for midi-next's first non-beta line (14.20.x is on `latest-next-beta`, which `release.yml` never publishes there).
- [ ] DAE minimum version (now 14.6.12): list every DAE feature midi-next and Content rely on; raise it to the DAE release carrying dae-dnd6 466d60b (conditions may call `getByType`: Content's True Strike), pushed but not released (DAE's last tag is v14.6.13), and release that DAE first.
- [ ] **Decision**: socketlib required or optional (midi makes no socketlib calls of its own since 9e31ddec; it registers the handler names for other modules).
- [ ] **Decision**: step 0, the release content.
- [ ] Step 1: freeze the stored formats.
- [x] Creature knowledge is midi's (user, 2026-12-11: storing it in the provider was a serious error): `lib/creatureKnowledge.ts`,
  kept in the GM-only compendium `world.midi-qol-creature-knowledge` (entry `midiKnowledge000`), learned by the active GM,
  sent to each player filtered by the reveal policy; HP ranges from kills and condition immunities added. The
  combatRecord service is events only; Encounter Chronicle no longer records knowledge. tp-game-v5's 17 records moved.
  Verified on quench-test (a kill: HP 469–504 for an HP 500 orc; Poisoned on a skeleton; Player2 receiving both, and
  later changes); 178.16 and 178.46 pass; condition immunities tested by 178.53. Left: a Quench test for HP ranges from kills.
- [ ] Review after the 2026-12-12 tp-game-v5 game (user): creature knowledge gathering stays in midi only. (The 12-12 and 12-19 games showed no show-stoppers.)
  - **Decision**: its store, a world setting or the GM-only world compendium. A world compendium is world data
    (`worlds/<id>/data/packs`), not replaced by a module release; a world setting reaches every client, so players
    could read what the reveal policy hides from them. Built with the compendium (5a582f8d).
  - What the game showed: HP ranges from kills, condition immunities, players receiving their filtered knowledge.
  - Encounter Chronicle's unused `acRange.ts` and its test: left in place until then.
- [ ] Step 2: upgrade test on a played world: the release plan's step 2 checklist (load console, automation report, scripted uses, comparison with 14.7) on tp-game-v5, which runs midi-next on :30004; no result recorded.
- [ ] Step 3: performance *(partly done)*: perf.mjs pins AC 5 (a tie for actor1's +0 attack; pin 1); a matched back-to-back run with 14.7 on :30003; a count of awaited round trips per use.
- [ ] **Decision**: step 4, behaviour with no GM connected (proposed: fall back to dnd5e's with a notice).
- [ ] Step 5: security review (handlers reachable through `midi-qol.call` and the request core). Trusting the ids a request carries is not part of it: see After the release.
- [ ] Step 5b: code quality review (user, 2026-12-11): duplicate code, inconsistent ways of doing the same thing,
  hand-rolled helpers, readability refactors, measured against the style guide. Report first; refactors chosen from it
  before the release. The style guide and how to run the review are in the maintainer's local notes.
- [ ] Step 6: documentation and packages *(partly done: developer pages in the wiki, midi-next-Architecture and midi-next-Extending)*: publish `@midi-qol/types` and `@midi-qol/check` to npm (needs the `@midi-qol` npm organisation and a login); 14.20.0 release notes (Changelog.md has one line); README's release row says "beta", not alpha.
- [ ] Step 7: translations (rough count, 2026-12-21): pt-BR lacks ~2,560 of en's ~4,190 keys (~920 rules, entries and sentences), fr ~1,180; pt-BR first.
- [x] Step 7b: HUD packaging: midi ships the midi hub; midi-das-hud is its own module (repository, `latest-next-beta` manifest, release workflow, f81e996), nothing of it bundled in midi. Its first release is step 8.
- [ ] Step 7c: the Exploration Budget replacement is a part of Midi QOL World, public (user, 2026-12-22); plan and its decisions in midi-qol-world `docs/ExplorationTurns-2026-12-22.md` (one is a midi change: an out-of-combat movement provider).
- [ ] Step 8: companion releases (DAE first; Content, World, Editor, DAS HUD, statistics, Encounter Chronicle, setup wizard): all at 14.20.0 with release workflows, none tagged. The setup wizard's manifest is `latest-midi-next`, the others' `latest-next-beta`: confirm.
- [x] Step 9: table trial: tp-game-v5 games on 2026-12-12 and 2026-12-19, no show-stoppers (user, 2026-12-21); the problems they found were several, not written down here.
- [ ] Step 10: release mechanics (`npm run release` / `tag` exist; no v14.20.0 tag).
- [x] Push: midi-next, tests-next and midi-qol-content are pushed (up to date with their remotes 2026-12-21); push again before the release.

## After the release: removals

- [ ] 14.21.0: unused step hooks, attackAdvAttribution, legacyAttribution, noAutoAttack, assigning advantageSaves / disadvantageSaves / saveAttribution.
- [ ] 14.22.0: renames, on-use tables read as lines, everything inherited from 14.7; the area rules' first-form reader.
- [ ] 14.24.0: step hooks in use and CAT's premades forms, the Complete hooks, attackAttribution, `workflow.<stepMethod>()`, unregistered workflowOptions keys on the card, direct action marker writes, noOnUseMacro / onlyOnUseItemMacros.
- [ ] Deprecations doc (docs/Deprecations-2026-12-03.md): add the 2026-12-18/19 rule and condition-name deprecations (220dc26a, a7ba23ea; end 14.22), and a warning plus a row for the area rules' first-form reader.

## After the release: security

Not a concern for 14.20.0 (user, 2026-12-25): trusting the ids sent in socket requests is looked at later.

- [ ] Who the caller is (security): midi's query takes the user id from the message (`lib/midiQueries.ts`, `data.userId`); a player's client could name another user. Fix: use the handler's second argument, core's `queryContext.user` (Foundry 14.371 `users.mjs:230`).
- [ ] Midi QOL World's GM socket actions trust their requests (its `TODO.md`, Security).

## Decisions waiting

- [ ] Workflow.ts: what is left on the size list is moving code, not removing it. Which moves, if any: the effects stage to workflowSteps/effects.ts, roll bonus orchestration to services/rollBonuses, the workflow registry statics to lib/workflowRegistry.ts, damage messages to damage/messages.ts (each needs some private state exposed).
- [ ] forceTemplateTargeting option key (unused): remove from the type and key list, from the type only, or keep.
- [x] Convenient Effects on sample items: an item with `flags.cat.automation` skips Convenient Effects unless its activity says otherwise (the default changed; items already set to none left as they are).
- [ ] Three contracts: may a module change or cancel another owner's action or only observe (built: both); world facts are raised on every client with the handler's `on` choosing (docs/FactsAndPoints-2026-12-03.md), not the plan's proposal: confirm or change; a GM authoring screen for vocabularies.
- [x] Setup wizard for midi-next: committed (47638ac, 55859f6, 95f50a6: 14.20.0 on `latest-midi-next`).
- [ ] **Decision**: rules and an enchantment's effects (2026-12-14, parked). References should go one way: an enchantment's rules
  may name its own effects and the base item's fields; the base item's own rules shouldn't name the enchantment's effects (they
  exist only while it is applied). Example: Sample Item *Sword of Wounding* (midi-qol-content `sampleitems/Enchantments`): its
  enchantment's `flags.midi-qol.entries` change applies `what: "MpSL19PAvrQTJZTG"` (Wounded and Cannot Heal), an effect on
  Sword of Wounding, not on the enchanted sword. Today `useChanges.ts` `enchantersOf` looks a rule's effect up on any item that
  enchanted the rule's item, for every rule on it (base item rules too), and breaks if the enchanting item is gone or out of
  reach. The editor's *What* list shows only the edited item's effects (`EntryEditor.ts` ~727, `entriesPart.ts:167`,
  `givenRulesEditor.ts:43`): right on Sword of Wounding; on the enchanted sword the rule is the enchantment's. dnd5e 6.1
  (`collectRiders`): an enchantment's changes set any item field and activity fields (`activities[attack].attack.bonus`,
  `system.activities.<id>.…`); rider activities are copied with new ids and **the effects they use keep their ids**; rider
  effects (base only) get new ids; rider items keep theirs; all are `dependentOn` the enchantment. Possible changes:
  (1) don't add enchanters' effects to the editor's list (rejected as backwards); (2) show a rule that came from an enchantment as
  the enchantment's on the enchanted item, read-only, edited on the enchanting item, as overlays are (first check what the editor
  shows now); (3) Sword of Wounding with a hidden automation-only rider activity using Wounded, so dnd5e copies Wounded onto the
  sword with the same id and the rule finds it on its own item (existing enchanted swords need re-enchanting); (4) then limit
  `enchantersOf` to rules from an enchantment, or remove it after checking which items rely on it. Effect rider + name lookup
  was considered and rejected: rider effects get new ids, and names are translated (Babele).

## Rules and content support

- [ ] On-use table read as rules *(partly done)*: before 14.22.0 decide what replaces [damageBonus] lines, per-step passes, and a macro's return value.
- [ ] On-use lines in MidiQOL.entries.listening.
- [ ] Rules given by an effect change *(partly done)*: no test of the DAE edit button; dnd5e's Changes tab shows an empty value; "Convert to rules" is styled as text.
- [ ] Rules on ammunition, a rule's save reroll *(partly done)*: covered only by content tests, no midi test (batch 40).
- [ ] Three contracts, stage G: 1Attack on an attack rolled outside a use; isMoved still ends from the `moveToken` hook (no movement fact); rest durations end from `dnd5e.restCompleted`, not the `creature.rested` fact. (Incapacitated is done: lib/factExpiry.ts.)
- [ ] Three contracts, stage H simplify list: items 1, 2, 3, 6, 7, 10, 11 (the numbered list isn't written down in any doc found 2026-12-21; memory paraphrases it as one function and tables for the pass call sites, the reaction table, 10, 11): write the items out here.
- [ ] New rule actions content needs: GM Inspiration (delete own item), True Resurrection (death saves, exhaustion: check whether `update` covers it). Done: Dragonhide Belt (`restore`, 4a1d960a), Sword of Life Stealing (content 4e2264c).
- [ ] Consider if more features need it (left as a script 2026-12-25): a Hit Die roll as a roll kind (`hitDie`) whose healing a rule can change. Only ember-packs' Fibrous Resilience uses it (doubles the healing; a `dnd5e.rollHitDie` hook in its item macro). Estimated 70–100 lines: `rollHitDie` doesn't go through `bonusCheck` and dnd5e's Hit Die hooks are synchronous, so it needs its own wrapper (roll without changing HP, run the bonus phases, apply the healing), and doubling needs the rolled total readable by an `add` formula.
- [ ] On-use helpers for authors: a whole-document converter for effects; a TroubleShooter report of the on-use tables left.
- [ ] Possible addition, left for now (user, 2026-12-27): a cast's choices in dnd5e's change conditions, so one applied effect varies its changes by the choice (Fire Shield: one effect, resistance by the shield chosen; today two effects picked at cast, which behaves correctly). Probed: dnd5e checks a change's condition against the actor's roll data plus the source item's, never the effect's flags; `update` cannot write an effect. Recommended form, only as a complete piece: wrap both `ActiveEffect#getReplacementData` and dnd5e's `getRuleConditionData` (roll rule changes call core's method directly and would otherwise miss it) to add `choices` from `flags.midi-qol.choices`, read-only (inside preparation), about 20 lines plus a test and a recipe; DAE's condition builder and value check taught about `choices`, or users cannot find it. Not proposed: midi's older condition flags (the effect is no longer known when they are evaluated); enchantments on items (a separate dnd5e path; wait for an item that needs it).
- [ ] Possible addition, left for now (user, 2026-12-31): casting offers (Metamagic) for a spell whose save is rolled only by a use it launches. Careful Spell is offered when the cast's own use has a save (its activity's or a paired activity's), and its pick goes with the cast (`choose.keep`, the workflow's `castChoices`: to its areas and the uses it launches). Not offered: Ice Knife (its explosion is a rule's `use` at `use.completed`, two uses: near the target and on the caster; nothing at the cast says a save follows, and the user's view is that the explosion is not the caster's cast) and area-only spells (Spirit Guardians, whose own "creatures not affected" choice covers it). What it would take, about 40 lines: (1) launched uses carry the id of the use that started the cast and read its `castChoices` and its "chosen and paid at the cast" record from it, in place of copies; (2) the pick asked once per cast, at the first launched use's save, the others waiting for its answer; (3) the rule's condition accepting a spell attack whose item has a save activity (narrow, so a utility cast is not offered). After a reload mid-cast the link is gone; an area-only spell would also need the region to record the chosen-and-paid state for its first save.
- [ ] Engine pieces the SRD spells need: forced movement on the target's turn (Command, Fear); a per-target choice of effect (Calm Emotions); granting the target an activity for a duration (Dragon's Breath); Gust of Wind's area (difficult terrain and push). Done: sight-blocking regions (66538b24), difficult terrain areas, Wind Wall's barrier, Dissonant Whispers. midi-qol-content's TODO still lists the done spells as partial.

## Bugs and loose ends

- [ ] use.ended fact not raised for an aborted use: only workflowSteps/finish.ts raises it, and facts go with the use card's next write, which an aborted use deletes. Raise it from Abort/Cleanup and deliver it without the card.
- [ ] Long-run-only failures: 191.10 and 191.11 time out in every full suite (12-13, 12-19, 12-21), pass with their batch alone. 51.7, 168.4, 190.8: not in the full suites since 12-13; drop after one more clean run.
- [ ] Swallow / Engulf tests late in long runs: 186.8 (after-each timeout, 12-21), 186.3 (12-19); 186.2 not since 12-08. Likely the late-run slow chat scroll (memory: next full suite checks).
- [ ] Core errors in long runs: the notification's `hidden` (core 14.371, a card deleted within ~100 ms of posting; 1x on 12-21) and auraeffects' null `effects` (2x, 12-21); PIXI position and _onCreateItem / _onDeleteItem not seen on 12-21. Check whether they predate midi-next.
- [ ] Port af16104d (a one-choice save gets `advantageByChoice` too) to 14.7: midi-qol-dnd6-61 Workflow.ts:7274 still has `choiceIds.length > 1`.
- [ ] CAT reads save reasons by the roll's workflowId; midi keys them by token uuid (for CAT's author): not confirmed 2026-12-21; move to the module author notes once checked.
- [ ] Older intermittent tests: 66.21 (last failed 11-18), 77.77 (11-23), 96.7 (11-25), 8.6 (no failure record): none in the 12-13 / 12-19 / 12-21 full suites; close after the next clean full suite.
- [ ] "RollFinished called when aborted" in every run of batch 85: not in the 12-21 full suite's console; confirm with batch 85 alone, then close.
- [ ] "does not exist" socket errors: 1x Item (12-21, batch unknown) and an ActiveEffect in 98.6's after-each (12-21); batch 77's two not identified since.
- [ ] Convenient Effects test coverage: the concentration link, rounds in combat, the caster's effect path; test 3.3 doesn't reach midi's path.
- [ ] Remove displayHits' `whisper` / `showHits` parameters and the `whisperAttackCard` computations that only feed them (What players see, 3c415e8e, decides visibility as the card is drawn); `whisperAttackCard` is public: check other modules first.
- [ ] Card review checklist (~/Documents/midi-card-review-todo-2026-11-05.md): only the 8 items waiting on removing the `tokenDocumentSets` setting, and displayHits (above).
- [x] Cover bugs from the 17 November audit: token cover save origin, walls-block-sight drift (c7caaa18, 2026-11-18). Unchecked: audit point 6, Sharpshooter / Spell Sniper applied three times with simplecover5e.
- [x] Script macros by players: on Foundry 14.371 an in-memory macro with no ownership is refused for players (activityPrototype.ts; 228592ec, test 4.24).
- [x] Player2 batch 124 not re-run since the save and hit checking changes (re-run 2026-12-21 after the What players see split: 3 × 11/0).

## Roadmap milestones left

- [ ] M5 compat layer: the removals at 14.21 / 14.22 / 14.24 (After the release, above).
- [x] M6 movement and opportunity attacks: ember-packs' 28 `flags.midi-qol.forcedMovement` monster features converted to `move` rules (2026-12-21, the overlay generator's converter, so each matches its overlay; Ember's own creature items already had them as overlays); packs to compile with the world down. The resolver is done (f363c4d6).
- [x] M9 world module: midi's side built; Midi QOL World keeps its own list.
- [ ] M12 more providers: specialDurations, aura, summon, areaPlacement, choosePlace, diagnostics (each only when a milestone needs it; conditions and weaponMastery are built); per-message targets, onSave and application options on damage messages (they all get the use's targets); the damage tray review; CAT fold-ins (section 10).
- [ ] M17 settings UI: profile layers (per player, per actor) and house-rule packs, if still wanted; the wizard's 2.0.0 release timing (its TODO). The wizard rework is committed; the Overview, profiles and the Combat tab are built.
- [ ] M20 GM holds (plan midi-next-M20-holds-plan-2026-11-29.md stages A–G, none built): a public `outcomes.set` write-through; a per-target effects hold (it only pauses); hold the next use; totals in the hold panel; a table row picked at a hold; releasing held uses when the GM leaves; world hold points as a setting.
- [ ] M22 turn checklist: all four of the row's contents are in lib/checklist.ts; batch 176 doesn't test ending effects or waiting requests.
- [ ] M23 statistics: mob averages (need a dry run); the audit API for CAT / Automation Auditor (needs CAT's author); the dice fulfilment check (optional). Encounter Chronicle consumes cues (d276eb6).
- [ ] M24 fewer mechanisms: opt-in world conversion (dry run, backup, undo) and TroubleShooter counts of old forms; removing the old forms (14.22.0).
- [ ] M28 choices and random tables: choice tags (`choice:element:fire`); `chooseEffects` read as a choice. The prompt, remembered and standing choices, the registry and the Editor's `midiChoices` are built.
- [ ] M33 token visuals: Blur, Cloak of Displacement and Shield samples not made (only Mirror Image uses `flags.midi-qol.visuals`).
- [ ] M11: CAT registration of midi's rules; Dragon Slayer and Sword of Life Stealing samples still have macros; the enchanted item doesn't show what its enchantments add (M11 plan).
- [ ] M18: cues `reaction.used` and `turn.start` not emitted.
- [ ] M32: OverTime to rules conversion (with M24); optional damage flags' adds before the roll.

## Later waves

- [ ] Animation providers: BLFX; a per-item animation manager (what plays, which provider). Built: Automated Animations presenter, Token Magic and Sequencer token visuals, the visuals editor.
- [x] Per-item automation options a user sets (like CPR's config): `configSpec` / `@config.*` (febba111).
- [ ] CAT helpers (choosers, target pickers) as rule elements, registered through midi's public paths. The adapter review is done (docs/CatAdapter-2026-12-11.md).
- [ ] Sentence authoring: tracked in Midi QOL Editor's TODO (S1–S8 done, S9 paused).
- [ ] Settings revisit: feature group toggles (if the Overview's feature levels don't cover them). The Combat tab is built.
- [ ] Remove samples CPR covers once CPR 2.x is released (41 overlaps).
- [ ] Tell CPR about the acOnHit / acOnAttack rename.
- [ ] Pathfinding service (idea): dragged moves routed around walls, enemies and reach.
- [ ] Protect-targets tool: a general tool for targets protected before a use (today only src/rules/sculptCareful.ts and Careful Spell's rule entries).
- [ ] WAVES as a cover option, once stable.
- [x] One Dice So Nice throw for a use's damage: one throw per damage step (8568e170); no split per visibility group.
- [ ] Choice box polish: item icons in tick lists; the confirm button's text per rule ("Drop" not "Use").

## Older notes

### Settings Consistency: allowUseMacro vs allowActorUseMacro

These two settings have inconsistent behavior and should be made more consistent:

### Current Behavior

1. **`allowUseMacro`** - Controls whether on-use macros are executed during workflow processing:
   - When `true`: Item and actor on-use macros are collected and executed at various workflow points:
     - `preItemRoll`, `postRoll`, `preAttackRoll`, `postAttackRoll`
     - `preDamageRoll`, `postDamageRoll`, `preSave`, `postSave`
     - `preTargetDamageApplication`, `postTargetEffectApplication`
     - Target macros: `isTargeted`, `isAttacked`, `isHit`, `isMissed`, `isDamaged`, `isSave`, etc.
   - When `false`: All `triggerTargetMacros()` and `callMacros()` calls in the workflow are skipped

2. **`allowActorUseMacro`** - Controls whether the "Actor On Use Macros" header button appears on actor sheets:
   - When `true`: A gear icon button appears in actor sheet headers allowing configuration of actor-level on-use macros
   - When `false`: The button is hidden

### Inconsistencies

- `allowUseMacro` controls **execution** of macros (both item and actor)
- `allowActorUseMacro` controls **UI visibility** of actor macro configuration
- The item on-use macros config button always appears (controlled separately by `midiPropertiesTabRole`)
- There is no `allowItemUseMacro` setting to control item macro config UI visibility

### Suggested Improvements

- Consider renaming or restructuring these settings to be clearer:
  - One setting for macro execution (or separate settings for item vs actor macro execution)
  - Consistent UI visibility controls for both item and actor macro configuration
- Document the relationship between these settings more clearly

---

---

### DAE Field Evaluation for Enchantments

DAE currently applies field evaluation (e.g., `@abilities.str.mod`, roll data references) for effects on actors, but this doesn't work for enchantments.

### Current Behavior

- Actor effects: DAE evaluates field references in effect values
- Enchantments: Field evaluation is not applied

### Suggested Improvement

- Extend DAE's field evaluation logic to also apply to enchantments
- This would allow enchantment effects to use dynamic references like actor effects do

---

---

### Replace socketlib with Foundry's `user.query` (dnd6)

Not started (checked against Foundry 14.370 and the dnd5e-6.1 branch, 2026-11-15). The request redesign
(`~/Documents/midi-request-redesign-plan-2026-11-10.md`, stage 0 released in 14.6.11) comes first: its request core owns
deadlines and answers, and `User#query` then only replaces the transport.

Foundry 14 has built-in request/response messaging: `CONFIG.queries["midi-qol.name"] = handler` registers a handler
(names must be prefixed), and `user.query(name, data, { timeout })` runs it on that user's client and returns its result;
`User.queryMany(users, ...)` asks several. Gambit's Premades 3.0.5 has moved to it and dropped socketlib (`scripts/utils/queryUtils.js`,
with a `userConnected` hook so a disconnect ends the wait); CAT 0.1.7, Automated Conditions 5e, Aura Effects, Custom D&D 5e,
Enhanced Region Behavior and Simple Cover also register queries (dnd6 world installs, 2026-11-15).

Examine dropping socketlib for it:
- midi registers 61 socketlib handlers (`GMAction.ts` `socketlibSocket.register`); call sites: `executeAsUser` 22,
  `executeAsGM` 5, `executeForUsers` 2, `executeForOthers` 2, `executeForEveryone` 1, `executeForAllGMs` 1. Map each to
  a query; the "for everyone/others" ones to `User.queryMany` or a plain `game.socket` broadcast when no answer is needed.
- GM routing: `preferredActiveGM` (`GMAction.ts`) picks the `User` to query.
- Requester checks: the handler is called with `(data, { timeout, user })`, `user` being the sender, so handlers that
  should only act for an owner check it against the document.
- Permission: querying needs the `QUERY_USER` permission (players have it by default; a GM can remove it). Check it at
  ready and report it (TroubleShooter), or players' requests to the GM fail.
- A query to an inactive user throws at once; check a user asking itself (socketlib runs that locally).
- Timeouts and disconnects: `user.query` takes a timeout; add a `userConnected` hook so a wait ends when the player drops
  (see the player-wait panel).
- Data and results must be JSON-serializable, as with socketlib.
- Macros and other modules call `MidiQOL.socket()` (socketlib's `executeAsGM` etc.): keep a compatibility wrapper, with a
  deprecation warning.
- socketlib would then no longer be a required module (`module.json` requires it; 15 source files use it).
- DAE requires socketlib too, so users only lose the dependency when both move. DAE's use is small (looked at
  2026-11-15, dae-dnd6 6.1 branch): 25 handlers in `GMAction.ts`, 27 call sites, every one `executeAsGM`; three handlers
  are never called over the socket (`test`, `executeMacro`, `itemReplaceEffects`); one (`syncDependents`) reads the
  sender from socketlib's `this.socketdata.userId`, which becomes the query's `user`. DAE's socket is not part of its API.

### Recheck on Monk's TokenBar update: roll card result CSS

`css/styles.css` (end) keeps a two-digit total on one line in Monk's TokenBar roll cards (`.dice-result { flex: 1 0 auto; white-space: nowrap; }`), written for Monk's TokenBar 14.01. When Monk's TokenBar updates, roll a two-digit save through it with the rule removed; drop the rule and its 14.6.10 changelog line if Monk's shows it on one line.
