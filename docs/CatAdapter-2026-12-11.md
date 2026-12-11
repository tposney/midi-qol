# CAT adapter: where CAT and midi-next overlap (2026-12-11)

Sources: CAT 0.1.14 (`modulesrc/cat-14x`, tag 0.1.14, paths below are under `scripts/`), its release notes 0.1.1–0.1.14;
midi-next 14.20.0 (`modulesrc/midi-qol-next`, branch midi-next, paths under `src/module/` unless they start `src/`),
working tree of 2026-12-11 (the legendary-actions rule, the `addChatDamageButtons` shim and the weapon-mastery
`mastery` gate are uncommitted); Midi QOL World 0.1.0, Midi QOL DAS HUD 0.1.0.

## The rule

Where CAT and midi do the same thing, midi's CAT adapter makes sure only one of them acts; a warning card alone is not
enough. A CAT feature that is off by default and that the GM switched on wins, and midi's steps aside. Otherwise midi's
acts. Neither module's settings are changed behind the GM's back, except where a provider choice already exists
(weaponMastery).

## Decisions and changes (2026-12-11, later)

- **Optional bonuses (11):** both prompts stay for now. midi could adopt CAT's bonuses without CAT changes only by
  wrapping CAT's `Events` run; not done. The joint options are in [CatEventsComparison-2026-12-11.md](CatEventsComparison-2026-12-11.md).
- **Done on midi's side:** 4 (grapple size check), 23 (flanking needs sight, DMG), 27 (`CAT_OWNS.sounds`), 29 (refund
  on abort).
- **Hooks CAT uses:** `premades.postAttackRollComplete` and `premades.preUtilityRollComplete` added to the step hooks
  kept until 14.24.0 (`steps/stepHooks.ts`); they would have gone in 14.21.0.
- **One choice for the GM:** Services tab › *Where midi and CAT both automate* › Prefer midi's / Prefer CAT's
  (`automationPreference.ts`): sets pushes and pulls, grapples, weapon masteries, CAT's legendary actions prompt and
  midi's Mass Apply guard together, after listing the changes.

## How the adapter is built today

