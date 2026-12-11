# CAT events and bonus collection vs midi-next (2026-12-11)

Read-only analysis against CAT 0.1.14, CPR 2.1.13 (source map of `dist/main.js`) and midi-next `dd00249f`; nothing run
on a server. Prefixes: `CAT:` = `modulesrc/cat-14x/scripts/`, `M:` = `src/module/`, `D:` = `docs/`. Related:
[CatAdapter-2026-12-11.md](CatAdapter-2026-12-11.md), [cat-rollBonuses-adapter.md](cat-rollBonuses-adapter.md).

## Bottom line

- **Bonus collection is close.** midi's cost budget was adapted from CAT (`M:services/rollBonuses/rules.ts:4-7`) and
  rollBonuses contract 4 was shaped to carry a `RollBonus`. Joining them is ~150 lines plus a small switch in CAT.
- **The event systems share a skeleton but differ in kind.** CAT dispatches JS functions from a code registry; midi runs
  data rules. CAT's roll events are 17 midi/dnd5e hooks split into ~30 passes (`CAT:lib/constants.mjs:86-105`,
  `CAT:events/workflow.mjs`), not an engine of their own.
- **Adopting CAT's event model inside midi buys little.** CPR can't run without CAT anyway: every macro imports CAT's
  utilities (10.9k lines in `CAT:utilities/`), and 553 of CPR's 873 macro files read or write midi's Workflow directly.
  Dispatching CAT's macros from midi means re-implementing private CAT code that had 14 releases in two months.
- **Recommendation:** do the bonus side; pin the hook/point contract CAT stands on; borrow three small ideas (entry
  priority, same-source overlap, lifecycle facts); don't build a second handler engine.

## 1. Side by side

| | CAT 0.1.14 | midi-next |
|---|---|---|
| Handler | JS function in a registry keyed `source\|identifier\|rules` (`CAT:lib/macros.mjs:26-28, 83-96`), or embedded script (`CAT:lib/embeddedMacros.mjs:6-15`) | Data `Entry` `{id, on, who, if, offer, limit, cost, choose, group, do}` (`M:lib/entries/types.ts:50-73`); JS only via the `macro` action (`M:lib/entries/macroAction.ts:51-98`); module code uses points and facts (`M:api/contracts.ts:195, 265`) |
| How a document gets it | `flags.cat.macros[type] = [{source, identifier, rules}]` (`CAT:lib/trigger.mjs:28`) | Stored entries, `MidiQOL.rules.register` by identifier (`M:lib/entries/rules.ts:53`), overlays |
| What fires for a use | midi hooks; each runs 1–5 `WorkflowEvent(pass).run()` (`CAT:events/workflow.mjs:6-161`) | `use.pre/post<Step>` points (`M:steps/usePoints.ts:36-74`), 20 pass points, 14 target points; rule events raised from step passes (`M:lib/entries/useEvents.ts:59-83`) |
| Where handlers are found | By pass prefix: activity, item, enchantment, actor, token, scene, nearby, region, level, target, group, encounter, vehicle (`CAT:lib/event.mjs:428-485`) | By `who`: this, self/owner/bearer, origin, near (`M:lib/entries/types.ts:8-19`; `M:lib/entries/engine.ts:776-843`) |
| Ordering | Numeric priority per macro across a pass (`CAT:lib/event.mjs:296`) | Points by priority (`M:api/contracts.ts:36`); entries by collection order only |
| Overlap | Same-named triggers: highest cast level / DC wins unless `canOverlap`; `unique` dedupe (`CAT:lib/event.mjs:250-279`) | `group` / `groupLimit` / `stacks` (`M:lib/entries/engine.ts:1339-1349`) |
| Results | First truthy result stops the pass; `multiResult` collects (`CAT:lib/event.mjs:345-353`) | Point `cancel()`; actions' `{success}` for then/else; contributions go to services |
| Conditions, limits, costs, prompts | Inside the macro, plus descriptor filters (`CAT:lib/trigger.mjs:41-67`) | Declarative `if`, `limit`, `cost`, `offer`, `choose` (`M:lib/entries/engine.ts:1297-1365`) |
| Sync events | `runSync` for effect pre-create/delete/update (`CAT:lib/event.mjs:355-383`) | none in the entry engine |
| Non-use events | 16 trigger types incl. rest, item, summon, time, hitDie, grapple (`CAT:lib/trigger.mjs:79-129`) | turn/round, bearer, movement, area, roll phases, `fact:`/`point:` (`M:lib/entries/contractEvents.ts:14-70`); no rest/item/summon/time |

Bonus collection: CAT runs an event whose macros return `RollBonus` objects (`CAT:mechanics/optionalBonus.mjs:203-206,
322-325`) into a private `BonusSession` and `PhasedDialogApp`; midi asks contributors `for(query)`
(`M:services/rollBonuses/service.ts:244-275`) into `bonusSession` and its prompt. Both use preRoll / preResult /
postResult phases, a cost budget, third-party approval, scaling, inputs and targeted damage bonuses. Field mapping:
`id/name/img/description/priority/optional/phase` ↔ `id/label/img/description/priority/optional/phases`; formula ↔
`effect add`; `cost`/`CheckCost`/`AddCosts` ↔ `cost`/`canAfford`/`addCosts`; `use()` ↔ `onChosen`; `validate` ↔
`validate`; scaling and `extraInputs` ↔ `scaling`/`inputs`; `isThirdParty`/`request()` ↔ `spender`/`approver`;
DamageBonus targets ↔ `targeting`; `canCrit` ↔ `critical`. CAT-only: tags, antimagic block, manual dice entry.
midi-only: `when`, `onFumble`, `spendIf`, `needsRoll`, reroll/mode/replace/outcome effects.

