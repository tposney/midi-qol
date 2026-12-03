# Stage J: retirement inventory and proposal (midi-next 14.20)

2026-12-03. First piece of stage J of the three-contracts plan: what old mechanisms exist, who uses them, and a
proposed fate for each, as put to Tim. His rulings and the release each thing ends in are in
`Deprecations-2026-12-03.md`; this file is the inventory they were made from.

Correction: `AttackRollComplete` and `DamageRollComplete`, listed in 1a, are not step hooks. They are called on
their own, like `RollComplete`, and are not deprecated.

## How the use counts were made

A scan of every `.js` / `.mjs` file of the modules installed on the four 14.x servers (`foundryv14`,
`foundryv14-dnd6`, `foundryv14-dnd61`, `foundryv14-next`) for the literal names in `docs/surface.json`. midi, DAE,
midi's companion modules, test modules and stale copies are left out.

Not seen by the scan:

- names built at run time (CAT's `midi-qol.premades.<step>` hooks were found only because CAT spells them out);
- macros stored in compendium packs, worlds and items (pack folders were skipped);
- modules not installed on those servers.

So "no user found" means "no installed module names it in code", not "nobody uses it".

## 1. Hooks: 123 recorded

### 1a. Step hooks: 62 (`pre<Step>` / `post<Step>`, plus `AttackRollComplete`, `DamageRollComplete`)

Today each is called by midi's own handler on the step's point (`use.pre<Step>` / `use.post<Step>`), at priority
100, with a second `midi-qol.premades.<step>` call beside it.

Used by an installed module (16):

| Hook | Used by |
|---|---|
| `AttackRollComplete` | Automated Animations, Aeris Cinematic Crits |
| `DamageRollComplete` | Automated Animations, DDB Importer |
| `preStart` | Aeris Cinematic Bars |
| `postStart`, `preValidateRoll` | MISC |
| `prePreambleComplete` | Gambit's Premades, Token Cover |
| `preTemplatePlaced`, `preAttackRollComplete`, `postAttackRollComplete`, `preDamageRollComplete`, `preWaitForSaves`, `preSavesComplete`, `postSavesComplete`, `preCompleted` | Gambit's Premades |
| `postCleanup` | MISC, NPC Tactics |
| `preAbort` | NPC Tactics |

CAT uses the `premades` form of eight: `postNoAction`, `postPreambleComplete`, `postRollFinished`,
`postSavesComplete`, `postTemplatePlaced`, `postWaitForAttackRoll`, `preAttackRollConfig`, `preDamageRollComplete`
(and `midi-qol.premades.checkHitTarget`). CPR 2.x reaches midi through CAT.

No user found (46): every other `pre` / `post` step hook, among them all of `Abort` (post), `AllRollsComplete`,
`AoETargetConfirmation`, `ApplyDynamicEffects`, `AwaitTemplate`, `Cancel`, `Choices`, `ConfirmRoll`,
`DamageRollStarted`, `PlaceEmanation`, `RollConfirmed`, `RollTable`, `Suspend`, `Transform`, `UtilityRollComplete`,
`WaitForDamageRoll`, `WaitForUtilityRoll`.

**Proposed:** keep all 62 working for as long as the compatibility line says. Mark them in the docs as the old
route, with the point that replaces each. Warn, once, only when something is actually listening, and start the
warnings with the 46 no installed module uses. End dates are a ruling (question 2 below).

### 1b. Hooks at an onUse pass: 13

`preTargeting`, `preTargetingV2`, `preItemRoll`, `preItemRollV2`, `preAttackRoll`, `preAttackRollConfig`,
`preCheckHits`, `preDamageRoll`, `preTargetSave`, `preTargetDamageApplication`, `postActiveEffects`, `preTeleport`,
`postTeleport`.

Nine are used: by MISC (`preItemRoll`, `preAttackRoll`, `preCheckHits`, `preDamageRoll`,
`preTargetDamageApplication`), Gambit's Premades (`preItemRollV2`, `preAttackRollConfig`, `preCheckHits`,
`preTargetDamageApplication`), CAT (`preTargeting`, `preTargetSave`, `preTargetDamageApplication`), Flash Rolls
(`preDamageRoll`), ember-packs (`preTargetDamageApplication`).

Unlike the step hooks these still sit beside their point, called where they always were, not as a handler of it.

**Proposed:** keep, no warning. Make each a handler of its `use.<pass>` / `target.<pass>` point so there is one
path (an internal change, order pinned by batch 110).

### 1c. Other hooks inside a use: 12