| Piece | What it does |
|---|---|
| `catIntegration.ts:5-17` `CAT_OWNS` | Table of `() => boolean` per overlap; true means CAT owns it and midi's code returns early. One entry: `legendaryActions` (uncommitted). `catSettingOn` reads a CAT setting only while CAT is active. |
| `catIntegration.ts:24-31` | Registers `workflowOptions.cat` (CAT's store) and, on `catReady`, CAT's `slideToken` as a `forcedMovement` provider. |
| `services/forcedMovement/service.ts:141-173` | CAT provider; `forcedMovementProvider` (default `auto`, `settings.ts:143`) picks the highest-priority available one, so CAT's when CAT is active. |
| `services/weaponMastery/service.ts:29-54` | Provider choice; choosing midi's sets `cat.weaponMastery` to `none` and remembers the old value; choosing CAT's puts it back. `masteriesOverlap` for the overlap card. |
| `services/interactions/grapple.ts:55-59,78-81` | `grappleProvider` (`auto`/`cat`/`midi`, default `auto`, `settings.ts:164`): with CAT loaded and `auto`/`cat`, midi's Grapple interaction calls `cat.utils.tokenUtils.grapple`. |
| `lib/entries/rules.ts:99-103` `automatedBy` | An item with `flags.cat.automation` is CAT's: midi's registered rules and overlays stand down for it. |
| `lib/entries/overlays.ts:205-213` | Overlay guard: an item an overlay automates gets CAT's `ignoreItem`, so CAT's Mass Apply leaves it (`OverlayCatGuard`). |
| `Workflow.ts:3414-3415` | An item with `flags.cat.automation` gets no Convenient Effect (`autoCEEffects` treated as `none`). |
| `services/economy/movement.ts:106-120` `isForcedAction` | CAT's `catForce` action (cost 0) counts as forced: no movement spent, no opportunity attack. |
| `settings.ts:787-794, 837-838, 1766-1783` | Retired keys kept for CAT's troubleshooter (list below). |
| `featureOverlaps.ts:115-119` | Overlap card + Auto Fix for weapon masteries turned back on in CAT while midi's are chosen. |
| `apps/TroubleShooter.ts:717-728` | Warns that CAT's optional bonuses use their own prompt until CAT registers with `rollBonuses`. |
| `docs/cat-rollBonuses-adapter.md` | Reference adapter for CAT's `RollBonus` on midi's `rollBonuses` (contract 4) and its `settingNeeds` declaration. |
| `services/settingNeeds/service.ts:1-27` | Where CAT can declare the midi settings it needs; CAT 0.1.14 does not use it (no `services.register` in CAT). |

## Summary

Rating: what happens today with both active and defaults otherwise. "double" = both do the same job; "conflict" = they
interfere; "midi defers" / "CAT defers" = one steps aside by code; "independent" = no shared job or each acts on its own
documents.

| # | Overlap | CAT (version, setting = default) | midi-next (setting = default) | Today | Adapter rule |
|---|---|---|---|---|---|
| 1 | Legendary actions prompt | 0.1.14, `legendaryActionsPrompt` = false | multiattack/legendary, `legendaryActions` = true | midi defers when CAT's is on | exists (uncommitted): `CAT_OWNS.legendaryActions`, legendary.ts:89 |
| 2 | Heroic Inspiration rerolls | 0.1.14, `heroicInspiration` = false | none | independent (CAT only) | none needed; CAT as a rollBonuses candidate (ask) |
| 3 | Grapple / shove: starting it | API `tokenUtils.grapple`; grapple items | interactions/grapple, `grappleProvider` = auto | midi defers (auto → CAT) | exists: grapple.ts:55-59 |
| 4 | Grapple size check | `flags.cat.grappleShove.sizeBonus` (0.1.11) | grapple.ts:62-67 | midi defers | done: midi's Grapple skips its size check when CAT makes the grapple (grapple.ts targetReason) |
| 5 | Grapple drag, cost, ends out of reach | 0.1.9/0.1.12, `grappleDrag` = true | grapple.ts:154-218, `flags.midi-qol.movement.dragCost` | independent (each its own grapples) | none needed |
| 6 | Forced movement (push/pull/slide) | `tokenUtils.slideToken`, `catForce` (0.1.2) | forcedMovement, `forcedMovementProvider` = auto | midi defers (provider) | exists: catIntegration.ts:27-30, movement.ts:112 |
| 7 | Weapon masteries | 0.1.6, `weaponMastery` = pc | weaponMastery service (provider) | midi defers by default (CAT priority 1) | exists: weaponMastery/service.ts:29-54, featureOverlaps.ts:115-119 |
| 8 | Summons | 0.1.3 `summon` generic; `updateCompanionInitiative`, `groupSummonsWithOwner` = false | `autoRemoveSummonedCreature` = false | independent | none needed |
| 9 | Auras vs area rules | `aura` generic, `auraCombatOnly` = false | entries area events, region behaviours | independent (per item) | exists: rules.ts:99-103 |
| 10 | Special durations | `flags.cat.specialDuration` (0.1.2 onwards) | DAE + midi keys, src/midi-qol.ts:1137-1197 | independent; CAT defers for keys DAE lists; `aboveZeroHP` shared | propose: none in midi; CAT's Medkit to route like its API (ask) |
| 11 | Optional bonuses | `RollBonus` (CAT's dialog) | rollBonuses service | conflict (two prompts on one roll), accepted for now | decided 2026-12-11: both prompts stay for now; options in CatEventsComparison-2026-12-11.md (c) |
| 12 | Third-party reactions | 0.1.10, `thirdPartyReactions` = true | responses + reactionReach (`reactsFor`) | independent (two prompts possible) | propose: CAT on responses (ask) |
| 13 | Manual rolls | 0.1.x, `manualRollsEnabled` = false | none | independent (CAT uses `MidiQOL.playerWaits`) | none needed |
| 14 | Prompt timer | 0.1.9, `manualRollsTimer` = 0 | dialogCountdown, `reactionTimeout`, `playerSaveTimeout` | independent; possible conflict on manual save prompts (not verified) | propose: CAT uses midi's deadline inside a midi wait (ask) |
| 15 | Who Answers Dialogs / Who Fulfils Rolls | 0.1.11 `dialogAnswerer` = player; 0.1.9 `manualRollsFulfiller` = player | request core, playerWaits (GM answers from player list) | independent (each routes its own asks) | none needed |
| 16 | Dice reroll | 0.1.9 `rerollKeepDamage`, `rerollDamageDice`, `selectDie` | diceReroll service | independent (API callers) | propose: CAT calls `MidiQOL.dice.reroll` (ask) |
| 17 | Damage changes (regions, helpers) | `flags.cat.damageThrough` (0.1.3), ditem helpers | damageModifiers | independent (CAT writes midi's ditem) | propose: CAT as a damageModifiers contributor (ask) |
| 18 | Spell school resistance | 0.1.11 `flags.cat.SR/SV.<school>` | `magicResistance` (all spells) | independent (advantage does not stack) | none needed |
| 19 | Antimagic | 0.1.9/0.1.12 | magicalEffects, region behaviour | independent (both read dnd5e 6.1's `antimagic` status) | none needed |
| 20 | Move through creatures | 0.1.14 `flags.cat.moveThroughCreatures` | none | independent (CAT only) | none needed |
| 21 | Follow / ride | 0.1.12 `flags.cat.follow.leader`, 0.1.13 `mode: ride` | `mountedUseMountSpace` (Rideable only), swallowed (`inside`) | independent | propose: midi reads CAT's ride for mount space |
| 22 | Devil's Sight sense | 0.1.13 `devilsSightSense` = true | perception reads core detection | independent (midi sees its result) | none needed |
| 23 | Attacks through obscured / magical darkness regions | regionVisibility (no setting) | `invisAdvantage` = none, canSee | double attribution when midi's is on | done (midi side): midi's flanking needs the attacker to see the target (DMG), which covers CAT's cancel; CAT's flankingAdvantage is still unread |
| 24 | Cover | uses `MidiQOL.computeCoverBonus` | cover service | CAT defers | none needed |
| 25 | Distance, sight, nearby | uses `MidiQOL.measureTokens`, `canSee`, `canSenseModes`, `findNearby` | distance, perception | CAT defers | none needed |
| 26 | Animations | 0.1.3/0.1.5 `animationPriority` = cat | presenters (no visual presenter of midi's own) | independent | none needed; template hold (ask) |
| 27 | Sounds | 0.1.11 `soundEffects` = false (client) | `useCustomSounds` = true (sound presenter) | midi defers when CAT's is on | done: CAT_OWNS.sounds (catIntegration.ts); midi's sound presenter skips an item with a CAT animation sound while the user's Enable Sound FX is on |
| 28 | NPC chat cards by disposition | 0.1.11 `npcCardsFollowDisposition` = true | revealPolicy, tokenNames | independent; possible conflict for midi cards made inside a CAT event | propose: CAT limits it to its own cards (ask) |
| 29 | Action economy after an aborted use | 0.1.11 `restoreActionEconomy` | economy ledger | midi refunds; CAT finds nothing to restore | done: an aborted use hands back what chargeUse charged (abort.ts, workflow.chargedCost) |
| 30 | No Reactions | 0.1.9 `hasNoReactions` | `hasNoReactionsMarker` | independent (both read the same effect) | none needed |
| 31 | Dice So Nice damage throw | `diceSoNice` = true | `workflowOptions.damageRollDSN` | midi defers | exists (CAT sets the option) |
| 32 | Convenient Effects on CAT items | troubleshooter wants `autoCEEffects` = itempri | `autoCEEffects` = none | midi defers | exists: Workflow.ts:3414-3415 |
| 33 | Hidden names | `hideNames` = false | tokenNames (`hideNPCNames`) | independent | propose: CAT uses `MidiQOL.getTokenPlayerNameForUser` (ask) |
| 34 | Recharge for player abilities | 0.1.2 `autoRecharge` = no | none | independent (CAT only) | none needed |

## 1. Legendary actions prompt

- CAT 0.1.14: `legendaryActionsPrompt` (`settings.mjs:168-172`, false). Before a turn ends, `preUpdateCombat` returns
  false to hold the turn change and asks the GM, per other creature with legendary actions left, which item to use
  (`mechanics/legendaryActions.mjs:21-34,46-58`), then calls `combat.nextTurn()`. Spent ones are tracked from
  `legact.spent` updates (`events/actor.mjs:14`).
- midi: `services/multiattack/legendary.ts` offers legendary actions after each other creature's turn ends, and lair
  actions; `legendaryActions` = true (`settings.ts:160`). The DAS HUD can present the offer (`setOfferPresenter`).
- Today: with CAT's on, `CAT_OWNS.legendaryActions()` stops midi's turn-end offer (legendary.ts:89, uncommitted), so
  only CAT asks. Lair actions and Legendary Resistance stay midi's (CAT has neither: no `legres`/`lair` in CAT).
- Rule: exists. Nothing needed from CAT.

## 2. Heroic Inspiration rerolls

- CAT 0.1.14: `heroicInspiration` (`settings.mjs:163-167`, false). After an attack, damage, save, check, skill or
  tool roll, asks the character to spend Heroic Inspiration to reroll a die (`mechanics/heroicInspiration.mjs`, called
  from `events/workflow.mjs:70,129` and `patches/actor.mjs:70,132,194,245`).
- midi: no Heroic Inspiration reroll (only a CPR completion name, `lib/midiCompletions.ts:984`; dnd5e 6.1.2 has none
  either). DAS HUD only shows and toggles the flag (`midi-das-hud/src/apps/party.ts:270-276`).
- Today: independent. With midi's optional bonuses on the same roll, the player sees midi's prompt and then CAT's.
- Rule: none needed. Ask: offer it as a `rollBonuses` candidate (`effect: reroll`, cost the inspiration flag), so it
  is one row in midi's prompt.

## 3. Grapple and shove: starting a grapple

- CAT: `tokenUtils.grapple` (`handlers/grapple.mjs:137-163`), its Grapple/Shove/Escape items.
- midi: Grapple/Shove/Escape/Let go interactions (`services/interactions/grapple.ts:262-271`); `grappleProvider` =
  auto (`settings.ts:164`).
- Today: midi defers. With CAT loaded and `auto`/`cat`, midi's Grapple calls CAT's (grapple.ts:78-81). midi skips
  CAT's grapples when adopting an item's Grappled effect (grapple.ts:228). Shove's push goes through forcedMovement,
  so CAT's slide (section 6).
- Rule: exists (grapple.ts:55-59).

## 4. Grapple size check

- CAT 0.1.11: `flags.cat.grappleShove.sizeBonus` adds sizes for the grapple/shove size check
  (`handlers/grapple.mjs:131`); CAT checks size itself with `checkSize: true`.
- midi: `targetReason` refuses a target more than one size larger before calling CAT (grapple.ts:62-67), ignoring
  CAT's flag.
- Today: conflict (minor): midi refuses a grapple CAT would allow.
- Rule (proposed): when `useCAT()` is true, `targetReason` skips the size test and leaves it to CAT's `checkSize`.

## 5. Grapple dragging, movement cost, ends out of reach

- CAT: 0.1.9 drag cost (1 extra foot per foot unless two sizes smaller, Tiny under 2024;
  `flags.cat.grappleDrag.freeSizeOffset`), applied by wrapping every movement action's cost function
  (`handlers/movement.mjs:13-41`); 0.1.12 `grappleDrag` (`settings.mjs:158-162`, true) drags the grappled creature
  behind the grappler (`events/movement.mjs:45-60`, via `flags.cat.follow.leader`, `handlers/grapple.mjs:163`) and
  ends the grapple out of reach (`handlers/grapple.mjs:194-200`); 0.1.9 `grappleEnded` special duration.
- midi: drags midi grapples in one `Scene#moveTokens` (grapple.ts:154-181), adds `flags.midi-qol.movement.dragCost`
  per foot (grapple.ts:193-218), ends out of reach (grapple.ts:184-191).
- Today: independent. Each acts only on its own grapples (CAT: `flags.cat.grapple`; midi: `flags.midi-qol.grappling`,
  `grappledBy` grapple.ts:44-46). Midi's movement budget reads CAT's extra cost from Foundry's movement history.
- Rule: none needed. Gap: CAT's `grappleEnded` and `tokenUtils.getGrappled` don't see midi grapples, and midi's
  Escape/Let go don't list CAT grapples; with `grappleProvider` = midi, CAT automations that look for a grapple find
  none.

## 6. Forced movement

- CAT: `tokenUtils.slideToken`; its `catForce` movement action costs 0 (`handlers/movement.mjs:2-11`; 0.1.2 "no
  longer spends a token's movement"; 0.1.7 stops short of occupied spaces; 0.1.8 rounds to whole spaces).
- midi: forcedMovement service, `forcedMovementProvider` = auto (`settings.ts:143`), midi's own `forced` action.
- Today: midi defers. midi's push/pull/slide (Shove, its masteries, rules) use CAT's `slideToken` when CAT is active
  (catIntegration.ts:27-30, forcedMovement/service.ts:141-173); `isForcedAction` treats `catForce` as free and not
  provoking (movement.ts:106-120).
- Rule: exists. Ask: CAT registers the provider itself (midi registers it for CAT today).

## 7. Weapon masteries

- CAT 0.1.6: `weaponMastery` (`settings.mjs:137-147`, `pc`; none/pc/npc/both), `advancedWeaponProficiency`
  (true, Grim Hollow); `weaponMastery` called event and custom masteries.
- midi: weaponMastery service, a provider choice (midi's overlay vs CAT's), CAT registered with priority 1 while
  active (weaponMastery/service.ts:46-48).
- Today: midi defers by default (CAT's provider wins on priority). Choosing midi's sets `cat.weaponMastery` to `none`
  and keeps the old value; choosing CAT's restores it (service.ts:29-41). midi's mastery rule only sees `mastery` while
  midi's provider is chosen (`utils.ts` conditionData, uncommitted). If the GM turns CAT's back on, the overlap card
  offers the fix (featureOverlaps.ts:115-119).
- Rule: exists; the one place midi writes a CAT setting, as the provider choice. Ask: CAT checks
  `MidiQOL.isProvider("weaponMastery", "cat")` instead of midi flipping its setting.

## 8. Summons

- CAT 0.1.3 onwards: `summon` generic macro; `updateCompanionInitiative`, `groupSummonsWithOwner` (0.1.13, false).
  For its host activities CAT cancels dnd5e's summon (`handlers/summon.mjs:312-318`, `preSummon` returns false) and
  creates summons itself, dependent on concentration (summon.mjs:150-188).
- midi: `autoRemoveSummonedCreature` (false, `settings.ts:98`) makes dnd5e summons depend on concentration or a
  duration effect, from `dnd5e.postSummon` (Workflow.ts:2172-2180, 3896-3897).
- Today: independent. A CAT summon never fires `dnd5e.postSummon`, so midi never touches it; a plain dnd5e summon is
  midi's. Neither has the other's initiative grouping.
- Rule: none needed.

## 9. Auras vs midi area rules

- CAT: `aura` generic (`lib/auras.mjs`, effects flagged `flags.cat.aura`), `auraCombatOnly` (0.1.4, false), spell
  wards (0.1.4), placed-area triggers (0.1.3).
- midi: area events in entries (`lib/entries/areaEvents.ts`), midi's region behaviour.
- Today: independent per item: an item is automated by one or the other. midi's registered rules and overlays stand
  down for an item with `flags.cat.automation` (rules.ts:99-103).
- Rule: exists. Nothing needed.

## 10. Special durations

- CAT: `flags.cat.specialDuration` keys handled by CAT (`handlers/effects.mjs:85-100,187-240`): attackedBySource,
  attackedByAnotherCreature, hitBySource, hitByAnotherCreature, missedBySource, missedAttack[:type] (0.1.11),
  forceSave, damaged, damagedByAlly/Enemy, damagedBySourceOrAlly/SourceAlly (0.1.3), dealtDamage, endOfWorkflow,
  turnStart/turnEnd, moveFinished, zeroSpeed, tempHP, tempMaxHP, aboveZeroHP (0.1.14), grappleEnded (0.1.9), tool
  checks (0.1.4), statuses and `<status>Removed`, equipment types (`applications/medkit/effect.mjs:5-11`). 0.1.2
  removed the ones midi provides. Deleted with `expiry-reason: cat:specialDuration` (0.1.12).
- midi/DAE: `flags.dae.specialDuration`, midi's keys at src/midi-qol.ts:1137-1197 (1Attack/1Hit/1Miss[:type],
  isAttacked/isHit[:type], isMissed, isDamaged[.type], DamageDealt, zeroHP, aboveZeroHP (midi c6bd63f2, 2026-12-01;
  `lib/factExpiry.ts:26-33`), isIncapacitated, saves/checks/skills, isMoved, rests...).
- Today: independent, per flag. CAT's API routes any key DAE lists to `flags.dae` (`utilities/dataUtils.mjs:124-130`),
  so a CAT macro asking for `aboveZeroHP`, `zeroHP`, `turnStart` gets midi/DAE's. CAT's Medkit writes its groups to
  `flags.cat` directly, so an effect can carry the same key in both flags and both delete it (a race, not a different
  result). Near-duplicates under different keys: missedAttack ~ 1Miss, damaged ~ isDamaged, attackedByAnotherCreature
  ~ isAttacked (excluding self), CAT's `incapacitated` status key ~ isIncapacitated.
- Rule (proposed): none in midi. Ask: the Medkit routes keys DAE lists the way `buildEffectData` does.

## 11. Optional bonuses

- CAT: `RollBonus` (`lib/optionalBonus.mjs`, `mechanics/optionalBonus.mjs`), its own phased dialog after attack,
  damage and actor rolls.
- midi: rollBonuses service, one prompt for midi's optional flags, entries and contributors.
- Today: conflict: a roll can show two prompts; neither sees the other's choices or budget, and order decides whether
  a reroll drops an add. midi's TroubleShooter warns (TroubleShooter.ts:717-728).
- Rule: the design exists (docs/cat-rollBonuses-adapter.md): CAT registers `cat.optionalBonus` and returns early in its
  own entry points. Ask: adopt it.

## 12. Third-party reactions

- CAT 0.1.10: `thirdPartyReactions` (`settings.mjs:153-157`, true): CAT skips macros and bonuses flagged `thirdParty`
  when off (`lib/event.mjs:275`, `mechanics/optionalBonus.mjs:68`).
- midi: responses service; reactions about others are per activity (`midiProperties.reactsFor: "reach"`,
  `lib/reactionReach.ts:1-11`); no world switch.
- Today: independent: each offers reactions for its own automations, in its own prompt. Not checked: whether midi's
  responses provider also offers a CAT-automated item's reaction activity that CAT prompts for in a macro (the
  provider does not consult `automatedBy`, `services/responses/provider.ts`).
- Rule (proposed): the responses provider skips items `automatedBy` = cat when CAT prompts for them, or CAT registers
  as a responses contributor (ask).

## 13. Manual rolls

- CAT: `manualRollsEnabled` (false) and friends (`settings.mjs:242-302,319-330`), physical dice entry through dice
  patches; 0.1.9 puts players' pending manual rolls in midi's waiting list (`applications/dice/roll-resolver.mjs:53`,
  `MidiQOL.playerWaits.begin`); 0.1.2 skips midi's automatic successes/failures.
- midi: no manual entry; `lib/fixedDice.ts` fixes faces only for a use with `workflowOptions.fixedDice`.
- Today: independent; CAT uses midi's API.
- Rule: none needed.

## 14. Prompt timer

- CAT 0.1.9: Prompt Timer, setting key `manualRollsTimer` (0 = off), on every CAT dialog and roll prompt
  (`applications/prompt-timer.mjs:16-18`); `timer: false` opts out (0.1.10).
- midi: `lib/dialogCountdown.ts` on midi's dialogs; `reactionTimeout` (10), `playerSaveTimeout` (0),
  `targetOwnerTimeout` (5) (`settings.ts:205-214`).
- Today: independent on their own dialogs. Not verified: a player's save asked by midi and fulfilled through CAT's
  manual prompt has two clocks (CAT's timer rolls digitally, `roll-resolver.mjs:194`; midi's save timeout settles the
  wait).
- Rule (proposed): ask CAT to take the deadline from midi's wait when the prompt belongs to one.

## 15. Who Answers Dialogs / Who Fulfils Rolls

- CAT: `dialogAnswerer` (0.1.11, player; `utilities/queryUtils.mjs:85-94`), `manualRollsFulfiller` (0.1.9, player).
- midi: request core (`lib/requests.ts:1-12`) asks the player; a GM can answer from the player list
  (`lib/playerWaits.ts:1-8`).
- Today: independent: each routes its own asks.
- Rule: none needed.

## 16. Dice reroll

- CAT 0.1.9: `workflowUtils.rerollKeepDamage` (keep higher or ask; `utilities/workflowUtils.mjs:822`),
  `rerollDamageDice` (774), `dialogUtils.selectDie`.
- midi: diceReroll service (`services/diceReroll/service.ts:10-22`), picker on the roller's client, countdown.
- Today: independent (API used by macros).
- Rule: none needed. Ask: CAT's die picking through `MidiQOL.dice.reroll` (one picker, midi's wait list).

## 17. Damage changes

- CAT: region `damageThrough` (0.1.3, `mechanics/regionDamage.mjs:19-32`) and ditem helpers
  (`workflowUtils.modifyDamageAppliedFlat` etc.), writing midi's damage item directly; 0.1.9 matched midi's HP sums.
- midi: damageModifiers contributors, staged, listed on the damage card (`services/damageModifiers/service.ts:5-14`).
- Today: independent; CAT's change bypasses the stages and the card's labels.
- Rule: none needed. Ask: CAT as a damageModifiers contributor.

## 18. Spell school resistance

- CAT 0.1.11: `flags.cat.SR.<school>` / `SV` give advantage/disadvantage on saves against that school
  (`handlers/targetRollModes.mjs:13-22`); not damage resistance.
- midi: `magicResistance` / `magicVulnerability` for all magic (`patching.ts:1651-1667`).
- Today: independent; advantage from both is still advantage.
- Rule: none needed.

## 19. Antimagic

- CAT 0.1.9/0.1.12: drops magical activities' targets in antimagic (`events/workflow.mjs:23-28`), strips magic
  weapon/ammo bonuses, suppresses magical auras, regions, walls, lights and darkness (`handlers/antimagic.mjs`). Reads
  dnd5e's `antimagic` status (`utilities/actorUtils.mjs:525-534`).
- midi: marks spell/magic-item effects `system.magical` so dnd5e suppresses them (`lib/magicalEffects.ts`); a magical
  midi area skips antimagic creatures (`regionBehaviors/MidiRegionActivityBehaviorType.ts:364-366`); leaves refusal of
  uses to dnd5e 6.1 (`services/responses/provider.ts:125`).
- Today: independent and complementary.
- Rule: none needed.

## 20. Moving through creatures

- CAT 0.1.14: `flags.cat.moveThroughCreatures` clears token collision (`handlers/effects.mjs:264-268`); riders do not
  block their mount.
- midi: nothing equivalent.
- Today: independent (CAT only).

## 21. Follow and ride

- CAT: `flags.cat.follow.leader` (0.1.12), `mode: ride` (0.1.13): followers trail or ride, moved as `catForce`
  (`events/movement.mjs:34-73`).
- midi: creatures inside another follow it (`services/interactions/carried.ts`); `mountedUseMountSpace` measures from
  the mount, from Rideable's flags only (`utils.ts:3175-3178`).
- Today: independent. A CAT rider is not a mount for midi's distance rule.
- Rule (proposed, midi side): `mountedUseMountSpace` also reads `flags.cat.follow` with `mode: ride`.

## 22. Devil's Sight sense

- CAT 0.1.13: `devilsSightSense` (true, reload) adds `CONFIG.DND5E.senses.devilsSight` with `grantsSight`
  (`module.mjs:34`), vision priority (`patches/dataModel.mjs:153-157`). dnd5e 6.1.2 has no such sense.
- midi: perception reads core detection modes (`services/perception/service.ts:5-11`).
- Today: independent; midi's sight checks see whatever core's vision gives.

## 23. Attacks through obscured areas or magical darkness

- CAT: `regionVisibility` on every attack, no setting (`mechanics/regionVisibility.mjs`, `events/workflow.mjs:44`):
  disadvantage if the attacker can't see through an obscuring or magically dark region, advantage if the target
  can't; sets `workflow.flankingAdvantage = false`.
- midi: `invisAdvantage` (none) and `hiddenAdvantage` (none) (`settings.ts:269-272`), from midi's canSee (core vision,
  darkness included); flanking service with `flankingRequiresVisibility`.
- Today: double when the GM turns on midi's `invisAdvantage`: both add the same advantage/disadvantage (no change in
  outcome, two attributions). Conflict: midi-next has no `flankingAdvantage` (no match in `src/module`), so CAT's
  cancelling of flanking does nothing.
- Rule (proposed): midi's is the one the GM opted into; CAT steps aside while `MidiQOL.checkRule("invisAdvantage")`
  is on (ask). Flanking: CAT uses midi's flanking (or `flankingRequiresVisibility`) instead of the removed field.

## 24–25. Cover, distance, sight, nearby

- CAT: `tokenUtils.getDistance` uses `MidiQOL.measureTokens` (0.1.2, `utilities/tokenUtils.mjs:41`), cover from
  `MidiQOL.computeCoverBonus` (tokenUtils.mjs:77-79), `MidiQOL.canSee` (716), `canSenseModes` (742), `findNearby`
  (148). Region ranged-attack disadvantage/miss (`mechanics/regionAttacks.mjs`) is CAT's own region flag.
- midi: cover, distance and perception services.
- Today: CAT defers. Note the TODO at tokenUtils.mjs:77: `MidiQOL.getCoverBonus` exists in midi-next as the cover
  service's `coverFor` (`services/cover/service.ts:7-15`).

## 26. Animations

- CAT 0.1.3/0.1.5: `animationPriority` (cat; cat/both/module/off) decides between CAT's animation and Automated
  Animations / Boss Loot FX (`integration/animationModules.mjs:21-41`); `automatedAnimationSounds` (0.1.14).
- midi: presenters service (`services/presenters/service.ts`), with no visual presenter of its own; it only waits for
  AA before deleting an instantaneous template (`workflowSteps/finish.ts:45-60`).
- Today: independent.
- Ask: CAT as a visual presenter, so its animation can hold the template (`holdTemplate`) and "Wait for animations"
  waits for it.

## 27. Sounds

- CAT 0.1.11: `soundEffects` (false, client) plays the sounds set on CAT animations and generics.
- midi: Midi Sound Settings as the default sound presenter, `useCustomSounds` = true (`midi-sounds.ts:161-183`,
  `settings.ts:235`).
- Today: double when a user turns CAT's on: an item with a CAT sound and a midi sound setting plays both.
- Rule (proposed): `CAT_OWNS.sounds = item => cat.soundEffects && item has a CAT animation`; midi's sound presenter
  does not claim that use's cues. Better: CAT registers a sound presenter and `PresenterOrder` picks.

## 28. NPC chat cards by disposition

- CAT 0.1.11: `npcCardsFollowDisposition` (true): a message created while a CAT event runs for a hostile or secret
  NPC is made GM-only (`handlers/chat.mjs:2-9`, `preCreateChatMessage`).
- midi: what players learn of a card is revealPolicy's (`services/revealPolicy/service.ts:4-18`) and names are
  tokenNames'.
- Today: independent for CAT's own messages. Not verified: a midi use card created inside a CAT event (a synthetic
  use) becomes GM-only, hiding what midi's revealPolicy would show.
- Ask: limit it to CAT's own cards (`flags.cat`), or check for a midi card.

## 29. Action economy after an aborted use

- CAT 0.1.11: records bonus action/reaction before targeting (`events/workflow.mjs:7`) and, on an abort at
  preItemRoll, calls `restoreActionEconomy` (`events/workflow.mjs:10-14`, `utilities/workflowUtils.mjs:499-504`),
  which calls `MidiQOL.removeBonusActionUsed/removeReactionUsed(actor, true)`.
- midi: the ledger charges a use after its card is made (`activities/use.ts:296`); an abort refunds dnd5e's
  consumption (`Workflow.ts:3796-3808`) but not the ledger (`activities/use.ts:244-248`). `remove…Used(actor, true)`
  resets the whole window (`utils.ts:6236-6241,6314-6318`).
- Today: CAT acts alone; conflict when a creature's budget is above 1 (`reactionsMax` 2): the reset gives back
  reactions spent earlier in the window, not just this use's.
- Rule (proposed, midi side): on abort midi refunds what `chargeUse` charged (`MidiQOL.economy.refund`, ledger.ts:312).
  CAT's check (`hasUsedReaction` true after the use) then finds nothing to restore. Ask: CAT calls
  `MidiQOL.economy.refund(actor, kind)` rather than the forced removals.

## 30. No Reactions

- CAT 0.1.9: `hasNoReactions` by dnd5e's compendium effect or icon (`utilities/actorUtils.mjs:542-552`).
- midi: `hasNoReactionsMarker`, same effect and icon (`utils.ts:6259-6265`), used by issues and opportunity attacks
  (`services/economy/issues.ts:112`, `opportunity.ts:121`).
- Today: independent and in agreement.

## 31. Dice So Nice damage throw

- CAT: `diceSoNice` (true) sets `workflowOptions.damageRollDSN = false` and throws all damage rolls after its bonuses
  (`integration/diceSoNice.mjs:1-7`, `events/workflow.mjs:17,133`).
- midi: honours the option (`Workflow.ts:4351,6471`, `rolls/damage.ts:457`).
- Today: midi defers. Fine while CAT adds damage after midi's roll; review when CAT's bonuses go through rollBonuses.

## 32. Convenient Effects on CAT items

- CAT's troubleshooter wants `autoCEEffects` = itempri (`handlers/troubleshooter.mjs:33`).
- midi: default none (`settings.ts:91`); an item with `flags.cat.automation` never gets one (Workflow.ts:3414-3415).
- Today: midi defers; CAT's requirement no longer matters for CAT items.

## 33–34. Hidden names; recharge for player abilities

- `hideNames` (CAT, false) hides names in CAT dialogs; midi's tokenNames service (`services/tokenNames/service.ts`)
  answers the same question for midi. Independent. Ask: CAT uses `MidiQOL.getTokenPlayerNameForUser`.
- `autoRecharge` (CAT 0.1.2, no; `events/combat.mjs:26-30`): midi has no recharge. Independent.

## Other modules

- Midi QOL World: no CAT overlap found (no CAT references in `midi-qol-world/src`; grapple is midi-next's
  interactions, doors and drops have no CAT counterpart; CAT's troubleshooter checks Monk's one-way doors, not World).
- Midi QOL DAS HUD: shows and toggles Heroic Inspiration (`src/adapter/engine.ts:146-149`); a GM removing it fires CAT's
  `heroicInspirationSpent` event (0.1.4). Legendary offers go to the HUD only when midi offers them (section 1).

## CAT's troubleshooter requirements against midi-next

From `handlers/troubleshooter.mjs:18-48`. midi-next defaults from `settings.ts`.

| Key | CAT wants (fix) | midi-next | Status |
|---|---|---|---|
| `EnableWorkflow` | true | retired; registered hidden, forced true (`settings.ts:1766-1774,837-838`) | retired, kept for CAT |
| `ReplaceDefaultActivities` | (dropped by CAT 0.1.9) | still registered "because CAT requires it" (`settings.ts:1776-1783`) | retired; CAT no longer checks it: can go |
| `ConfigSettings.autoCEEffects` | itempri | `none`; CAT items skipped anyway (Workflow.ts:3415) | has it; different default |
| `ConfigSettings.attackPerTarget` | false | false (`settings.ts:87`) | has it |
| `ConfigSettings.autoCheckHit` | not none (all) | none (`settings.ts:92`) | has it; different default |
| `ConfigSettings.autoCheckSaves` | not none (all) | none (93) | has it; different default |
| `ConfigSettings.autoRollDamage` | onHit/always (onHit) | none (110) | has it; different default |
| `ConfigSettings.gmAutoDamage` | onHit/always (onHit) | none (184) | has it; different default |
| `ConfigSettings.confirmAttackDamage` | none | none (197) | has it |
| `ConfigSettings.waitForDamageApplication` | true | true (243) | has it |
| `ConfigSettings.autoCompleteWorkflow` | true | true (111) | has it |
| `ConfigSettings.removeButtons` | all | all (211); a separate `gmRemoveButtons` CAT doesn't check | has it |
| `ConfigSettings.autoApplyDamage` | yesCard | none (88) | has it; different default |
| `ConfigSettings.addChatDamageButtons` | none | retired 14.6.5; forced `none` in memory (`settings.ts:792-794`, uncommitted) | retired, kept for CAT |
| `ConfigSettings.savesBeforeDamage` | false | false (226) | has it |
| `ConfigSettings.optionalRules.conditionRules` (+ `optionalRulesEnabled` true; skipped with AC5e) | true | false (`settings.ts:260`), read by `src/rules/conditionRules.ts:71` | has it; different default |
| `ConfigSettings.optionalRulesEnabled` (the `also`) | true | retired; forced true on load (`settings.ts:787-791`) | retired, kept for CAT |
| `ConfigSettings.optionalRules.incapacitated` | not nothing (warn) | nothing (`settings.ts:270`) | has it; different default |
| report only: `allowActorUseMacro`, `allowUseMacro` | (shown) | retired group (`lib/settingsTable.ts:103-104`); `allowUseMacro` forced true (`settings.ts:713`) | retired, CAT shows a stale value |
| report only: `autoRollAttack`, `gmAutoAttack` | (shown) | `settings.ts:109,183` | has them |
| report only: `autoFastForward`, `gmAutoFastForward` | (shown) | arrays now (`settings.ts:96,185`) | has them, different shape (CAT formats arrays) |

DAE keys CAT requires (`DependentConditions`, `expiryAction` delete, `coreExpiryAction` delete) are DAE's, not midi's.

## Retired midi settings kept because CAT checks them

- `EnableWorkflow`: hidden, forced true (`settings.ts:1766-1774`, `837-838`).
- `ConfigSettings.optionalRulesEnabled`: forced true on load (`settings.ts:787-791`).
- `ConfigSettings.addChatDamageButtons`: forced `none` (`settings.ts:792-794`, uncommitted).
- `ReplaceDefaultActivities`: still registered (`settings.ts:1776-1783`) but CAT 0.1.9 stopped checking it.
- `allowUseMacro` / `allowActorUseMacro`: retired, only shown in CAT's report.

All can go once CAT declares its needs through `settingNeeds` (or drops these entries for midi 14.20+).

## Asks for CAT's author

1. Register optional bonuses on midi's `rollBonuses` (contract 4) and stop CAT's own prompt while registered
   (docs/cat-rollBonuses-adapter.md). Offer Heroic Inspiration rerolls there too.
2. Declare CAT's midi setting needs to `settingNeeds`; drop `EnableWorkflow`, `addChatDamageButtons`, the
   `optionalRulesEnabled` `also` and `autoCEEffects` (midi skips Convenient Effects on CAT items) for midi 14.20+.
3. Weapon masteries: read `MidiQOL.isProvider("weaponMastery", "cat")` rather than relying on midi setting
   `cat.weaponMastery` to `none`.
4. Register CAT's `slideToken` as the `forcedMovement` provider from CAT (midi does it for CAT now).
5. Region visibility: add a setting, or step aside while midi's `invisAdvantage` is on; replace
   `workflow.flankingAdvantage` (gone in midi-next) with midi's flanking.
6. Grapple: expose the size check (with `grappleShove.sizeBonus`) so midi's Grapple interaction can ask it; say
   whether `getGrappled` / `grappleEnded` should see midi's grapples (`flags.midi-qol.grappling`).
7. Special durations: route Medkit choices through `DAE.daeSpecialDurations()` as `buildEffectData` does, so a key
   both list (`aboveZeroHP`, `turnStart`, `turnEnd`, `zeroHP`) has one handler.
8. Aborted uses: refund the economy with `MidiQOL.economy.refund(actor, kind)` (midi will refund what it charged), not
   `remove…Used(actor, true)`, which resets the whole window.
9. Third-party reactions: offer them through midi's `responses` service (`aboutOthers`), one prompt per trigger.
10. Prompt timer: inside a midi wait (manual save prompt), use the wait's deadline.
11. Sounds and animations: register as `presenters` (sound and visual channels), so `PresenterOrder` picks one and
    templates are held for CAT's animations.
12. NPC chat cards: apply `npcCardsFollowDisposition` to CAT's own cards only, not midi use cards made inside a CAT
    event.
13. Optional: die picking through `MidiQOL.dice.reroll`, region damage through `damageModifiers`, names through
    `MidiQOL.getTokenPlayerNameForUser`, cover through the cover service (tokenUtils.mjs:77 TODO).
