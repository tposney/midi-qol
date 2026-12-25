# Class Workflow

[midi-qol API](../README.md) / Classes / Workflow

One use of an activity as midi runs it: its targets, rolls, saves, damage and effects, taken through the steps of its flow, with its chat card recording its state.

Defined in `module/Workflow.ts:321`

## Index

| Name | Summary |
|---|---|
| [static addWorkflow](#static-addworkflow) | *no comment* |
| [static allHooks](#static-allhooks) | *no comment* |
| [static allMacroPasses](#static-allmacropasses) | *no comment* |
| [static askAuthorToRoll](#static-askauthortoroll) | A roll button pressed on another user's card (a GM on a player's): if that user's use of the card waits for the roll, their client makes it, as the GM's choice on the player's wait does. |
| [static awaitingRoll](#static-awaitingroll) | This user's use of `activity` stopped for that roll, the most recent if several: a roll started without a use (a sheet button, a macro, another module) is its roll, as the card's button would make it (attack, damage and utility alike). |
| [static cardResumePoint](#static-cardresumepoint) | The state a workflow rebuilt from `card` waits in, worked out from the card: what has been placed, rolled and confirmed. |
| [static cardView](#static-cardview) | A card's workflow to read: the one in memory, else a read-only copy (whoever the author, ended or not) |
| [static clearWorkflows](#static-clearworkflows) | *no comment* |
| [static d20Of](#static-d20of) | The attack's d20 result, or a die replacing the d20 that dnd5e accepts as one (e.g. |
| [static deleteAbortedCard](#static-deleteabortedcard) | Delete an aborted workflow's card. |
| [static deleteWorkflow](#static-deleteworkflow) | *no comment* |
| [static diceRollOf](#static-dicerollof) | The attack's die as it counts (a min/max such as rolls.attack.min 20 counts) |
| [static dropReadOnlyCopy](#static-dropreadonlycopy) | *no comment* |
| [static endRollWaits](#static-endrollwaits) | Ends the roll waits of uses left unrolled: a deleted card, another use by the actor (not a turn change). |
| [static executingCardFor](#static-executingcardfor) | The usage card of the actor's workflow that is executing now, if any: an item use started from inside it (a macro spending a resource item, a triggered activity) belongs to that card. |
| [static findWorkflow](#static-findworkflow) | midi's own lookup: the workflow in memory, or rebuilt from its card for the card's author; never a read-only copy |
| [static flowId](#static-flowid) | *no comment* |
| [static forDamageButton](#static-fordamagebutton) | The workflow a card's damage button rolls for: the one in memory, else for a completed use a read-only copy (its re-roll reads it). |
| [static fromChatCardUuid](#static-fromchatcarduuid) | The workflow of a card, rebuilt from it after a reload. |
| [static getWorkflow](#static-getworkflow) | The workflow of a card: the one in memory, for any user. |
| [static heldWeakly](#static-heldweakly) | Whether a workflow is filed weakly (finished, or Use Weak References), for tests |
| [static nameForState](#static-nameforstate) | *no comment* |
| [static removeItemCardButtons](#static-removeitemcardbuttons) | *no comment* |
| [static removeWorkflow](#static-removeworkflow) | *no comment* |
| [static rerollDamage](#static-rerolldamage) | Damage rolled again for a completed use, as dnd5e rolls another damage message: a damage-only workflow on its own card, with the use's targets, hits and saves, and its own undo; the use and its card are left as they are. |
| [static rollWaitingUse](#static-rollwaitinguse) | On the author's client: this client's use of the card, if it waits for that roll, makes it |
| [static runningFor](#static-runningfor) | The item's workflow that is executing now (a macro inside its use), the most recently filed if several |
| [static setUse](#static-setuse) | *no comment* |
| [static stateHooks](#static-statehooks) | The pre/post hooks and onUse passes of midi's engine-run steps (steps/steps.ts), as the item sheet lists them; not the inline reaction steps, which fire none |
| [static stateTable](#static-statetable) | *no comment* |
| [static stepIdOf](#static-stepidof) | A step's id from a step id or a workflow state method (`this.WorkflowState_<name>`, as callers pass it) |
| [static stopUndone](#static-stopundone) | On the client running it: the use was undone while still running or waiting (a roll not made, a save not rolled). |
| [static templateWorkflowFlags](#static-templateworkflowflags) | The use a template of `activity` is placed for: its workflow's id (its card's uuid) and card |
| [static wasRemoved](#static-wasremoved) | Removed this session (removeWorkflow): its card may stay, but the use is not rebuilt or waited on |
| [static workflowFor](#static-workflowfor) | The workflow of the use `activity` belongs to: the activity a use's hooks and macros are given (midi's or dnd5e's copy for that use). |
| [static workflows](#static-workflows) | The workflows in memory, by id: a new Map on each read (one that has been collected is rebuilt by getWorkflow) |
| [aborted](#aborted) | *no comment* |
| [activationFails](#activationfails) | *no comment* |
| [activationMatches](#activationmatches) | *no comment* |
| [activeDefenceDC](#activedefencedc) | *no comment* |
| [activeDefenceRolls](#activedefencerolls) | *no comment* |
| [activity](#activity) | *no comment* |
| [activityFor](#activityfor) | The activity a card button runs for this use. |
| [activityHasSave](#activityhassave) | *no comment* |
| [actor](#actor) | *no comment* |
| [addActivity](#addactivity) | Adds an activity to this use (lib/addedActivities.ts): its damage is rolled with the use's other damage, and its use condition, save and effects apply to the use's targets. |
| [addDamageBonusParts](#adddamagebonusparts) | The chosen before-roll damage bonuses as dnd5e damage roll configs: into the first roll, or their own (a type, no critical) |
| [addDamageRules](#adddamagerules) | Add a damage roll's rules (`rollConfig.applicationOptions`) to the use's |
| [addedActivities](#addedactivities) | The use's added activities, in order: those whose activity the use has |
| [addedActivity](#addedactivity) | One of the use's added activities, by id ("own", "ammunition", "added:<activity uuid>"); the own other activity's for an id the use doesn't have |
| [addedSaveMultiplier](#addedsavemultiplier) | What a successful save does to an added activity's damage: the use's one save halves (or whatever it does to) its damage only when the save is its own; with no added activity having one, as the activity's save does |
| [addRollMessageFlags](#addrollmessageflags) | *no comment* |
| [addSplitAttackResult](#addsplitattackresult) | Attack per target: one target's hit or miss, from its own use, on this use's card |
| [addTargetedDamageBonus](#addtargeteddamagebonus) | *no comment* |
| [advantage](#advantage) | Effective advantage / disadvantage: true, false when suppressed, undefined with no sources Backward compatibility setters. |
| [allOtherEffectTargets](#allothereffecttargets) | *no comment* |
| [ammunition](#ammunition) | *no comment* |
| [ammunitionActivity](#ammunitionactivity) | An activity carried by the loaded ammunition. |
| [ammunitionDamageMatches](#ammunitiondamagematches) | The targets the ammunition's damage applies to: hit targets passing its own use condition. |
| [ammunitionLines](#ammunitionlines) | The ammunition's lines, a blank name its ammunition activity's macro, else its own |
| [ammunitionSpent](#ammunitionspent) | The pieces of ammunition the use's attacks have spent (on the card) |
| [AoO](#aoo) | *no comment* |
| [appliedCastData](#appliedcastdata) | The use's cast data with the save DC it applied with, when its activity has one |
| [applyActivityStatuses](#applyactivitystatuses) | An activity's statuses (midiProperties.statuses) for `token`, applied as the condition itself and tied to concentration as its effects are: those marked onSave, or the others. |
| [applyCESelfEffect](#applyceselfeffect) | The Convenient Effects self effect |
| [applyFailedSaveBonuses](#applyfailedsavebonuses) | Offer a failed save's fail bonuses (flags.midi-qol.optional.NAME.save.fail, rollBonuses contributors) |
| [applySelfEffects](#applyselfeffects) | Self effects: all of them when targets were affected, only "apply to self always" ones when not |
| [applyTargetEffects](#applytargeteffects) | Each target's effects and statuses: the activity's, each added activity's, and CE |
| [askNamedReaction](#asknamedreaction) | Ask a trigger of this use's target with the use's own options (the named triggers: isTargeted, isCrit, isFumble; askReactionsStep decides whether anyone is asked) |
| [askPlayerSave](#askplayersave) | A player's save through the request core. |
| [askReactionsStep](#askreactionsstep) | A reaction trigger: the reaction step for `triggerType` (REACTION_STEPS), whose default asks the target (doReactions) |
| [assembledSteps](#assembledsteps) | This use's changes to its flow (steps/assembly.ts): the global changes whose `when` applies and its call's (`workflowOptions.steps`), worked out when it first runs a step and stored on the card for a rebuild. |
| [attackingToken](#attackingtoken) | *no comment* |
| [attackingTokenDocument](#attackingtokendocument) | *no comment* |
| [attackMode](#attackmode) | *no comment* |
| [attackReasons](#attackreasons) | The attack's advantage and disadvantage reasons that carry an image (rollModifiers contributors), shown on its roll |
| [attackRoll](#attackroll) | *no comment* |
| [attackRollCount](#attackrollcount) | *no comment* |
| [attackRollModifierTracker](#attackrollmodifiertracker) | *no comment* |
| [attackRollParts](#attackrollparts) | Parts added to a single-target attack roll before it is rolled, labelled so the roll shows them: a fixed flanking bonus and the target's granted attack bonus (flags.midi-qol.grants.attack.bonus). |
| [attackTotal](#attacktotal) | *no comment* |
| [baseReplaced](#basereplaced) | The targets for whom an added activity's damage takes the place of the base damage part (settleBaseReplaced) |
| [beforeDamageBonuses](#beforedamagebonuses) | Those taken: parts of the damage roll (damageRollParts), settled after it |
| [beginDamageThrow](#begindamagethrow) | Start collecting the damage step's dice (the activity's, the other activity's, bonus damage) for one throw |
| [beginDeferredConcentration](#begindeferredconcentration) | Begin the concentration MidiActivityMixin deferred, once the use can no longer be cancelled. |
| [bonusDamageDetail](#bonusdamagedetail) | *no comment* |
| [bonusDamageFlavor](#bonusdamageflavor) | *no comment* |
| [bonusDamageRoll](#bonusdamageroll) | *no comment* |
| [bonusDamageRolls](#bonusdamagerolls) | *no comment* |
| [bonusDamageTotal](#bonusdamagetotal) | *no comment* |
| [buildMidiTargetDescriptors](#buildmiditargetdescriptors) | Each target's descriptor with midi's detail for the damage tray (save results and multipliers, uncanny dodge), which DamageApplicationElementMidi.getTargetOptions reads back into `options.midi` (#targetsUpdate stores it) |
| [buildOtherDamageMatches](#buildotherdamagematches) | The targets each added activity's damage applies to, by its own use condition. |
| [buildSaveDetailsForTarget](#buildsavedetailsfortarget) | A target's SaveDetails, with magic resistance and advantage. |
| [callAs](#callas) | Call the use a critical or a fumble, whatever its roll: the attack's (every target's), or the damage's of a use with no attack roll (a rider started by a critical hit) |
| [callCancellableHooks](#callcancellablehooks) | *no comment* |
| [callDamageHooksAndMacros](#calldamagehooksandmacros) | A target's damage passes before its damage is applied: preTargetDamageApplication, isDamaged / isHealed, the use's preDamageApplication. |
| [callHooksForAction](#callhooksforaction) | *no comment* |
| [callMacro](#callmacro) | Call a macro by name, resolving the macro type and executing it. |
| [callMacros](#callmacros) | *no comment* |
| [callMidiHooks](#callmidihooks) | *no comment* |
| [callOnUseMacrosForAction](#callonusemacrosforaction) | *no comment* |
| [callPassMacros](#callpassmacros) | A use pass's onUse macros, when the use's quiet profile calls them there (lib/useCause.ts): the item's, then its ammunition's (unless `ammunition: false`), each given `data`; what they returned |
| [cancelWaitingUse](#cancelwaitinguse) | The use is called off while it waits for a roll: cancelled as its card's cancel does, and its roll dialog closed |
| [castData](#castdata) | *no comment* |
| [casterEffectSource](#castereffectsource) | The activity and item, as dnd5e's concentration effect records them, for midi's caster-side template, summon and transform effects (which, like it, keep the item as their origin). |
| [challengeModeScale](#challengemodescale) | *no comment* |
| [chargedCost](#chargedcost) | What the economy ledger charged for this use (chargeUse): handed back if the use is aborted |
| [chatCard](#chatcard) | *no comment* |
| [chatRolls](#chatrolls) | *no comment* |
| [checkAttackAdvantage](#checkattackadvantage) | *no comment* |
| [checkHits](#checkhits) | Work out which targets the attack hits. |
| [checkOtherActivityConsumption](#checkotheractivityconsumption) | The other activity's cost, once the use hits: spent automatically where that is configured; else asked as a row of the bonus prompt (with the damage roll's bonuses when it was offered there, else now by itself). |
| [checkSaves](#checksaves) | Rolls the hit targets' saves: this.saves the ones that saved, this.failedSaves the rest |
| [checkSemiSuperSaver](#checksemisupersaver) | *no comment* |
| [checkSuperSaver](#checksupersaver) | *no comment* |
| [choices](#choices) | The use's choices (lib/choices.ts) by id: those the Choices step stored, and dnd5e's own damage type pick (`damageType`, read from the rolls) unless the activity declares a choice of that id |
| [chooseDamageBonusesBeforeRoll](#choosedamagebonusesbeforeroll) | Damage choices before the damage roll: the damage adds the use's bonuses offer (not those that react to the dice, `needsRoll`, nor targeted ones, nor those with a level or inputs to choose in the bonus prompt) are chosen now: automatic ones and those the actor's standing choices apply, the rest asked of the actor's owner in one prompt. |
| [chooseEffects](#chooseeffects) | *no comment* |
| [clearDamageRules](#cleardamagerules) | The use's damage is rolled anew: its rules are that roll's, not an earlier roll's as well |
| [clearSaveCoverPending](#clearsavecoverpending) | The saves are over (rolled or not): no cover is left waiting for a roll |
| [collectPreRollBonuses](#collectprerollbonuses) | rollBonuses' preRoll phase: bonuses that add to the formula are collected before the roll and become parts of it (attackRollParts), so they show in the roll and dnd5e doubles their dice on a critical. |
| [completeCard](#completecard) | The card's buttons removed as the workflow is finished. |
| [completionPoint](#completionpoint) | A use's attack, its damage or the use itself is done (steps/stepHooks.ts COMPLETIONS): the point use.<pass>, the old hook midi's handler there, then, unless the use was aborted there, the fact |
| [computeSaveDisplayFlavor](#computesavedisplayflavor) | *no comment* |
| [computeSaveFlavors](#computesaveflavors) | *no comment* |
| [concentrationId](#concentrationid) | The id of the concentration effect this use began, from the usage card. |
| [conditionData](#conditiondata) | *no comment* |
| [contributeToAdded](#contributetoadded) | Damage a rule of an added activity's own adds: part of that activity's damage. |
| [contributionRolls](#contributionrolls) | A named contribution's rolls (a rule's damage `as`): their dice, for dice.faces |
| [contributionTotals](#contributiontotals) | The named contributions' rolled totals (a rule's damage `as`), read by the use's later rules as rolls.<name> |
| [convertRollToDamageRoll](#convertrolltodamageroll) | *no comment* |
| [createDamageMessages](#createdamagemessages) | The use's damage as dnd5e damage messages, one per contribution (the activity's, the other activity's or the ammunition's, bonus damage), origin the use card, so dnd5e and other modules find them (getAssociatedRolls("damage"), damage message readers). |
| [createPlayerChatSaveRequest](#createplayerchatsaverequest) | A player's chat save request, taken over when Player save timeout runs out |
| [createStandardSaveRoll](#createstandardsaveroll) | A save rolled by its owner, a GM or this user |
| [criticalAgainst](#criticalagainst) | Whether the attack is a critical against this target (its grants, threshold and the rules applied) |
| [criticalHits](#criticalhits) | The targets the attack is a critical against, as last decided |
| [criticalSaves](#criticalsaves) | *no comment* |
| [currentAction](#currentaction) | The current step's method: compatible with comparing against `workflow.WorkflowState_<name>` |
| [currentStep](#currentstep) | *no comment* |
| [d20AttackRoll](#d20attackroll) | The attack's d20 result (-1 with no attack roll, or none counting as a d20) |
| [damageDetail](#damagedetail) | *no comment* |
| [damageDetailFor](#damagedetailfor) | The use's own damage for a target: without the base damage part where an added activity's damage takes its place |
| [damageFlavor](#damageflavor) | *no comment* |
| [damageItem](#damageitem) | *no comment* |
| [damageList](#damagelist) | Each target's damage record from the damage application |
| [damageOnly](#damageonly) | A damage roll on its own (rerollDamage, DamageOnlyWorkflow): targets, hits and saves given; no effects or use-level passes |
| [damageRoll](#damageroll) | *no comment* |
| [damageRollCount](#damagerollcount) | *no comment* |
| [damageRolls](#damagerolls) | *no comment* |
| [damageRules](#damagerules) | dnd5e 6.1's attacker ignore/downgrade rules from the use's damage rolls, applied to every target's damage |
| [damageSaveMultipliers](#damagesavemultipliers) | What a successful save does to each kind of damage, before Super Saver (applySaves adds that per damage entry). |
| [damageTotal](#damagetotal) | *no comment* |
| [defaultDamageType](#defaultdamagetype) | *no comment* |
| [defaultSaveMessageMode](#defaultsavemessagemode) | A save's message mode with no player rolling it: the activity's own, else by the save display |
| [deferredConcentration](#deferredconcentration) | Set when MidiActivityMixin suppressed dnd5e's concentration so it can be started after the workflow's checks pass. |
| [deferredEconomy](#deferredeconomy) | The bonus action and reaction checks, deferred until after dnd5e's usage dialog (useChecks.economyChecks) |
| [deriveBonusDamage](#derivebonusdamage) | *no comment* |
| [deriveDamage](#derivedamage) | Detail from the damage rolls; also how a rebuilt workflow gets it back |
| [deriveOtherDamage](#deriveotherdamage) | *no comment* |
| [dialogOffers](#dialogoffers) | *no comment* |
| [diceRoll](#diceroll) | The value the attack's d20 counts as (a minimum or maximum applied) |
| [disadvantage](#disadvantage) | *no comment* |
| [displayAttackRoll](#displayattackroll) | *no comment* |
| [displayDamageRolls](#displaydamagerolls) | *no comment* |
| [displayHits](#displayhits) | *no comment* |
| [displayHitTargets](#displayhittargets) | *no comment* |
| [displaySaves](#displaysaves) | *no comment* |
| [displaySaveTargets](#displaysavetargets) | *no comment* |
| [displayUtilityRolls](#displayutilityrolls) | *no comment* |
| [dropOtherActivityDamage](#dropotheractivitydamage) | Drop the other activity's damage (its use was declined), keeping the ammunition's. |
| [dropTargets](#droptargets) | The use has no further effect on these creatures: dropped from its targets (redirect), the card noting why |
| [effectActivationCondition](#effectactivationcondition) | *no comment* |
| [effectsAlreadyExpired](#effectsalreadyexpired) | *no comment* |
| [effectsApplicationData](#effectsapplicationdata) | What DAE is given with each application: metadata, the concentration origin and the roll context |
| [effectsMatchTargets](#effectsmatchtargets) | Activation conditions per target: the activity's and each added activity's own |
| [effectsMayApply](#effectsmayapply) | False when effects are not applied: item effects off, or a preActiveEffects macro halted them |
| [effectsResolve](#effectsresolve) | The effects to apply: resolved from the activities' profiles, chosen, split between self and targets |
| [effectsSelectTargets](#effectsselecttargets) | Which targets get the activity's and each added activity's effects (applied and on save) |
| [effectTargets](#effecttargets) | *no comment* |
| [effectTargetsOnSave](#effecttargetsonsave) | *no comment* |
| [effectTargetsSelected](#effecttargetsselected) | effectsSelectTargets has run: its target sets are set for the steps after it |
| [endRollWait](#endrollwait) | The roll is made, or no longer expected: the wait is no longer shown. |
| [ensureRollWait](#ensurerollwait) | A roll dialog is opening for the player although the step expected the roll fast-forwarded (a thrown weapon's attack mode, ammunition, a roll key, an activity forcing it, a choice of damage types): the GM sees the wait as for any player roll. |
| [executingStates](#executingstates) | Running performState calls: above 0 while the workflow executes, 0 when it is paused, finished or failed. |
| [expectedTemplateCount](#expectedtemplatecount) | *no comment* |
| [expireTargetEffects](#expiretargeteffects) | *no comment* |
| [fail](#fail) | The use fails (a Counterspell): it goes no further, as an abort, but its card stays, marked with `reason`, and what dnd5e consumed for it is handed back (a countered spell's slot isn't expended). |
| [failedSaveBonusSpec](#failedsavebonusspec) | What a failed save's bonus part sends with its reactions, when it has fail bonuses on offer; none: the reactions alone |
| [failedSaves](#failedsaves) | *no comment* |
| [failure](#failure) | Why the use failed (Workflow#fail): it stopped as an abort does, its card kept and marked with this |
| [finishCardProgress](#finishcardprogress) | Card progress: effects applied (Apply and Remove), all of the activity's templates placed |
| [finishHitDisplay](#finishhitdisplay) | For an activity with effects, every target shown as affected on the card |
| [finishSummonedCreatures](#finishsummonedcreatures) | Summoned creatures depend on the concentration, or on an effect lasting the activity's duration |
| [finishTransformations](#finishtransformations) | Transformed actors are recorded on the concentration, or on an effect lasting the activity's duration |
| [finishTurnBookkeeping](#finishturnbookkeeping) | Dead targets untargeted, and the action marked used on the actor's turn |
| [flavor](#flavor) | *no comment* |
| [flowId](#flowid) | The flow this workflow follows (steps/flows.ts) |
| [flushCardWrites](#flushcardwrites) | The card's changes so far written now: a person or another client is about to look at it |
| [flushDamageThrow](#flushdamagethrow) | The damage step's dice in one throw: one roll of all their terms (damage-type flavours kept for DSN's colours) |
| [forceApplyEffects](#forceapplyeffects) | *no comment* |
| [fumbleAgainst](#fumbleagainst) | Whether the attack is a fumble against this target |
| [fumbleAttacks](#fumbleattacks) | The targets the attack is a fumble against, as last decided |
| [fumbleSaves](#fumblesaves) | *no comment* |
| [getDamageBonusMacros](#getdamagebonusmacros) | *no comment* |
| [getMacroData](#getmacrodata) | *no comment* |
| [getSafeMacroData](#getsafemacrodata) | *no comment* |
| [gmEdits](#gmedits) | The GM's changes to the outcome (lib/holds.ts) |
| [gmSaveChoices](#gmsavechoices) | What the GM can answer a player's save with from the player list: rolled for them (normal, with advantage or disadvantage), or on the GM's screen; shown as the player's own roll would have been (their roll mode; private and self whispered to them, blind not). |
| [grantedAttackBonusInRollUuid](#grantedattackbonusinrolluuid) | The target whose granted attack bonus is already in the attack roll, so checkHits doesn't add it again. |
| [hasSave](#hassave) | *no comment* |
| [healingAdjustedBonusDamageTotal](#healingadjustedbonusdamagetotal) | *no comment* |
| [healingAdjustedDamageTotal](#healingadjusteddamagetotal) | *no comment* |
| [healingAdjustedOtherDamageTotal](#healingadjustedotherdamagetotal) | *no comment* |
| [hitDisplayData](#hitdisplaydata) | *no comment* |
| [hitTargets](#hittargets) | *no comment* |
| [hitTargetsEC](#hittargetsec) | *no comment* |
| [hold](#hold) | Where the use is held for the GM (lib/holds.ts), stored on its card; undefined when it isn't |
| [holdsReleased](#holdsreleased) | The hold points released (the hold step, run again, goes on) |
| [id](#id) | *no comment* |
| [ids](#ids) | Its key and every id it has had: what a handler narrowed to the use may have been given |
| [inCombat](#incombat) | When the use started, the actor was a combatant (of any combat) |
| [initSaveResults](#initsaveresults) | *no comment* |
| [inStepRoll](#insteproll) | A step is awaiting a roll it started: the roll's resume is the step's answer |
| [isCritical](#iscritical) | The attack's critical: against the target being checked while its hit is worked out, then against any target it hit (the damage's, while damage is one roll for every target), else the roll's own. |
| [isDropped](#isdropped) | Dropped from the use (dropTargets, a redirection to nobody): redirected away and no longer among its targets |
| [isFumble](#isfumble) | The attack's fumble: against the target being checked, then against any target, else the roll's own |
| [isHit](#ishit) | Whether the attack hit: a target hit, or with hits not checked the attack roll's own result |
| [isHitEC](#ishitec) | Whether the attack was a glancing blow on a target (Challenge Mode Armor: at least its EC, not above its AC) |
| [isTurn](#isturn) | When the use started, it was the actor's turn in a started combat |
| [item](#item) | *no comment* |
| [itemCardId](#itemcardid) | *no comment* |
| [itemCardUuid](#itemcarduuid) | *no comment* |
| [itemId](#itemid) | *no comment* |
| [itemUsesBonusAction](#itemusesbonusaction) | *no comment* |
| [itemUsesReaction](#itemusesreaction) | *no comment* |
| [itemUuid](#itemuuid) | *no comment* |
| [keepRollMessageFlags](#keeprollmessageflags) | Run one of dnd5e's rolls for `subject`, keeping the flags other modules put on its message config: midi rolls without dnd5e's messages, so they go on the card with its next roll update (midi's, dnd5e's and core's left out). |
| [key](#key) | The use's own key, from its start to its end: what to narrow a handler to (`about: { use: workflow.key }`) before its card, and so its id, exists |
| [longRangeAttack](#longrangeattack) | *no comment* |
| [macroPass](#macropass) | *no comment* |
| [maxTransitionCount](#maxtransitioncount) | *no comment* |
| [methodForStep](#methodforstep) | The method that runs a step on this workflow (its class's override, if it has one) |
| [midiTargetDetail](#miditargetdetail) | What the damage calculation applied that the card shows, by token uuid (set once it has run) |
| [nameForState](#nameforstate) | *no comment* |
| [needItemCard](#needitemcard) | *no comment* |
| [needsHitTargetsDisplayed](#needshittargetsdisplayed) | *no comment* |
| [needTemplate](#needtemplate) | *no comment* |
| [noAdvantage](#noadvantage) | *no comment* |
| [noDisadvantage](#nodisadvantage) | *no comment* |
| [normalizeRollResults](#normalizerollresults) | Each result as a Roll[] |
| [noteRedirection](#noteredirection) | A redirection recorded without changing the targets (a hit turned into a miss: Mirror Image's duplicate) |
| [offerAttackRollBonuses](#offerattackrollbonuses) | An attack roll's bonuses: before the result, then after it for a miss (or a hit's `when: "success"` ones) |
| [offerDamageRollBonuses](#offerdamagerollbonuses) | A damage roll's bonuses after it is rolled; contributors' wait for the saves when the use has them (offerDeferredDamageBonuses) |
| [offerDeferredDamageBonuses](#offerdeferreddamagebonuses) | A use with saves offers contributors' damage bonuses once the saves are known (here, as the damage is calculated), so a bonus can depend on who saved; the damage is worked out again with the new roll. |
| [offeredBeforeDamage](#offeredbeforedamage) | Offered before the damage roll already |
| [otherActivationFails](#otheractivationfails) | *no comment* |
| [otherActivationMatches](#otheractivationmatches) | *no comment* |
| [otherActivity](#otheractivity) | *no comment* |
| [otherActivityOrAmmunition](#otheractivityorammunition) | The other activity if there is one, otherwise the ammunition's. |
| [otherConsumed](#otherconsumed) | What the other activity's use consumed, false when declined or skipped, undefined until settled (on the card) |
| [otherCostBonus](#othercostbonus) | The other activity's cost as a bonus of the use's damage roll (services/rollBonuses/otherActivityCost.ts): offered while it is undecided, asked (not spent automatically), affordable, and the other activity applies to a target hit |
| [otherDamageConfig](#otherdamageconfig) | *no comment* |
| [otherDamageDetail](#otherdamagedetail) | *no comment* |
| [otherDamageDialog](#otherdamagedialog) | *no comment* |
| [otherDamageFlavor](#otherdamageflavor) | *no comment* |
| [otherDamageFor](#otherdamagefor) | A target's other damage: the other activity's where its condition matched the target, the ammunition's where the ammunition's did, each with its own save multiplier. |
| [otherDamageMatches](#otherdamagematches) | *no comment* |
| [otherDamageRoll](#otherdamageroll) | *no comment* |
| [otherDamageRolls](#otherdamagerolls) | *no comment* |
| [otherDamageSettled](#otherdamagesettled) | The use's damage roll has rolled (or deferred) its added activities' damage: one added later rolls its own |
| [otherDamageTotal](#otherdamagetotal) | *no comment* |
| [otherEffectActivationCondition](#othereffectactivationcondition) | *no comment* |
| [otherEffectTargets](#othereffecttargets) | *no comment* |
| [otherEffectTargetsOnSave](#othereffecttargetsonsave) | *no comment* |
| [otherSaveActivity](#othersaveactivity) | The save behind the other damage: the item's own other activity's, else the ammunition's. |
| [otherScaling](#otherscaling) | The scaling the other activity was used at, when it was chosen |
| [otherUseCondition](#otherusecondition) | *no comment* |
| [outcome](#outcome) | How the use ended up, for the stages after it: "ok" unless one of the genuine early exits or every target missed |
| [outcomeFor](#outcomefor) | The attack's outcome against a target: hit (against AC, EC), critical, fumble, and what decided its critical/fumble |
| [ownsCard](#ownscard) | A workflow keeps its state on its own card, the one it is registered under; never on another workflow's card |
| [pendingSaves](#pendingsaves) | The saves this use waits for, by token uuid (the rollRequests adapters' and the chat card's answers) |
| [performState](#performstate) | Run the workflow from `newState` (a step id or a state method) until it suspends or ends. |
| [performThrottledUpdate](#performthrottledupdate) | A change to a card; `workflow.chatCard` includes it at once. |
| [playerSaveMessageMode](#playersavemessagemode) | The message mode of a player's own save roll: the activity's own, else by Player roll saves |
| [postAttackRollState](#postattackrollstate) | *no comment* |
| [postSummonHookId](#postsummonhookid) | *no comment* |
| [prepareSaveCover](#preparesavecover) | Each save target's effective cover (its cover status with what a cover module or an entry adds, none when the use ignores cover), worked out before the saves are asked for: where it differs from the status, on the target's card record, where the client that rolls the save finds it and makes it dnd5e's cover in the roll (lib/saveCover.ts). |
| [preSelectedTargets](#preselectedtargets) | *no comment* |
| [processAttackRoll](#processattackroll) | *no comment* |
| [processCriticalFlags](#processcriticalflags) | A hit target's grants that decide the critical against it: grants.critical (.all, .<actionType>, .range) and grants.noCritical. |
| [processPlacedTemplates](#processplacedtemplates) | *no comment* |
| [processTargetSaveResult](#processtargetsaveresult) | One target's save result: whether it saved, its bonuses and reactions, the save sets |
| [provokesReactions](#provokesreactions) | The use provokes reactions (an item or the use can turn them off) |
| [rangeDetails](#rangedetails) | The range check's answer (its attacking token a TokenDocument, as the range contract carries) |
| [rangeTargeting](#rangetargeting) | Targets from an emanation with no template |
| [rawBonusDamageDetail](#rawbonusdamagedetail) | *no comment* |
| [rawDamageDetail](#rawdamagedetail) | *no comment* |
| [rawOtherDamageDetail](#rawotherdamagedetail) | *no comment* |
| [readOnly](#readonly) | A copy of another user's workflow (getWorkflow): it does not run or write the card |
| [recordEffectOrigin](#recordeffectorigin) | A Convenient Effects effect's source, recorded as dnd5e and DAE record an applied effect's. |
| [recordSight](#recordsight) | Each target's sight, as setupCanSeeSense decided it, on its record (a point-in-time fact) |
| [recordTagSnapshot](#recordtagsnapshot) | *no comment* |
| [recordTargetACModifiers](#recordtargetacmodifiers) | *no comment* |
| [redirect](#redirect) | `from` is replaced by `to` in the use (dropped from it when absent), and the change recorded |
| [redirections](#redirections) | The use's redirections, in order: a target replaced by another (`to`), or dropped / missed (`to` absent) |
| [refundConsumption](#refundconsumption) | Hand back what dnd5e consumed for this use: an abort deletes the card, where dnd5e keeps the consumption and its Refund button. |
| [releaseHoldPoint](#releaseholdpoint) | *no comment* |
| [renderAttributionTooltip](#renderattributiontooltip) | *no comment* |
| [rereadTargets](#rereadtargets) | The user's targets read again during the use (between rolls), keeping the use's redirections: a target dropped or replaced stays out, its replacement stays in |
| [resume](#resume) | Wake a suspended workflow; without an event it re-runs the state it waits in |
| [rollAddedContributions](#rolladdedcontributions) | What an added activity's own rules added to its damage before it was rolled, rolled now |
| [rollAddedSaves](#rolladdedsaves) | A save per added activity: the use rolls one save (its own, else its first saving added activity's); every other added activity with a save or check has it rolled here by the targets it applies to, each roll a row of a note in the card's saves section (as a rule's save action is: lib/entries/rollNotes.ts), their owners asked through the request core. |
| [rollAllBonusDamage](#rollallbonusdamage) | *no comment* |
| [rollBonusDamage](#rollbonusdamage) | *no comment* |
| [rollBonusQuery](#rollbonusquery) | What rollBonuses contributors are told about this use's attack or damage roll. |
| [rollConfigs](#rollconfigs) | dnd5e's config of this use's latest attack and damage rolls (midi's roll wraps record them), for rollBonuses |
| [rollContribution](#rollcontribution) | Damage contributed to this use, rolled with its roll data and critical as the use's own damage roll is (midi's Critical Damage setting, without the item's own extra critical dice: those are the weapon roll's). |
| [rollDamageContributions](#rolldamagecontributions) | The damageContributions service's damage, each rolled (rollContribution), in the damage roll step. |
| [rollDeferredOtherDamage](#rolldeferredotherdamage) | The other damage roll deferred for the own other activity's cost |
| [rollForPlayer](#rollforplayer) | Roll for the player as their roll dialog would: press its button when it is open, else roll without it. |
| [rollInStep](#rollinstep) | Start a roll and wait for it inside the step (an auto roll). |
| [rollOptions](#rolloptions) | *no comment* |
| [rolls](#rolls) | The card's rolls |
| [runInlineStep](#runinlinestep) | An inline step (a reaction trigger: steps.ts `inline`): `own` is what it does; the use's changes apply. |
| [runOnUseMacros](#runonusemacros) | A pass's on-use lines (the names chosen from a table for it) run as rules, each a macro action (lib/entries/ onUseRun.ts): what the macros returned, in the lines' order |
| [saveActivity](#saveactivity) | *no comment* |
| [saveActivityDetails](#saveactivitydetails) | *no comment* |
| [saveCoverBonuses](#savecoverbonuses) | Each save target's calculated cover by token uuid, from before the saves were asked for (prepareSaveCover); unset between saves |
| [saveDC](#savedc) | *no comment* |
| [saveDetails](#savedetails) | *no comment* |
| [saveDisplayData](#savedisplaydata) | *no comment* |
| [saveDisplayFlavor](#savedisplayflavor) | *no comment* |
| [saveItem](#saveitem) | *no comment* |
| [saveOutcomeFor](#saveoutcomefor) | A target's save as processed: its total, advantage mode and why, cover, and whether it saved |
| [saveResults](#saveresults) | *no comment* |
| [saveRoll](#saveroll) | A target's save roll (a Token, TokenDocument or token uuid); undefined until it has rolled |
| [saves](#saves) | *no comment* |
| [saveTargetsDisplayed](#savetargetsdisplayed) | *no comment* |
| [selectAllTemplateTargets](#selectalltemplatetargets) | The template's targets are the use's, worked out directly; the player sees them only when they drive the use |
| [selfTargeted](#selftargeted) | *no comment* |
| [semiSuperSavers](#semisupersavers) | *no comment* |
| [sequenceId](#sequenceid) | *no comment* |
| [setAttackRoll](#setattackroll) | *no comment* |
| [setBonusDamageRoll](#setbonusdamageroll) | *no comment* |
| [setBonusDamageRolls](#setbonusdamagerolls) | *no comment* |
| [setCardSection](#setcardsection) | Write one section of the card (system.midi.sections), with the workflow's rolls |
| [setChoice](#setchoice) | *no comment* |
| [setDamageRoll](#setdamageroll) | *no comment* |
| [setDamageRolls](#setdamagerolls) | *no comment* |
| [setDialogTicked](#setdialogticked) | *no comment* |
| [setOtherDamageRoll](#setotherdamageroll) | *no comment* |
| [setOtherDamageRolls](#setotherdamagerolls) | *no comment* |
| [setTargets](#settargets) | *no comment* |
| [settleBaseReplaced](#settlebasereplaced) | Replace mode, once the other damage is rolled and each added activity's targets are known: for the targets a replacing added activity's damage applies to, the base damage part is not dealt (the item's other parts and bonus damage are, as dnd5e's own replacement by an ammunition's base damage leaves them). |
| [settleBeforeDamageBonuses](#settlebeforedamagebonuses) | After the damage roll: the before-roll bonuses are recorded as used, their costs spent and their onChosen run |
| [settlePreRollBonuses](#settleprerollbonuses) | After the roll: the preRoll bonuses it carries are recorded as used, their costs spent and their onChosen run. |
| [setupTemplateCleanup](#setuptemplatecleanup) | *no comment* |
| [setUtilityRoll](#setutilityroll) | *no comment* |
| [setUtilityRolls](#setutilityrolls) | *no comment* |
| [shouldRollDamage](#shouldrolldamage) | *no comment* |
| [showsTargetsToUser](#showstargetstouser) | A person drives this use, so its template's targets are shown as the player's. |
| [someAutoRollEventKeySet](#someautorolleventkeyset) | *no comment* |
| [someEventKeySet](#someeventkeyset) | *no comment* |
| [speaker](#speaker) | *no comment* |
| [spellLevel](#spelllevel) | *no comment* |
| [spentAmmunitionData](#spentammunitiondata) | The ammunition as it was when its last piece was spent and deleted (on the card); older cards' flag is still read |
| [stateAfter](#stateafter) | Where a suspended workflow goes when `event` arrives: by the state it waits in, else that state again |
| [stateTransitionCount](#statetransitioncount) | *no comment* |
| [summonedCreatures](#summonedcreatures) | *no comment* |
| [superSavers](#supersavers) | *no comment* |
| [suspended](#suspended) | *no comment* |
| [syncDamageMessages](#syncdamagemessages) | The damage rolls changed once their messages exist (a macro, a later bonus): the messages follow, once per change burst |
| [systemCard](#systemcard) | *no comment* |
| [tag](#tag) | *no comment* |
| [tagSnapshots](#tagsnapshots) | Snapshot tags fixed at the use's resolution (lib/tags.ts) |
| [takeDialogBonuses](#takedialogbonuses) | After the roll: the dialog's ticked adds are the roll's (settled with the other before-roll bonuses) |
| [targetACModifiers](#targetacmodifiers) | *no comment* |
| [targetDamage](#targetdamage) | Each target's damage entries, one per list |
| [targetDescriptors](#targetdescriptors) | *no comment* |
| [targetedDamageBonuses](#targeteddamagebonuses) | rollBonuses' damage bonuses for particular targets, added to those targets' damage by midi's damageModifiers contributor |
| [targets](#targets) | *no comment* |
| [targetSaveDetails](#targetsavedetails) | Per-target SaveDetails for attribution tracking |
| [targetsCanSee](#targetscansee) | The targets that see / sense the actor; `tokenCanSee` / `tokenCanSense`: the targets the actor sees / senses |
| [targetsCanSense](#targetscansense) | *no comment* |
| [teleportResults](#teleportresults) | A teleport activity's moves: dnd5e's TeleportMovementResult list (token, plan, moved). |
| [template](#template) | *no comment* |
| [templateId](#templateid) | *no comment* |
| [templateTargetsComputed](#templatetargetscomputed) | The use's targets were worked out from its templates (auto-target), not left to the player's selection |
| [templateUuid](#templateuuid) | *no comment* |
| [templateUuids](#templateuuids) | The use's templates (regions): replace the array to change it, a change in place isn't stored |
| [tempTargetConfirmation](#temptargetconfirmation) | Targets from a template that auto-targets |
| [throwDamageDice](#throwdamagedice) | Throw these damage dice now, or with the rest of the damage step's when it is collecting |
| [token](#token) | *no comment* |
| [tokenCanSee](#tokencansee) | *no comment* |
| [tokenCanSense](#tokencansense) | *no comment* |
| [tokenDocument](#tokendocument) | The using token's TokenDocument: what the workflow's token sets hold (workflow.token stays the placeable) |
| [tokenSaves](#tokensaves) | Save rolls by target uuid, from targetSaveDetails |
| [tokenUuid](#tokenuuid) | *no comment* |
| [trace](#trace) | The steps this use ran, in order (lib/useTrace.ts builds the whole trace from it and the outcome) |
| [tracker](#tracker) | Alias for attackRollModifierTracker |
| [transformedActors](#transformedactors) | *no comment* |
| [transformedActorUuids](#transformedactoruuids) | *no comment* |
| [triggerActivity](#triggeractivity) | Use another activity after this use (Trigger Activity, an entry's `use: "activity:<id>"`): at the targets `to` names (or creatures near the one this use reached), rolled as `rollAs`, if `condition` holds (with the first target as target). |
| [triggerFacts](#triggerfacts) | What a use this one triggers reads of it, as |
| [triggerTargetMacros](#triggertargetmacros) | The targets' onUse passes named in `triggerList`, each where it applies to the target, in a fixed order. |
| [undoData](#undodata) | *no comment* |
| [undone](#undone) | Undone while running or waiting: the undo deals with its card (deletes or marks it) |
| [updateSaveFailSets](#updatesavefailsets) | Put the target in saves or failedSaves |
| [useActiveDefence](#useactivedefence) | The targets roll a defence instead of the attack being checked against AC (ActiveDefenceWorkflow) |
| [useCondition](#usecondition) | *no comment* |
| [useLines](#uselines) | The use's on-use macro lines (lib/onUseTable.ts): the item's, a blank name its own macro, then its actor's unless the use's quiet profile leaves them out (which passes call them is runsMacros). |
| [useOptions](#useoptions) | The use options offered and paid (services/useOptions) |
| [useOther](#useother) | A damage-only workflow's damage is its other damage (shown and stored as other damage), not its main damage |
| [utilityRoll](#utilityroll) | *no comment* |
| [utilityRolls](#utilityrolls) | *no comment* |
| [uuid](#uuid) | *no comment* |
| [waitOnPlayerRoll](#waitonplayerroll) | The workflow waits for its player to roll (a card button, or the roll dialog auto-roll opened): let the GM roll for them, with the choices the roll dialog offers. |
| [whenRunEnds](#whenrunends) | The current run has ended and its last card write landed (at once when none is running): its card is written |
| [whileExecuting](#whileexecuting) | Count the workflow as executing while `fn` runs: a roll from a card button happens outside performState. |
| [whisperAttackCard](#whisperattackcard) | *no comment* |
| [workflowName](#workflowname) | *no comment* |
| [workflowOptions](#workflowoptions) | *no comment* |
| [workflowStartTime](#workflowstarttime) | *no comment* |
| [workflowType](#workflowtype) | *no comment* |

## Properties and accessors

### static allHooks

```ts
static allHooks: Record<string, string>
```

*No comment in the source.*

Defined in `module/Workflow.ts:2575`

### static allMacroPasses

```ts
static allMacroPasses: Record<string, string>
```

*No comment in the source.*

Defined in `module/Workflow.ts:2580`

### static flowId

```ts
static flowId: string
```

*No comment in the source.*

Defined in `module/Workflow.ts:1221`

### static stateHooks

```ts
static stateHooks: Record<string, string>
```

The pre/post hooks and onUse passes of midi's engine-run steps (steps/steps.ts), as the item sheet lists them; not the inline reaction steps, which fire none

Defined in `module/Workflow.ts:2567`

### static stateTable

```ts
static stateTable: Record<string, WorkflowState>
```

*No comment in the source.*

Defined in `module/Workflow.ts:2557`

### static workflows

```ts
static workflows: Map<string, Workflow>
```

The workflows in memory, by id: a new Map on each read (one that has been collected is rebuilt by getWorkflow)

Defined in `module/Workflow.ts:385`

### aborted

```ts
aborted: boolean
```

*No comment in the source.*

Defined in `module/Workflow.ts:2153`

### activationFails

```ts
activationFails: TokenDocumentSet | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:2195`

### activationMatches

```ts
activationMatches: TokenDocumentSet | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:2194`

### activeDefenceDC

```ts
activeDefenceDC: number | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:2225`

### activeDefenceRolls

```ts
activeDefenceRolls: Record<string, Roll> | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:2255`

### activity

```ts
activity: Activity
```

*No comment in the source.*

Defined in `module/Workflow.ts:909`

### activityHasSave

```ts
activityHasSave: boolean
```

*No comment in the source.*

Defined in `module/Workflow.ts:1844`

### actor

```ts
actor: Actor.Implementation
```

*No comment in the source.*

Defined in `module/Workflow.ts:846`

### addedActivities

```ts
addedActivities: AddedActivity[]
```

The use's added activities, in order: those whose activity the use has

Defined in `module/Workflow.ts:1345`

### advantage

```ts
advantage: boolean | undefined
```

Effective advantage / disadvantage: true, false when suppressed, undefined with no sources Backward compatibility setters. `true` adds one source, `false` clears the side's sources (suppression is kept), `undefined` resets the whole advantage state.

Defined in `module/Workflow.ts:1689`

### allOtherEffectTargets

```ts
allOtherEffectTargets: TokenDocumentSet | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:3366`

### ammunition

```ts
ammunition: Item.Implementation | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:2149`

### ammunitionActivity

```ts
ammunitionActivity: any | undefined
```

An activity carried by the loaded ammunition. Independent of otherActivity — both can run.

Defined in `module/Workflow.ts:2151`

### ammunitionDamageMatches

```ts
ammunitionDamageMatches: TokenDocumentSet | undefined
```

The targets the ammunition's damage applies to: hit targets passing its own use condition.

Defined in `module/Workflow.ts:1510`

### ammunitionLines

```ts
ammunitionLines: OnUseTable
```

The ammunition's lines, a blank name its ammunition activity's macro, else its own

Defined in `module/Workflow.ts:1985`

### ammunitionSpent

```ts
ammunitionSpent: number
```

The pieces of ammunition the use's attacks have spent (on the card)

Defined in `module/Workflow.ts:3378`

### AoO

```ts
AoO: boolean
```

*No comment in the source.*

Defined in `module/Workflow.ts:1102`

### assembledSteps

```ts
assembledSteps: AssembledSteps
```

This use's changes to its flow (steps/assembly.ts): the global changes whose `when` applies and its call's (`workflowOptions.steps`), worked out when it first runs a step and stored on the card for a rebuild.

Defined in `module/Workflow.ts:2970`

### attackingToken

```ts
attackingToken: Token | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:954`

### attackingTokenDocument

```ts
attackingTokenDocument: TokenDocument.Implementation | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:957`

### attackMode

```ts
attackMode: string | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:2257`

### attackReasons

```ts
attackReasons: AttackModifier[]
```

The attack's advantage and disadvantage reasons that carry an image (rollModifiers contributors), shown on its roll

Defined in `module/Workflow.ts:2222`

### attackRoll

```ts
attackRoll: Roll | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:1570`

### attackRollCount

```ts
attackRollCount: number
```

*No comment in the source.*

Defined in `module/Workflow.ts:1590`

### attackRollModifierTracker

```ts
attackRollModifierTracker: RollModifierTracker
```

*No comment in the source.*

Defined in `module/Workflow.ts:1595`

### attackTotal

```ts
attackTotal: number
```

*No comment in the source.*

Defined in `module/Workflow.ts:1583`

### baseReplaced

```ts
baseReplaced: string[]
```

The targets for whom an added activity's damage takes the place of the base damage part (settleBaseReplaced)

Defined in `module/Workflow.ts:1406`

### beforeDamageBonuses

```ts
beforeDamageBonuses: OfferedBonus[]
```

Those taken: parts of the damage roll (damageRollParts), settled after it

Defined in `module/Workflow.ts:6991`

### bonusDamageDetail

```ts
bonusDamageDetail: DamageDescription[]
```

*No comment in the source.*

Defined in `module/Workflow.ts:1900`

### bonusDamageFlavor

```ts
bonusDamageFlavor: string
```

*No comment in the source.*

Defined in `module/Workflow.ts:2039`

### bonusDamageRoll

```ts
bonusDamageRoll: Roll<EmptyObject> | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:1804`

### bonusDamageRolls

```ts
bonusDamageRolls: Roll[] | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:1872`

### bonusDamageTotal

```ts
bonusDamageTotal: number | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:2212`

### castData

```ts
castData: { castLevel?: number; /** The applying save's DC, recorded on the effects the use applies (appliedCastData) */ saveDC?: number; } | undefin…
```

*No comment in the source.*

Defined in `module/Workflow.ts:2271`

### challengeModeScale

```ts
challengeModeScale: Record<string, number> | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:2254`

### chargedCost

```ts
chargedCost: Record<string, number>
```

What the economy ledger charged for this use (chargeUse): handed back if the use is aborted

Defined in `module/Workflow.ts:2155`

### chatCard

```ts
chatCard: ChatMessage<"base" | ModuleSubType | "midi-qol.damage" | "midi-qol.note">
```

*No comment in the source.*

Defined in `module/Workflow.ts:2044`

### chatRolls

```ts
chatRolls: Roll[]
```

*No comment in the source.*

Defined in `module/Workflow.ts:5396`

### choices

```ts
choices: Record<string, ChoiceValue>
```

The use's choices (lib/choices.ts) by id: those the Choices step stored, and dnd5e's own damage type pick (`damageType`, read from the rolls) unless the activity declares a choice of that id

Defined in `module/Workflow.ts:984`

### concentrationId

```ts
concentrationId: string | undefined
```

The id of the concentration effect this use began, from the usage card.

Defined in `module/Workflow.ts:2117`

### conditionData

```ts
conditionData: any | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:2218`

### contributionTotals

```ts
contributionTotals: Record<string, number>
```

The named contributions' rolled totals (a rule's damage `as`), read by the use's later rules as rolls.<name>

Defined in `module/Workflow.ts:6676`

### criticalHits

```ts
criticalHits: TokenDocumentSet
```

The targets the attack is a critical against, as last decided

Defined in `module/Workflow.ts:1684`

### criticalSaves

```ts
criticalSaves: TokenDocumentSet
```

*No comment in the source.*

Defined in `module/Workflow.ts:1947`

### currentAction

```ts
currentAction: StateMethod | undefined
```

The current step's method: compatible with comparing against `workflow.WorkflowState_<name>`

Defined in `module/Workflow.ts:1182`

### currentStep

```ts
currentStep: string | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:1178`

### d20AttackRoll

```ts
d20AttackRoll: number
```

The attack's d20 result (-1 with no attack roll, or none counting as a d20)

Defined in `module/Workflow.ts:1317`

### damageDetail

```ts
damageDetail: DamageDescription[]
```

*No comment in the source.*

Defined in `module/Workflow.ts:1897`

### damageFlavor

```ts
damageFlavor: string
```

*No comment in the source.*

Defined in `module/Workflow.ts:2053`

### damageItem

```ts
damageItem: DamageListEntry | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:2253`

### damageList

```ts
damageList: DamageListEntry[]
```

Each target's damage record from the damage application

Defined in `module/Workflow.ts:1111`

### damageOnly

```ts
damageOnly: boolean
```

A damage roll on its own (rerollDamage, DamageOnlyWorkflow): targets, hits and saves given; no effects or use-level passes

Defined in `module/Workflow.ts:1283`

### damageRoll

```ts
damageRoll: Roll | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:1800`

### damageRollCount

```ts
damageRollCount: number
```

*No comment in the source.*

Defined in `module/Workflow.ts:1903`

### damageRolls

```ts
damageRolls: Roll[]
```

*No comment in the source.*

Defined in `module/Workflow.ts:1869`

### damageRules

```ts
damageRules: DamageRules | undefined
```

dnd5e 6.1's attacker ignore/downgrade rules from the use's damage rolls, applied to every target's damage

Defined in `module/Workflow.ts:1287`

### damageTotal

```ts
damageTotal: number
```

*No comment in the source.*

Defined in `module/Workflow.ts:1885`

### defaultDamageType

```ts
defaultDamageType: string
```

*No comment in the source.*

Defined in `module/Workflow.ts:1906`

### deferredConcentration

```ts
deferredConcentration: { scaling?: number, end?: string } | undefined
```

Set when MidiActivityMixin suppressed dnd5e's concentration so it can be started after the workflow's checks pass. Carries what Activity#use would have used. Cleared once begun.

Defined in `module/Workflow.ts:1926`

### deferredEconomy

```ts
deferredEconomy: { options: import("./activities/useChecks.js").EconomyCheckOptions, usage: import("../globals.js").ActivityUseConfiguration } | undefined
```

The bonus action and reaction checks, deferred until after dnd5e's usage dialog (useChecks.economyChecks)

Defined in `module/Workflow.ts:2263`

### diceRoll

```ts
diceRoll: number
```

The value the attack's d20 counts as (a minimum or maximum applied)

Defined in `module/Workflow.ts:1577`

### disadvantage

```ts
disadvantage: boolean | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:1690`

### effectActivationCondition

```ts
effectActivationCondition: string
```

*No comment in the source.*

Defined in `module/Workflow.ts:2088`

### effectsAlreadyExpired

```ts
effectsAlreadyExpired: string[]
```

*No comment in the source.*

Defined in `module/Workflow.ts:1909`

### effectTargets

```ts
effectTargets: TokenDocumentSet | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:2189`

### effectTargetsOnSave

```ts
effectTargetsOnSave: TokenDocumentSet | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:2203`

### executingStates

```ts
executingStates: number
```

Running performState calls: above 0 while the workflow executes, 0 when it is paused, finished or failed.

Defined in `module/Workflow.ts:2175`

### expectedTemplateCount

```ts
expectedTemplateCount: number
```

*No comment in the source.*

Defined in `module/Workflow.ts:1068`

### failedSaves

```ts
failedSaves: TokenDocumentSet
```

*No comment in the source.*

Defined in `module/Workflow.ts:1941`

### failure

```ts
failure: { reason: string } | undefined
```

Why the use failed (Workflow#fail): it stopped as an abort does, its card kept and marked with this

Defined in `module/Workflow.ts:2157`

### flavor

```ts
flavor: string | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:2256`

### flowId

```ts
flowId: string
```

The flow this workflow follows (steps/flows.ts)

Defined in `module/Workflow.ts:1217`

### forceApplyEffects

```ts
forceApplyEffects: boolean
```

*No comment in the source.*

Defined in `module/Workflow.ts:2159`

### fumbleAttacks

```ts
fumbleAttacks: TokenDocumentSet
```

The targets the attack is a fumble against, as last decided

Defined in `module/Workflow.ts:1686`

### fumbleSaves

```ts
fumbleSaves: TokenDocumentSet
```

*No comment in the source.*

Defined in `module/Workflow.ts:1945`

### gmEdits

```ts
gmEdits: GmEdits
```

The GM's changes to the outcome (lib/holds.ts)

Defined in `module/Workflow.ts:1003`

### grantedAttackBonusInRollUuid

```ts
grantedAttackBonusInRollUuid: string | null | undefined
```

The target whose granted attack bonus is already in the attack roll, so checkHits doesn't add it again.

Defined in `module/Workflow.ts:2220`

### hasSave

```ts
hasSave: boolean
```

*No comment in the source.*

Defined in `module/Workflow.ts:2092`

### healingAdjustedBonusDamageTotal

```ts
healingAdjustedBonusDamageTotal: number | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:3363`

### healingAdjustedDamageTotal

```ts
healingAdjustedDamageTotal: number | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:3362`

### healingAdjustedOtherDamageTotal

```ts
healingAdjustedOtherDamageTotal: number | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:3364`

### hitDisplayData

```ts
hitDisplayData: Record<string, { ac?: number; acClass: string; acDisplay?: string; acTooltip?: string; actorUuid?: string | null; attackBonus?: number; att…
```

*No comment in the source.*

Defined in `module/Workflow.ts:1740`

### hitTargets

```ts
hitTargets: TokenDocumentSet
```

*No comment in the source.*

Defined in `module/Workflow.ts:1323`

### hitTargetsEC

```ts
hitTargetsEC: TokenDocumentSet
```

*No comment in the source.*

Defined in `module/Workflow.ts:1326`

### hold

```ts
hold: UseHold | undefined
```

Where the use is held for the GM (lib/holds.ts), stored on its card; undefined when it isn't

Defined in `module/Workflow.ts:997`

### holdsReleased

```ts
holdsReleased: readonly string[]
```

The hold points released (the hold step, run again, goes on)

Defined in `module/Workflow.ts:1000`

### id

```ts
id: string | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:1156`

### ids

```ts
ids: string[]
```

Its key and every id it has had: what a handler narrowed to the use may have been given

Defined in `module/Workflow.ts:1160`

### inCombat

```ts
inCombat: boolean
```

When the use started, the actor was a combatant (of any combat)

Defined in `module/Workflow.ts:1097`

### inStepRoll

```ts
inStepRoll: boolean
```

A step is awaiting a roll it started: the roll's resume is the step's answer

Defined in `module/Workflow.ts:2662`

### isCritical

```ts
isCritical: boolean
```

The attack's critical: against the target being checked while its hit is worked out, then against any target it hit (the damage's, while damage is one roll for every target), else the roll's own. Setting it decides for every target.

Defined in `module/Workflow.ts:1250`

### isFumble

```ts
isFumble: boolean
```

The attack's fumble: against the target being checked, then against any target, else the roll's own

Defined in `module/Workflow.ts:1261`

### isHit

```ts
isHit: boolean
```

Whether the attack hit: a target hit, or with hits not checked the attack roll's own result

Defined in `module/Workflow.ts:1271`

### isHitEC

```ts
isHitEC: boolean
```

Whether the attack was a glancing blow on a target (Challenge Mode Armor: at least its EC, not above its AC)

Defined in `module/Workflow.ts:1275`

### isTurn

```ts
isTurn: boolean
```

When the use started, it was the actor's turn in a started combat

Defined in `module/Workflow.ts:1100`

### item

```ts
item: Item.Implementation
```

*No comment in the source.*

Defined in `module/Workflow.ts:935`

### itemCardId

```ts
itemCardId: string | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:2048`

### itemCardUuid

```ts
itemCardUuid: string | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:792`

### itemId

```ts
itemId: string
```

*No comment in the source.*

Defined in `module/Workflow.ts:2059`

### itemUsesBonusAction

```ts
itemUsesBonusAction: boolean | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:2259`

### itemUsesReaction

```ts
itemUsesReaction: boolean | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:2258`

### itemUuid

```ts
itemUuid: string | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:2069`

### key

```ts
key: string
```

The use's own key, from its start to its end: what to narrow a handler to (`about: { use: workflow.key }`) before its card, and so its id, exists

Defined in `module/Workflow.ts:1158`

### longRangeAttack

```ts
longRangeAttack: boolean | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:2162`

### macroPass

```ts
macroPass: string | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:2223`

### maxTransitionCount

```ts
maxTransitionCount: number
```

*No comment in the source.*

Defined in `module/Workflow.ts:2176`

### midiTargetDetail

```ts
midiTargetDetail: Record<string, { uncannyDodge?: unknown, uncannyDodgeIcon?: unknown }> | undefined
```

What the damage calculation applied that the card shows, by token uuid (set once it has run)

Defined in `module/Workflow.ts:2227`

### needItemCard

```ts
needItemCard: boolean
```

*No comment in the source.*

Defined in `module/Workflow.ts:906`

### needsHitTargetsDisplayed

```ts
needsHitTargetsDisplayed: boolean
```

*No comment in the source.*

Defined in `module/Workflow.ts:2217`

### needTemplate

```ts
needTemplate: boolean
```

*No comment in the source.*

Defined in `module/Workflow.ts:2065`

### noAdvantage

```ts
noAdvantage: boolean
```

*No comment in the source.*

Defined in `module/Workflow.ts:1705`

### noDisadvantage

```ts
noDisadvantage: boolean
```

*No comment in the source.*

Defined in `module/Workflow.ts:1715`

### otherActivationFails

```ts
otherActivationFails: TokenDocumentSet | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:2198`

### otherActivationMatches

```ts
otherActivationMatches: TokenDocumentSet | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:2196`

### otherActivity

```ts
otherActivity: Activity | null | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:1812`

### otherActivityOrAmmunition

```ts
otherActivityOrAmmunition: any
```

The other activity if there is one, otherwise the ammunition's. Used where the question is "does the extra activity have a save/check", which decides how otherEffectTargets is derived — ammunition effects share that collection, so its save must count when the item has no other activity of its own.

Defined in `module/Workflow.ts:1822`

### otherConsumed

```ts
otherConsumed: object | false | undefined
```

What the other activity's use consumed, false when declined or skipped, undefined until settled (on the card)

Defined in `module/Workflow.ts:3382`

### otherDamageConfig

```ts
otherDamageConfig: RollProcessConfig | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:2192`

### otherDamageDetail

```ts
otherDamageDetail: DamageDescription[]
```

*No comment in the source.*

Defined in `module/Workflow.ts:1898`

### otherDamageDialog

```ts
otherDamageDialog: RollDialogConfig | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:2193`

### otherDamageFlavor

```ts
otherDamageFlavor: string
```

*No comment in the source.*

Defined in `module/Workflow.ts:2073`

### otherDamageMatches

```ts
otherDamageMatches: TokenDocumentSet | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:1500`

### otherDamageRoll

```ts
otherDamageRoll: Roll | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:1808`

### otherDamageRolls

```ts
otherDamageRolls: Roll[] | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:1875`

### otherDamageSettled

```ts
otherDamageSettled: boolean
```

The use's damage roll has rolled (or deferred) its added activities' damage: one added later rolls its own

Defined in `module/Workflow.ts:1454`

### otherDamageTotal

```ts
otherDamageTotal: number | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:2207`

### otherEffectActivationCondition

```ts
otherEffectActivationCondition: string | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:2101`

### otherEffectTargets

```ts
otherEffectTargets: TokenDocumentSet | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:2200`

### otherEffectTargetsOnSave

```ts
otherEffectTargetsOnSave: TokenDocumentSet | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:2205`

### otherSaveActivity

```ts
otherSaveActivity: Activity | undefined
```

The save behind the other damage: the item's own other activity's, else the ammunition's.

Defined in `module/Workflow.ts:1852`

### otherScaling

```ts
otherScaling: number | undefined
```

The scaling the other activity was used at, when it was chosen

Defined in `module/Workflow.ts:3389`

### otherUseCondition

```ts
otherUseCondition: string | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:2097`

### outcome

```ts
outcome: WorkflowOutcome
```

How the use ended up, for the stages after it: "ok" unless one of the genuine early exits or every target missed

Defined in `module/Workflow.ts:2161`

### ownsCard

```ts
ownsCard: boolean
```

A workflow keeps its state on its own card, the one it is registered under; never on another workflow's card

Defined in `module/Workflow.ts:802`

### pendingSaves

```ts
pendingSaves: PendingSaves
```

The saves this use waits for, by token uuid (the rollRequests adapters' and the chat card's answers)

Defined in `module/Workflow.ts:1964`

### postAttackRollState

```ts
postAttackRollState: WorkflowState
```

*No comment in the source.*

Defined in `module/Workflow.ts:3150`

### postSummonHookId

```ts
postSummonHookId: number | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:2166`

### preSelectedTargets

```ts
preSelectedTargets: TokenDocumentSet
```

*No comment in the source.*

Defined in `module/Workflow.ts:2164`

### provokesReactions

```ts
provokesReactions: boolean
```

The use provokes reactions (an item or the use can turn them off)

Defined in `module/Workflow.ts:6074`

### rangeDetails

```ts
rangeDetails: RangeCheckResult | undefined
```

The range check's answer (its attacking token a TokenDocument, as the range contract carries)

Defined in `module/Workflow.ts:2265`

### rangeTargeting

```ts
rangeTargeting: boolean
```

Targets from an emanation with no template

Defined in `module/Workflow.ts:2180`

### rawBonusDamageDetail

```ts
rawBonusDamageDetail: DamageDescription[]
```

*No comment in the source.*

Defined in `module/Workflow.ts:1894`

### rawDamageDetail

```ts
rawDamageDetail: DamageDescription[]
```

*No comment in the source.*

Defined in `module/Workflow.ts:1892`

### rawOtherDamageDetail

```ts
rawOtherDamageDetail: DamageDescription[]
```

*No comment in the source.*

Defined in `module/Workflow.ts:1893`

### readOnly

```ts
readOnly: boolean
```

A copy of another user's workflow (getWorkflow): it does not run or write the card

Defined in `module/Workflow.ts:799`

### redirections

```ts
redirections: readonly UseRedirection[]
```

The use's redirections, in order: a target replaced by another (`to`), or dropped / missed (`to` absent)

Defined in `module/Workflow.ts:1007`

### rollConfigs

```ts
rollConfigs: { attack?: { config: object, dialog: object, message: object }, damage?: { config: object, dialog: object, message: object } }
```

dnd5e's config of this use's latest attack and damage rolls (midi's roll wraps record them), for rollBonuses

Defined in `module/Workflow.ts:7131`

### rollOptions

```ts
rollOptions: WorkflowRollOptions
```

*No comment in the source.*

Defined in `module/Workflow.ts:2270`

### rolls

```ts
rolls: Roll[]
```

The card's rolls

Defined in `module/Workflow.ts:1865`

### saveActivity

```ts
saveActivity: Activity | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:1847`

### saveActivityDetails

```ts
saveActivityDetails: ActivitySave | ActivityCheck | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:1855`

### saveCoverBonuses

```ts
saveCoverBonuses: Record<string, number> | undefined
```

Each save target's calculated cover by token uuid, from before the saves were asked for (prepareSaveCover); unset between saves

Defined in `module/Workflow.ts:6300`

### saveDC

```ts
saveDC: number | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:2251`

### saveDetails

```ts
saveDetails: SaveDetails | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:2252`

### saveDisplayData

```ts
saveDisplayData: { gmName: string; img: string; targetClass: string; target: TokenOrDocument; saveSymbol: string; saveTotalClass: string; saveToolTipClass?:…
```

*No comment in the source.*

Defined in `module/Workflow.ts:1765`

### saveDisplayFlavor

```ts
saveDisplayFlavor: string | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:1151`

### saveItem

```ts
saveItem: Item<"base" | ModuleSubType>
```

*No comment in the source.*

Defined in `module/Workflow.ts:1859`

### saveResults

```ts
saveResults: Roll[] | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:2172`

### saves

```ts
saves: TokenDocumentSet
```

*No comment in the source.*

Defined in `module/Workflow.ts:1933`

### saveTargetsDisplayed

```ts
saveTargetsDisplayed: boolean | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:3365`

### selfTargeted

```ts
selfTargeted: boolean | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:2177`

### semiSuperSavers

```ts
semiSuperSavers: TokenDocumentSet
```

*No comment in the source.*

Defined in `module/Workflow.ts:1938`

### sequenceId

```ts
sequenceId: string
```

*No comment in the source.*

Defined in `module/Workflow.ts:2267`

### shouldRollDamage

```ts
shouldRollDamage: boolean
```

*No comment in the source.*

Defined in `module/Workflow.ts:2105`

### showsTargetsToUser

```ts
showsTargetsToUser: boolean
```

A person drives this use, so its template's targets are shown as the player's. Not a use given its targets, one started by completeActivityUse or attack per target (a sequence), a trap or over-time.

Defined in `module/Workflow.ts:2758`

### speaker

```ts
speaker: ChatMessage.SpeakerData
```

*No comment in the source.*

Defined in `module/Workflow.ts:945`

### spellLevel

```ts
spellLevel: number
```

*No comment in the source.*

Defined in `module/Workflow.ts:2122`

### spentAmmunitionData

```ts
spentAmmunitionData: Item.CreateData | undefined
```

The ammunition as it was when its last piece was spent and deleted (on the card); older cards' flag is still read

Defined in `module/Workflow.ts:3369`

### stateTransitionCount

```ts
stateTransitionCount: number | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:2173`

### summonedCreatures

```ts
summonedCreatures: TokenDocument.Implementation[] | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:2167`

### superSavers

```ts
superSavers: TokenDocumentSet
```

*No comment in the source.*

Defined in `module/Workflow.ts:1936`

### suspended

```ts
suspended: boolean
```

*No comment in the source.*

Defined in `module/Workflow.ts:1174`

### systemCard

```ts
systemCard: boolean | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:2152`

### tag

```ts
tag: string | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:2224`

### tagSnapshots

```ts
tagSnapshots: readonly TagSnapshot[]
```

Snapshot tags fixed at the use's resolution (lib/tags.ts)

Defined in `module/Workflow.ts:1061`

### targetACModifiers

```ts
targetACModifiers: Map<string, number>
```

*No comment in the source.*

Defined in `module/Workflow.ts:2268`

### targetDamage

```ts
targetDamage: Record<string, DamageListEntry[]> | undefined
```

Each target's damage entries, one per list

Defined in `module/Workflow.ts:1120`

### targetDescriptors

```ts
targetDescriptors: Array<CombinedTargetDescriptor> | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:1725`

### targetedDamageBonuses

```ts
targetedDamageBonuses: { targets: string[], amount: number, type: string, label: string }[]
```

rollBonuses' damage bonuses for particular targets, added to those targets' damage by midi's damageModifiers contributor

Defined in `module/Workflow.ts:6946`

### targets

```ts
targets: TokenDocumentSet
```

*No comment in the source.*

Defined in `module/Workflow.ts:968`

### targetSaveDetails

```ts
targetSaveDetails: Record<string, SaveDetails> | undefined
```

Per-target SaveDetails for attribution tracking

Defined in `module/Workflow.ts:2229`

### targetsCanSee

```ts
targetsCanSee: Set<Token.Implementation>
```

The targets that see / sense the actor; `tokenCanSee` / `tokenCanSense`: the targets the actor sees / senses

Defined in `module/Workflow.ts:973`

### targetsCanSense

```ts
targetsCanSense: Set<Token.Implementation>
```

*No comment in the source.*

Defined in `module/Workflow.ts:974`

### teleportResults

```ts
teleportResults: { token: Token.Implementation, plan: unknown, moved: boolean }[] | undefined
```

A teleport activity's moves: dnd5e's TeleportMovementResult list (token, plan, moved).

Defined in `module/Workflow.ts:2170`

### template

```ts
template: MeasuredTemplateDocument.Implementation | RegionDocument.Implementation | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:1080`

### templateId

```ts
templateId: string | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:1091`

### templateTargetsComputed

```ts
templateTargetsComputed: boolean
```

The use's targets were worked out from its templates (auto-target), not left to the player's selection

Defined in `module/Workflow.ts:2764`

### templateUuid

```ts
templateUuid: string
```

*No comment in the source.*

Defined in `module/Workflow.ts:1071`

### templateUuids

```ts
templateUuids: string[]
```

The use's templates (regions): replace the array to change it, a change in place isn't stored

Defined in `module/Workflow.ts:979`

### tempTargetConfirmation

```ts
tempTargetConfirmation: boolean
```

Targets from a template that auto-targets

Defined in `module/Workflow.ts:2184`

### token

```ts
token: Token.Implementation | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:856`

### tokenCanSee

```ts
tokenCanSee: Set<Token.Implementation>
```

*No comment in the source.*

Defined in `module/Workflow.ts:975`

### tokenCanSense

```ts
tokenCanSense: Set<Token.Implementation>
```

*No comment in the source.*

Defined in `module/Workflow.ts:976`

### tokenDocument

```ts
tokenDocument: TokenDocument.Implementation | undefined
```

The using token's TokenDocument: what the workflow's token sets hold (workflow.token stays the placeable)

Defined in `module/Workflow.ts:964`

### tokenSaves

```ts
tokenSaves: Record<string, Roll> | undefined
```

Save rolls by target uuid, from targetSaveDetails

Defined in `module/Workflow.ts:2234`

### tokenUuid

```ts
tokenUuid: string | null | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:960`

### trace

```ts
trace: readonly TraceStep[]
```

The steps this use ran, in order (lib/useTrace.ts builds the whole trace from it and the outcome)

Defined in `module/Workflow.ts:2990`

### tracker

```ts
tracker: RollModifierTracker
```

Alias for attackRollModifierTracker

Defined in `module/Workflow.ts:1600`

### transformedActors

```ts
transformedActors: Actor.Implementation[] | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:2171`

### transformedActorUuids

```ts
transformedActorUuids: string[] | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:2168`

### undoData

```ts
undoData: UndoData | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:2037`

### undone

```ts
undone: boolean
```

Undone while running or waiting: the undo deals with its card (deletes or marks it)

Defined in `module/Workflow.ts:3261`

### useActiveDefence

```ts
useActiveDefence: boolean
```

The targets roll a defence instead of the attack being checked against AC (ActiveDefenceWorkflow)

Defined in `module/Workflow.ts:845`

### useCondition

```ts
useCondition: string
```

*No comment in the source.*

Defined in `module/Workflow.ts:2084`

### useLines

```ts
useLines: OnUseTable
```

The use's on-use macro lines (lib/onUseTable.ts): the item's, a blank name its own macro, then its actor's unless the use's quiet profile leaves them out (which passes call them is runsMacros). As they were when first asked for

Defined in `module/Workflow.ts:1979`

### useOptions

```ts
useOptions: import("./services/useOptions/registry.js").UseOptionsState | undefined
```

The use options offered and paid (services/useOptions)

Defined in `module/Workflow.ts:2261`

### useOther

```ts
useOther: boolean
```

A damage-only workflow's damage is its other damage (shown and stored as other damage), not its main damage

Defined in `module/Workflow.ts:1280`

### utilityRoll

```ts
utilityRoll: Roll<EmptyObject> | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:1786`

### utilityRolls

```ts
utilityRolls: Roll[]
```

*No comment in the source.*

Defined in `module/Workflow.ts:1879`

### uuid

```ts
uuid: string
```

*No comment in the source.*

Defined in `module/Workflow.ts:1167`

### whisperAttackCard

```ts
whisperAttackCard: boolean | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:2187`

### workflowName

```ts
workflowName: string | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:2158`

### workflowOptions

```ts
workflowOptions: WorkflowOptions
```

*No comment in the source.*

Defined in `module/Workflow.ts:858`

### workflowStartTime

```ts
workflowStartTime: number | undefined
```

*No comment in the source.*

Defined in `module/Workflow.ts:2178`

### workflowType

```ts
workflowType: string
```

*No comment in the source.*

Defined in `module/Workflow.ts:2131`

## Methods

### static addWorkflow

```ts
addWorkflow(workflow: Workflow): void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `workflow` | `Workflow` |  |

**Returns** `void`

Defined in `module/Workflow.ts:428`

### static askAuthorToRoll

```ts
askAuthorToRoll(card: ChatMessage.Implementation | undefined | null, kind: "attack" | "damage" | "utility", mode: string): Promise<boolean>
```

A roll button pressed on another user's card (a GM on a player's): if that user's use of the card waits for the roll, their client makes it, as the GM's choice on the player's wait does. A roll made here would be a second use or a loose roll, and the author's use would wait for ever. For GMs and owners of the card's actor; false when the author is away or their use isn't waiting for that roll (the caller goes on as before).

**Parameters**

| Name | Type | Description |
|---|---|---|
| `card` | `ChatMessage.Implementation \| undefined \| null` | the usage card whose button was pressed |
| `kind` | `"attack" \| "damage" \| "utility"` | the roll the button makes |
| `mode` | `string` | the roll dialog button to press: normal, advantage, disadvantage or critical |

**Returns** `Promise<boolean>`

Defined in `module/Workflow.ts:3307`

### static awaitingRoll

```ts
awaitingRoll(activity: { uuid?: string | null }, kind: "attack" | "damage" | "utility"): Workflow | undefined
```

This user's use of `activity` stopped for that roll, the most recent if several: a roll started without a use (a sheet button, a macro, another module) is its roll, as the card's button would make it (attack, damage and utility alike). Matched before the roll, so midi's advantage, bonuses, ammunition and pre-roll macros apply. Not while a roll dialog is open for the actor: that roll is already under way.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `activity` | `{ uuid?: string \| null }` | the activity being rolled, matched by uuid |
| `kind` | `"attack" \| "damage" \| "utility"` | which roll the use must be waiting for |

**Returns** `Workflow | undefined`

Defined in `module/Workflow.ts:470`

### static cardResumePoint

```ts
cardResumePoint(card: ChatMessage.Implementation | undefined): string | undefined
```

The state a workflow rebuilt from `card` waits in, worked out from the card: what has been placed, rolled and confirmed. Undefined for a card with no workflow.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `card` | `ChatMessage.Implementation \| undefined` | the usage card |

**Returns** `string | undefined`

Defined in `module/Workflow.ts:1228`

### static cardView

```ts
cardView(id: string): Workflow | undefined
```

A card's workflow to read: the one in memory, else a read-only copy (whoever the author, ended or not)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` | the card's uuid |

**Returns** `Workflow | undefined`

Defined in `module/Workflow.ts:583`

### static clearWorkflows

```ts
clearWorkflows(): void
```

*No comment in the source.*

**Returns** `void`

Defined in `module/Workflow.ts:402`

### static d20Of

```ts
d20Of(roll: Roll): number | undefined
```

The attack's d20 result, or a die replacing the d20 that dnd5e accepts as one (e.g. Custom D&D 5e's 2d10)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `roll` | `Roll` | the attack roll; its first die is read |

**Returns** `number | undefined`

Defined in `module/Workflow.ts:6602`

### static deleteAbortedCard

```ts
deleteAbortedCard(card: ChatMessage.Implementation | undefined): Promise<void>
```

Delete an aborted workflow's card. Usage cards of other workflows linked to it (a nested use that is the real result, e.g. CPR's grapple handing off to CAT) are moved to the card's own origin first, so they survive the linked-card cascade.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `card` | `ChatMessage.Implementation \| undefined` | the aborted workflow's usage card; none does nothing |

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:518`

### static deleteWorkflow

```ts
deleteWorkflow(id: string | null): void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string \| null` |  |

**Returns** `void`

Defined in `module/Workflow.ts:690`

### static diceRollOf

```ts
diceRollOf(roll: Roll): number
```

The attack's die as it counts (a min/max such as rolls.attack.min 20 counts)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `roll` | `Roll` | the attack roll; its first term is read |

**Returns** `number`

Defined in `module/Workflow.ts:6592`

### static dropReadOnlyCopy

```ts
dropReadOnlyCopy(id: string | null): void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string \| null` |  |

**Returns** `void`

Defined in `module/Workflow.ts:549`

### static endRollWaits

```ts
endRollWaits(matches?: (workflow: Workflow) => boolean): void
```

Ends the roll waits of uses left unrolled: a deleted card, another use by the actor (not a turn change).

**Parameters**

| Name | Type | Description |
|---|---|---|
| `matches?` | `(workflow: Workflow) => boolean` | which waiting workflows' waits end; all of them when omitted. Default `() => true` |

**Returns** `void`

Defined in `module/Workflow.ts:3252`

### static executingCardFor

```ts
executingCardFor(actor: Actor.Implementation): ChatMessage.Implementation | undefined
```

The usage card of the actor's workflow that is executing now, if any: an item use started from inside it (a macro spending a resource item, a triggered activity) belongs to that card. The most recently added one wins.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` | the actor whose executing workflow is looked for, matched by uuid |

**Returns** `ChatMessage.Implementation | undefined`

Defined in `module/Workflow.ts:502`

### static findWorkflow

```ts
findWorkflow(id?: string | null): Workflow | undefined
```

midi's own lookup: the workflow in memory, or rebuilt from its card for the card's author; never a read-only copy

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id?` | `string \| null` | the workflow's id: its card's uuid |

**Returns** `Workflow | undefined`

Defined in `module/Workflow.ts:658`

### static forDamageButton

```ts
forDamageButton(message: ChatMessage.Implementation | undefined): Workflow | undefined | false
```

The workflow a card's damage button rolls for: the one in memory, else for a completed use a read-only copy (its re-roll reads it). False while that workflow is running, after saying so.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `message` | `ChatMessage.Implementation \| undefined` | the usage card the button is on |

**Returns** `Workflow | undefined | false`

Defined in `module/Workflow.ts:601`

### static fromChatCardUuid

```ts
fromChatCardUuid(chatCardUuid: string, options?: { readOnly?: boolean, anyAuthor?: boolean }): Workflow | undefined
```

The workflow of a card, rebuilt from it after a reload. Only for the card's author, whose client ran the workflow (elsewhere it would be a second copy of one still running), unless `readOnly` (a copy that does not run or write) or `anyAuthor` (a live second copy: getWorkflow warns). Never one removed this session. Only workflow classes built like Workflow itself.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `chatCardUuid` | `string` | the usage card's uuid |
| `options?` | `{ readOnly?: boolean, anyAuthor?: boolean }` | `readOnly`: a copy for any user that does not run or write; `anyAuthor`: a live copy for a user who is not the author. Default `{}` |

**Returns** `Workflow | undefined`

Defined in `module/Workflow.ts:710`

### static getWorkflow

```ts
getWorkflow(id?: string | null, readOnly?: boolean): Workflow | undefined
```

The workflow of a card: the one in memory, for any user. Otherwise for the card's author the live workflow rebuilt from the card; for another user a read-only copy rebuilt from the card: it does not run or write, and is never updated: when the card changes it is discarded, and the next call builds a new one. With `readOnly` false another user gets a live rebuild, which runs and writes the card alongside the author's (warned). A use before its card exists: Workflow.workflowFor(activity).

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id?` | `string \| null` | the workflow's id: its card's uuid |
| `readOnly?` | `boolean` | false gives another user's card a live rebuild instead of a read-only copy. Default `true` |

**Returns** `Workflow | undefined`

Defined in `module/Workflow.ts:562`

### static heldWeakly

```ts
heldWeakly(id: string): boolean
```

Whether a workflow is filed weakly (finished, or Use Weak References), for tests

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` | the workflow's id |

**Returns** `boolean`

Defined in `module/Workflow.ts:398`

### static nameForState

```ts
nameForState(state: WorkflowState | string): string
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `state` | `WorkflowState \| string` |  |

**Returns** `string`

Defined in `module/Workflow.ts:2612`

### static removeItemCardButtons

```ts
removeItemCardButtons(itemCardUuid: string | null | undefined, options?: { removeAllButtons?: boolean | undefined; removeConfirmButtons?: boolean | undefined; removeAllDnd5eButtons?: boolean | undefined; removeDnd5eSaveButtons?: boolean | undefined; finished?: boolean | undefined; }): Promise<void>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `itemCardUuid` | `string \| null \| undefined` |  |
| `options?` | `{ removeAllButtons?: boolean \| undefined; removeConfirmButtons?: boolean \| undefined; removeAllDnd5eButtons?: boolean \| undefined; removeDn…` | Default `{}` |

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:2491`

### static removeWorkflow

```ts
removeWorkflow(id: string | undefined): Promise<void>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string \| undefined` |  |

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:2515`

### static rerollDamage

```ts
rerollDamage(first: Workflow, activity: Activity, config: Record<string, any>, dialog: Record<string, any>, message: Record<string, any>): Promise<void | Roll<EmptyObject>[]>
```

Damage rolled again for a completed use, as dnd5e rolls another damage message: a damage-only workflow on its own card, with the use's targets, hits and saves, and its own undo; the use and its card are left as they are.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `first` | `Workflow` | the completed use's workflow |
| `activity` | `Activity` | the activity whose damage is rolled |
| `config` | `Record<string, any>` | dnd5e's damage roll config; its `event` becomes the new workflow's |
| `dialog` | `Record<string, any>` | dnd5e's roll dialog config, passed to rollDamage |
| `message` | `Record<string, any>` | dnd5e's roll message config, passed to rollDamage |

**Returns** `Promise<void | Roll<EmptyObject>[]>`

Defined in `module/Workflow.ts:621`

### static rollWaitingUse

```ts
rollWaitingUse(options: { cardUuid: string, kind: "attack" | "damage" | "utility", mode: string }): boolean
```

On the author's client: this client's use of the card, if it waits for that roll, makes it

**Parameters**

| Name | Type | Description |
|---|---|---|
| `options` | `{ cardUuid: string, kind: "attack" \| "damage" \| "utility", mode: string }` | `cardUuid`: the usage card; `kind`: the roll to make; `mode`: the roll dialog button to press |

**Returns** `boolean`

Defined in `module/Workflow.ts:3321`

### static runningFor

```ts
runningFor(item: Item.Implementation): Workflow | undefined
```

The item's workflow that is executing now (a macro inside its use), the most recently filed if several

**Parameters**

| Name | Type | Description |
|---|---|---|
| `item` | `Item.Implementation` | the item whose use is looked for, matched by uuid |

**Returns** `Workflow | undefined`

Defined in `module/Workflow.ts:488`

### static setUse

```ts
setUse(activity: Activity, workflow: Workflow): void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `activity` | `Activity` |  |
| `workflow` | `Workflow` |  |

**Returns** `void`

Defined in `module/Workflow.ts:446`

### static stepIdOf

```ts
stepIdOf(state: WorkflowState | string | undefined): string | undefined
```

A step's id from a step id or a workflow state method (`this.WorkflowState_<name>`, as callers pass it)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `state` | `WorkflowState \| string \| undefined` | a step id, a state method or a state method's name |

**Returns** `string | undefined`

Defined in `module/Workflow.ts:1202`

### static stopUndone

```ts
stopUndone(id: string): Promise<boolean>
```

On the client running it: the use was undone while still running or waiting (a roll not made, a save not rolled). It stops: nothing more is rolled or applied for it, nobody is asked or waited for on its behalf, and the prompts it opened close. Without this an undone use carried on (a pending save timed out and its damage was applied). False when the use isn't in memory here or has already finished.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` | the undone workflow's id: its card's uuid |

**Returns** `Promise<boolean>`

Defined in `module/Workflow.ts:3270`

### static templateWorkflowFlags

```ts
templateWorkflowFlags(activity: Activity): { workflowId?: string, itemCardUuid?: string }
```

The use a template of `activity` is placed for: its workflow's id (its card's uuid) and card

**Parameters**

| Name | Type | Description |
|---|---|---|
| `activity` | `Activity` | the use's own copy of the activity |

**Returns** `{ workflowId?: string, itemCardUuid?: string }`

Defined in `module/Workflow.ts:457`

### static wasRemoved

```ts
wasRemoved(id: string | null | undefined): boolean
```

Removed this session (removeWorkflow): its card may stay, but the use is not rebuilt or waited on

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string \| null \| undefined` | the workflow's id |

**Returns** `boolean`

Defined in `module/Workflow.ts:411`

### static workflowFor

```ts
workflowFor(activity: Activity | undefined | null): Workflow | undefined
```

The workflow of the use `activity` belongs to: the activity a use's hooks and macros are given (midi's or dnd5e's copy for that use). For a use before its card exists, on the client running it; after that, getWorkflow(cardUuid).

**Parameters**

| Name | Type | Description |
|---|---|---|
| `activity` | `Activity \| undefined \| null` | the use's own copy of the activity; none finds nothing |

**Returns** `Workflow | undefined`

Defined in `module/Workflow.ts:452`

### activityFor

```ts
activityFor(activity: T): T
```

The activity a card button runs for this use. A button runs the activity dnd5e finds from the card, the original: when it is the workflow's own activity (same uuid), the workflow's copy is kept and run (a macro's modified copy stays the use's); another activity becomes the workflow's.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `activity` | `T` | the activity dnd5e found from the card |

**Returns** `T`

Defined in `module/Workflow.ts:927`

### addActivity

```ts
addActivity(activity: Activity, options?: AddedOptions): Promise<AddedActivity | undefined>
```

Adds an activity to this use (lib/addedActivities.ts): its damage is rolled with the use's other damage, and its use condition, save and effects apply to the use's targets. Nothing is spent here: its cost is the caller's.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `activity` | `Activity` | the activity, of any of the actor's items |
| `options?` | `AddedOptions` | its label, the level or scaling it is added at, "never" for no critical, `cast` for a spell cast by it. Default `{}` |

**Returns** `Promise<AddedActivity | undefined>`: the added activity (the one already there when added before)

Defined in `module/Workflow.ts:1463`

### addDamageBonusParts

```ts
addDamageBonusParts(rolls: { parts?: string[], data?: object, options?: Record<string, unknown> }[]): void
```

The chosen before-roll damage bonuses as dnd5e damage roll configs: into the first roll, or their own (a type, no critical)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `rolls` | `{ parts?: string[], data?: object, options?: Record<string, unknown> }[]` | dnd5e's damage roll configs, changed in place |

**Returns** `void`

Defined in `module/Workflow.ts:7065`

### addDamageRules

```ts
addDamageRules(applicationOptions: Parameters<typeof mergeDamageRules>[0]): void
```

Add a damage roll's rules (`rollConfig.applicationOptions`) to the use's

**Parameters**

| Name | Type | Description |
|---|---|---|
| `applicationOptions` | `Parameters<typeof mergeDamageRules>[0]` | the roll's `ignore` and `downgrade` rules |

**Returns** `void`

Defined in `module/Workflow.ts:1293`

### addedActivity

```ts
addedActivity(id: string): AddedActivity
```

One of the use's added activities, by id ("own", "ammunition", "added:<activity uuid>"); the own other activity's for an id the use doesn't have

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` | its id |

**Returns** `AddedActivity`

Defined in `module/Workflow.ts:1447`

### addedSaveMultiplier

```ts
addedSaveMultiplier(added: AddedActivity): number
```

What a successful save does to an added activity's damage: the use's one save halves (or whatever it does to) its damage only when the save is its own; with no added activity having one, as the activity's save does

**Parameters**

| Name | Type | Description |
|---|---|---|
| `added` | `AddedActivity` | the added activity |

**Returns** `number`

Defined in `module/Workflow.ts:1543`

### addRollMessageFlags

```ts
addRollMessageFlags(message: { data?: Record<string, unknown> } | undefined): void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `message` | `{ data?: Record<string, unknown> } \| undefined` |  |

**Returns** `void`

Defined in `module/Workflow.ts:7591`

### addSplitAttackResult

```ts
addSplitAttackResult(split: Workflow): Promise<void>
```

Attack per target: one target's hit or miss, from its own use, on this use's card

**Parameters**

| Name | Type | Description |
|---|---|---|
| `split` | `Workflow` | the workflow of that target's own use |

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:5188`

### addTargetedDamageBonus

```ts
addTargetedDamageBonus(bonus: { targets: string[], amount: number, type: string, label: string }): void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `bonus` | `{ targets: string[], amount: number, type: string, label: string }` |  |

**Returns** `void`

Defined in `module/Workflow.ts:6947`

### appliedCastData

```ts
appliedCastData(): Workflow["castData"]
```

The use's cast data with the save DC it applied with, when its activity has one

**Returns** `Workflow["castData"]`

Defined in `module/Workflow.ts:3738`

### applyActivityStatuses

```ts
applyActivityStatuses(activity: Activity | undefined, token: TokenOrDocument, onSave: boolean): Promise<void>
```

An activity's statuses (midiProperties.statuses) for `token`, applied as the condition itself and tied to concentration as its effects are: those marked onSave, or the others.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `activity` | `Activity \| undefined` | the activity whose statuses are applied |
| `token` | `TokenOrDocument` | the target that gets them |
| `onSave` | `boolean` | true applies the statuses marked onSave, false the others |

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:3569`

### applyCESelfEffect

```ts
applyCESelfEffect(fx: Awaited<ReturnType<Workflow["effectsResolve"]>>, data: ReturnType<Workflow["effectsApplicationData"]>, selfEffects: ActiveEffect.Implementation[]): Promise<void>
```

The Convenient Effects self effect

**Parameters**

| Name | Type | Description |
|---|---|---|
| `fx` | `Awaited<ReturnType<Workflow["effectsResolve"]>>` | effectsResolve's result: the CE effect and how it is used |
| `data` | `ReturnType<Workflow["effectsApplicationData"]>` | effectsApplicationData's result: the metadata and origin the effect is added with |
| `selfEffects` | `ActiveEffect.Implementation[]` | the activity's self effects already applied (applySelfEffects) |

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:3898`

### applyFailedSaveBonuses

```ts
applyFailedSaveBonuses(target: TokenOrDocument, result: Roll[], saveRolls: Roll[], rollType: string, rollAbility: string): Promise<{ saveRolls: Roll[], saveRollTotal: number } | null>
```

Offer a failed save's fail bonuses (flags.midi-qol.optional.NAME.save.fail, rollBonuses contributors)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `target` | `TokenOrDocument` | the target that failed |
| `result` | `Roll[]` | the target's save rolls; the first is offered the bonuses |
| `saveRolls` | `Roll[]` | the save's rolls as they now stand; a copy with the new first roll is returned |
| `rollType` | `string` | the roll's type: save, check, skill or tool |
| `rollAbility` | `string` | the ability rolled; none selects `fail.all` |

**Returns** `Promise<{ saveRolls: Roll[], saveRollTotal: number } | null>`

Defined in `module/Workflow.ts:6108`

### applySelfEffects

```ts
applySelfEffects(fx: Awaited<ReturnType<Workflow["effectsResolve"]>>, data: ReturnType<Workflow["effectsApplicationData"]>): Promise<ActiveEffect.Implementation[]>
```

Self effects: all of them when targets were affected, only "apply to self always" ones when not

**Parameters**

| Name | Type | Description |
|---|---|---|
| `fx` | `Awaited<ReturnType<Workflow["effectsResolve"]>>` | effectsResolve's result: the effects to apply, by source |
| `data` | `ReturnType<Workflow["effectsApplicationData"]>` | effectsApplicationData's result; its `doEffectsData` is given to DAE |

**Returns** `Promise<ActiveEffect.Implementation[]>`

Defined in `module/Workflow.ts:3874`

### applyTargetEffects

```ts
applyTargetEffects(fx: Awaited<ReturnType<Workflow["effectsResolve"]>>, data: ReturnType<Workflow["effectsApplicationData"]>): Promise<void>
```

Each target's effects and statuses: the activity's, each added activity's, and CE

**Parameters**

| Name | Type | Description |
|---|---|---|
| `fx` | `Awaited<ReturnType<Workflow["effectsResolve"]>>` | effectsResolve's result: the effects to apply, by source |
| `data` | `ReturnType<Workflow["effectsApplicationData"]>` | effectsApplicationData's result; its `doEffectsData` gets each target's damage |

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:3817`

### askNamedReaction

```ts
askNamedReaction(target: TokenOrDocument, triggerType: string, triggeringRoll: Roll | null | undefined, options?: { noProvokeReaction?: boolean }): Promise<ReactionResult>
```

Ask a trigger of this use's target with the use's own options (the named triggers: isTargeted, isCrit, isFumble; askReactionsStep decides whether anyone is asked)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `target` | `TokenOrDocument` | the target the trigger is about |
| `triggerType` | `string` | the reaction trigger's name |
| `triggeringRoll` | `Roll \| null \| undefined` | the roll that caused the trigger, if any |
| `options?` | `{ noProvokeReaction?: boolean }` | `noProvokeReaction`: nobody is asked. Default `{}` |

**Returns** `Promise<ReactionResult>`

Defined in `module/Workflow.ts:3090`

### askPlayerSave

```ts
askPlayerSave(target: TokenOrDocument, player: User.Implementation, saveDetails: SaveDetails, rollInfo: QueueSaveRollOptions["rollInfo"], displayOptions: QueueSaveRollOptions["displayOptions"]): Promise<Roll[] | Roll | null>
```

A player's save through the request core. Their roll dialog shows this client's deadline (Player save timeout); confirming it claims the request, after which the roll is waited for. A GM answers from the player list. When the deadline passes the save is made without them, non-interactively: here if this client owns the creature, else by a GM, shown as the player's roll would have been; with no GM connected, here unattended (no prompts).

**Parameters**

| Name | Type | Description |
|---|---|---|
| `target` | `TokenOrDocument` | the target that saves |
| `player` | `User.Implementation` | the player asked |
| `saveDetails` | `SaveDetails` | the target's save details |
| `rollInfo` | `QueueSaveRollOptions["rollInfo"]` | the roll's type and its abilities, skills and tools, for the request's kind and label |
| `displayOptions` | `QueueSaveRollOptions["displayOptions"]` | `showRoll`, `showRollDialog` and `simulate`, as checkSaves set them |

**Returns** `Promise<Roll[] | Roll | null>`

Defined in `module/Workflow.ts:5920`

### askReactionsStep

```ts
askReactionsStep(target: TokenOrDocument | string, triggerTokenUuid: string | null | undefined, triggeringRoll: Roll | null | undefined, triggerType: string, options?: any): Promise<ReactionResult>
```

A reaction trigger: the reaction step for `triggerType` (REACTION_STEPS), whose default asks the target (doReactions)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `target` | `TokenOrDocument \| string` | the creature the trigger is about: a token, or its uuid |
| `triggerTokenUuid` | `string \| null \| undefined` | the uuid of the token that caused the trigger |
| `triggeringRoll` | `Roll \| null \| undefined` | the roll that caused the trigger, if any |
| `triggerType` | `string` | the reaction trigger's name |
| `options?` | `any` | passed to doReactions; `ownReactions: false` skips the target's own reactions. Default `{}` |

**Returns** `Promise<ReactionResult>`

Defined in `module/Workflow.ts:3104`

### attackRollParts

```ts
attackRollParts(): { parts: string[], modifiers: AttackModifier[] }
```

Parts added to a single-target attack roll before it is rolled, labelled so the roll shows them: a fixed flanking bonus and the target's granted attack bonus (flags.midi-qol.grants.attack.bonus). With several targets the granted bonus is added per target when hits are checked, as one roll can't carry it for some only. `modifiers` are the reasons the attack roll's display shows (attackRollModifiers on the roll's options).

**Returns** `{ parts: string[], modifiers: AttackModifier[] }`

Defined in `module/Workflow.ts:4370`

### beginDamageThrow

```ts
beginDamageThrow(): void
```

Start collecting the damage step's dice (the activity's, the other activity's, bonus damage) for one throw

**Returns** `void`

Defined in `module/Workflow.ts:6887`

### beginDeferredConcentration

```ts
beginDeferredConcentration(): Promise<void>
```

Begin the concentration MidiActivityMixin deferred, once the use can no longer be cancelled. Same order as Activity#use: begin, record it on the card, then end the one it replaces.

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:4104`

### buildMidiTargetDescriptors

```ts
buildMidiTargetDescriptors(targets: TokenDocument.Implementation[]): CombinedTargetDescriptor[]
```

Each target's descriptor with midi's detail for the damage tray (save results and multipliers, uncanny dodge), which DamageApplicationElementMidi.getTargetOptions reads back into `options.midi` (#targetsUpdate stores it)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `targets` | `TokenDocument.Implementation[]` | the tokens to describe |

**Returns** `CombinedTargetDescriptor[]`

Defined in `module/Workflow.ts:5364`

### buildOtherDamageMatches

```ts
buildOtherDamageMatches(): Promise<void>
```

The targets each added activity's damage applies to, by its own use condition.

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:3491`

### buildSaveDetailsForTarget

```ts
buildSaveDetailsForTarget(target: TokenOrDocument, context: { rollDC: number | undefined; rollType: string | undefined; rollAbilities: string[]; rollSkills: string[]; rollTools: string[]; flagRollType: string; isMagicSave: boolean; actorDisposition: number; }): Promise<SaveDetails>
```

A target's SaveDetails, with magic resistance and advantage. Each choice's advantage (abilities, skills or tools) is in advantageByChoice, the roll's own trackers: what changes them at preTargetSave reaches the roll.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `target` | `TokenOrDocument` | the target that saves |
| `context` | `{ rollDC: number \| undefined; rollType: string \| undefined; rollAbilities: string[]; rollSkills: string[]; rollTools: string[]; flagRollTyp…` | the roll's DC, type, abilities, skills and tools, whether it is against magic, and the user's disposition |

**Returns** `Promise<SaveDetails>`

Defined in `module/Workflow.ts:6152`

### callAs

```ts
callAs(as: { critical?: boolean, fumble?: boolean }): void
```

Call the use a critical or a fumble, whatever its roll: the attack's (every target's), or the damage's of a use with no attack roll (a rider started by a critical hit)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `as` | `{ critical?: boolean, fumble?: boolean }` | which: critical, fumble |

**Returns** `void`

Defined in `module/Workflow.ts:880`

### callCancellableHooks

```ts
callCancellableHooks(hookName: string): Promise<boolean>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `hookName` | `string` |  |

**Returns** `Promise<boolean>`

Defined in `module/Workflow.ts:4508`

### callDamageHooksAndMacros

```ts
callDamageHooksAndMacros(damages: DamageListEntry, token: TokenOrDocument, options?: { cancellable?: boolean }): Promise<boolean>
```

A target's damage passes before its damage is applied: preTargetDamageApplication, isDamaged / isHealed, the use's preDamageApplication. False: a target pass was cancelled, the target is dropped and its damage not applied

**Parameters**

| Name | Type | Description |
|---|---|---|
| `damages` | `DamageListEntry` |  |
| `token` | `TokenOrDocument` |  |
| `options?` | `{ cancellable?: boolean }` | `cancellable: false`: the damage is applied whatever the target's handlers do (the GM applying it from the card). Default `{}` |

**Returns** `Promise<boolean>`

Defined in `module/Workflow.ts:6526`

### callHooksForAction

```ts
callHooksForAction(prePost: ("pre" | "post"), action: WorkflowState | string): Promise<boolean | undefined>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `prePost` | `("pre" \| "post")` |  |
| `action` | `WorkflowState \| string` |  |

**Returns** `Promise<boolean | undefined>`

Defined in `module/Workflow.ts:2584`

### callMacro

```ts
callMacro(item: Item.Implementation | undefined, macroName: string, macroData: MidiMacroData, options: AnyObject): Promise<any>
```

Call a macro by name, resolving the macro type and executing it.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `item` | `Item.Implementation \| undefined` | the item an ItemMacro / ActivityMacro name is resolved against |
| `macroName` | `string` | a world or compendium macro's name, `function.<path>`, ItemMacro or ActivityMacro |
| `macroData` | `MidiMacroData` | the data given to the macro; speaker, actor and source item are set here |
| `options` | `AnyObject` | the macro's options; `actor` replaces the workflow's actor |

**Returns** `Promise<any>`

Defined in `module/Workflow.ts:5012`

### callMacros

```ts
callMacros(item: Item.Implementation | undefined, macros: string | undefined, tag: string, macroPass: string, options?: AnyObject): Promise<any[]>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `item` | `Item.Implementation \| undefined` |  |
| `macros` | `string \| undefined` |  |
| `tag` | `string` |  |
| `macroPass` | `string` |  |
| `options?` | `AnyObject` | Default `{}` |

**Returns** `Promise<any[]>`

Defined in `module/Workflow.ts:4751`

### callMidiHooks

```ts
callMidiHooks(...hookNames: string[]): Promise<void>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `...hookNames` | `string[]` |  |

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:4500`

### callOnUseMacrosForAction

```ts
callOnUseMacrosForAction(prePost: ("pre" | "post"), action: WorkflowState | string): Promise<(DamageBonusMacroResult | any)[]>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `prePost` | `("pre" \| "post")` |  |
| `action` | `WorkflowState \| string` |  |

**Returns** `Promise<(DamageBonusMacroResult | any)[]>`

Defined in `module/Workflow.ts:2594`

### callPassMacros

```ts
callPassMacros(pass: string, options?: { data?: Record<string, unknown>, ammunition?: boolean }): Promise<unknown[]>
```

A use pass's onUse macros, when the use's quiet profile calls them there (lib/useCause.ts): the item's, then its ammunition's (unless `ammunition: false`), each given `data`; what they returned

**Parameters**

| Name | Type | Description |
|---|---|---|
| `pass` | `string` | the onUse pass's name |
| `options?` | `{ data?: Record<string, unknown>, ammunition?: boolean }` | `data`: the macros' options; `ammunition`: false leaves the ammunition's macros out. Default `{}` |

**Returns** `Promise<unknown[]>`

Defined in `module/Workflow.ts:4478`

### cancelWaitingUse

```ts
cancelWaitingUse(): Promise<void>
```

The use is called off while it waits for a roll: cancelled as its card's cancel does, and its roll dialog closed

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:3293`

### casterEffectSource

```ts
casterEffectSource(): { activity: { type: string; id: string; uuid: string; }; item: { type: "base" | ModuleSubType; id: string; uuid: string; }; }
```

The activity and item, as dnd5e's concentration effect records them, for midi's caster-side template, summon and transform effects (which, like it, keep the item as their origin).

**Returns** `{ activity: { type: string; id: string; uuid: string; }; item: { type: "base" | ModuleSubType; id: string; uuid: string; }; }`

Defined in `module/Workflow.ts:3545`

### checkAttackAdvantage

```ts
checkAttackAdvantage(): Promise<void>
```

*No comment in the source.*

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:4241`

### checkHits

```ts
checkHits(given?: { workflowOptions?: WorkflowOptions, noOnUseMacro?: boolean, noTargetOnUseMacro?: boolean, noProvokeReaction?: boolean, /** @deprecated noOnUseMacro */ noOnuseMacro?: boolean, /** @deprecated noTargetOnUseMacro */ noTargetOnuseMacro?: boolean }): Promise<void>
```

Work out which targets the attack hits. Called again by a module's reaction that changed the roll or an AC, with `noTargetOnUseMacro` (the targets were told the first time: neither their macros nor their points run again) and `noProvokeReaction` (no reactions asked again). `noOnUseMacro` is accepted; checking hits runs none of the use's own macros. The spellings noOnuseMacro / noTargetOnuseMacro are deprecated.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `given?` | `{ workflowOptions?: WorkflowOptions, noOnUseMacro?: boolean, noTargetOnUseMacro?: boolean, noProvokeReaction?: boolean, /** @deprecated noO…` | a re-check's options: `noTargetOnUseMacro`, `noProvokeReaction`, `noOnUseMacro`. Default `{}` |

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:7229`

### checkOtherActivityConsumption

```ts
checkOtherActivityConsumption(): Promise<boolean>
```

The other activity's cost, once the use hits: spent automatically where that is configured; else asked as a row of the bonus prompt (with the damage roll's bonuses when it was offered there, else now by itself). False: not used.

**Returns** `Promise<boolean>`

Defined in `module/Workflow.ts:3460`

### checkSaves

```ts
checkSaves(whisper?: boolean, simulate?: boolean): Promise<void>
```

Rolls the hit targets' saves: this.saves the ones that saved, this.failedSaves the rest

**Parameters**

| Name | Type | Description |
|---|---|---|
| `whisper?` | `boolean` | the saves are not shown to everyone; passed to the save providers. Default `false` |
| `simulate?` | `boolean` | no roll modules, dialogs, GM prompt or roll messages; the card is not written first. Default `false` |

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:6344`

### checkSemiSuperSaver

```ts
checkSemiSuperSaver(token: TokenOrDocument, abilities: Set<string> | undefined): Promise<boolean>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `token` | `TokenOrDocument` |  |
| `abilities` | `Set<string> \| undefined` |  |

**Returns** `Promise<boolean>`

Defined in `module/Workflow.ts:6580`

### checkSuperSaver

```ts
checkSuperSaver(token: TokenOrDocument, abilities: Set<string> | undefined): Promise<boolean>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `token` | `TokenOrDocument` |  |
| `abilities` | `Set<string> \| undefined` |  |

**Returns** `Promise<boolean>`

Defined in `module/Workflow.ts:6572`

### chooseDamageBonusesBeforeRoll

```ts
chooseDamageBonusesBeforeRoll(options?: { inDialog?: boolean }): Promise<OfferedBonus[]>
```

Damage choices before the damage roll: the damage adds the use's bonuses offer (not those that react to the dice, `needsRoll`, nor targeted ones, nor those with a level or inputs to choose in the bonus prompt) are chosen now: automatic ones and those the actor's standing choices apply, the rest asked of the actor's owner in one prompt. Each taken becomes a part of the damage roll; the after-roll ask leaves them out. Optional flags stay after the roll.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `options?` | `{ inDialog?: boolean }` | `inDialog`: dnd5e's damage dialog will show, so the adds that fit its first roll are offered there, not asked. Default `{}` |

**Returns** `Promise<OfferedBonus[]>`

Defined in `module/Workflow.ts:7001`

### chooseEffects

```ts
chooseEffects(effects: ActiveEffect.Implementation[], options: any): Promise<ActiveEffect<"base" | ModuleSubType>[]>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `effects` | `ActiveEffect.Implementation[]` |  |
| `options` | `any` |  |

**Returns** `Promise<ActiveEffect<"base" | ModuleSubType>[]>`

Defined in `module/Workflow.ts:7739`

### clearDamageRules

```ts
clearDamageRules(): void
```

The use's damage is rolled anew: its rules are that roll's, not an earlier roll's as well

**Returns** `void`

Defined in `module/Workflow.ts:1300`

### clearSaveCoverPending

```ts
clearSaveCoverPending(): void
```

The saves are over (rolled or not): no cover is left waiting for a roll

**Returns** `void`

Defined in `module/Workflow.ts:6331`

### collectPreRollBonuses

```ts
collectPreRollBonuses(kind: "attack", options?: { inDialog?: boolean }): Promise<void>
```

rollBonuses' preRoll phase: bonuses that add to the formula are collected before the roll and become parts of it (attackRollParts), so they show in the roll and dnd5e doubles their dice on a critical. Optional ones are chosen before the roll too (the actor's standing choices, the rest asked of its owner in one prompt), as the damage adds are.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `kind` | `"attack"` | the roll the bonuses are for |
| `options?` | `{ inDialog?: boolean }` | `inDialog`: dnd5e's roll dialog will show, so the roller's own optional adds are offered there, not asked. Default `{}` |

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:6959`

### completeCard

```ts
completeCard(): Promise<void>
```

The card's buttons removed as the workflow is finished. Only the card's own workflow finishes it: a damage-only workflow adding to another use's card leaves that card alone.

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:3937`

### completionPoint

```ts
completionPoint(pass: CompletionPass): Promise<void>
```

A use's attack, its damage or the use itself is done (steps/stepHooks.ts COMPLETIONS): the point use.<pass>, the old hook midi's handler there, then, unless the use was aborted there, the fact

**Parameters**

| Name | Type | Description |
|---|---|---|
| `pass` | `CompletionPass` | which completion: attackRollComplete, damageRollComplete or rollComplete |

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:4491`

### computeSaveDisplayFlavor

```ts
computeSaveDisplayFlavor(rollDC: number | undefined, rollType: string, options: { rollAbilities: string[], rollSkills: string[], rollTools: string[] }): Promise<string>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `rollDC` | `number \| undefined` |  |
| `rollType` | `string` |  |
| `options` | `{ rollAbilities: string[], rollSkills: string[], rollTools: string[] }` |  |

**Returns** `Promise<string>`

Defined in `module/Workflow.ts:6496`

### computeSaveFlavors

```ts
computeSaveFlavors(): { fullDamageText: string, halfDamageText: string, noDamageText: string }
```

*No comment in the source.*

**Returns** `{ fullDamageText: string, halfDamageText: string, noDamageText: string }`

Defined in `module/Workflow.ts:5253`

### contributeToAdded

```ts
contributeToAdded(id: string, contribution: ServiceDamageContribution): Promise<void>
```

Damage a rule of an added activity's own adds: part of that activity's damage. Its damage rolled already (one added on the damage roll): rolled now and added to its rolls; not yet: kept and rolled with it.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` | the added activity's |
| `contribution` | `ServiceDamageContribution` |  |

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:6715`

### contributionRolls

```ts
contributionRolls(name: string): Roll[]
```

A named contribution's rolls (a rule's damage `as`): their dice, for dice.faces

**Parameters**

| Name | Type | Description |
|---|---|---|
| `name` | `string` |  |

**Returns** `Roll[]`

Defined in `module/Workflow.ts:6686`

### convertRollToDamageRoll

```ts
convertRollToDamageRoll(roll: Roll.Any): any
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `roll` | `Roll.Any` |  |

**Returns** `any`

Defined in `module/Workflow.ts:7629`

### createDamageMessages

```ts
createDamageMessages(): Promise<void>
```

The use's damage as dnd5e damage messages, one per contribution (the activity's, the other activity's or the ammunition's, bonus damage), origin the use card, so dnd5e and other modules find them (getAssociatedRolls("damage"), damage message readers). They are folded into the use card (an empty summary; the card shows the damage) and hidden in the log. A contribution changed later (a bonus after the saves) updates its message.

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:6826`

### createPlayerChatSaveRequest

```ts
createPlayerChatSaveRequest(target: TokenOrDocument, player: User, saveDetails: AnyMutableObject, rollType: string, rollAbilities: string[], rollSkills: string[], rollTools: string[], rollDC: number | undefined, showRoll: boolean, GMprompt: string, isMagicSave: boolean, rollAction: Function): { promise: Promise<Roll[] | Roll | null>, requestCard: Promise<ChatMessage | undefined> | undefined }
```

A player's chat save request, taken over when Player save timeout runs out

**Parameters**

| Name | Type | Description |
|---|---|---|
| `target` | `TokenOrDocument` | the target that saves |
| `player` | `User` | the user asked to roll |
| `saveDetails` | `AnyMutableObject` | the target's save details, sent with the request and used for the timed-out roll |
| `rollType` | `string` | save, check, skill or tool |
| `rollAbilities` | `string[]` | the abilities the player may roll |
| `rollSkills` | `string[]` | the skills the player may roll |
| `rollTools` | `string[]` | the tools the player may roll |
| `rollDC` | `number \| undefined` | not used |
| `showRoll` | `boolean` | whether the timed-out roll gets a chat message |
| `GMprompt` | `string` | the GM's save setting for the target, passed to the request card |
| `isMagicSave` | `boolean` | whether the save is against magic |
| `rollAction` | `Function` | not used |

**Returns** `{ promise: Promise<Roll[] | Roll | null>, requestCard: Promise<ChatMessage | undefined> | undefined }`

Defined in `module/Workflow.ts:5750`

### createStandardSaveRoll

```ts
createStandardSaveRoll(target: TokenOrDocument, saveDetails: SaveDetails, whisper: boolean, showRoll: boolean, showRollDialog: boolean, simulate: boolean): Promise<Roll[] | Roll | null>
```

A save rolled by its owner, a GM or this user

**Parameters**

| Name | Type | Description |
|---|---|---|
| `target` | `TokenOrDocument` | the target that saves |
| `saveDetails` | `SaveDetails` | the target's save details |
| `whisper` | `boolean` | not used |
| `showRoll` | `boolean` | whether the roll gets a chat message; always for an active player's roll |
| `showRollDialog` | `boolean` | whether the roller gets the roll dialog |
| `simulate` | `boolean` | fast-forwards the roll |

**Returns** `Promise<Roll[] | Roll | null>`

Defined in `module/Workflow.ts:5839`

### criticalAgainst

```ts
criticalAgainst(target: TokenOrDocument | string): boolean
```

Whether the attack is a critical against this target (its grants, threshold and the rules applied)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `target` | `TokenOrDocument \| string` |  |

**Returns** `boolean`

Defined in `module/Workflow.ts:1632`

### damageDetailFor

```ts
damageDetailFor(token: TokenOrDocument): DamageDescription[]
```

The use's own damage for a target: without the base damage part where an added activity's damage takes its place

**Parameters**

| Name | Type | Description |
|---|---|---|
| `token` | `TokenOrDocument` | the target |

**Returns** `DamageDescription[]`

Defined in `module/Workflow.ts:1435`

### damageSaveMultipliers

```ts
damageSaveMultipliers(): { defaultDamage: number, bonusDamage: number, otherDamage: number, ammunition: number }
```

What a successful save does to each kind of damage, before Super Saver (applySaves adds that per damage entry). One save is rolled per use: the other activity's and the ammunition's damage follow it only when it is their own, else take it in full; with neither having it, other damage follows the activity's save as before.

**Returns** `{ defaultDamage: number, bonusDamage: number, otherDamage: number, ammunition: number }`

Defined in `module/Workflow.ts:1524`

### defaultSaveMessageMode

```ts
defaultSaveMessageMode(): string
```

A save's message mode with no player rolling it: the activity's own, else by the save display

**Returns** `string`

Defined in `module/Workflow.ts:5811`

### deriveBonusDamage

```ts
deriveBonusDamage(): void
```

*No comment in the source.*

**Returns** `void`

Defined in `module/Workflow.ts:7659`

### deriveDamage

```ts
deriveDamage(): void
```

Detail from the damage rolls; also how a rebuilt workflow gets it back

**Returns** `void`

Defined in `module/Workflow.ts:7655`

### deriveOtherDamage

```ts
deriveOtherDamage(): void
```

*No comment in the source.*

**Returns** `void`

Defined in `module/Workflow.ts:7664`

### dialogOffers

```ts
dialogOffers(kind: "attack" | "damage"): readonly OfferedBonus[]
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `kind` | `"attack" \| "damage"` |  |

**Returns** `readonly OfferedBonus[]`

Defined in `module/Workflow.ts:7044`

### displayAttackRoll

```ts
displayAttackRoll(_displayOptions?: { GMOnlyAttackRoll?: boolean }): Promise<void>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `_displayOptions?` | `{ GMOnlyAttackRoll?: boolean }` | Default `{}` |

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:5073`

### displayDamageRolls

```ts
displayDamageRolls(): Promise<void>
```

*No comment in the source.*

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:5150`

### displayHits

```ts
displayHits(whisper?: boolean, showHits?: boolean): Promise<void>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `whisper?` | `boolean` | Default `false` |
| `showHits?` | `boolean` | Default `true` |

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:5227`

### displayHitTargets

```ts
displayHitTargets(whisper?: boolean): Promise<void>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `whisper?` | `boolean` | Default `false` |

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:5199`

### displaySaves

```ts
displaySaves(_whisper?: boolean): Promise<void>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `_whisper?` | `boolean` | Default `false` |

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:5307`

### displaySaveTargets

```ts
displaySaveTargets(_whisper?: boolean): Promise<void>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `_whisper?` | `boolean` | Default `false` |

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:5267`

### displayUtilityRolls

```ts
displayUtilityRolls(): Promise<void>
```

*No comment in the source.*

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:5060`

### dropOtherActivityDamage

```ts
dropOtherActivityDamage(): void
```

Drop the other activity's damage (its use was declined), keeping the ammunition's.

**Returns** `void`

Defined in `module/Workflow.ts:1564`

### dropTargets

```ts
dropTargets(targets: readonly TokenDocument.Implementation[], label: string, at: string): Promise<void>
```

The use has no further effect on these creatures: dropped from its targets (redirect), the card noting why

**Parameters**

| Name | Type | Description |
|---|---|---|
| `targets` | `readonly TokenDocument.Implementation[]` | the creatures |
| `label` | `string` | what did it: the note's reason and the redirection's label |
| `at` | `string` | the point it happened at |

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:1036`

### effectsApplicationData

```ts
effectsApplicationData(): { metaData: { flags: { dae: { transfer: boolean; }; "midi-qol": { choices?: Record<string, ChoiceValue> | undefined; castData: { castLevel?: number | undefined; saveDC?: number | undefined; } | undefined; }; }; }; origin: string | undefined; doEffectsData: { ...; }; }
```

What DAE is given with each application: metadata, the concentration origin and the roll context

**Returns** `{ metaData: { flags: { dae: { transfer: boolean; }; "midi-qol": { choices?: Record<string, ChoiceValue> | undefined; castData: { castLevel?…`

Defined in `module/Workflow.ts:3744`

### effectsMatchTargets

```ts
effectsMatchTargets(): Promise<void>
```

Activation conditions per target: the activity's and each added activity's own

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:3589`

### effectsMayApply

```ts
effectsMayApply(): Promise<boolean>
```

False when effects are not applied: item effects off, or a preActiveEffects macro halted them

**Returns** `Promise<boolean>`

Defined in `module/Workflow.ts:3661`

### effectsResolve

```ts
effectsResolve(): Promise<{ useCE: string; ceEffect: ActiveEffect<"base" | ModuleSubType> | null | undefined; ceTargetEffect: boolean | null | undefined; ceSelfEffect: boolean | ... 1 more ... | undefined; main: { ...; }; addedLanes: { ...; }[]; }>
```

The effects to apply: resolved from the activities' profiles, chosen, split between self and targets

**Returns** `Promise<{ useCE: string; ceEffect: ActiveEffect<"base" | ModuleSubType> | null | undefined; ceTargetEffect: boolean | null | undefined; ceS…`

Defined in `module/Workflow.ts:3679`

### effectsSelectTargets

```ts
effectsSelectTargets(): Promise<void>
```

Which targets get the activity's and each added activity's effects (applied and on save)

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:3624`

### effectTargetsSelected

```ts
effectTargetsSelected(): asserts this is this & { effectTargets: TokenDocumentSet; otherEffectTargets: TokenDocumentSet; effectTargetsOnSave: TokenDocumentSet; otherEffectTargetsOnSave: TokenDocumentSet }
```

effectsSelectTargets has run: its target sets are set for the steps after it

**Returns** `asserts this is this & { effectTargets: TokenDocumentSet; otherEffectTargets: TokenDocumentSet; effectTargetsOnSave: TokenDocumentSet; othe…`

Defined in `module/Workflow.ts:3582`

### endRollWait

```ts
endRollWait(): void
```

The roll is made, or no longer expected: the wait is no longer shown. The use itself is unchanged.

**Returns** `void`

Defined in `module/Workflow.ts:3241`

### ensureRollWait

```ts
ensureRollWait(kind: "attack" | "damage" | "utility"): boolean
```

A roll dialog is opening for the player although the step expected the roll fast-forwarded (a thrown weapon's attack mode, ammunition, a roll key, an activity forcing it, a choice of damage types): the GM sees the wait as for any player roll. Called where each roll's dialog decision is final (rolls/attack, damage, formula). True when it raised the wait: the roll then ends it once made (the step is not one that suspends for the roll, so the use's next move doesn't).

**Parameters**

| Name | Type | Description |
|---|---|---|
| `kind` | `"attack" \| "damage" \| "utility"` | the roll whose dialog is opening |

**Returns** `boolean`

Defined in `module/Workflow.ts:3231`

### expireTargetEffects

```ts
expireTargetEffects(expireList: string[]): Promise<void>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `expireList` | `string[]` |  |

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:4521`

### fail

```ts
fail(reason: string): Promise<void>
```

The use fails (a Counterspell): it goes no further, as an abort, but its card stays, marked with `reason`, and what dnd5e consumed for it is handed back (a countered spell's slot isn't expended). Takes effect at the end of the step it is called in.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `reason` | `string` | why it failed, recorded as the use's failure |

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:4075`

### failedSaveBonusSpec

```ts
failedSaveBonusSpec(target: TokenOrDocument, result: Roll[], rollType: string, rollAbility: string, dc: number): Promise<{ result: string, rollType: string, selector: string, dc: number } | undefined>
```

What a failed save's bonus part sends with its reactions, when it has fail bonuses on offer; none: the reactions alone

**Parameters**

| Name | Type | Description |
|---|---|---|
| `target` | `TokenOrDocument` | the target that failed |
| `result` | `Roll[]` | the target's save rolls; the first is sent |
| `rollType` | `string` | the roll's type: save, check, skill or tool |
| `rollAbility` | `string` | the ability rolled; none selects `fail.all` |
| `dc` | `number` | the DC the roll failed against |

**Returns** `Promise<{ result: string, rollType: string, selector: string, dc: number } | undefined>`

Defined in `module/Workflow.ts:6094`

### finishCardProgress

```ts
finishCardProgress(): Promise<void>
```

Card progress: effects applied (Apply and Remove), all of the activity's templates placed

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:4169`

### finishHitDisplay

```ts
finishHitDisplay(): Promise<void>
```

For an activity with effects, every target shown as affected on the card

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:4140`

### finishSummonedCreatures

```ts
finishSummonedCreatures(selfTarget: ReturnType<typeof getOrCreateTokenForActor> | Token.Implementation | undefined): Promise<void>
```

Summoned creatures depend on the concentration, or on an effect lasting the activity's duration

**Parameters**

| Name | Type | Description |
|---|---|---|
| `selfTarget` | `ReturnType<typeof getOrCreateTokenForActor> \| Token.Implementation \| undefined` | the caster's token: whether it is in combat decides how a made effect's duration is converted |

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:4186`

### finishTransformations

```ts
finishTransformations(selfTarget: ReturnType<typeof getOrCreateTokenForActor> | Token.Implementation | undefined): Promise<void>
```

Transformed actors are recorded on the concentration, or on an effect lasting the activity's duration

**Parameters**

| Name | Type | Description |
|---|---|---|
| `selfTarget` | `ReturnType<typeof getOrCreateTokenForActor> \| Token.Implementation \| undefined` | the caster's token: whether it is in combat decides how a made effect's duration is converted |

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:4202`

### finishTurnBookkeeping

```ts
finishTurnBookkeeping(): Promise<void>
```

Dead targets untargeted, and the action marked used on the actor's turn

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:4223`

### flushCardWrites

```ts
flushCardWrites(): Promise<void>
```

The card's changes so far written now: a person or another client is about to look at it

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:767`

### flushDamageThrow

```ts
flushDamageThrow(): Promise<void>
```

The damage step's dice in one throw: one roll of all their terms (damage-type flavours kept for DSN's colours)

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:6905`

### fumbleAgainst

```ts
fumbleAgainst(target: TokenOrDocument | string): boolean
```

Whether the attack is a fumble against this target

**Parameters**

| Name | Type | Description |
|---|---|---|
| `target` | `TokenOrDocument \| string` |  |

**Returns** `boolean`

Defined in `module/Workflow.ts:1638`

### getDamageBonusMacros

```ts
getDamageBonusMacros(): string | undefined
```

*No comment in the source.*

**Returns** `string | undefined`

Defined in `module/Workflow.ts:4582`

### getMacroData

```ts
getMacroData(item?: Item, options?: any): MidiMacroData
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `item?` | `Item` |  |
| `options?` | `any` | Default `{}` |

**Returns** `MidiMacroData`

Defined in `module/Workflow.ts:4651`

### getSafeMacroData

```ts
getSafeMacroData(item?: Item.Implementation, options?: any): MidiMacroData
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `item?` | `Item.Implementation` |  |
| `options?` | `any` | Default `{}` |

**Returns** `MidiMacroData`

Defined in `module/Workflow.ts:4644`

### gmSaveChoices

```ts
gmSaveChoices(saveDetails: SaveDetails, player: User, showRoll: boolean): Record<"roll" | "advantage" | "disadvantage" | "gmRoll", WaitChoiceSpec<Roll[] | Roll | null>>
```

What the GM can answer a player's save with from the player list: rolled for them (normal, with advantage or disadvantage), or on the GM's screen; shown as the player's own roll would have been (their roll mode; private and self whispered to them, blind not). Both the chat-card path and askPlayerSave offer these.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `saveDetails` | `SaveDetails` | the target's save details |
| `player` | `User` | the player the save is rolled for |
| `showRoll` | `boolean` | whether the roll gets a chat message |

**Returns** `Record<"roll" | "advantage" | "disadvantage" | "gmRoll", WaitChoiceSpec<Roll[] | Roll | null>>`

Defined in `module/Workflow.ts:5902`

### initSaveResults

```ts
initSaveResults(): void
```

*No comment in the source.*

**Returns** `void`

Defined in `module/Workflow.ts:4231`

### isDropped

```ts
isDropped(target: TokenDocument.Implementation): boolean
```

Dropped from the use (dropTargets, a redirection to nobody): redirected away and no longer among its targets

**Parameters**

| Name | Type | Description |
|---|---|---|
| `target` | `TokenDocument.Implementation` |  |

**Returns** `boolean`

Defined in `module/Workflow.ts:1044`

### keepRollMessageFlags

```ts
keepRollMessageFlags(subject: unknown, roll: () => Promise<T>): Promise<T>
```

Run one of dnd5e's rolls for `subject`, keeping the flags other modules put on its message config: midi rolls without dnd5e's messages, so they go on the card with its next roll update (midi's, dnd5e's and core's left out). dnd5e rolls on a copy of the message config.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `subject` | `unknown` | the roll config's subject (the activity), which picks out this roll's configuration |
| `roll` | `() => Promise<T>` | makes the roll; its result is returned |

**Returns** `Promise<T>`

Defined in `module/Workflow.ts:7584`

### methodForStep

```ts
methodForStep(id: string | undefined): StateMethod | undefined
```

The method that runs a step on this workflow (its class's override, if it has one)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string \| undefined` | the step's id |

**Returns** `StateMethod | undefined`

Defined in `module/Workflow.ts:1211`

### nameForState

```ts
nameForState(state: WorkflowState | string): string
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `state` | `WorkflowState \| string` |  |

**Returns** `string`

Defined in `module/Workflow.ts:2618`

### normalizeRollResults

```ts
normalizeRollResults(results: (Roll | Roll[] | null)[], D20Roll: typeof Roll): Roll[][]
```

Each result as a Roll[]

**Parameters**

| Name | Type | Description |
|---|---|---|
| `results` | `(Roll \| Roll[] \| null)[]` | each target's rolls: one roll, several, or none |
| `D20Roll` | `typeof Roll` | the class that rebuilds roll data that is not a Roll |

**Returns** `Roll[][]`

Defined in `module/Workflow.ts:6238`

### noteRedirection

```ts
noteRedirection(record: UseRedirection): void
```

A redirection recorded without changing the targets (a hit turned into a miss: Mirror Image's duplicate)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `record` | `UseRedirection` | the redirection, appended to the use's list |

**Returns** `void`

Defined in `module/Workflow.ts:1026`

### offerAttackRollBonuses

```ts
offerAttackRollBonuses(): Promise<Roll<EmptyObject>>
```

An attack roll's bonuses: before the result, then after it for a miss (or a hit's `when: "success"` ones)

**Returns** `Promise<Roll<EmptyObject>>`

Defined in `module/Workflow.ts:7146`

### offerDamageRollBonuses

```ts
offerDamageRollBonuses(damageRolls: Roll[]): Promise<Roll[]>
```

A damage roll's bonuses after it is rolled; contributors' wait for the saves when the use has them (offerDeferredDamageBonuses)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `damageRolls` | `Roll[]` | the use's damage rolls; the first is offered the bonuses and replaced in place |

**Returns** `Promise<Roll[]>`

Defined in `module/Workflow.ts:7191`

### offerDeferredDamageBonuses

```ts
offerDeferredDamageBonuses(): Promise<void>
```

A use with saves offers contributors' damage bonuses once the saves are known (here, as the damage is calculated), so a bonus can depend on who saved; the damage is worked out again with the new roll.

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:6924`

### offeredBeforeDamage

```ts
offeredBeforeDamage(id: string): boolean
```

Offered before the damage roll already

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` | the bonus's id |

**Returns** `boolean`

Defined in `module/Workflow.ts:7105`

### otherCostBonus

```ts
otherCostBonus(): Promise<BonusCandidate | undefined>
```

The other activity's cost as a bonus of the use's damage roll (services/rollBonuses/otherActivityCost.ts): offered while it is undecided, asked (not spent automatically), affordable, and the other activity applies to a target hit

**Returns** `Promise<BonusCandidate | undefined>`

Defined in `module/Workflow.ts:3433`

### otherDamageFor

```ts
otherDamageFor(token: TokenOrDocument): DamageDescription[]
```

A target's other damage: the other activity's where its condition matched the target, the ammunition's where the ammunition's did, each with its own save multiplier.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `token` | `TokenOrDocument` | the target |

**Returns** `DamageDescription[]`

Defined in `module/Workflow.ts:1556`

### outcomeFor

```ts
outcomeFor(target: TokenOrDocument | string): { hit: boolean, hitEC: boolean, critical: boolean, fumble: boolean, attribution: AdvantageAttributionMap }
```

The attack's outcome against a target: hit (against AC, EC), critical, fumble, and what decided its critical/fumble

**Parameters**

| Name | Type | Description |
|---|---|---|
| `target` | `TokenOrDocument \| string` |  |

**Returns** `{ hit: boolean, hitEC: boolean, critical: boolean, fumble: boolean, attribution: AdvantageAttributionMap }`

Defined in `module/Workflow.ts:1644`

### performState

```ts
performState(newState: WorkflowState | string): Promise<void>
```

Run the workflow from `newState` (a step id or a state method) until it suspends or ends. On each move to a new step: the old step's post pass and hook, then the new step's pre pass and hook (either can cancel or abort).

**Parameters**

| Name | Type | Description |
|---|---|---|
| `newState` | `WorkflowState \| string` | the step to start from: a step id or a state method |

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:2855`

### performThrottledUpdate

```ts
performThrottledUpdate(chatCard: ChatMessage.Implementation, updates: ChatMessage.UpdateData): Promise<void>
```

A change to a card; `workflow.chatCard` includes it at once. During a run it is written a moment after changes stop coming (utils changeCard), and the run's end writes what is left; outside one (a card button, the hub's answer) nothing else will, so it is written now and waited for.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `chatCard` | `ChatMessage.Implementation` |  |
| `updates` | `ChatMessage.UpdateData` |  |

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:745`

### playerSaveMessageMode

```ts
playerSaveMessageMode(): string
```

The message mode of a player's own save roll: the activity's own, else by Player roll saves

**Returns** `string`

Defined in `module/Workflow.ts:5817`

### prepareSaveCover

```ts
prepareSaveCover(): Promise<void>
```

Each save target's effective cover (its cover status with what a cover module or an entry adds, none when the use ignores cover), worked out before the saves are asked for: where it differs from the status, on the target's card record, where the client that rolls the save finds it and makes it dnd5e's cover in the roll (lib/saveCover.ts). Total cover is no value: the save succeeds (checkSaves).

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:6308`

### processAttackRoll

```ts
processAttackRoll(): Promise<void>
```

*No comment in the source.*

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:6609`

### processCriticalFlags

```ts
processCriticalFlags(target?: TokenDocument.Implementation): Promise<void>
```

A hit target's grants that decide the critical against it: grants.critical (.all, .<actionType>, .range) and grants.noCritical. Every hit target without one given.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `target?` | `TokenDocument.Implementation` | the target hit |

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:4327`

### processPlacedTemplates

```ts
processPlacedTemplates(templates: (MeasuredTemplateDocument | RegionDocument)[], activity?: Activity): Promise<boolean>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `templates` | `(MeasuredTemplateDocument \| RegionDocument)[]` |  |
| `activity?` | `Activity` |  |

**Returns** `Promise<boolean>`

Defined in `module/Workflow.ts:2717`

### processTargetSaveResult

```ts
processTargetSaveResult(target: TokenOrDocument, result: Roll[], context: ProcessTargetSaveContext): Promise<void>
```

One target's save result: whether it saved, its bonuses and reactions, the save sets

**Parameters**

| Name | Type | Description |
|---|---|---|
| `target` | `TokenOrDocument` | the target that rolled |
| `result` | `Roll[]` | the target's save rolls; the first may be replaced |
| `context` | `ProcessTargetSaveContext` | the DC, ability and roll type, the template for cover, and the batch's reaction ticket and turn order |

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:5960`

### recordEffectOrigin

```ts
recordEffectOrigin(effectData: ActiveEffect.CreateData, concentrationUuid: string | undefined): void
```

A Convenient Effects effect's source, recorded as dnd5e and DAE record an applied effect's.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `effectData` | `ActiveEffect.CreateData` | the effect's data, changed in place |
| `concentrationUuid` | `string \| undefined` | the use's concentration effect, the origin when there is one |

**Returns** `void`

Defined in `module/Workflow.ts:3557`

### recordSight

```ts
recordSight(): void
```

Each target's sight, as setupCanSeeSense decided it, on its record (a point-in-time fact)

**Returns** `void`

Defined in `module/Workflow.ts:2406`

### recordTagSnapshot

```ts
recordTagSnapshot(snapshot: TagSnapshot): void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `snapshot` | `TagSnapshot` |  |

**Returns** `void`

Defined in `module/Workflow.ts:1062`

### recordTargetACModifiers

```ts
recordTargetACModifiers(): void
```

*No comment in the source.*

**Returns** `void`

Defined in `module/Workflow.ts:7207`

### redirect

```ts
redirect(from: TokenDocument.Implementation, to: TokenDocument.Implementation | undefined, record: Omit<UseRedirection, "from" | "to">): void
```

`from` is replaced by `to` in the use (dropped from it when absent), and the change recorded

**Parameters**

| Name | Type | Description |
|---|---|---|
| `from` | `TokenDocument.Implementation` | the target redirected away from |
| `to` | `TokenDocument.Implementation \| undefined` | the new target; none drops `from` |
| `record` | `Omit<UseRedirection, "from" \| "to">` | the redirection's `label` (what did it) and `at` (the event) |

**Returns** `void`

Defined in `module/Workflow.ts:1014`

### refundConsumption

```ts
refundConsumption(): Promise<void>
```

Hand back what dnd5e consumed for this use: an abort deletes the card, where dnd5e keeps the consumption and its Refund button. Idempotent: a workflow can reach more than one abort path.

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:4086`

### releaseHoldPoint

```ts
releaseHoldPoint(point: string): void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `point` | `string` |  |

**Returns** `void`

Defined in `module/Workflow.ts:1001`

### renderAttributionTooltip

```ts
renderAttributionTooltip(): Promise<string>
```

*No comment in the source.*

**Returns** `Promise<string>`

Defined in `module/Workflow.ts:2842`

### rereadTargets

```ts
rereadTargets(): Set<TokenOrDocument>
```

The user's targets read again during the use (between rolls), keeping the use's redirections: a target dropped or replaced stays out, its replacement stays in

**Returns** `Set<TokenOrDocument>`

Defined in `module/Workflow.ts:1051`

### resume

```ts
resume(event?: WorkflowEvent): Promise<void>
```

Wake a suspended workflow; without an event it re-runs the state it waits in

**Parameters**

| Name | Type | Description |
|---|---|---|
| `event?` | `WorkflowEvent` | what happened (a roll made, or no damage to roll): decides the next state |

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:2640`

### rollAddedContributions

```ts
rollAddedContributions(id: string, like: Roll | undefined): Promise<Roll[]>
```

What an added activity's own rules added to its damage before it was rolled, rolled now

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` | the added activity's |
| `like` | `Roll \| undefined` | one of its own damage rolls (its critical and type) |

**Returns** `Promise<Roll[]>`

Defined in `module/Workflow.ts:6730`

### rollAddedSaves

```ts
rollAddedSaves(): Promise<void>
```

A save per added activity: the use rolls one save (its own, else its first saving added activity's); every other added activity with a save or check has it rolled here by the targets it applies to, each roll a row of a note in the card's saves section (as a rule's save action is: lib/entries/rollNotes.ts), their owners asked through the request core. Its damage and effects then follow its own results.

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:1370`

### rollAllBonusDamage

```ts
rollAllBonusDamage(): Promise<void>
```

*No comment in the source.*

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:4627`

### rollBonusDamage

```ts
rollBonusDamage(damageBonusMacro: string, item?: Item.Implementation | undefined): Promise<Roll[]>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `damageBonusMacro` | `string` |  |
| `item?` | `Item.Implementation \| undefined` | Default `this.item` |

**Returns** `Promise<Roll[]>`

Defined in `module/Workflow.ts:4590`

### rollBonusQuery

```ts
rollBonusQuery(kind: "attack" | "damage"): RollBonusQuery
```

What rollBonuses contributors are told about this use's attack or damage roll.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `kind` | `"attack" \| "damage"` | which of the use's rolls |

**Returns** `RollBonusQuery`

Defined in `module/Workflow.ts:7137`

### rollContribution

```ts
rollContribution(contribution: ServiceDamageContribution, options?: { contributor?: string }): Promise<void>
```

Damage contributed to this use, rolled with its roll data and critical as the use's own damage roll is (midi's Critical Damage setting, without the item's own extra critical dice: those are the weapon roll's). With targets it goes to those targets only (addTargetedDamageBonus), else it joins the bonus damage (every target hit); each is its own damage message. The damage roll step rolls the damageContributions service's; a rule or module adding damage after it (a target's failed save, with the damage rolled first) rolls its own here.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `contribution` | `ServiceDamageContribution` | the damage: formula, type, label, targets, critical, name |
| `options?` | `{ contributor?: string }` | `contributor`: who contributed it (its key and problems are reported under it). Default `{}` |

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:6761`

### rollDamageContributions

```ts
rollDamageContributions(): Promise<void>
```

The damageContributions service's damage, each rolled (rollContribution), in the damage roll step.

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:6693`

### rollDeferredOtherDamage

```ts
rollDeferredOtherDamage(withoutOwn?: boolean): Promise<void>
```

The other damage roll deferred for the own other activity's cost

**Parameters**

| Name | Type | Description |
|---|---|---|
| `withoutOwn?` | `boolean` | the own other activity is not used (declined, or it applies to no target): only the others' damage. Default `false` |

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:3520`

### rollForPlayer

```ts
rollForPlayer(kind: "attack" | "damage" | "utility", mode: string): Promise<void>
```

Roll for the player as their roll dialog would: press its button when it is open, else roll without it.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `kind` | `"attack" \| "damage" \| "utility"` | the roll to make |
| `mode` | `string` | the dialog button's action: normal, advantage, disadvantage or critical |

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:3335`

### rollInStep

```ts
rollInStep(roll: () => unknown): Promise<WorkflowState>
```

Start a roll and wait for it inside the step (an auto roll). The roll's resume(event) answers the step instead of resuming the workflow; the step goes on to `stateAfter(event)`, or waits (Suspend) when the roll was cancelled.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `roll` | `() => unknown` | starts the roll; awaited |

**Returns** `Promise<WorkflowState>`

Defined in `module/Workflow.ts:2670`

### runInlineStep

```ts
runInlineStep(id: string, own: () => Promise<T>, extra?: Partial<StepContext>): Promise<T | undefined>
```

An inline step (a reaction trigger: steps.ts `inline`): `own` is what it does; the use's changes apply. Inserted steps fire their pre/post hooks and passes; their results are ignored (no branching from here).

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` | the inline step's id |
| `own` | `() => Promise<T>` | the step's own work; its result is returned unless the step is removed |
| `extra?` | `Partial<StepContext>` | added to the context given to modules' steps. Default `{}` |

**Returns** `Promise<T | undefined>`

Defined in `module/Workflow.ts:3055`

### runOnUseMacros

```ts
runOnUseMacros(item: Item.Implementation | undefined, macros: string | undefined, tag: "OnUse" | "TargetOnUse" | "DamageBonus", pass: string, data?: AnyObject): Promise<any[]>
```

A pass's on-use lines (the names chosen from a table for it) run as rules, each a macro action (lib/entries/ onUseRun.ts): what the macros returned, in the lines' order

**Parameters**

| Name | Type | Description |
|---|---|---|
| `item` | `Item.Implementation \| undefined` | the item the lines belong to (the use's item, its ammunition) |
| `macros` | `string \| undefined` | the lines' macro names, comma separated |
| `tag` | `"OnUse" \| "TargetOnUse" \| "DamageBonus"` | the kind of on-use call |
| `pass` | `string` | the pass's name |
| `data?` | `AnyObject` | the pass's own data: the macros' options |

**Returns** `Promise<any[]>`

Defined in `module/Workflow.ts:4747`

### saveOutcomeFor

```ts
saveOutcomeFor(target: TokenOrDocument | string): { total?: number | null, mode?: number | null, attribution: AttributionMap, cover?: string, saved: boolean } | undefined
```

A target's save as processed: its total, advantage mode and why, cover, and whether it saved

**Parameters**

| Name | Type | Description |
|---|---|---|
| `target` | `TokenOrDocument \| string` |  |

**Returns** `{ total?: number | null, mode?: number | null, attribution: AttributionMap, cover?: string, saved: boolean } | undefined`

Defined in `module/Workflow.ts:2021`

### saveRoll

```ts
saveRoll(token: TokenOrDocument | string): Roll | undefined
```

A target's save roll (a Token, TokenDocument or token uuid); undefined until it has rolled

**Parameters**

| Name | Type | Description |
|---|---|---|
| `token` | `TokenOrDocument \| string` | the target, or its token uuid |

**Returns** `Roll | undefined`

Defined in `module/Workflow.ts:2246`

### selectAllTemplateTargets

```ts
selectAllTemplateTargets(activity?: Activity): void
```

The template's targets are the use's, worked out directly; the player sees them only when they drive the use

**Parameters**

| Name | Type | Description |
|---|---|---|
| `activity?` | `Activity` | the activity whose template targeting applies; the workflow's when omitted |

**Returns** `void`

Defined in `module/Workflow.ts:2770`

### setAttackRoll

```ts
setAttackRoll(roll: Roll): Promise<void>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `roll` | `Roll` |  |

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:7609`

### setBonusDamageRoll

```ts
setBonusDamageRoll(roll: Roll): Promise<void>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `roll` | `Roll` |  |

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:7727`

### setBonusDamageRolls

```ts
setBonusDamageRolls(rolls: Array<Roll> | Roll | undefined | null): Promise<void>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `rolls` | `Array<Roll> \| Roll \| undefined \| null` |  |

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:7723`

### setCardSection

```ts
setCardSection(name: SectionName, section: MidiCardSection, extraUpdates?: Record<string, unknown>): Promise<void>
```

Write one section of the card (system.midi.sections), with the workflow's rolls

**Parameters**

| Name | Type | Description |
|---|---|---|
| `name` | `SectionName` | the section's name |
| `section` | `MidiCardSection` | the section's new content |
| `extraUpdates?` | `Record<string, unknown>` | other card updates written in the same update. Default `{}` |

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:780`

### setChoice

```ts
setChoice(id: string, value: ChoiceValue): void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` |  |
| `value` | `ChoiceValue` |  |

**Returns** `void`

Defined in `module/Workflow.ts:991`

### setDamageRoll

```ts
setDamageRoll(roll: Roll): Promise<void>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `roll` | `Roll` |  |

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:7650`

### setDamageRolls

```ts
setDamageRolls(rolls: Array<Roll> | Roll | undefined | null): Promise<void>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `rolls` | `Array<Roll> \| Roll \| undefined \| null` |  |

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:7719`

### setDialogTicked

```ts
setDialogTicked(kind: "attack" | "damage", ids: Set<string>): void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `kind` | `"attack" \| "damage"` |  |
| `ids` | `Set<string>` |  |

**Returns** `void`

Defined in `module/Workflow.ts:7045`

### setOtherDamageRoll

```ts
setOtherDamageRoll(roll: Roll): Promise<void>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `roll` | `Roll` |  |

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:7735`

### setOtherDamageRolls

```ts
setOtherDamageRolls(rolls: Array<Roll> | Roll | undefined | null): Promise<void>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `rolls` | `Array<Roll> \| Roll \| undefined \| null` |  |

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:7731`

### setTargets

```ts
setTargets(targets: Set<TokenOrDocument>): void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `targets` | `Set<TokenOrDocument>` |  |

**Returns** `void`

Defined in `module/Workflow.ts:2133`

### settleBaseReplaced

```ts
settleBaseReplaced(): Promise<void>
```

Replace mode, once the other damage is rolled and each added activity's targets are known: for the targets a replacing added activity's damage applies to, the base damage part is not dealt (the item's other parts and bonus damage are, as dnd5e's own replacement by an ammunition's base damage leaves them). Kept on the card and noted on it.

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:1415`

### settleBeforeDamageBonuses

```ts
settleBeforeDamageBonuses(roll: Roll | undefined): Promise<void>
```

After the damage roll: the before-roll bonuses are recorded as used, their costs spent and their onChosen run

**Parameters**

| Name | Type | Description |
|---|---|---|
| `roll` | `Roll \| undefined` | the damage roll the bonuses are recorded on; none drops them unsettled |

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:7083`

### settlePreRollBonuses

```ts
settlePreRollBonuses(kind: "attack", roll: Roll): Promise<void>
```

After the roll: the preRoll bonuses it carries are recorded as used, their costs spent and their onChosen run.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `kind` | `"attack"` | the roll the bonuses were collected for |
| `roll` | `Roll` | the roll made, on which the bonuses are recorded |

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:7112`

### setupTemplateCleanup

```ts
setupTemplateCleanup(templateDocument: MeasuredTemplateDocument | RegionDocument.Implementation): Promise<boolean>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `templateDocument` | `MeasuredTemplateDocument \| RegionDocument.Implementation` |  |

**Returns** `Promise<boolean>`

Defined in `module/Workflow.ts:2780`

### setUtilityRoll

```ts
setUtilityRoll(roll: Roll): Promise<void>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `roll` | `Roll` |  |

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:7625`

### setUtilityRolls

```ts
setUtilityRolls(rolls: Array<Roll> | Roll | undefined | null): Promise<void>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `rolls` | `Array<Roll> \| Roll \| undefined \| null` |  |

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:7615`

### someAutoRollEventKeySet

```ts
someAutoRollEventKeySet(): boolean | undefined
```

*No comment in the source.*

**Returns** `boolean | undefined`

Defined in `module/Workflow.ts:2486`

### someEventKeySet

```ts
someEventKeySet(): boolean | undefined
```

*No comment in the source.*

**Returns** `boolean | undefined`

Defined in `module/Workflow.ts:2481`

### stateAfter

```ts
stateAfter(event: WorkflowEvent): WorkflowState
```

Where a suspended workflow goes when `event` arrives: by the state it waits in, else that state again

**Parameters**

| Name | Type | Description |
|---|---|---|
| `event` | `WorkflowEvent` | the roll made, or no damage to roll |

**Returns** `WorkflowState`

Defined in `module/Workflow.ts:2686`

### syncDamageMessages

```ts
syncDamageMessages(): void
```

The damage rolls changed once their messages exist (a macro, a later bonus): the messages follow, once per change burst

**Returns** `void`

Defined in `module/Workflow.ts:6810`

### takeDialogBonuses

```ts
takeDialogBonuses(kind: "attack" | "damage"): void
```

After the roll: the dialog's ticked adds are the roll's (settled with the other before-roll bonuses)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `kind` | `"attack" \| "damage"` | the roll whose dialog offers are taken |

**Returns** `void`

Defined in `module/Workflow.ts:7051`

### throwDamageDice

```ts
throwDamageDice(rolls: Roll | Roll[]): Promise<void>
```

Throw these damage dice now, or with the rest of the damage step's when it is collecting

**Parameters**

| Name | Type | Description |
|---|---|---|
| `rolls` | `Roll \| Roll[]` | the evaluated damage roll or rolls to show |

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:6895`

### triggerActivity

```ts
triggerActivity(spec: TriggerSpec): Promise<Workflow | undefined>
```

Use another activity after this use (Trigger Activity, an entry's `use: "activity:<id>"`): at the targets `to` names (or creatures near the one this use reached), rolled as `rollAs`, if `condition` holds (with the first target as target). A chain limit lets it trigger again, itself included, never at a creature the chain took.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `spec` | `TriggerSpec` | which activity to use, at whom, rolled as whom, and under what condition |

**Returns** `Promise<Workflow | undefined>`: the use it ran, when it ran one

Defined in `module/Workflow.ts:3950`

### triggerFacts

```ts
triggerFacts(): TriggerFacts
```

What a use this one triggers reads of it, as

**Returns** `TriggerFacts`

Defined in `module/Workflow.ts:6259`

### triggerTargetMacros

```ts
triggerTargetMacros(triggerList: string[], targets?: TokenDocumentSet | Set<TokenOrDocument>, options?: { saved?: boolean, cancellable?: boolean }): Promise<Record<string, unknown[]>>
```

The targets' onUse passes named in `triggerList`, each where it applies to the target, in a fixed order. Each is the target's point (steps/usePoints.ts target.<pass>), its macros midi's own handler there. The points always run; the use's noTargetOnUseMacro leaves only the macros out (lib/useCause.ts runsTargetMacros). A pass cancelled for a target drops it from the use (dropTargets): its later passes don't run and the use has no further effect on it; after the effects (postTargetEffectApplication) there is nothing left to stop, so only the later handlers are skipped.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `triggerList` | `string[]` | the passes to run (old pass names accepted) |
| `targets?` | `TokenDocumentSet \| Set<TokenOrDocument>` | the targets whose passes run; the use's targets when omitted. Default `this.targets` |
| `options?` | `{ saved?: boolean, cancellable?: boolean }` | `saved`: the target's save result, for isSaveSuccess / isSaveFailure as well as the use's saves; `cancellable: false`: a cancel only stops the later handlers (damage the GM applies from the card's buttons). Default `{}` |

**Returns** `Promise<Record<string, unknown[]>>`

Defined in `module/Workflow.ts:4416`

### updateSaveFailSets

```ts
updateSaveFailSets(target: TokenOrDocument, saved: boolean): void
```

Put the target in saves or failedSaves

**Parameters**

| Name | Type | Description |
|---|---|---|
| `target` | `TokenOrDocument` | the target that rolled |
| `saved` | `boolean` | whether it saved |

**Returns** `void`

Defined in `module/Workflow.ts:6063`

### waitOnPlayerRoll

```ts
waitOnPlayerRoll(kind: "attack" | "damage" | "utility"): void
```

The workflow waits for its player to roll (a card button, or the roll dialog auto-roll opened): let the GM roll for them, with the choices the roll dialog offers. Not for a GM's own use.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `kind` | `"attack" \| "damage" \| "utility"` | the roll waited for: decides the choices the GM is given |

**Returns** `void`

Defined in `module/Workflow.ts:3182`

### whenRunEnds

```ts
whenRunEnds(): Promise<void>
```

The current run has ended and its last card write landed (at once when none is running): its card is written

**Returns** `Promise<void>`

Defined in `module/Workflow.ts:2956`

### whileExecuting

```ts
whileExecuting(fn: () => Promise<T>): Promise<T>
```

Count the workflow as executing while `fn` runs: a roll from a card button happens outside performState.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `fn` | `() => Promise<T>` | the work to run, with the use's fixed dice; its result is returned |

**Returns** `Promise<T>`

Defined in `module/Workflow.ts:537`