| Hook | Used by | What it is | Proposed |
|---|---|---|---|
| `RollComplete` | Automated Animations, DDB Importer, ember-packs, Encounter Chronicle, MISC, Readied Actions | the use finished | keep; also a fact `use.completed` for new code |
| `hitsChecked` | CAT, MISC | hits decided | keep |
| `preCheckSaves`, `postCheckSaves` | MISC | around the saves | keep |
| `dnd5ePreCalculateDamage`, `dnd5eCalculateDamage` | MISC | damage calculation | keep |
| `itemUseActivitySelect` | CAT, Gambit's Premades | choosing the activity | keep |
| `conditionData` | ember-packs | adds to condition data (a contribution) | keep |
| `ReactionFilter`, `targetingComplete`, `preFormulaRoll` | none found | | keep for now; candidates for a warning |
| `preOpportunityAttack` | none found | since stage I a handler of `opportunity.provoke` | keep as that handler; docs point to the point |

### 1d. Lifecycle: 4

`ready` (Flash Rolls), `midiReady` (Automated Conditions 5e), `setup`, `registerServices`. **Proposed:** keep.

### 1e. midi-next's own notifications: 32

`ConfigSettingsChanged`, `economyChanged`, `handsChanged`, `turnModelChanged`, `servicesChanged`,
`dependentsRegistryChanged`, `incomingRequestsChanged`, `interaction`, `held`,
`holdOpened`, `holdReleased`, `multiattackOpened`, `playerWaitStarted`, `playerWaitEnded`, `playerWaitsChanged`,
`requestStarted`, `requestSettled`, `deferredReady`, `deferredReleased`, `deferredDropped`, `addUndoEntry`,
`removeUndoEntry`, `workflowRebuilt`, `cue`, `cueReceived`, `claimClick`, `forcedMovement`, `preForcedMovement`,
`setReactionUsed`, `setBonusActionUsed`, `preSetReactionUsed`, `preSetBonusActionUsed`.

Most are new in midi-next and unreleased, so they may change freely. Only `deferredReleased` and `deferredDropped`
have a user (Readied Actions, the user's own module).

**Proposed:** out of stage J. They are local "something changed, redraw" signals, not the 14.x surface. Whether
they become facts is a separate, later question.

## 2. midi listening to its own hooks

13 places in midi listen to a hook midi itself calls:

| Hook | Listeners |
|---|---|
| `RollComplete` | `Hooks.ts`, `lib/deferredTriggers.ts`, `lib/entries/actionFeatures.ts`, `lib/entries/overtime.ts`, `services/clickToAttack`, `services/economy/movement.ts`, `services/multiattack` |
| `AttackRollComplete` | `rolls/attack.ts`, `services/economy/opportunity.ts`, `services/hands.ts` |
| `postCleanup` | `rolls/attack.ts` (twice) |

**Proposed:** move each to a handler of the matching point (or a `use.completed` fact), so the hooks exist only for
other modules. Internal, no ruling needed, order pinned by batch 110. Best done after stages H and I are reviewed
and committed, so the review diff doesn't grow.

## 3. onUse macro passes and special durations

Decided already: both stay. The macro table is the author's interface and the duration strings are DAE's data.
Nothing to retire.

## 4. Old spellings and dead names (from stage H)

| Name | State today | Proposed |
|---|---|---|
| reaction label `isSaveFail` | rewritten to `isSaveFailure` in reaction conditions, warns since 14.20.0 | remove at a release you name |
| target macro pass `isPreAttacked` | still runs, told its old name, warns | remove at a release you name |
| trigger type `reactionhit` | alias of `reaction` | remove with the two above |
| labels `isTargeted`, `isCrit`, `isFumble` | never raised | your ruling: raise them or drop them |
| `flags.midi-qol.deathSaveBonus` set on an actor directly | deprecated, its own message says "stops working in 14.6.10" | overdue: remove now |

## 5. Not for retirement

The 14.8 deprecation shims (`.document` on token sets and the like) stay: CAT and CPR still use them.

## Questions for Tim

1. **Do the step hooks ever go?** If they stay for good as thin adapters, 1a needs no warnings at all and stage J
   is sections 1b, 2 and 4 plus the migration table.
2. **If they do go, when?** A release for the 46 unused ones, and a later one for the 16 that are used.
3. **The stage H spellings** (`isSaveFail`, `isPreAttacked`, `reactionhit`): which release ends them?
4. **`isTargeted`, `isCrit`, `isFumble`:** raise them or drop them?
5. **`deathSaveBonus` on an actor:** remove now?
6. **A `use.completed` fact** beside `RollComplete`: wanted?
