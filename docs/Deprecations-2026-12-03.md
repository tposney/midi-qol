# midi-next: planned releases and what each removes

2026-12-03. The map of deprecations in midi-next by the release that ends them. Keep it in step when a deprecation is
added or a release is cut. Line numbers are not given: search the source for the `until`.

## Version numbers

- midi-next is published under the manifest `latest-next-beta`, from 14.20.0 on (decided 2026-12-03): only those who
  installed from it are offered its releases.
- midi-next's first release is **14.20.0** (decided 2026-12-03). It was planned as 15.0.0 until then; no 15.x was
  ever released, tagged or published.
- New deprecations in midi-next are dated `since: "14.20.0"` or the release they are added in.
- The 14.7 line (branch `dnd5e-6.1`) keeps its own numbers: 14.7.x, then 14.8.0 and 14.9.0.
- The compatibility line (`lib/compatLine.ts`, world setting `compatibilityLine`, default 14.7.0) is the 14.7 to 14.9
  release whose deprecation state midi-next presents. It decides only the deprecations inherited from that line.

## Planned midi-next releases

| Release | Removes |
|---|---|
| 14.20.0 | first release. Already gone in it: `flags.midi-qol.deathSaveBonus` and `flags.midi-qol.concentrationSaveBonus` set on an actor directly (an effect using either is mapped to dnd5e's own field and still works); the setting *Add item on use macro to sheet* (`allowUseMacro`), which had become the switch for all onUse macros: macros and the points they run at are always on, and `configSettings().allowUseMacro` stays, always true, for modules that read it |
| 14.21.0 | the step hooks no installed module was found using (46); `workflow.attackAdvAttribution` and `tracker.legacyAttribution` (the old `"type:source"` Set); `workflow.noAutoAttack`; assigning `advantageSaves`, `disadvantageSaves`, `saveAttribution` |
| 14.22.0 | the old spellings: reaction label `isSaveFail`, target macro pass `isPreAttacked`, trigger type `reactionhit`; `MidiActivityMixin`; `attackAgain`; everything the 14.7 line ends in 14.8.0 and 14.9.0 |
| 14.24.0 | the step hooks installed modules use (14), and CAT's `premades` forms (7); the hooks `AttackRollComplete`, `DamageRollComplete`, `RollComplete`; `workflow.<stepMethod>()`; unregistered `workflowOptions` keys on the card; midi's action markers written directly; the use options `noOnUseMacro` and `onlyOnUseItemMacros`; `workflow.attackAttribution` |

## Deprecations new to midi-next

| Deprecated | Use instead | Since | Until | Where |
|---|---|---|---|---|
| Step hooks `midi-qol.pre<Step>` / `post<Step>` with no known user (46), and their `midi-qol.premades.` forms | the point `use.pre<Step>` / `use.post<Step>` | 14.20.0 | 14.21.0 | `steps/stepHooks.ts` |
| Step hooks in use: `preStart`, `postStart`, `preValidateRoll`, `prePreambleComplete`, `preTemplatePlaced`, `preAttackRollComplete`, `postAttackRollComplete`, `preDamageRollComplete`, `preWaitForSaves`, `preSavesComplete`, `postSavesComplete`, `preCompleted`, `postCleanup`, `preAbort` | the same points | 14.20.0 | 14.24.0 | `steps/stepHooks.ts` |
| `premades` forms CAT uses: `postNoAction`, `postPreambleComplete`, `postRollFinished`, `postSavesComplete`, `postTemplatePlaced`, `postWaitForAttackRoll`, `preDamageRollComplete`, `postAttackRollComplete`, `preUtilityRollComplete` | the same points | 14.20.0 | 14.24.0 | `steps/stepHooks.ts` |
| `midi-qol.AttackRollComplete` (Automated Animations, Aeris Cinematic Crits) | point `use.attackRollComplete` (like for like); fact `use.attackRolled` only to observe | 14.20.0 | 14.24.0 | `steps/stepHooks.ts` |
| `midi-qol.DamageRollComplete` (Automated Animations, DDB Importer) | point `use.damageRollComplete`; fact `use.damageRolled` only to observe | 14.20.0 | 14.24.0 | `steps/stepHooks.ts` |
| `midi-qol.RollComplete` (Automated Animations, DDB Importer, ember-packs, Encounter Chronicle, MISC, Readied Actions) | point `use.rollComplete`; fact `use.completed` only to observe | 14.20.0 | 14.24.0 | `steps/stepHooks.ts` |
| Reaction label `isSaveFail` in a reaction condition | `isSaveFailure` | 14.20.0 | 14.22.0 | `utils.ts` `evalReactionActivationCondition` |
| Target onUse macro pass `isPreAttacked` | `preAttack` | 14.20.0 | 14.22.0 | `Workflow.ts` `triggerTargetMacros` |
| Use options `noOnUseMacro`, `onlyOnUseItemMacros` (Gambit's Premades passes the first) | `workflowOptions.quiet`: `"all"`, `"others"` | 14.20.0 | 14.24.0 | `lib/useCause.ts` `useQuiet` |
| `Workflow#checkHits` options `noOnuseMacro`, `noTargetOnuseMacro` | `noOnUseMacro`, `noTargetOnUseMacro` | 14.20.0 | 14.22.0 | `Workflow.ts` `checkHits` |
| Reaction trigger type `reactionhit` | `reaction` | (silent alias) | 14.22.0 | `steps/reactionTriggers.ts` `ALIASES` |
| `MidiQOL.activityTypes.MidiActivityMixin` | dnd5e's own activity classes | 14.20.0 | 14.22.0 | `midi-qol.ts` |
| `MidiQOL.activityTypes.attack.attackAgain` | `activity.rollAttack({ workflow })` on a finished use | 14.20.0 | 14.22.0 | `rolls/attack.ts` |
| `flags.midi-qol.onUseMacroName` (an item's or actor's stored on-use macro table, or an effect change to it) | rules: `flags.midi-qol.entries` (an item's *Convert to rules*; an effect change to `flags.midi-qol.entries`, Add, the rule as JSON) | 14.20.0 | 14.22.0 | `lib/onUseTable.ts` (read as rules until then) |
| `workflow.onUseMacros` (read only since 14.20.0; `ammunitionOnUseMacros` removed) | rules | 14.20.0 | 14.22.0 | `Workflow.ts` |
| `actor.flags["midi-qol"].onUseMacroParts` (read only; no longer on items) | rules | 14.20.0 | 14.22.0 | `patching.ts` `deprecatedOnUseParts` |
| `workflow.<stepMethod>()` called directly | registered steps | 14.20.0 | 14.24.0 | `Workflow.ts` |
| `workflowOptions.<key>` kept on the card for a rebuilt workflow | (see the warning) | 14.20.0 | 14.24.0 | `lib/workflowOptionsCodec.ts` |
| midi's reaction / bonus action marker created or deleted directly | the economy service's facade | 14.20.0 | 14.24.0 | `services/economy/ledger.ts` |
| `workflow.attackAttribution` (CAT and Automated Conditions 5e read it) | `workflow.tracker.attribution`: the same map (type, then source, then display name) | 14.20.0 | 14.24.0 | `Workflow.ts` |
| `workflow.attackAdvAttribution`, `tracker.legacyAttribution` (CAT and Automated Conditions 5e call `.delete()` on the second): now a copy made from the map, so changing it changes nothing | `workflow.tracker.attribution`; add a reason with `tracker.addAttribution(type, source, name)` | 14.20.0 | 14.21.0 | `Workflow.ts`, `lib/RollModifierTracker.ts` |
| `workflow.advantageSaves`, `disadvantageSaves`, `saveAttribution` assigned (`addSaveAttribution` removed: nothing called it): each target's save records its own mode and reasons | read them, or `workflow.saveOutcomeFor(token)`; add a reason to the save's tracker before it is rolled | 14.20.0 | 14.21.0 | `Workflow.ts`, `lib/cardStateStore.ts` |
| `workflow.noAutoAttack` set by a macro (midi never set it) | an activity with no attack, or `MidiQOL.DamageOnlyWorkflow` | 14.20.0 | 14.21.0 | `Workflow.ts`, read in `rolls/damage.ts` |

A step hook warns only when something is listening to it, once per hook. What replaces a hook narrowed to an item
or activity (`midi-qol.RollComplete.<uuid>`) and `Hooks.once` is in `FactsAndPoints-2026-12-03.md` (`about`, `once`).

`MidiActivityMixin` and `attackAgain` were dated "since 15.0.0, until 15.1.0" before the renumbering; they
end in 14.22.0 (decided 2026-12-03). The last three rows were "since 15.0.0" with no end date; they end in 14.24.0.

## Removed in 14.20.0 without a deprecation

Nothing called these: midi, its tests, its companion modules, or any module installed on the test servers (CAT, CPR,
MISC, Gambit's Premades, Automated Conditions 5e among them). What a macro uses instead:

| Removed | Use instead |
|---|---|
| `workflow.addDamageRolls(rolls)` | `await workflow.setDamageRolls([...workflow.damageRolls, ...rolls])`; for damage shown as a bonus, `await workflow.setBonusDamageRolls([...(workflow.bonusDamageRolls ?? []), ...rolls])`. Both roll an unrolled roll and give the added rolls the first roll's properties, which `addDamageRolls` did not |
| `workflow.runTriggeredActivity()`, `workflow.triggerSpecOf()` | `await workflow.triggerActivity(spec)` with `spec` `{ activity, to, rollAs, condition?, consume, configure, chain?, near? }` (the activity's own settings are in `workflow.activity.midiProperties.triggeredActivity*`), or `await workflow.activity.getTriggeredActivity()` and `MidiQOL.completeActivityUse`. The activity's Trigger Activity still runs at `use.completed` |
| `workflow.removeEffectsButton()` | `await workflow.chatCard.update({ "system.midi.progress.effectsApplied": true })` |
| `Workflow.removeItemCardConfirmRollButton(cardUuid)` | `await Workflow.removeItemCardButtons(cardUuid, { removeConfirmButtons: true })` |
| `workflow.placedTemplateCount` (the field: written, never read, 0 on a rebuilt workflow) | `workflow.templateUuids.length` for the templates placed (a spell's several areas are one region: `fromUuidSync(uuid).shapes.length` each); `workflow.needTemplate` for "areas still to place" |
| `DummyWorkflow#simulateAttack(target)` | `await MidiQOL.preview(activity, targets)`: the formula, advantage with its reasons and the chance to hit, with no roll, dialog or ammunition spent |
| `DummyWorkflow#simulateSave(targets)` | nothing: it had no caller and no test |
| `workflow.itemUseComplete` (true from the first point a macro or hook sees the workflow) | `workflow.chatCard` (or `workflow.itemCardUuid`) for "the use's card exists" |
| `workflow.otherDamageFormula` (returned `""` with an error since 12.4.29) | `workflow.otherActivity?.damage.parts` for the formulas, `workflow.otherDamageRolls` for what was rolled |
| `workflow._formatAttackTargets()` | `workflow.targetDescriptors` (midi's per-target figures) or dnd5e's `TargetsField.getDescriptors(tokens)` |
| `MidiQOL.UserWorkflow` (an empty subclass, never constructed by midi) | `MidiQOL.Workflow`. A card that names it is rebuilt as a `Workflow` |
| `Workflow.forceCreate` (and on its subclasses) | nothing: it was never read |
| Ports (`workflow.ports`, `workflow.setPort`, `MidiQOL.Workflow.defaultPorts`): new in midi-next, never released | `requestSaves`: a `rollRequests` adapter; `askReactions`: the reaction steps and the `reactions` service; `applyDamageCard`: `midi-qol.preTargetDamageApplication` |
| `workflow.advReminderAttackAdvAttribution`, `tracker.advReminderAttribution` and the `adv-reminder` labels midi put on the attack dialog's options (Advantage Reminder has no dnd5e 6 release and no longer read them) | `workflow.tracker.attribution` |
| `workflow.checkTargetAdvantage()` (an empty method) | a `rollModifiers` contributor |
| `TrapWorkflow#setDescriptorACModifiers()` (it only threw) | nothing |

## Inherited from the 14.7 line: all end in midi-next 14.22.0

Decided 2026-12-03. The code keeps the 14.7 line's own `until` (14.8.0, 14.9.0): that is what the compatibility line
setting is compared with. The warning a user sees says "until 14.22.0" (`lib/compatLine.ts` `shownUntil`).

| Until on the 14.7 line | What |
|---|---|
| 14.8.0 | usage card flags (`GMOnlyAttackRoll` and the card's other midi flags); `Workflow.workflows` as a copy; `Workflow.getWorkflow` given an activity uuid; `Workflow.getWorkflowByActivityUuid`; `Workflow#noAutoDamage`; `Workflow#noOptionalRules`; `Workflow#unSuspend`; the old `workflow.<name>` fields; `DamageOnlyWorkflow#itemCard`; `MidiQOL.debouncedUpdate`; canvas tokens in token sets (the `tokenDocumentSets` setting) |
| 14.9.0 | `member.document` on a token set's members (the `TokenDocument#document` shim); `system.traits.<trait>.value` source traits |
| "midi-qol 14.8" (Foundry's own until text) | Advantage Attribution options under "Move roll formula to tooltip"; `configSettings().useDamageDetail` |

midi-next keeps all of these working while the line is 14.7.0: CAT and CPR still use the 14.8.0 ones.

## Undated, older

| What | State |
|---|---|
| `computeCoverBonus(attacker, target, item)` | warns, no end date |
| damage entry fields renamed in 14.7.0 (`utils.ts`) | warns, no end date |

## Open

Nothing.