## 2. CAT roll passes → midi

| CAT pass (hook) | midi point | midi rule event / service |
|---|---|---|
| preTargeting (`midi-qol.preTargeting`) | `use.preTargeting` | `use.configure` |
| preItemRoll (`premades.postNoAction`) | `use.postNoAction` | `use.configure` |
| preambleComplete (`premades.postPreambleComplete`) | `use.postPreambleComplete` | `use.targeted`, `casts` |
| attackRollConfig (`premades.preAttackRollConfig`) | `use.preAttackRollConfig` | `use.attack`, rollModifiers |
| optionalBonusAttack / Damage | — | rollBonuses |
| attackRoll… (`premades.postWaitForAttackRoll`) | `use.postWaitForAttackRoll` | roll.preResult / postResult bonuses |
| bonusAC, changeHit (`premades.checkHitTarget`) | hook only | `attacked` AC change |
| attackRollComplete (`premades.postAttackRollComplete`) | `use.postAttackRollComplete` | `use.hit/missed`, `use.target.hit/missed` |
| savesComplete (`premades.postSavesComplete`) | `use.postSavesComplete` | `use.target.saveFailed/Succeeded` |
| damageRoll… (`premades.preDamageRollComplete`) | `use.preDamageRollComplete` | `use.damageRoll(ed)`, damageContributions |
| utilityRoll… (`premades.preUtilityRollComplete`) | `use.preUtilityRollComplete` | none |
| damage application stages (`midi-qol.preTargetDamageApplication`) | `target.preTargetDamageApplication` | `damaging`; damageChange stages (same four) |
| rollFinished, onHit, cleanup (`premades.postRollFinished`) | `use.postRollFinished` | `use.end`, `use.target.each`, `use.completed` |

Non-roll gaps: midi lacks combatStart/End, everyTurn, preInitiative, item lifecycle, rest, time, summon, effect veto;
CAT lacks origin turn events, reach/distance movement events, bloodied/droppedToZero/dies and the reaction events.

## 3. Options

- **(a1) Pin what exists.** CAT listens to 11 midi + 3 dnd5e hooks (`CAT:hooks.mjs:46-63, 83`). Declare them a tested
  contract (a batch that reads `cat.lib.constants.workflowHookNames` and asserts each fires in order); agree when CAT
  moves to points. Found here: `premades.postAttackRollComplete` and `premades.preUtilityRollComplete` were missing
  from `USED_PREMADES` (`M:steps/stepHooks.ts`) and would have been removed in 14.21.0 — **fixed 2026-12-11** (kept
  until 14.24.0). The contract batch is still to write.
- **(a2) midi dispatches CAT's workflow events from points.** Not viable: `CAT:events/workflow.mjs` also runs private
  mechanics (antimagic, region visibility, bonus session, heroic inspiration, special durations, refunds…) that
  `globalThis.cat` doesn't expose.
- **(a3) CAT macros as midi entries.** Read `flags.cat.macros` into synthetic entries: needs readers for 8 more homes, a
  ~30×14 pass table, CAT's scope shapes, result protocol, overlap rule, global priority, a sync path and 15 non-roll
  trigger types. ~1,500–2,500 lines in 8–12 files plus engine changes; tests = CPR's 873 files on every CAT release.
  High risk (private, fast-moving scope shapes); two engines remain.
- **(b) CAT's model as a second handler format.** 300–600 lines of sugar (1,500+ for non-roll events); CPR still needs
  CAT; reverses midi's "rules first, macro only for what no action says". Not recommended. Borrow instead: per-entry
  `priority` (20–40 lines), "same source, highest cast level or DC wins" for overlapping areas/auras (40–80), lifecycle
  events as facts (rest, item equipped/attuned, summon; 30–60 each).
- **(c) Bonus side only.** (c1) all in CAT (~150 lines + early returns in its 7 entry points); (c2) CAT adds a ~10-line
  switch, midi ships the adapter (150–200 lines; everything needed is on `cat.lib`). 0.1.14 drift to handle: antimagic
  and `thirdPartyReactions` gates moved into `BonusSession.collect`; `use()` gets the committed list; actor-roll prompts
  skip predetermined results. **Decision 2026-12-11: deferred; both prompts are accepted for now.**
- **(d) Status quo plus asks** (CatAdapter doc), adding: move from premades hooks to points before 14.24.0.
- **(e) Already in use:** one automation per item, CAT's or midi's (`flags.cat.automation` makes midi's rules stand down,
  `M:lib/entries/rules.ts:99-103`); the content module registers CAT macros for its own items.

## 4. Recommendation

1. (a1) now: the hook list fix (done) and a contract batch for CAT's hooks; a date for CAT to move to points.
2. (c) when CAT's author agrees, preferring c1.
3. Not (a3) or (b): CPR depends on CAT's utility library and midi's Workflow, not on CAT's ~1,100-line dispatcher.
4. Borrow the three engine ideas when midi content needs them.

Not verified: nothing run on :30004; CPR counts from the installed build's source map; the wiki's Events page omits
passes the source has (source taken as authoritative).
