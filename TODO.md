# midi-qol (midi-next) to-do

What is open on midi-next, for us and for module authors following the roadmap. Tick an item (`- [x]`) when it is done
and move it out at the next release; add new ones under their heading with where they came from. Companion modules keep
their own: Midi QOL World, Content, Editor, DAS HUD, setup wizard (each repo's `TODO.md`).

Marks: **Decision** needs the maintainer's call; *(partly done)* says what is left.

## Release 14.20.0

- [ ] **Decision**: foundryvtt.com for the full release (betas never go there).
- [ ] DAE minimum version: list every DAE feature midi-next relies on, set the real minimum, plan that DAE release with this one.
- [ ] **Decision**: socketlib required or optional.
- [ ] Who the caller is (security): midi's GM query takes the user id from the message; a player's client could name another user.
- [ ] **Decision**: step 0, the release content.
- [ ] Step 1: freeze the stored formats.
- [x] Creature knowledge is midi's (user, 2026-12-11: storing it in the provider was a serious error): `lib/creatureKnowledge.ts`,
  kept in the GM-only compendium `world.midi-qol-creature-knowledge` (entry `midiKnowledge000`), learned by the active GM,
  sent to each player filtered by the reveal policy; HP ranges from kills and condition immunities added. The
  combatRecord service is events only; Encounter Chronicle no longer records knowledge. tp-game-v5's 17 records moved.
  Verified on quench-test (a kill: HP 469–504 for an HP 500 orc; Poisoned on a skeleton; Player2 receiving both, and
  later changes); 178.16 and 178.46 pass. Left: Quench tests for HP from kills and condition immunities.
- [ ] Review after the 2026-12-12 tp-game-v5 game (user): creature knowledge gathering stays in midi only.
  - **Decision**: its store, a world setting or the GM-only world compendium. A world compendium is world data
    (`worlds/<id>/data/packs`), not replaced by a module release; a world setting reaches every client, so players
    could read what the reveal policy hides from them.
  - What the game showed: HP ranges from kills, condition immunities, players receiving their filtered knowledge.
  - Encounter Chronicle's unused `acRange.ts` and its test: left in place until then.
- [ ] Step 2: upgrade test on a played world.
- [ ] Step 3: performance *(partly done)*: perf.mjs pins AC 5 (a tie for actor1's +0 attack; pin 1); a matched back-to-back run with 14.7 on :30003; a count of awaited round trips per use.
- [ ] **Decision**: step 4, behaviour with no GM connected (proposed: fall back to dnd5e's with a notice).
- [ ] Step 5: security review.
- [ ] Step 5b: code quality review (user, 2026-12-11): duplicate code, inconsistent ways of doing the same thing,
  hand-rolled helpers, readability refactors, measured against the style guide. Report first; refactors chosen from it
  before the release. The style guide and how to run the review are in the maintainer's local notes.
- [ ] Step 6: documentation and packages *(partly done)*: the developer introduction; publish `@midi-qol/types` and `@midi-qol/check` to npm (no longer marked private; needs the `@midi-qol` npm organisation and a login).
- [ ] Step 7: translations: 784 rule and sentence strings untranslated (pt-BR first).
- [ ] Step 7b: HUD packaging.
- [ ] **Decision**: step 7c, the Exploration Budget replacement (requirements to restate first).
- [ ] Step 8: companion releases (Content, World, Editor, hub, statistics, setup wizard).
- [ ] Steps 9 and 10: table trial, release mechanics.
- [ ] Push: midi-next, tests-next and midi-qol-content are not pushed.

## After the release: removals

- [ ] 14.21.0: unused step hooks, attackAdvAttribution, legacyAttribution, noAutoAttack.
- [ ] 14.22.0: renames, on-use tables read as lines, everything inherited from 14.7; the area rules' first-form reader.
- [ ] 14.24.0: step hooks in use, the Complete hooks, attackAttribution.

## Decisions waiting

- [ ] Workflow.ts: what is left on the size list is moving code, not removing it. Which moves, if any: the effects stage to workflowSteps/effects.ts, roll bonus orchestration to services/rollBonuses, the workflow registry statics to lib/workflowRegistry.ts, damage messages to damage/messages.ts (each needs some private state exposed).
- [ ] forceTemplateTargeting option key (unused): remove from the type and key list, from the type only, or keep.
- [x] Convenient Effects on sample items: an item with `flags.cat.automation` skips Convenient Effects unless its activity says otherwise (the default changed; items already set to none left as they are).
- [ ] Three contracts: may a module change or cancel another owner's action or only observe; which client raises world facts; a GM authoring screen for vocabularies.
- [ ] Setup wizard for midi-next: the rework is staged in its worktree for review; it still points at the 14.x release address.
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
- [ ] Three contracts, stage G: 1Attack on an attack rolled outside a use; incapacitated, movement and rest durations have no fact.
- [ ] Three contracts, stage H simplify list: items 1, 2, 3, 6, 7, 10, 11.
- [ ] New rule actions content needs: GM Inspiration (delete own item), Dragonhide Belt (restore another item's uses), True Resurrection (death saves, exhaustion), Longsword of Life Stealing.
- [ ] On-use helpers for authors: a whole-document converter for effects; a TroubleShooter report of the on-use tables left.
- [ ] Engine pieces the SRD spells need (midi-qol-content's TODO lists the spells): a region that blocks sight inside it (Fog Cloud, Sleet Storm, Stinking Cloud); Difficult Terrain areas (Entangle, Grease, Sleet Storm, Gust of Wind); forced movement on the target's turn (Command, Fear, Dissonant Whispers); a per-target choice (Calm Emotions); granting the target an activity for a duration (Dragon's Breath); a barrier that stops ranged attacks (Wind Wall).

## Bugs and loose ends

- [ ] use.ended fact not raised for an aborted use: only workflowSteps/finish.ts raises it, and facts go with the use card's next write, which an aborted use deletes. Raise it from Abort/Cleanup and deliver it without the card.
- [ ] Five long-run-only failures: 51.7, 168.4, 190.8, 191.10, 191.11 (pass with their batch alone).
- [ ] 186.2 and 186.8 fail late in long runs (Swallow / Engulf canvas tests); look first in the next full suite.
- [ ] Core errors in long runs (PIXI position, a notification's hidden, _onCreateItem / _onDeleteItem on a null item): check whether they predate midi-next.
- [ ] The preTargetSave tracker fix on 14.7 (Workflow.ts:7275).
- [ ] CAT reads save reasons by the roll's workflowId; midi keys them by token uuid (for CAT's author).
- [ ] Older intermittent tests: 8.6, 66.21, 77.77, 96.7.
- [ ] "RollFinished called when aborted" in every run of batch 85.
- [ ] Two "Item does not exist" socket errors in batch 77.
- [ ] Convenient Effects test coverage: the concentration link, rounds in combat, the caster's effect path; test 3.3 doesn't reach midi's path.
- [ ] displayHits whisper and showHits parameters do nothing: decide.
- [ ] Card review checklist (~/Documents/midi-card-review-todo-2026-11-05.md).
- [ ] Cover bugs from the 17 November audit: token cover save origin, walls-block-sight drift.
- [ ] Script macros by players: on Foundry 14.371 an in-memory macro with no ownership is refused for players (activityPrototype.ts).
- [ ] Player2 batch 124 not re-run since the save and hit checking changes.

## Roadmap milestones left

- [ ] M5 compat layer: the removals at 14.21 / 14.22 / 14.24 (above).
- [ ] M6 movement and opportunity attacks: "mostly done"; what is left isn't listed.
- [ ] M9 world module: midi's side built; Midi QOL World keeps its own list.
- [ ] M12 more providers: specialDurations, aura, summon, weaponMastery, areaPlacement, choosePlace, conditions, diagnostics; per-contribution targets and onSave on damage messages; the damage tray review; CAT fold-ins.
- [ ] M17 settings UI: the setup wizard rework (staged, not committed).
- [ ] M20 GM holds: the effects hold only pauses; no "hold the next use"; the GM edits without seeing totals.
- [ ] M22 turn checklist: not checked against the row's list (pending saves, ending effects, concentration, limiting conditions).
- [ ] M23 statistics: Encounter Chronicle consuming cues; mob averages.
- [ ] M24 fewer mechanisms: removing the old forms (14.22.0).
- [ ] M28 choices and random tables: the prompt and editor half not verified (the choice registry of 2026-12-11 is the data half's successor).
- [ ] M33 token visuals: Blur, Displacement and Shield samples not made.

## Later waves

- [ ] Animation providers: Automated Animations, BLFX, JB2A / Sequencer, Token Magic, with a management UI.
- [ ] Per-item automation options a user sets (like CPR's config).
- [ ] CAT helpers (choosers, target pickers) as rule elements; review the roll-bonus and reactions adapters before contacting CAT's author.
- [ ] Sentence authoring: whole items from the sentence view.
- [ ] Settings revisit: feature group toggles, a combat settings tab.
- [ ] Remove samples CPR covers once CPR 2.x is released (41 overlaps).
- [ ] Tell CPR about the acOnHit / acOnAttack rename.
- [ ] Pathfinding service (idea): dragged moves routed around walls, enemies and reach.
- [ ] Protect-targets tool: review careful / sculpt spell flags.
- [ ] WAVES as a cover option, once stable.
- [ ] One Dice So Nice throw for a use's damage.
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
