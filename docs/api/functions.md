# MidiQOL functions

[midi-qol API](README.md) / Functions

## Index

| Name | Summary |
|---|---|
| [activityHasEmanationNoTemplate](#activityhasemanationnotemplate) | Whether the activity's area is midi's emanation without a template (`target.template.type` "emanationNoTemplate"). |
| [activityPolicy](#activitypolicy) | How midi treats an activity type: its registered policy over the defaults (a type with none is not automated). |
| [activityRanges](#activityranges) | The normal and long range of an activity, in its own units. |
| [activityTypeSteps](#activitytypesteps) | Each activity type against the standard flow's steps, with the steps modules insert for every use at their anchors (a change's `when` may still leave them out of a use), then the reaction steps |
| [activityTypeStepsMarkdown](#activitytypestepsmarkdown) | The table as Markdown: ✔ the step acts for the type, ◐ when the use's data has it (an area, a paired activity's damage or save), blank: it passes the use on; then the types the table leaves out (handed over, not automated). |
| [actorEffectsSettled](#actoreffectssettled) | Resolves once midi's status work for the actor on this client is done: the wounded, unconscious and dead changes its HP updates started (they run after the update resolves, on the active GM) and its queued fixed-id effect changes. |
| [actorFromUuid](#actorfromuuid) | The actor a uuid belongs to: the actor itself, a token's actor, an owned item's owner, or the actor holding an effect (on it or on its item); null otherwise. |
| [addCardNote](#addcardnote) | Add a note to a usage card. |
| [addConcentrationDependent](#addconcentrationdependent) | Make a document depend on the actor's concentration effect, so it is removed when concentration ends; does nothing (with a console warning) when the actor isn't concentrating. |
| [addDependent](#adddependent) | Make one document depend on another (dnd5e's `flags.dnd5e.dependentOn`), so it is removed when that one is; through the GM when this user doesn't own the dependent. |
| [addFollowUp](#addfollowup) | Offer an activity as a button on the workflow's card, run at `options.targets` (default: the creatures an attack hit, else all the targets; none is allowed). |
| [addRollTo](#addrollto) | Add bonusRoll to roll. |
| [addRollToAsync](#addrolltoasync) | Add bonusRoll to roll, rolling either one first if it has not been evaluated. |
| [addUndoChatMessage](#addundochatmessage) | A message for the most recent undo entry to remove (API). |
| [answererFor](#answererfor) | Who answers for an actor now (MidiQOL.answererFor): its player (playerForActor) when connected, else the preferred active GM (the *Preferred GM* setting, else the active GM) |
| [applyCalculatedDamage](#applycalculateddamage) | Applies damage midi has already calculated with dnd5e's applyDamage: dnd5e fires preApplyDamage, modifyTokenAttribute and applyDamage and makes the update; `application` reaches that update. |
| [applyStatusCondition](#applystatuscondition) | Apply a status to an actor as the condition itself (the document the token HUD creates), not an effect carrying it. |
| [applyTokenDamage](#applytokendamage) | Calculate the same damage against each target (dnd5e's calculation with midi's save, immunity and damage rules) and create one damage card for them all, applied as the Auto Apply Damage setting says. |
| [applyTokenDamageMany](#applytokendamagemany) | Apply different damage/healing amounts to multiple targets, producing a single damage card. |
| [attachRegionActivityBehavior](#attachregionactivitybehavior) | Gives a region midi's behaviours: from the activity's `regionBehavior` when enabled, else derived from the overtime activity. |
| [canSee](#cansee) | Whether a token sees another by a sight detection mode, as the perception service finds; false when either is missing. |
| [canSense](#cansense) | Whether a token senses another by any of the given detection modes (`canSenseModes` finds at least one). |
| [canSenseModes](#cansensemodes) | The detection modes by which a token senses another, as the perception service finds them; empty when it senses nothing or either token is missing. |
| [cardDamageRolls](#carddamagerolls) | A use card's damage rolls of `types`: its damage messages' rolls. |
| [cardNoteMessageData](#cardnotemessagedata) | Message data making a message one of a note's own: linked to the note (`system.origin`), so it is hidden in the log, passed to the note's renderer and deleted with the note. |
| [checkActivityRange](#checkactivityrange) | Whether an activity's targets are in range: asks the range service's provider (midi's: midiActivityRange) |
| [checkDistance](#checkdistance) | Whether two tokens are within a distance of each other, as `getDistance` measures it; false when walls block or they can't be measured. |
| [checkIncapacitated](#checkincapacitated) | Why the actor can't act: "dead" at 0 hit points (or vitality), else its unconscious, dead or incapacitating condition; false when none applies or the actor is immune to incapacitated. |
| [checkNearby](#checknearby) | Whether `findNearby` finds any token. |
| [checkRule](#checkrule) | A rule's value (each rule is on by its own setting: there is no switch over them all) |
| [chooseEffect](#chooseeffect) | Ask which of an item's non-transfer effects marked `flags.dae.dontApply` (all of them with `chooseAll`) to apply, and apply the chosen one to the workflow's effect targets through DAE. |
| [chooseTokens](#choosetokens) | The active provider's choice (midi's dialog by default): the chosen tokens' documents, or null when cancelled. |
| [collectSettingData](#collectsettingdata) | midi's current settings as one object, as the settings export writes them: `configSettings`, the sound settings, the other world settings, and `flags.exportSource` (system, Foundry, dnd5e and midi versions). |
| [compatibilityLine](#compatibilityline) | The 14.x release whose deprecation state midi-next matches (the compatibility line) |
| [completeActivityUse](#completeactivityuse) | Use an activity and wait for midi's workflow to finish (abort, clean-up, or a 90 s timeout). |
| [completeItemUse](#completeitemuse) | Use an item as `completeActivityUse` does, choosing its activity: `midiOptions.activityId` or `activityIdentifier`, else the only usable one, else the user picks. |
| [computeAbilityAdvantage](#computeabilityadvantage) | Advantage and disadvantage for an ability save or check, from midi's flags (the actor's and the caster's `grants`), dnd5e's roll modes, magic resistance for a magic save, and the roll modifier contributors. |
| [computeCoverBonus](#computecoverbonus) | The raw cover bonus from the configured cover provider: no cover statuses, attack-specific reductions (Sharpshooter...) or status reconciliation. |
| [computeDistance](#computedistance) | Shortest distance between two tokens of any size. |
| [computeSkillAdvantage](#computeskilladvantage) | Advantage and disadvantage for a skill check, from midi's skill flags and those of the ability it is rolled with (the actor's and the caster's `grants`), dnd5e's roll modes, and the roll modifier contributors. |
| [computeTargetsFromTemplates](#computetargetsfromtemplates) | The valid target tokens inside any of the templates, without changing the user's targets. |
| [computeToolAdvantage](#computetooladvantage) | Advantage and disadvantage for a tool check, from midi's tool flags and those of the ability it is rolled with (the actor's and the caster's `grants`), dnd5e's roll modes, and the roll modifier contributors. |
| [configLabel](#configlabel) | A dnd5e config entry's label, localized (MidiQOL.configLabel): a damage type (else a healing type), a skill, an ability, a condition; the id when there is none |
| [configSettings](#configsettings) | midi's current settings (ConfigSettings) |
| [confirmTargets](#confirmtargets) | *no comment* |
| [contestedRoll](#contestedroll) | A contest: each side's owner (else the GM) is asked for their check, skill check or save, and the totals compared. |
| [convertDuration](#convertduration) | An activity/item duration as an effect duration: seconds for world time, rounds or turns for combat |
| [coverFor](#coverfor) | The cover a target has: its cover statuses and the geometry (coverBetween), whichever is greater. |
| [createConditionData](#createconditiondata) | The data a condition is evaluated against (`evalCondition`): roll data of the activity, item or actor, plus the target, workflow, effect, combat and creature details; other modules add theirs on `midi-qol.conditionData`. |
| [createDamageDetail](#createdamagedetail) | Damage details from damage rolls, as dnd5e aggregates them by type and properties. |
| [createEffects](#createeffects) | Creates effects on an actor, as the GM. |
| [cueForViewer](#cueforviewer) | A cue as `user` may know it, undefined if they get none (a private use's). |
| [debug](#debug) | Logs to the console with midi's prefix, only when midi's debug level is debug or all. |
| [decodeWorkflowOptions](#decodeworkflowoptions) | For receiving: registered namespaces are rebuilt through their model. |
| [displayDSNForRoll](#displaydsnforroll) | Show rolls with Dice So Nice, if enabled, then mark their dice as shown so the chat message doesn't throw them again. |
| [doConcentrationCheck](#doconcentrationcheck) | Make the actor roll a concentration saving throw, as a use of a temporary item; when the save fails (or the actor is at 0 hit points) and Remove Concentration is set, its concentration ends. |
| [doOverTimeEffect](#doovertimeeffect) | Run an effect's over-time entries now (MidiQOL.doOverTimeEffect): its turn start's (`startTurn`) or turn end's, or, with `isActionSave`, the answer to a roll from an action save's card (`saveToUse`, `rollFlags`). |
| [drawnMagicSight](#drawnmagicsight) | For tests: the uuids of the Magic Sight effects drawn on this client, with each one's ring and band counts. |
| [encodeWorkflowOptions](#encodeworkflowoptions) | For sending or persisting: registered namespaces become their JSON-safe model source. |
| [evalAllConditions](#evalallconditions) | Evaluate a flag's value from each of the actor's applied effects that set it (or the actor's own value when none does), returning the last truthy result. |
| [evalCondition](#evalcondition) | Evaluate a condition expression against condition data, after replacing `@` references (missing ones read 0). |
| [exportSettingsToJSON](#exportsettingstojson) | Save midi's settings (`collectSettingData`) and the modules' versions to `fvtt-midi-qol-settings.json`. |
| [fetchParams](#fetchparams) | Re-read midi's settings from the game settings into `configSettings` and the other setting values, filling defaults and migrating old values. |
| [fillRulesText](#fillrulestext) | Fill one item's rules text; returns the match found, or undefined (nothing changed). |
| [findNearby](#findnearby) | Tokens within `distance` of a token. |
| [findNearbyCount](#findnearbycount) | How many tokens `findNearby` finds. |
| [fromUuidSync](#fromuuidsync) | Retrieve a Document by its Universally Unique Identifier (uuid) synchronously. |
| [getActorWoundedSemaphore](#getactorwoundedsemaphore) | The one-at-a-time semaphore midi runs an actor's wounded, unconscious and dead status work through; created when first asked for. |
| [getCachedChatMessage](#getcachedchatmessage) | A card as it will be once its changes are written: the stored card when nothing waiting changes it (most changes re-state what it has: every display passes all the rolls), else a copy with them |
| [getChanges](#getchanges) | Copies of the changes in a document's own effects whose key contains `key`, each with its `effect`, sorted by key. |
| [getCheckRollModeFor](#getcheckrollmodefor) | The message mode a check is rolled with: blind when the `rollChecksBlind` setting lists the ability (or all), else gm, or public when `autoCheckSaves` is allShow |
| [getConcentrationEffect](#getconcentrationeffect) | The actor's concentration effect, for `itemRef` (an item, its uuid or its name) if given; undefined if none |
| [getCoverBonus](#getcoverbonus) | A target's effective cover bonus: the higher of dnd5e's status cover and the cover module's |
| [getDistance](#getdistance) | -1 when walls block; UNMEASURABLE_DISTANCE (Infinity) when the tokens can't be measured (measureTokens says why). |
| [getItemFromEffectOrigin](#getitemfromeffectorigin) | The item an effect's origin leads to. |
| [getSaveRollModeFor](#getsaverollmodefor) | The message mode a save is rolled with: blind when the `rollSavesBlind` setting lists the ability (or all), else gm, or public when `autoCheckSaves` is allShow |
| [getTokenDocument](#gettokendocument) | Legacy (MidiQOL.getTokenDocument): midi's code uses tokenFor |
| [getTokenForActor](#gettokenforactor) | Legacy (workflow.token, MidiQOL.getTokenForActor): the actor's canvas Token, or midi's stand-in when none is drawn. |
| [getTokenForActorAsSet](#gettokenforactorasset) | The actor's canvas Token (or midi's stand-in when none is drawn) as a one-member set; an empty set when there is neither. |
| [getTokenPlayerName](#gettokenplayername) | The name the current user is shown for a token, as `getTokenPlayerNameForUser` gives it. |
| [getTokenPlayerNameForUser](#gettokenplayernameforuser) | The name a user is shown for a token: hidden as the token names service hides it, else the token's name. |
| [getTraitMult](#gettraitmult) | The actor's damage multiplier for a damage type; 1 (healing -1) when damage immunities are not checked. |
| [getUndoQueue](#getundoqueue) | This client's undo queue, most recent use first; filled only on the GM's client. |
| [getVitalityItem](#getvitalityitem) | *no comment* |
| [getVitalityMax](#getvitalitymax) | The actor's maximum vitality; undefined without a vitality item |
| [getVitalityValue](#getvitalityvalue) | The actor's current vitality; undefined without a vitality item |
| [hasCondition](#hascondition) | 1 when the actor has a status, 0 when not or when it is immune to that condition. |
| [hasUsedAction](#hasusedaction) | Whether the actor has no action left (the economy ledger's action budget is spent). |
| [hasUsedBonusAction](#hasusedbonusaction) | Whether the actor has no bonus action left (the economy ledger's bonus action budget is spent). |
| [hasUsedReaction](#hasusedreaction) | Whether the actor has no reaction left (the economy ledger's reaction budget is spent). |
| [hasVitalitySystem](#hasvitalitysystem) | Whether the actor has a vitality item |
| [highlightTokens](#highlighttokens) | Draws pulsing rings around tokens, seen only by this client, until `remove()` or the canvas is torn down. |
| [importSettingsFromJSON](#importsettingsfromjson) | Set midi's world settings from a settings export (or a TroubleShooter export), migrating older formats. |
| [isEphemeralToken](#isephemeraltoken) | Whether the document is midi's in-memory stand-in for an actor with no usable token |
| [isRangeCheckable](#israngecheckable) | Whether range rules apply to an attack: a ranged attack, or a thrown melee weapon. |
| [isRunning](#isrunning) | midi is active and finished its setup (after `midi-qol.midiReady`). |
| [isTargetable](#istargetable) | Whether a token can be a target. |
| [log](#log) | Logs to the console with midi's prefix. |
| [measureTokens](#measuretokens) | The distance between two tokens (Tokens, TokenDocuments or uuids), as getDistance measures it, or why it can't be |
| [midiRenderAttackRoll](#midirenderattackroll) | An attack roll's HTML as midi's chat card shows it: total, breakdown tooltip and the reasons for its bonuses and advantage. |
| [midiRenderBonusDamageRoll](#midirenderbonusdamageroll) | A bonus damage roll's HTML as midi's chat card shows it; resolves to the HTML. |
| [midiRenderDamageRoll](#midirenderdamageroll) | A damage roll's HTML as midi's chat card shows it. |
| [midiRenderOtherDamageRoll](#midirenderotherdamageroll) | An other damage roll's HTML as midi's chat card shows it; resolves to the HTML. |
| [midiRenderRoll](#midirenderroll) | A roll's HTML as core renders it. |
| [modifyDamageBy](#modifydamageby) | Modifies the provided damageItem! For use during the isDamaged macro passes. |
| [moveToken](#movetoken) | Moves a token, as the GM, so its centre lands at a point (snapped as the token snaps). |
| [moveTokenAwayFromPoint](#movetokenawayfrompoint) | Pushes a token, as the GM, a distance further along the line from a point through its centre. |
| [MQfromActorUuid](#mqfromactoruuid) | The actor an actor or token uuid names (a token's actor for a token); null for anything else. |
| [MQfromUuid](#mqfromuuid) | Retrieve a Document by its Universally Unique Identifier (uuid) synchronously. |
| [outcomes](#outcomes) | Each target's outcome, by TokenDocument uuid |
| [pickEffect](#pickeffect) | One of the effects, asked of the actor's player (else the GM) as image buttons with the player save countdown (MidiQOL.pickEffect); undefined when closed or not answered |
| [planTeleport](#planteleport) | Teleport the movers: those planned by their owner move as dnd5e moves them; the others go where the user picks, within 5 ft of the caster's destination (casterAndTargets) or within the teleport distance of the caster (targets), and a GM moves those the user doesn't own. |
| [playerFor](#playerfor) | *no comment* |
| [playerForActor](#playerforactor) | The user who acts for an actor: a player whose character it is or who owns it, active ones first; else the active GM. |
| [preview](#preview) | What a use of `activity` against `targets` would do, without making it (MidiQOL.preview) |
| [processWoundedStatus](#processwoundedstatus) | Wounded/dead status from the actor's current HP and vitality. |
| [queueActorEffects](#queueactoreffects) | Runs `fn` after midi's earlier fixed-id effect changes for the actor (concurrent ones fail). |
| [raceOrType](#raceortype) | A creature's race or species name in lower case, else its type (dnd5e's `details.type.value`); "" for none. |
| [reactionDialog](#reactiondialog) | Ask on this client which of an actor's reactions (and response offers) to take, and use a chosen activity here, targeting the trigger's token (or the actor's own for a self reaction). |
| [refreshTokenVisuals](#refreshtokenvisuals) | Bring `token` up to date; `force`: even when nothing seems to have changed (it was redrawn) |
| [registerActivityPolicy](#registeractivitypolicy) | For a module's own activity type: how midi treats it. |
| [registerCardAction](#registercardaction) | A handler for a card button's action; `types` limits it to those activity types. |
| [registerCardButtonRule](#registercardbuttonrule) | A hide rule for the card buttons with `action` (another module's own button, or one of midi's). |
| [registerCardNoteRenderer](#registercardnoterenderer) | Registers how card notes of a kind are drawn, replacing any renderer registered for it. |
| [registerWorkflowOptionsSchema](#registerworkflowoptionsschema) | Declare the data a module keeps under `workflowOptions.<namespace>`: a DataModel class or a schema function, or "json" for an open store of any keys (CAT's `workflowOptions.cat`): its plain data is kept, while documents, other class instances and functions stay per-use. |
| [removeActionUsed](#removeactionused) | The action back: `force` closes the turn window now (a rest, a macro); otherwise its own expiry ends it (turn start, combat end), as the reaction and bonus action markers' do: deleting it here as well races core's expiry, which fails the whole expiry batch. |
| [removeBonusActionUsed](#removebonusactionused) | The bonus action back: `force` resets it now and clears the stored bonus action flags; otherwise the bonus action marker's own expiry ends it and nothing is done. |
| [removeCardNote](#removecardnote) | Remove the notes with this key that this user may delete. |
| [removeEffects](#removeeffects) | Deletes effects from an actor, as the GM, its items' transferred effects included. |
| [removeHiddenCondition](#removehiddencondition) | Remove hiding from a token's actor: the hidden and hiding statuses, midi's Hidden effect, and Perceptive's stealth. |
| [removeInvisibleCondition](#removeinvisiblecondition) | Remove invisibility from a token's actor: midi's Invisible effect and the invisible status. |
| [removeMostRecentWorkflow](#removemostrecentworkflow) | Drop the most recent use's undo entry without undoing it (reaction entries after it are dropped too); resolves to the entry, or false when the queue is empty. |
| [removeReactionUsed](#removereactionused) | The reaction back: `force` resets it now; otherwise the reaction marker's own expiry ends it and only an older world's stored reaction flag is cleared. |
| [renderLinkedMessage](#renderlinkedmessage) | A message as a card draws it (dnd5e's summary), or "" if this viewer may not see it or it is in the log instead (dnd5e's *chat card summaries* off). |
| [requiresTargetConfirmation](#requirestargetconfirmation) | Whether a use of the activity asks the player to confirm its targets: the use's `targetConfirmation`, the activity's own setting, else the Target Confirmation settings checked against the use's targets. |
| [resetConfigSettingsToDefaults](#resetconfigsettingstodefaults) | Resets ConfigSettings and midi's world settings to their defaults (not PreferredGM, tracking data or sounds). |
| [resolveActivityMacro](#resolveactivitymacro) | Resolve an ActivityMacro specification to an activity and its macro. |
| [resolveItemMacro](#resolveitemmacro) | Resolve an ItemMacro specification to an item and its macro data. |
| [resolveTargetConfirmation](#resolvetargetconfirmation) | Shows the Target Confirmation dialog for the activity, with the token targeting tool active and the actor's sheet minimised, and waits for it to close. |
| [restoreWorkflowTokenSets](#restoreworkflowtokensets) | Workflow macro data that crossed a socket carries its token sets as uuid arrays; give it back the workflow's token sets (targets, hitTargets, failedSaves, ...). |
| [reveals](#reveals) | May `query.user` (default: this user) learn `query.subject`: the active provider, else midi's settings |
| [safeGetGameSetting](#safegetgamesetting) | A setting's value, or undefined when it isn't registered (a module that isn't active) instead of core's error. |
| [saveUseTrace](#saveusetrace) | The use's trace as a JSON file (the browser's download; `download: false` only returns it, as for a bug report) |
| [selectTargetsFromTemplates](#selecttargetsfromtemplates) | The tokens inside the templates, as `computeTargetsFromTemplates`, made the user's targets. |
| [setActionUsed](#setactionused) | Spend the action (a facade over the economy ledger's turn window) |
| [setBonusActionUsed](#setbonusactionused) | Spend a bonus action (a facade over the economy ledger) |
| [setReactionUsed](#setreactionused) | Spend a reaction (a facade over the economy ledger); `active` false closes the window |
| [setTokenDocumentSets](#settokendocumentsets) | Turn workflow token sets' document mode on or off (a world setting: every client, after a reload) |
| [setupTargets](#setuptargets) | Sets a use's targets on its workflow: those it was given, the player's (confirmed when target confirmation applies), or the actor's token for a self-targeting activity, less any failing the activity's target condition. |
| [shouldDisplaySaveDC](#shoulddisplaysavedc) | Whether save DCs are shown, by dnd5e's challengeVisibility ("player": only for a player-owned actor, or none given). |
| [showItemInfo](#showiteminfo) | Posts an item's card to chat, as dnd5e's display card does. |
| [showUndoQueue](#showundoqueue) | Log this client's undo queue and the byte sizes of it and the started-uses queue (the queue is kept on the GM's client). |
| [showUndoWorkflowApp](#showundoworkflowapp) | Opens the Undo Workflow window; a player gets a warning that it is the GM's. |
| [sizeNumeric](#sizenumeric) | A size's dnd5e `numerical` rank (tiny 0 ... |
| [socket](#socket) | midi's socketlib socket, wrapped: `executeAsGM` goes through midi's untimed GM call, the other calls straight to socketlib |
| [splitOvertimeSpec](#splitovertimespec) | Split an OverTime spec into its raw fields. |
| [stanchDC](#stanchdc) | The lowest DC among the effects of `actor` that a check of `skill` can stanch, or undefined. |
| [sumRolls](#sumrolls) | The total of damage rolls; rolls of type "midi-none" are left out. |
| [teleportToken](#teleporttoken) | Teleports a token, as the GM, to a point on its scene or another scene. |
| [testfunc](#testfunc) | Logs its arguments as a console warning. |
| [toggleStatus](#togglestatus) | actor.toggleStatusEffect, queued; losing a race with another module counts as done. |
| [tokenAtPosition](#tokenatposition) | A view of a token as though it stood at `position`, to ask a cover backend about another square without moving it (an update, visible, and wrong if anything throws). |
| [tokenDocumentSets](#tokendocumentsets) | Whether token sets iterate TokenDocuments (the world setting tokenDocumentSets, read at init) rather than canvas tokens |
| [tokenFor](#tokenfor) | The TokenDocument for an actor, token, uuid, item or effect (see above) |
| [tokenForActor](#tokenforactor) | Legacy (MidiQOL.tokenForActor): the actor's drawn canvas Token. |
| [tokenName](#tokenname) | The name this user may see of the token (or actor) with this uuid. |
| [tokenNameMarkup](#tokennamemarkup) | The token's name for this user, marked so the card renames it for each viewer it is drawn for. |
| [tokenOf](#tokenof) | A member's Token now: its canvas token, else midi's own for a token never created; none on another scene or level, or deleted. |
| [tokenVisuals](#tokenvisuals) | What `token` should show: its actor's applied effects' visuals |
| [totalCoverTargets](#totalcovertargets) | The targets with total cover, which can't be targeted: with *Cover calculation* set, the Total Cover status, or a cover module's total cover. |
| [typeOrRace](#typeorrace) | A creature's type in lower case (dnd5e's `details.type.value`), else its race or species name; "" for none. |
| [undoMostRecentWorkflow](#undomostrecentworkflow) | Undo the most recent use on the GM's client, with any reactions recorded after it; resolves to false when the queue is empty. |
| [unregisterCardNoteRenderer](#unregistercardnoterenderer) | Removes the renderer for a kind of card note; its notes then show their `html`. |
| [unseenTargets](#unseentargets) | The targets an activity that needs targets it can see is used against that its token can't see |
| [updateEffects](#updateeffects) | Updates effects, as the GM, on an actor, a token's actor or an item. |
| [useAs](#useas) | Uses the activity as the actor `usage.midiOptions.rollAs` names, through a copy of its item on that actor. |
| [useTrace](#usetrace) | A use's trace as plain data: what it was given, the steps it ran, and its outcome per target. |
| [validRollAbility](#validrollability) | The ability or skill key a name refers to, by key or localized label in any case; undefined when none matches. |
| [visibleRollTotal](#visiblerolltotal) | A message's roll total if this viewer may see it: not a private roll they can't see, not hidden, and not one midi shows players obscured (*Blind roll display*). |
| [warn](#warn) | Logs a console warning with midi's prefix, only when midi's debug level is warn or above. |
| [why](#why) | Why a use's attack, saves and damage came out as they did |

## Functions

### activityHasEmanationNoTemplate

```ts
activityHasEmanationNoTemplate(activity: Activity): boolean
```

Whether the activity's area is midi's emanation without a template (`target.template.type` "emanationNoTemplate").

**Parameters**

| Name | Type | Description |
|---|---|---|
| `activity` | `Activity` | the activity checked |

**Returns** `boolean`

Defined in `module/utils.ts:7629`

### activityPolicy

```ts
activityPolicy(activityOrType: { type?: string } | string | undefined): ActivityPolicy
```

How midi treats an activity type: its registered policy over the defaults (a type with none is not automated).

**Parameters**

| Name | Type | Description |
|---|---|---|
| `activityOrType` | `{ type?: string } \| string \| undefined` | an activity, or its type |

**Returns** `ActivityPolicy`

Defined in `module/activities/activityPrototype.ts:79`

### activityRanges

```ts
activityRanges(activity: Activity): { normal: number, long: number }
```

The normal and long range of an activity, in its own units. An activity without its own range reports `range.value` as the furthest usable distance (a weapon's long range), which would leave long-range disadvantage unreachable, so the pair comes from the item. A spell has no long range, so its derived value agrees.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `activity` | `Activity` | the activity whose range is wanted; with an overridden range, its own is used |

**Returns** `{ normal: number, long: number }`

Defined in `module/utils.ts:3199`

### activityTypeSteps

```ts
activityTypeSteps(flowId?: string): { steps: string[], types: ActivityTypeSteps[] }
```

Each activity type against the standard flow's steps, with the steps modules insert for every use at their anchors (a change's `when` may still leave them out of a use), then the reaction steps

**Parameters**

| Name | Type | Description |
|---|---|---|
| `flowId?` | `string` | the flow whose steps are listed (default: the standard flow). Default `"midi-qol.standard"` |

**Returns** `{ steps: string[], types: ActivityTypeSteps[] }`

Defined in `module/activities/activityTypeSteps.ts:47`

### activityTypeStepsMarkdown

```ts
activityTypeStepsMarkdown(flowId?: string): string
```

The table as Markdown: ✔ the step acts for the type, ◐ when the use's data has it (an area, a paired activity's damage or save), blank: it passes the use on; then the types the table leaves out (handed over, not automated).

**Parameters**

| Name | Type | Description |
|---|---|---|
| `flowId?` | `string` | the flow whose steps are the rows (default: the standard flow) |

**Returns** `string`

Defined in `module/activities/activityTypeSteps.ts:84`

### actorEffectsSettled

```ts
actorEffectsSettled(actor: Actor.Implementation | null | undefined): Promise<void>
```

Resolves once midi's status work for the actor on this client is done: the wounded, unconscious and dead changes its HP updates started (they run after the update resolves, on the active GM) and its queued fixed-id effect changes. For a caller changing the actor's effects right after an HP change (a reset deleting every effect), which otherwise races midi removing unconscious (MidiQOL.actorEffectsSettled).

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation \| null \| undefined` | the actor waited for; without one it resolves at once |

**Returns** `Promise<void>`

Defined in `module/patching.ts:89`

### actorFromUuid

```ts
actorFromUuid(uuid?: string): any
```

The actor a uuid belongs to: the actor itself, a token's actor, an owned item's owner, or the actor holding an effect (on it or on its item); null otherwise.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `uuid?` | `string` | an actor, token, item or effect uuid |

**Returns** `any`

Defined in `module/utils.ts:4090`

### addCardNote

```ts
addCardNote(target: CardTarget, html: string, options?: CardNoteOptions): Promise<ChatMessage.Implementation | undefined>
```

Add a note to a usage card. `target` is the card, its uuid or a workflow; `html` may hold links, inline rolls and enricher text. Returns the note message, or undefined when there is no card.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `target` | `CardTarget` | the card, its uuid or a workflow |
| `html` | `string` | the note's text; `[[...]]` inline rolls are evaluated once, with the card's roll data |
| `options?` | `CardNoteOptions` | where the note is drawn, its key, renderer kind and data, and who sees it (CardNoteOptions). Default `{}` |

**Returns** `Promise<ChatMessage.Implementation | undefined>`

Defined in `module/lib/cardNotes.ts:74`

### addConcentrationDependent

```ts
addConcentrationDependent(actorRef: TokenOrDocument | Actor.Implementation | string, dependent: foundry.abstract.Document.Any, item?: Item.Implementation): Promise<any>
```

Make a document depend on the actor's concentration effect, so it is removed when concentration ends; does nothing (with a console warning) when the actor isn't concentrating.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actorRef` | `TokenOrDocument \| Actor.Implementation \| string` | the concentrating actor, its token, or a uuid |
| `dependent` | `foundry.abstract.Document.Any` | the document removed with the concentration (a Token counts as its document) |
| `item?` | `Item.Implementation` | the item concentrated on; without it, any concentration effect |

**Returns** `Promise<any>`

Defined in `module/utils.ts:8123`

### addDependent

```ts
addDependent(document: foundry.abstract.Document.Any, dependent: foundry.abstract.Document.Any): Promise<any>
```

Make one document depend on another (dnd5e's `flags.dnd5e.dependentOn`), so it is removed when that one is; through the GM when this user doesn't own the dependent.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `document` | `foundry.abstract.Document.Any` | the document depended on |
| `dependent` | `foundry.abstract.Document.Any` | the document removed with it |

**Returns** `Promise<any>`

Defined in `module/utils.ts:8095`

### addFollowUp

```ts
addFollowUp(workflow: Workflow, activity: Activity, options?: { label?: string, targets?: Iterable<TokenOrDocument | string> }): Promise<boolean>
```

Offer an activity as a button on the workflow's card, run at `options.targets` (default: the creatures an attack hit, else all the targets; none is allowed). Returns false if the card is missing or the activity is already offered.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `workflow` | `Workflow` | the workflow whose card gets the button |
| `activity` | `Activity` | the activity offered |
| `options?` | `{ label?: string, targets?: Iterable<TokenOrDocument \| string> }` | `label`: the button's text (default: the activity's name); `targets`: the tokens the activity is run at. Default `{}` |

**Returns** `Promise<boolean>`

Defined in `module/followUps.ts:47`

### addRollTo

```ts
addRollTo(roll: Roll, bonusRoll: Roll | Roll.Evaluated<Roll.Any>): Roll
```

Add bonusRoll to roll. Dice-free rolls are evaluated here; rolls with dice must already be rolled (see addRollToAsync).

**Parameters**

| Name | Type | Description |
|---|---|---|
| `roll` | `Roll` | the roll added to: the result has its class and options; without one, bonusRoll is returned |
| `bonusRoll` | `Roll \| Roll.Evaluated<Roll.Any>` | its terms are appended, after a "+" unless they start with an operator; without one, roll is returned |

**Returns** `Roll`

Defined in `module/utils.ts:7650`

### addRollToAsync

```ts
addRollToAsync(roll: Roll, bonusRoll: Roll | Roll.Evaluated<Roll.Any>): Promise<Roll>
```

Add bonusRoll to roll, rolling either one first if it has not been evaluated.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `roll` | `Roll` | the roll added to; an unevaluated one is rolled as a clone |
| `bonusRoll` | `Roll \| Roll.Evaluated<Roll.Any>` | the roll whose terms are appended; an unevaluated one is rolled as a clone |

**Returns** `Promise<Roll>`

Defined in `module/utils.ts:7690`

### addUndoChatMessage

```ts
addUndoChatMessage(message: ChatMessage.Implementation): Promise<void>
```

A message for the most recent undo entry to remove (API). Messages linked to the use's card need not be added.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `message` | `ChatMessage.Implementation` | the chat message, or a promise of it |

**Returns** `Promise<void>`

Defined in `module/undo.ts:200`

### answererFor

```ts
answererFor(target?: Actor | TokenOrDocument | null): User.Implementation | undefined
```

Who answers for an actor now (MidiQOL.answererFor): its player (playerForActor) when connected, else the preferred active GM (the *Preferred GM* setting, else the active GM)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `target?` | `Actor \| TokenOrDocument \| null` | the actor, or a token of it |

**Returns** `User.Implementation | undefined`

Defined in `module/utils.ts:4863`

### applyCalculatedDamage

```ts
applyCalculatedDamage(actor: Actor.Implementation, summary: DamageSummary, application?: CalculatedDamageApplication, options?: Record<string, unknown>): Promise<Actor.Implementation>
```

Applies damage midi has already calculated with dnd5e's applyDamage: dnd5e fires preApplyDamage, modifyTokenAttribute and applyDamage and makes the update; `application` reaches that update. `options` is used as it is (not copied): the hooks get the same object, non-enumerable properties included (the card origin).

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` | the actor damaged |
| `summary` | `DamageSummary` | what dnd5e's calculateDamage returned: the damages with their totals |
| `application?` | `CalculatedDamageApplication` | update options and extra values for the actor update. Default `{}` |
| `options?` | `Record<string, unknown>` | dnd5e's applyDamage options. Default `{}` |

**Returns** `Promise<Actor.Implementation>`

Defined in `module/damage/application.ts:112`

### applyStatusCondition

```ts
applyStatusCondition(actor: Actor.Implementation | null | undefined, statusId: string, options?: { specialDuration?: string[], prepare?: (effectData: ActiveEffect.CreateData) => void }): Promise<void>
```

Apply a status to an actor as the condition itself (the document the token HUD creates), not an effect carrying it. `specialDuration` adds to the status's own; `prepare` sets the rest (origin, dependency). A creature that already has the status keeps it.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation \| null \| undefined` | the actor given the status; none does nothing |
| `statusId` | `string` | a `CONFIG.statusEffects` id; any other does nothing |
| `options?` | `{ specialDuration?: string[], prepare?: (effectData: ActiveEffect.CreateData) => void }` | `specialDuration`: DAE special durations added to the status's own; `prepare`: called with the effect data before it is created. Default `{}` |

**Returns** `Promise<void>`

Defined in `module/utils.ts:8731`

### applyTokenDamage

```ts
applyTokenDamage(damageDetail: DamageDescription[], totalDamage: number, theTargets: Set<TokenOrDocument>, item: Item.Implementation | null | undefined, saves: Set<TokenOrDocument>, options?: any): Promise<any[]>
```

Calculate the same damage against each target (dnd5e's calculation with midi's save, immunity and damage rules) and create one damage card for them all, applied as the Auto Apply Damage setting says.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `damageDetail` | `DamageDescription[]` | the damage, one entry per type (see `createDamageDetail`) |
| `totalDamage` | `number` | the damage's total, recorded on each target's entry |
| `theTargets` | `Set<TokenOrDocument>` | the tokens taking the damage |
| `item` | `Item.Implementation \| null \| undefined` | the item doing the damage: its properties and save multiplier apply, and a use of it in progress supplies the workflow |
| `saves` | `Set<TokenOrDocument>` | targets that saved |
| `options?` | `any` | `superSavers`, `semiSuperSavers`: targets with those save rules; `workflow`: the use the damage belongs to; `updateOptions`: passed to the damage application; `forceApply`: apply whatever the setting. Default `{ label: "defaultDamage", existingDamage: [], superSavers: new Set(), semiSuperSavers: new Set(), workflow: undefined, updateOptions: { awa…` |

**Returns** `Promise<any[]>`: the ids of the damage cards created

Defined in `module/utils.ts:320`

### applyTokenDamageMany

```ts
applyTokenDamageMany(targetDamages: { token: TokenOrDocument, damageDetail: DamageDescription[], totalDamage: number }[], item: Item.Implementation | null | undefined, options?: any): Promise<any[]>
```

Apply different damage/healing amounts to multiple targets, producing a single damage card. Each entry specifies a token and its own damageDetail/totalDamage.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `targetDamages` | `{ token: TokenOrDocument, damageDetail: DamageDescription[], totalDamage: number }[]` | Array of per-target damage specifications |
| `item` | `Item.Implementation \| null \| undefined` | The item responsible for the damage (used for card display) |
| `options?` | `any` | Same options as applyTokenDamage (workflow, forceApply, updateOptions, etc.). Default `{ workflow: undefined, updateOptions: { awaitDamageApplication: configSettings.waitForDamageApplication }, forceApply: false, }` |

**Returns** `Promise<any[]>`

Defined in `module/utils.ts:364`

### attachRegionActivityBehavior

```ts
attachRegionActivityBehavior(activity: MidiActivity, regionDoc: RegionDocument.Implementation, workflow: Workflow, overTimeActivity: any, castLevel?: number): Promise<void>
```

Gives a region midi's behaviours: from the activity's `regionBehavior` when enabled, else derived from the overtime activity.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `activity` | `MidiActivity` | The activity used, whose `regionBehavior` is read |
| `regionDoc` | `RegionDocument.Implementation` | The region given the behaviours |
| `workflow` | `Workflow` | The use's workflow (its targets and the caster's token) |
| `overTimeActivity` | `any` | The activity with isOverTimeFlag (not `activity` when that is the Cast activity) |
| `castLevel?` | `number` | The spell level from the usage message (set by dnd5e's _prepareUsageScaling) |

**Returns** `Promise<void>`

Defined in `module/activities/regions.ts:198`

### canSee

```ts
canSee(tokenEntity: TokenOrDocument, targetEntity: TokenOrDocument, options?: SenseOptions): boolean
```

Whether a token sees another by a sight detection mode, as the perception service finds; false when either is missing.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `tokenEntity` | `TokenOrDocument` | the observer |
| `targetEntity` | `TokenOrDocument` | the token observed |
| `options?` | `SenseOptions` | `forceVision`: check an observer without sight as if it had sight. Default `{}` |

**Returns** `boolean`

Defined in `module/utils.ts:7768`

### canSense

```ts
canSense(tokenEntity: TokenOrDocument | string, targetEntity: TokenOrDocument | string, validModes?: Array<string>, options?: SenseOptions): boolean
```

Whether a token senses another by any of the given detection modes (`canSenseModes` finds at least one).

**Parameters**

| Name | Type | Description |
|---|---|---|
| `tokenEntity` | `TokenOrDocument \| string` | the observer, or its uuid |
| `targetEntity` | `TokenOrDocument \| string` | the token observed, or its uuid |
| `validModes?` | `Array<string>` | detection mode ids to count, or "all". Default `["all"]` |
| `options?` | `SenseOptions` | `forceVision`: check an observer without sight as if it had sight. Default `{}` |

**Returns** `boolean`

Defined in `module/utils.ts:6943`

### canSenseModes

```ts
canSenseModes(tokenEntity: TokenOrDocument | string, targetEntity: TokenOrDocument | string, validModes?: Array<string>, options?: SenseOptions): Array<string>
```

The detection modes by which a token senses another, as the perception service finds them; empty when it senses nothing or either token is missing.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `tokenEntity` | `TokenOrDocument \| string` | the observer, or its uuid |
| `targetEntity` | `TokenOrDocument \| string` | the token observed, or its uuid |
| `validModes?` | `Array<string>` | detection mode ids to count, or "all". Default `["all"]` |
| `options?` | `SenseOptions` | `forceVision`: check an observer without sight as if it had sight. Default `{}` |

**Returns** `Array<string>`

Defined in `module/utils.ts:6954`

### cardDamageRolls

```ts
cardDamageRolls(card: ChatMessage.Implementation | null | undefined, types: string | readonly string[], options?: { drawn?: boolean }): Roll[]
```

A use card's damage rolls of `types`: its damage messages' rolls. A type none of its own messages holds comes from the card's rolls: a card from before them, or damage not in a message yet. `drawn`: what the card draws; with dnd5e's chat card summaries off the messages show in the log themselves and the card draws none of their damage.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `card` | `ChatMessage.Implementation \| null \| undefined` | the use card; none gives no rolls |
| `types` | `string \| readonly string[]` | the roll type or types wanted (`options.midi-qol.rollType`), returned in this order |
| `options?` | `{ drawn?: boolean }` | `drawn`: only what the card draws. Default `{}` |

**Returns** `Roll[]`

Defined in `module/lib/cardState.ts:248`

### cardNoteMessageData

```ts
cardNoteMessageData(note: ChatMessage.Implementation, role?: string): { system: { origin: string | null; }; flags: { "midi-qol": { cardNote: { role: string | undefined; }; }; }; }
```

Message data making a message one of a note's own: linked to the note (`system.origin`), so it is hidden in the log, passed to the note's renderer and deleted with the note. `role` is for the renderer. Pass it as a roll's message data, e.g. `actor.rollSkill({ skill }, {}, { data: MidiQOL.cardNoteMessageData(note, "source") })`.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `note` | `ChatMessage.Implementation` | the note message the new message belongs to |
| `role?` | `string` | the message's part in the note, stored for the note's renderer |

**Returns** `{ system: { origin: string | null; }; flags: { "midi-qol": { cardNote: { role: string | undefined; }; }; }; }`

Defined in `module/lib/cardNotes.ts:114`

### checkActivityRange

```ts
checkActivityRange(activityIn: Activity, tokenRef: TokenOrDocument | string | undefined, targetsRef: Set<TokenOrDocument | string> | undefined, showWarning?: boolean): RangeCheckResult
```

Whether an activity's targets are in range: asks the range service's provider (midi's: midiActivityRange)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `activityIn` | `Activity` | the activity being used |
| `tokenRef` | `TokenOrDocument \| string \| undefined` | the token using it, or its uuid |
| `targetsRef` | `Set<TokenOrDocument \| string> \| undefined` | the targets to check, as tokens or uuids |
| `showWarning?` | `boolean` | passed to the provider; midi's notifies the user of a failure unless false. Default `true` |

**Returns** `RangeCheckResult`

Defined in `module/utils.ts:3217`

### checkDistance

```ts
checkDistance(t1: any, t2: any, distance: number, options?: { wallsBlock?: boolean, includeCover?: boolean }): boolean
```

Whether two tokens are within a distance of each other, as `getDistance` measures it; false when walls block or they can't be measured.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `t1` | `any` | the token measured from |
| `t2` | `any` | the token measured to |
| `distance` | `number` | the greatest distance that passes, in scene units |
| `options?` | `{ wallsBlock?: boolean, includeCover?: boolean }` | `wallsBlock`: fail when walls block; `includeCover`: include cover calculations. Default `{ wallsBlock: false, includeCover: true }` |

**Returns** `boolean`

Defined in `module/utils.ts:2811`

### checkIncapacitated

```ts
checkIncapacitated(actorRef?: Actor.Implementation | TokenOrDocument | string | null, logResult?: boolean, warning?: boolean): string | false
```

Why the actor can't act: "dead" at 0 hit points (or vitality), else its unconscious, dead or incapacitating condition; false when none applies or the actor is immune to incapacitated.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actorRef?` | `Actor.Implementation \| TokenOrDocument \| string \| null` | the actor, its token, or a uuid |
| `logResult?` | `boolean` | log the reason found to the console. Default `true` |
| `warning?` | `boolean` | show the reason found as a notification. Default `false` |

**Returns** `string | false`

Defined in `module/utils.ts:2774`

### checkNearby

```ts
checkNearby(disposition: number | null | string, tokenRef: TokenOrDocument | string | undefined, distance: number, options?: FindNearbyOptions): boolean
```

Whether `findNearby` finds any token. Dispositions are absolute, not relative, around a neutral token.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `disposition` | `number \| null \| string` | as for `findNearby`: a disposition, its localized name, or null for any |
| `tokenRef` | `TokenOrDocument \| string \| undefined` | the token searched around, or its uuid; none gives false |
| `distance` | `number` | in scene units |
| `options?` | `FindNearbyOptions` | as for `findNearby`. Default `{ includeIncapacitated: false, canSee: false, isSeen: false, includeToken: false, relative: true }` |

**Returns** `boolean`

Defined in `module/utils.ts:3852`

### checkRule

```ts
checkRule(rule: keyof (typeof configSettings.optionalRules)): string | number | boolean
```

A rule's value (each rule is on by its own setting: there is no switch over them all)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `rule` | `keyof (typeof configSettings.optionalRules)` | the rule's key in `configSettings.optionalRules` |

**Returns** `string | number | boolean`

Defined in `module/settings.ts:301`

### chooseEffect

```ts
chooseEffect(options: { actor: Actor.Implementation; token: Token.Implementation; item: Item.Implementation; workflow: Workflow; options?: { chooseAll?: boolean; timeout?: number; } }): Promise<false | (StoredForName<"ActiveEffect"> & ActiveEffect<any>) | undefined>
```

Ask which of an item's non-transfer effects marked `flags.dae.dontApply` (all of them with `chooseAll`) to apply, and apply the chosen one to the workflow's effect targets through DAE.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `options` | `{ actor: Actor.Implementation; token: Token.Implementation; item: Item.Implementation; workflow: Workflow; options?: { chooseAll?: boolean;…` | `actor`, `token`: the effect's source; `item`: the item whose effects are offered; `workflow`: supplies the targets, spell level and concentration; `options.chooseAll`: offer every non-transfer effect; `options.timeout`: seconds before the dialog closes |

**Returns** `Promise<false | (StoredForName<"ActiveEffect"> & ActiveEffect<any>) | undefined>`: the effect applied; false when there was none to offer or none was chosen; undefined with no targets

Defined in `module/utils.ts:7702`

### chooseTokens

```ts
chooseTokens(request: ChooseTokensRequest): Promise<TokenDocument.Implementation[] | null>
```

The active provider's choice (midi's dialog by default): the chosen tokens' documents, or null when cancelled.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `request` | `ChooseTokensRequest` | `tokens`: those offered; `min`, `max`: how many may be chosen (default 1); `title`, `hint`: the dialog's text; `from`: the token distances are shown from; `preselected`: those ticked to start with; `actor`: whose choice it is (asked of its player) |

**Returns** `Promise<TokenDocument.Implementation[] | null>`

Defined in `module/services/targetConfirmation/chooseTokens.ts:116`

### collectSettingData

```ts
collectSettingData(): { configSettings: { addDead: string; addFakeDice: boolean; addWounded: number; addWoundedStyle: string; conditionEditorEnabled: boolean; rulesTextFill: boolean; rulesTextCompendium: string; ... 140 more ...; optionalRules: { ...; }; }; ... 11 more ...; flags: {}; }
```

midi's current settings as one object, as the settings export writes them: `configSettings`, the sound settings, the other world settings, and `flags.exportSource` (system, Foundry, dnd5e and midi versions).

**Returns** `{ configSettings: { addDead: string; addFakeDice: boolean; addWounded: number; addWoundedStyle: string; conditionEditorEnabled: boolean; ru…`

Defined in `module/settings.ts:373`

### compatibilityLine

```ts
compatibilityLine(): CompatibilityLine
```

The 14.x release whose deprecation state midi-next matches (the compatibility line)

**Returns** `CompatibilityLine`

Defined in `module/lib/compatLine.ts:28`

### completeActivityUse

```ts
completeActivityUse(activityRef: Activity | string | undefined, usage?: ActivityUseConfiguration, dialog?: RollDialogConfig, message?: RollMessageConfig): Promise<Workflow | undefined>
```

Use an activity and wait for midi's workflow to finish (abort, clean-up, or a 90 s timeout). Runs on the client of `midiOptions.asUser` when that is another user, else here; the targets are `midiOptions.targetsToUse` and `targetUuids`, else the user's (or the actor's token for a self-targeted activity).

**Parameters**

| Name | Type | Description |
|---|---|---|
| `activityRef` | `Activity \| string \| undefined` | the activity, or its uuid |
| `usage?` | `ActivityUseConfiguration` | dnd5e's use configuration, with midi's `midiOptions`. Default `{}` |
| `dialog?` | `RollDialogConfig` | dnd5e's dialog configuration. Default `{}` |
| `message?` | `RollMessageConfig` | dnd5e's message configuration. Default `{}` |

**Returns** `Promise<Workflow | undefined>`: the finished workflow; undefined when the use was not made, failed, timed out or ran no midi workflow

Defined in `module/utils.ts:2408`

### completeItemUse

```ts
completeItemUse(itemRef: Item.Implementation | string, config?: ActivityUseConfiguration & { legacy?: boolean, chooseActivity?: boolean }, dialog?: RollDialogConfig, message?: RollMessageConfig): Promise<any>
```

Use an item as `completeActivityUse` does, choosing its activity: `midiOptions.activityId` or `activityIdentifier`, else the only usable one, else the user picks. An item with no usable activity just shows its card.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `itemRef` | `Item.Implementation \| string` | the item, or its uuid |
| `config?` | `ActivityUseConfiguration & { legacy?: boolean, chooseActivity?: boolean }` | dnd5e's use configuration with `midiOptions`; `chooseActivity`: passed to the activity choice dialog. Default `{}` |
| `dialog?` | `RollDialogConfig` | dnd5e's dialog configuration. Default `{}` |
| `message?` | `RollMessageConfig` | dnd5e's message configuration. Default `{}` |

**Returns** `Promise<any>`: the finished workflow, the item card when it has no usable activity, or undefined

Defined in `module/utils.ts:2643`

### computeAbilityAdvantage

```ts
computeAbilityAdvantage(actor: Actor.Implementation, rollType: string, abilityId: string, options: MidiOptions, tracker?: RollModifierTracker, rollKind?: string): Promise<{ tracker: RollModifierTracker, magicResistance: boolean, magicVulnerability: boolean }>
```

Advantage and disadvantage for an ability save or check, from midi's flags (the actor's and the caster's `grants`), dnd5e's roll modes, magic resistance for a magic save, and the roll modifier contributors.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` | the actor rolling |
| `rollType` | `string` | "save" or "check" |
| `abilityId` | `string` | the ability rolled |
| `options` | `MidiOptions` | the roll's midiOptions: `workflow` supplies the caster and the save item's school; `isMagicSave` checks magic resistance |
| `tracker?` | `RollModifierTracker` | added to; a new one when not given |
| `rollKind?` | `string` | "concentration" adds the concentration flags and roll mode. Default `"ability"` |

**Returns** `Promise<{ tracker: RollModifierTracker, magicResistance: boolean, magicVulnerability: boolean }>`: the tracker, and whether magic resistance or vulnerability applied

Defined in `module/patching.ts:1623`

### computeCoverBonus

```ts
computeCoverBonus(attackerIn: TokenOrDocument | undefined, targetIn: TokenOrDocument, activity?: Activity, options?: { position?: CoverPosition, origin?: CoverPosition }): number
```

The raw cover bonus from the configured cover provider: no cover statuses, attack-specific reductions (Sharpshooter...) or status reconciliation. `options.position` asks from a square the attacker is not on (scene pixels, top-left as `TokenDocument#x`/`y`), answered by the same backend the attack will use.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `attackerIn` | `TokenOrDocument \| undefined` | the attacking token; may be absent when only `options.origin` is known |
| `targetIn` | `TokenOrDocument` | the token whose cover is wanted; 0 when it can't be resolved |
| `activity?` | `Activity` | the activity used, passed to the cover provider; an Item is deprecated and ignored |
| `options?` | `{ position?: CoverPosition, origin?: CoverPosition }` | `position`: where the attacker is taken to stand; `origin`: a point to measure from instead of the attacker (a template's origin). Default `{}` |

**Returns** `number`

Defined in `module/utils.ts:3414`

### computeDistance

```ts
computeDistance(t1: any, t2: any, options?: { wallsBlock?: boolean, includeCover?: boolean, includeElevation?: boolean }): number
```

Shortest distance between two tokens of any size. -1 when walls block; UNMEASURABLE_DISTANCE (Infinity) when they can't be measured (measureTokens says why).

**Parameters**

| Name | Type | Description |
|---|---|---|
| `t1` | `any` | the token measured from (a Token, TokenDocument or uuid); its actor's `ignoreWalls` flag is read |
| `t2` | `any` | the token measured to |
| `options?` | `{ wallsBlock?: boolean, includeCover?: boolean, includeElevation?: boolean }` | `wallsBlock`: -1 when walls block; `includeCover`: include cover calculations; `includeElevation`: count the height difference (default: the setting). Default `{ wallsBlock: false, includeCover: true }` |

**Returns** `number`

Defined in `module/services/distance/provider.ts:153`

### computeSkillAdvantage

```ts
computeSkillAdvantage(actor: Actor.Implementation, skillId: string, options: MidiOptions, tracker?: RollModifierTracker, ability?: string): Promise<RollModifierTracker>
```

Advantage and disadvantage for a skill check, from midi's skill flags and those of the ability it is rolled with (the actor's and the caster's `grants`), dnd5e's roll modes, and the roll modifier contributors.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` | the actor rolling |
| `skillId` | `string` | the skill rolled |
| `options` | `MidiOptions` | the roll's midiOptions: `workflow` supplies the caster |
| `tracker?` | `RollModifierTracker` | added to; a new one when not given |
| `ability?` | `string` | the ability rolled with, when not the skill's own |

**Returns** `Promise<RollModifierTracker>`

Defined in `module/patching.ts:1895`

### computeTargetsFromTemplates

```ts
computeTargetsFromTemplates(templates: (foundry.canvas.placeables.MeasuredTemplate.Implementation | MeasuredTemplateDocument | RegionDocument.Implementation | string)[], selfTokenRef?: TokenOrDocument | string | null | undefined, ignoreSelf?: boolean, AoETargetType?: string, autoTarget?: string): Token.Implementation[]
```

The valid target tokens inside any of the templates, without changing the user's targets.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `templates` | `(foundry.canvas.placeables.MeasuredTemplate.Implementation \| MeasuredTemplateDocument \| RegionDocument.Implementation \| string)[]` | the templates: placeables, documents, Regions or UUIDs |
| `selfTokenRef?` | `TokenOrDocument \| string \| null \| undefined` | the using creature's token, for dispositions and `ignoreSelf`. Default `""` |
| `ignoreSelf?` | `boolean` | leave out the self token. Default `false` |
| `AoETargetType?` | `string` | which dispositions count, relative to the self token ("any", "ally", "enemy", "notAlly"...). Default `"any"` |
| `autoTarget?` | `string` | the Auto target action (walls block, ignore defeated or incapacitated); default midi's setting |

**Returns** `Token.Implementation[]`

Defined in `module/activities/activityHelpers.ts:1219`

### computeToolAdvantage

```ts
computeToolAdvantage(actor: Actor.Implementation, toolId: string, abilityId: string, options: MidiOptions, tracker?: RollModifierTracker): Promise<RollModifierTracker>
```

Advantage and disadvantage for a tool check, from midi's tool flags and those of the ability it is rolled with (the actor's and the caster's `grants`), dnd5e's roll modes, and the roll modifier contributors.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` | the actor rolling |
| `toolId` | `string` | the tool rolled |
| `abilityId` | `string` | the ability rolled with |
| `options` | `MidiOptions` | the roll's midiOptions: `workflow` supplies the caster |
| `tracker?` | `RollModifierTracker` | added to; a new one when not given |

**Returns** `Promise<RollModifierTracker>`

Defined in `module/patching.ts:1969`

### configLabel

```ts
configLabel(kind: "damage" | "skill" | "ability" | "condition", id: string): string
```

A dnd5e config entry's label, localized (MidiQOL.configLabel): a damage type (else a healing type), a skill, an ability, a condition; the id when there is none

**Parameters**

| Name | Type | Description |
|---|---|---|
| `kind` | `"damage" \| "skill" \| "ability" \| "condition"` |  |
| `id` | `string` |  |

**Returns** `string`

Defined in `module/utils.ts:4407`

### configSettings

```ts
configSettings(): ConfigSettings
```

midi's current settings (ConfigSettings)

**Returns** `ConfigSettings`

Defined in `midi-qol.ts:1558`

### confirmTargets

```ts
confirmTargets(activity: MidiActivity): Promise<void>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `activity` | `MidiActivity` |  |

**Returns** `Promise<void>`

Defined in `module/activities/useTargets.ts:101`

### contestedRoll

```ts
contestedRoll(data: { source: { rollType: string, ability: string, token: TokenOrDocument | string, rollOptions: any }, target: { rollType: string, ability: string, token: TokenOrDocument | string, rollOptions: any }, displayResults: boolean, itemCardUuid: string, flavor: string, rollOptions: any, success: (results) => {}, failure: (results) => {}, drawn: (results) => {} }): Promise<{ result: number | undefined, rolls: any[] }>
```

A contest: each side's owner (else the GM) is asked for their check, skill check or save, and the totals compared. With a card, the contest is drawn as a note on it; otherwise the result is its own message. `result` is the source's total less the target's, undefined when a roll is invalid or missing.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `data` | `{ source: { rollType: string, ability: string, token: TokenOrDocument \| string, rollOptions: any }, target: { rollType: string, ability: st…` | `source`, `target`: each a `token`, `rollType` ("abil"/"test", "skill" or "save"), `ability` (or skill) and `rollOptions`; `rollOptions`: for both; `itemCardUuid`: the card for the note; `flavor`; `displayResults`: false shows nothing; `success`, `failure`, `drawn`: called with the rolls on that outcome |

**Returns** `Promise<{ result: number | undefined, rolls: any[] }>`

Defined in `module/lib/contestedRoll.ts:96`

### convertDuration

```ts
convertDuration(durationData: { units: string; value: number } | undefined, inCombat: boolean): ConvertedDuration
```

An activity/item duration as an effect duration: seconds for world time, rounds or turns for combat

**Parameters**

| Name | Type | Description |
|---|---|---|
| `durationData` | `{ units: string; value: number } \| undefined` | dnd5e's duration (`units`, `value`); without units it is 1 second, as instantaneous is |
| `inCombat` | `boolean` | true gives a duration in rounds the type "turns", false "seconds" |

**Returns** `ConvertedDuration`

Defined in `module/utils.ts:8239`

### coverFor

```ts
coverFor(attacker: TokenOrDocument | undefined, target: TokenOrDocument, options?: { activity?: Activity, origin?: CoverPosition }): CoverAnswer & { from: "status" | "geometry" | "none" }
```

The cover a target has: its cover statuses and the geometry (coverBetween), whichever is greater. Usable without a workflow. Takes token documents (canvas tokens are accepted); a target that is not drawn has only its status cover.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `attacker` | `TokenOrDocument \| undefined` | the attacker, or the caster when measuring from `origin` |
| `target` | `TokenOrDocument` | the token whose cover is wanted |
| `options?` | `{ activity?: Activity, origin?: CoverPosition }` | `activity`: the activity used; `origin`: a point to measure from instead of the attacker (a template's origin). Default `{}` |

**Returns** `CoverAnswer & { from: "status" | "geometry" | "none" }`

Defined in `module/services/cover/service.ts:168`

### createConditionData

```ts
createConditionData(data: { workflow?: Workflow, target?: TokenOrDocument | Actor | string, actor?: Actor.Implementation | null, item?: Item | string, extraData?: any, activity?: Activity, tokenUuid?: string, targetUuid?: string, options?: any | undefined, token?: TokenOrDocument, effect?: ActiveEffect.Implementation, /** The creature whose condition this is, when it isn't the one using the activity: a reactor, an effect's bearer */ self?: TokenOrDocument | Actor.Implementation, /** The creature whose use applied the effect the condition is on, when the caller knows it (else `effect`'s origin) */ origin?: Actor.Implementation, /** Who does what the condition is about, when not the use's user (lib/entries/engine.ts eventSource) */ source?: TokenOrDocument | Actor.Implementation, /** A near rule's creature (the one beside its holder): `near` */ near?: TokenDocument.Implementation, }): any
```

The data a condition is evaluated against (`evalCondition`): roll data of the activity, item or actor, plus the target, workflow, effect, combat and creature details; other modules add theirs on `midi-qol.conditionData`. Stored as the workflow's `conditionData` when one is given.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `data` | `{ workflow?: Workflow, target?: TokenOrDocument \| Actor \| string, actor?: Actor.Implementation \| null, item?: Item \| string, extraData?: an…` | `workflow`: the use; `actor`, `item`, `activity`, `token`, `tokenUuid`: the user and what it uses (a workflow supplies them); `target`, `targetUuid`: the creature the condition is about; `effect`: the effect the condition is on; `self`: whose condition it is, when not the user's; `origin`: whose use applied `effect`; `extraData`: merged in; `options`: kept as `options` |

**Returns** `any`

Defined in `module/utils.ts:5817`

### createDamageDetail

```ts
createDamageDetail(options: { roll: Roll | Roll[]; activity: Activity | null; defaultType: string; }): DamageDescription[]
```

Damage details from damage rolls, as dnd5e aggregates them by type and properties. A roll without a type takes the activity's first damage type, else `defaultType`; damage values below 0 count as 0 (healing keeps its sign).

**Parameters**

| Name | Type | Description |
|---|---|---|
| `options` | `{ roll: Roll \| Roll[]; activity: Activity \| null; defaultType: string; }` | `roll`: the damage roll or rolls; `activity`: supplies the default type; `defaultType`: the type when the activity has none |

**Returns** `DamageDescription[]`

Defined in `module/utils.ts:151`

### createEffects

```ts
createEffects(data: { actorUuid: string, effects: ActiveEffect.CreateData[], options: { keepId: boolean } }): Promise<any>
```

Creates effects on an actor, as the GM. Returns false, logging an error, without an actor UUID or effects.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `data` | `{ actorUuid: string, effects: ActiveEffect.CreateData[], options: { keepId: boolean } }` | `actorUuid`: the actor; `effects`: the effects' data; `options`: creation options (default `{ keepId: true }`) |

**Returns** `Promise<any>`

Defined in `midi-qol.ts:1743`

### cueForViewer

```ts
cueForViewer(cue: Cue, user: User.Implementation): Cue | undefined
```

A cue as `user` may know it, undefined if they get none (a private use's). A hidden source is left out unless they may learn a hidden attacker; a hidden target is left out unless they own it; a target's damage by type (its resistances) and its hit points lost or gained only where the reveal policy lets them learn those.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `cue` | `Cue` | the cue as raised |
| `user` | `User.Implementation` | the user it is cut down for; a GM gets it whole |

**Returns** `Cue | undefined`

Defined in `module/lib/cues.ts:206`

### debug

```ts
debug(...args: any[]): void
```

Logs to the console with midi's prefix, only when midi's debug level is debug or all.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `...args` | `any[]` | what to log |

**Returns** `void`

Defined in `midi-qol.ts:264`

### decodeWorkflowOptions

```ts
decodeWorkflowOptions(options: T): T
```

For receiving: registered namespaces are rebuilt through their model.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `options` | `T` | the workflowOptions as received; not changed, a copy is returned when a namespace is converted |

**Returns** `T`

Defined in `module/lib/workflowOptionsCodec.ts:101`

### displayDSNForRoll

```ts
displayDSNForRoll(rolls?: Roll | Roll[], rollType?: string, defaultRollMode?: string, saveDisplay?: string, actor?: Actor.Implementation | null): Promise<void>
```

Show rolls with Dice So Nice, if enabled, then mark their dice as shown so the chat message doesn't throw them again. Dice already shown are skipped; who sees them follows the message mode and, for a GM, midi's dice display settings.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `rolls?` | `Roll \| Roll[]` | the roll or rolls |
| `rollType?` | `string` | "attackRoll", "attackRollD20" (only the d20 shown), "damageRoll", "save" or "check": picks the GM setting that applies |
| `defaultRollMode?` | `string` | the message mode; default the core setting |
| `saveDisplay?` | `string` | for a save or check, an Auto Check Saves value used instead of the setting |
| `actor?` | `Actor.Implementation \| null` | whose dice appearance is used and whose NPC rolls Dice So Nice may hide; default the rolls' card's speaker |

**Returns** `Promise<void>`

Defined in `module/utils.ts:7257`

### doConcentrationCheck

```ts
doConcentrationCheck(actor: Actor.Implementation, saveDC: number): Promise<any>
```

Make the actor roll a concentration saving throw, as a use of a temporary item; when the save fails (or the actor is at 0 hit points) and Remove Concentration is set, its concentration ends.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` | the concentrating actor |
| `saveDC` | `number` | the save's DC |

**Returns** `Promise<any>`: the check's workflow, or undefined when the use failed

Defined in `module/utils.ts:7160`

### doOverTimeEffect

```ts
doOverTimeEffect(actor: Actor.Implementation, effect: ActiveEffect.Implementation, startTurn?: boolean, options?: any): Promise<any>
```

Run an effect's over-time entries now (MidiQOL.doOverTimeEffect): its turn start's (`startTurn`) or turn end's, or, with `isActionSave`, the answer to a roll from an action save's card (`saveToUse`, `rollFlags`). Runs on the GM.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` | the actor with the effect |
| `effect` | `ActiveEffect.Implementation` | the only effect whose over-time entries run |
| `startTurn?` | `boolean` | true runs the turn start's entries, false the turn end's. Default `true` |
| `options?` | `any` | `isActionSave`: answer an action save; `saveToUse`: the roll made; `rollFlags`: that roll's flags. Default `{ saveToUse: undefined, rollFlags: undefined, isActionSave: false }` |

**Returns** `Promise<any>`

Defined in `module/utils.ts:1527`

### drawnMagicSight

```ts
drawnMagicSight(): Record<string, { tokens: number; shapes: number }>
```

For tests: the uuids of the Magic Sight effects drawn on this client, with each one's ring and band counts.

**Returns** `Record<string, { tokens: number; shapes: number }>`

Defined in `module/magicSight.ts:133`

### encodeWorkflowOptions

```ts
encodeWorkflowOptions(options: T): T
```

For sending or persisting: registered namespaces become their JSON-safe model source.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `options` | `T` | a use's workflowOptions; not changed, a copy is returned when a namespace is converted |

**Returns** `T`

Defined in `module/lib/workflowOptionsCodec.ts:96`

### evalAllConditions

```ts
evalAllConditions(actorRef: TokenOrDocument | Actor | string, flag: string, conditionData: any, errorReturn?: any): any
```

Evaluate a flag's value from each of the actor's applied effects that set it (or the actor's own value when none does), returning the last truthy result. The result and the effects giving it are recorded under `flags.midi.evaluated`.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actorRef` | `TokenOrDocument \| Actor \| string` | the actor, its token, or a uuid |
| `flag` | `string` | the full key, e.g. `flags.midi-qol.advantage.attack.all` |
| `conditionData` | `any` | the data the values are evaluated against (`createConditionData`) |
| `errorReturn?` | `any` | the result when nothing is truthy, there is no actor, or a value fails to evaluate. Default `false` |

**Returns** `any`

Defined in `module/utils.ts:6046`

### evalCondition

```ts
evalCondition(condition: string | number | boolean | undefined, conditionData: any, options?: any): any | Promise<any>
```

Evaluate a condition expression against condition data, after replacing `@` references (missing ones read 0). A number or boolean is returned as it is.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `condition` | `string \| number \| boolean \| undefined` | the expression |
| `conditionData` | `any` | the data it reads (`createConditionData`) |
| `options?` | `any` | `errorReturn`: the result for an empty condition or an error; `async`: evaluate asynchronously and return a promise. Default `{ errorReturn: false, async: false }` |

**Returns** `any | Promise<any>`

Defined in `module/utils.ts:6159`

### exportSettingsToJSON

```ts
exportSettingsToJSON(): void
```

Save midi's settings (`collectSettingData`) and the modules' versions to `fvtt-midi-qol-settings.json`.

**Returns** `void`

Defined in `module/settings.ts:424`

### fetchParams

```ts
fetchParams(): void
```

Re-read midi's settings from the game settings into `configSettings` and the other setting values, filling defaults and migrating old values.

**Returns** `void`

Defined in `module/settings.ts:629`

### fillRulesText

```ts
fillRulesText(item: Item.Implementation, options?: { notify?: boolean | undefined; }): Promise<Match | undefined>
```

Fill one item's rules text; returns the match found, or undefined (nothing changed).

**Parameters**

| Name | Type | Description |
|---|---|---|
| `item` | `Item.Implementation` | an item whose description says it has no rules text; any other is left alone |
| `options?` | `{ notify?: boolean \| undefined; }` | `notify`: tell the user what was filled, or that nothing was found. Default `{}` |

**Returns** `Promise<Match | undefined>`

Defined in `module/lib/rulesText.ts:69`

### findNearby

```ts
findNearby(disposition: number | string | null | Array<string | number>, tokenRef: Token.Implementation | string, distance: number, options?: FindNearbyOptions): Token[]
```

Tokens within `distance` of a token.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `disposition` | `number \| string \| null \| Array<string \| number>` | A CONST.TOKEN_DISPOSITIONS value, a localized name (Friendly, Neutral, Hostile, Secret, all), an array of either, or null for any |
| `tokenRef` | `Token.Implementation \| string` | The token or its UUID |
| `distance` | `number` | In scene units |
| `options?` | `FindNearbyOptions` | maxSize (width * height); includeIncapacitated; canSee: the found token must sense this one; isSeen: this token must sense it; includeToken; relative (default true): the disposition is relative to the token's, so HOSTILE from a hostile token finds friendly ones. Default `{ includeIncapacitated: false, canSee: false, isSeen: false, includeToken: false, relative: true }` |

**Returns** `Token[]`

Defined in `module/utils.ts:3790`

### findNearbyCount

```ts
findNearbyCount(disposition: number | string | null | Array<string | number>, token: Token.Implementation | string, distance: number, options?: FindNearbyOptions): number
```

How many tokens `findNearby` finds.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `disposition` | `number \| string \| null \| Array<string \| number>` | as for `findNearby`: a disposition, its localized name, an array of either, or null for any |
| `token` | `Token.Implementation \| string` | the token searched around, or its uuid |
| `distance` | `number` | in scene units |
| `options?` | `FindNearbyOptions` | as for `findNearby`. Default `{ includeIncapacitated: false, canSee: false, isSeen: false, includeToken: false, relative: true }` |

**Returns** `number`

Defined in `module/utils.ts:3766`

### fromUuidSync

```ts
fromUuidSync(uuid: FromUuidValidate<ConcreteDocument, Uuid> | null | undefined, options?: FromUuidSyncOptions): (__UnsetDocument extends ConcreteDocument ? FromUuid<Uuid> : ConcreteDocument) | AnyObject | null
```

Retrieve a Document by its Universally Unique Identifier (uuid) synchronously. If the uuid resolves to a compendium document, that document's index entry will be returned instead.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `uuid` | `FromUuidValidate<ConcreteDocument, Uuid> \| null \| undefined` | The uuid of the Document to retrieve. |
| `options?` | `FromUuidSyncOptions` | Options to configure how a UUID is resolved. |

**Returns** `(__UnsetDocument extends ConcreteDocument ? FromUuid<Uuid> : ConcreteDocument) | AnyObject | null`: The Document or its index entry if it resides in a Compendium, otherwise null.

Defined in `midi-qol.ts:485`

### getActorWoundedSemaphore

```ts
getActorWoundedSemaphore(actorUuid: string | null): foundry.utils.Semaphore
```

The one-at-a-time semaphore midi runs an actor's wounded, unconscious and dead status work through; created when first asked for.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actorUuid` | `string \| null` | the actor's uuid |

**Returns** `foundry.utils.Semaphore`

Defined in `module/patching.ts:75`

### getCachedChatMessage

```ts
getCachedChatMessage(uuid: string | undefined | null): ChatMessage<"base" | ModuleSubType | "midi-qol.damage" | "midi-qol.note"> | undefined
```

A card as it will be once its changes are written: the stored card when nothing waiting changes it (most changes re-state what it has: every display passes all the rolls), else a copy with them

**Parameters**

| Name | Type | Description |
|---|---|---|
| `uuid` | `string \| undefined \| null` | the chat message's uuid; none gives undefined |

**Returns** `ChatMessage<"base" | ModuleSubType | "midi-qol.damage" | "midi-qol.note"> | undefined`

Defined in `module/utils.ts:7969`

### getChanges

```ts
getChanges(actorOrItem: Actor.Implementation | Item.Implementation, key: string): any[]
```

Copies of the changes in a document's own effects whose key contains `key`, each with its `effect`, sorted by key. An actor's list leaves out its items' transfer effects.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actorOrItem` | `Actor.Implementation \| Item.Implementation` | the actor or item whose effects are read |
| `key` | `string` | text the change key must contain |

**Returns** `any[]`

Defined in `module/utils.ts:6920`

### getCheckRollModeFor

```ts
getCheckRollModeFor(abilityId: string): "gm" | "blind" | "public"
```

The message mode a check is rolled with: blind when the `rollChecksBlind` setting lists the ability (or all), else gm, or public when `autoCheckSaves` is allShow

**Parameters**

| Name | Type | Description |
|---|---|---|
| `abilityId` | `string` | the check's ability |

**Returns** `"gm" | "blind" | "public"`

Defined in `module/utils.ts:8341`

### getConcentrationEffect

```ts
getConcentrationEffect(actor?: Actor.Implementation | null, itemRef?: Item.Implementation | string): ActiveEffect.Implementation | undefined
```

The actor's concentration effect, for `itemRef` (an item, its uuid or its name) if given; undefined if none

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor?` | `Actor.Implementation \| null` | the concentrating actor; none gives undefined |
| `itemRef?` | `Item.Implementation \| string` | limits the answer to concentration on this item; a name is looked up among the items concentrated on |

**Returns** `ActiveEffect.Implementation | undefined`

Defined in `module/utils.ts:5330`

### getCoverBonus

```ts
getCoverBonus(attacker: TokenOrDocument, target: TokenOrDocument, activity?: Activity): number
```

A target's effective cover bonus: the higher of dnd5e's status cover and the cover module's

**Parameters**

| Name | Type | Description |
|---|---|---|
| `attacker` | `TokenOrDocument` | the attacking token |
| `target` | `TokenOrDocument` | the token whose cover is wanted |
| `activity?` | `Activity` | the attacking activity, passed to the cover service; an Item is ignored |

**Returns** `number`

Defined in `module/utils.ts:3314`

### getDistance

```ts
getDistance(t1: any, t2: any, options?: DistanceOptions): number
```

-1 when walls block; UNMEASURABLE_DISTANCE (Infinity) when the tokens can't be measured (measureTokens says why). Asks the distance service's provider.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `t1` | `any` | the token measured from |
| `t2` | `any` | the token measured to |
| `options?` | `DistanceOptions` | `wallsBlock`: -1 when walls block; `includeCover`: include cover calculations; `includeElevation`: count the height difference. Default `{}` |

**Returns** `number`

Defined in `module/services/distance/service.ts:55`

### getItemFromEffectOrigin

```ts
getItemFromEffectOrigin(origin: string, alreadyVisited?: string[], bearer?: Actor.Implementation | null): Item.Implementation | undefined
```

The item an effect's origin leads to. `bearer`: the actor with the effect, whose own copy stands in for an origin left inside the compendium it was imported from.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `origin` | `string` | the origin uuid: an item's, or an activity's or effect's, which is followed to its item |
| `alreadyVisited?` | `string[]` | origins already followed; one met again gives undefined, so a loop of origins ends. Default `[]` |
| `bearer?` | `Actor.Implementation \| null` | the actor with the effect; its item with the same id answers for a compendium origin |

**Returns** `Item.Implementation | undefined`

Defined in `module/utils.ts:8459`

### getSaveRollModeFor

```ts
getSaveRollModeFor(abilityId: string): "gm" | "blind" | "public"
```

The message mode a save is rolled with: blind when the `rollSavesBlind` setting lists the ability (or all), else gm, or public when `autoCheckSaves` is allShow

**Parameters**

| Name | Type | Description |
|---|---|---|
| `abilityId` | `string` | the save's ability |

**Returns** `"gm" | "blind" | "public"`

Defined in `module/utils.ts:8330`

### getTokenDocument

```ts
getTokenDocument(tokenRef?: Actor.Implementation | TokenOrDocument | string | null): TokenDocument.Implementation | undefined
```

Legacy (MidiQOL.getTokenDocument): midi's code uses tokenFor

**Parameters**

| Name | Type | Description |
|---|---|---|
| `tokenRef?` | `Actor.Implementation \| TokenOrDocument \| string \| null` | an actor, a token, a token document or a uuid, as tokenFor takes |

**Returns** `TokenDocument.Implementation | undefined`

Defined in `module/utils.ts:7471`

### getTokenForActor

```ts
getTokenForActor(actor?: Actor.Implementation | null): Token.Implementation | undefined
```

Legacy (workflow.token, MidiQOL.getTokenForActor): the actor's canvas Token, or midi's stand-in when none is drawn.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor?` | `Actor.Implementation \| null` | the actor whose token is wanted |

**Returns** `Token.Implementation | undefined`

Defined in `module/utils.ts:186`

### getTokenForActorAsSet

```ts
getTokenForActorAsSet(actor: Actor.Implementation): Set<Token.Implementation>
```

The actor's canvas Token (or midi's stand-in when none is drawn) as a one-member set; an empty set when there is neither.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` | the actor whose token is wanted |

**Returns** `Set<Token.Implementation>`

Defined in `module/utils.ts:194`

### getTokenPlayerName

```ts
getTokenPlayerName(token: TokenOrDocument, checkGM?: boolean): string | undefined
```

The name the current user is shown for a token, as `getTokenPlayerNameForUser` gives it.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `token` | `TokenOrDocument` | the token named |
| `checkGM?` | `boolean` | a GM gets the token's own name. Default `false` |

**Returns** `string | undefined`

Defined in `module/utils.ts:3697`

### getTokenPlayerNameForUser

```ts
getTokenPlayerNameForUser(user: User.Implementation, token: TokenOrDocument, checkGM?: boolean): string | undefined
```

The name a user is shown for a token: hidden as the token names service hides it, else the token's name. With no token, the current user's name.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `user` | `User.Implementation` | the user who sees the name |
| `token` | `TokenOrDocument` | the token named |
| `checkGM?` | `boolean` | a GM gets the token's own name. Default `false` |

**Returns** `string | undefined`

Defined in `module/utils.ts:3708`

### getTraitMult

```ts
getTraitMult(actor: Actor.Implementation, dmgTypeString: string, item: Item.Implementation, damageProperties?: string[]): number
```

The actor's damage multiplier for a damage type; 1 (healing -1) when damage immunities are not checked.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` | the creature taking the damage, whose immunities, resistances and vulnerabilities are read |
| `dmgTypeString` | `string` | a damage or healing type, by key or label |
| `item` | `Item.Implementation` | the item doing the damage: its type and properties decide magical, silvered, adamantine and bypasses |
| `damageProperties?` | `string[]` | the damage's own properties: `mgc`, `sil` and `ada` count as the item's do. Default `[]` |

**Returns** `number`

Defined in `module/utils.ts:207`

### getUndoQueue

```ts
getUndoQueue(): UndoData[]
```

This client's undo queue, most recent use first; filled only on the GM's client.

**Returns** `UndoData[]`

Defined in `module/undo.ts:213`

### getVitalityItem

```ts
getVitalityItem(actor: Actor.Implementation | null | undefined): Item.Implementation | undefined
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation \| null \| undefined` |  |

**Returns** `Item.Implementation | undefined`

Defined in `module/utils.ts:2717`

### getVitalityMax

```ts
getVitalityMax(actor: Actor.Implementation | null | undefined): number | undefined
```

The actor's maximum vitality; undefined without a vitality item

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation \| null \| undefined` | the actor whose vitality is read; none gives undefined |

**Returns** `number | undefined`

Defined in `module/utils.ts:2741`

### getVitalityValue

```ts
getVitalityValue(actor: Actor.Implementation | null | undefined): number | undefined
```

The actor's current vitality; undefined without a vitality item

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation \| null \| undefined` | the actor whose vitality is read; none gives undefined |

**Returns** `number | undefined`

Defined in `module/utils.ts:2728`

### hasCondition

```ts
hasCondition(actorRef: Actor.Implementation | TokenOrDocument | string | undefined | null, condition: string): 0 | 1
```

1 when the actor has a status, 0 when not or when it is immune to that condition. Some names also match their core special status ("dead" matches defeated, "flying" fly, "hiding" hidden).

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actorRef` | `Actor.Implementation \| TokenOrDocument \| string \| undefined \| null` | the actor, its token, or a uuid |
| `condition` | `string` | a status id |

**Returns** `0 | 1`

Defined in `module/utils.ts:3876`

### hasUsedAction

```ts
hasUsedAction(actor: Actor.Implementation): boolean
```

Whether the actor has no action left (the economy ledger's action budget is spent).

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` | the actor checked |

**Returns** `boolean`

Defined in `module/utils.ts:6313`

### hasUsedBonusAction

```ts
hasUsedBonusAction(actor: Actor.Implementation): boolean
```

Whether the actor has no bonus action left (the economy ledger's bonus action budget is spent).

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` | the actor checked |

**Returns** `boolean`

Defined in `module/utils.ts:6371`

### hasUsedReaction

```ts
hasUsedReaction(actor: Actor.Implementation): boolean
```

Whether the actor has no reaction left (the economy ledger's reaction budget is spent).

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` | the actor checked |

**Returns** `boolean`

Defined in `module/utils.ts:6321`

### hasVitalitySystem

```ts
hasVitalitySystem(actor: Actor.Implementation | null | undefined): boolean
```

Whether the actor has a vitality item

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation \| null \| undefined` | the actor to check; none gives false |

**Returns** `boolean`

Defined in `module/utils.ts:2754`

### highlightTokens

```ts
highlightTokens(tokens: Iterable<Token.Implementation>, options?: TokenHighlightOptions): TokenHighlight
```

Draws pulsing rings around tokens, seen only by this client, until `remove()` or the canvas is torn down.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `tokens` | `Iterable<Token.Implementation>` | the tokens to ring |
| `options?` | `TokenHighlightOptions` | `color`: the ring colour, default the user's. Default `{}` |

**Returns** `TokenHighlight`

Defined in `module/lib/tokenHighlight.ts:18`

### importSettingsFromJSON

```ts
importSettingsFromJSON(json: any): Promise<void>
```

Set midi's world settings from a settings export (or a TroubleShooter export), migrating older formats. Lists saved modules that are inactive or older here, and asks for a reload when a setting needs one.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `json` | `any` | the export, as an object or its JSON text |

**Returns** `Promise<void>`

Defined in `module/settings.ts:526`

### isEphemeralToken

```ts
isEphemeralToken(token: TokenDocument.Implementation | null | undefined): boolean
```

Whether the document is midi's in-memory stand-in for an actor with no usable token

**Parameters**

| Name | Type | Description |
|---|---|---|
| `token` | `TokenDocument.Implementation \| null \| undefined` | the TokenDocument to test |

**Returns** `boolean`

Defined in `module/lib/tokenResolver.ts:38`

### isRangeCheckable

```ts
isRangeCheckable(activity: Activity): boolean
```

Whether range rules apply to an attack: a ranged attack, or a thrown melee weapon. Shared so the decision to check and the meaning of a failure agree.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `activity` | `Activity` | the activity used: its action type and its item's thrown property are read |

**Returns** `boolean`

Defined in `module/utils.ts:3185`

### isRunning

```ts
isRunning(): boolean
```

midi is active and finished its setup (after `midi-qol.midiReady`). An enabled module may still not be running.

**Returns** `boolean`

Defined in `module/api/contract.ts:12`

### isTargetable

```ts
isTargetable(target: TokenOrDocument, options?: { standIns?: boolean, activity?: Activity }): boolean
```

Whether a token can be a target. An object's stand-in (hidden, standing in for a door or tile) counts for an explicit target list (`standIns`: the user's targets, a use's targets) and for a use that can target objects (`activity`: its target affects objects, or an attack under the attack-objects rule); not for a scan with neither (nearby creatures, flanking, another module's aura), so it isn't picked up as a creature. MidiQOL.isTargetable(token, { activity })

**Parameters**

| Name | Type | Description |
|---|---|---|
| `target` | `TokenOrDocument` | the token or token document to check |
| `options?` | `{ standIns?: boolean, activity?: Activity }` | `standIns`: accept an object's stand-in; `activity`: the use, which accepts one when it can target objects. Default `{}` |

**Returns** `boolean`

Defined in `module/utils.ts:7413`

### log

```ts
log(...args: any[]): void
```

Logs to the console with midi's prefix.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `...args` | `any[]` | what to log |

**Returns** `void`

Defined in `midi-qol.ts:269`

### measureTokens

```ts
measureTokens(t1: unknown, t2: unknown, options?: DistanceOptions): TokenMeasure
```

The distance between two tokens (Tokens, TokenDocuments or uuids), as getDistance measures it, or why it can't be

**Parameters**

| Name | Type | Description |
|---|---|---|
| `t1` | `unknown` | the token measured from |
| `t2` | `unknown` | the token measured to |
| `options?` | `DistanceOptions` | `wallsBlock`: blocked when walls block; `includeCover`: include cover calculations; `includeElevation`: count the height difference. Default `{}` |

**Returns** `TokenMeasure`

Defined in `module/services/distance/service.ts:41`

### midiRenderAttackRoll

```ts
midiRenderAttackRoll(roll: Roll, options?: any): Promise<string>
```

An attack roll's HTML as midi's chat card shows it: total, breakdown tooltip and the reasons for its bonuses and advantage.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `roll` | `Roll` | the attack roll |
| `options?` | `any` | `flavor`: replaces the roll's flavour; the roll formula is shown in the tooltip when the setting says so |

**Returns** `Promise<string>`

Defined in `module/utils.ts:6664`

### midiRenderBonusDamageRoll

```ts
midiRenderBonusDamageRoll(roll: Roll, options?: any): Promise<string>
```

A bonus damage roll's HTML as midi's chat card shows it; resolves to the HTML.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `roll` | `Roll` | the bonus damage roll |
| `options?` | `any` | `flavor`: replaces the roll's flavour |

**Returns** `Promise<string>`

Defined in `module/utils.ts:6695`

### midiRenderDamageRoll

```ts
midiRenderDamageRoll(roll: Roll, options?: any): Promise<string>
```

A damage roll's HTML as midi's chat card shows it.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `roll` | `Roll` | the damage roll |
| `options?` | `any` | `flavor`: replaces the roll's flavour |

**Returns** `Promise<string>`

Defined in `module/utils.ts:6674`

### midiRenderOtherDamageRoll

```ts
midiRenderOtherDamageRoll(roll: Roll, options?: any): Promise<string>
```

An other damage roll's HTML as midi's chat card shows it; resolves to the HTML.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `roll` | `Roll` | the other damage roll |
| `options?` | `any` | `flavor`: replaces the roll's flavour |

**Returns** `Promise<string>`

Defined in `module/utils.ts:6685`

### midiRenderRoll

```ts
midiRenderRoll(roll: Roll): Promise<string>
```

A roll's HTML as core renders it.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `roll` | `Roll` | the roll |

**Returns** `Promise<string>`

Defined in `module/utils.ts:6656`

### modifyDamageBy

```ts
modifyDamageBy(options: { damageItem: DamageListEntry; value: number; multiplier: number; type: string; reason?: string; }): {}
```

Modifies the provided damageItem! For use during the isDamaged macro passes.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `options` | `{ damageItem: DamageListEntry; value: number; multiplier: number; type: string; reason?: string; }` | `damageItem`: the target's damage entry; `value`: the amount added to it (0 adds nothing); `multiplier`: recorded as the added damage's active multiplier; `type`: its damage type; `reason`: text added to the entry's details |

**Returns** `{}`

Defined in `module/utils.ts:117`

### moveToken

```ts
moveToken(tokenRef: TokenOrDocument | string, newCenter: { x: number, y: number, elevation?: number, level?: string }, options?: MoveTokenOptions): Promise<any>
```

Moves a token, as the GM, so its centre lands at a point (snapped as the token snaps). Does nothing for a token that can't be found.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `tokenRef` | `TokenOrDocument \| string` | the token, its document or UUID |
| `newCenter` | `{ x: number, y: number, elevation?: number, level?: string }` | the destination centre in canvas pixels, with an optional elevation and level |
| `options?` | `MoveTokenOptions` | how it moves: animate, teleport, ignore walls or tokens, rotate, the movement action (default "forced") |

**Returns** `Promise<any>`

Defined in `midi-qol.ts:1711`

### moveTokenAwayFromPoint

```ts
moveTokenAwayFromPoint(targetRef: TokenOrDocument | string, distance: number, point: { x: number, y: number }, options?: MoveTokenOptions): Promise<any>
```

Pushes a token, as the GM, a distance further along the line from a point through its centre. Does nothing without a token, point or distance.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `targetRef` | `TokenOrDocument \| string` | the token, its document or UUID |
| `distance` | `number` | how far, in scene distance units |
| `point` | `{ x: number, y: number }` | the point it is pushed away from, in canvas pixels |
| `options?` | `MoveTokenOptions` | how it moves, as for `moveToken` |

**Returns** `Promise<any>`

Defined in `midi-qol.ts:1723`

### MQfromActorUuid

```ts
MQfromActorUuid(uuid?: string): Actor.Implementation | null
```

The actor an actor or token uuid names (a token's actor for a token); null for anything else.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `uuid?` | `string` | an actor or token uuid |

**Returns** `Actor.Implementation | null`

Defined in `module/utils.ts:4078`

### MQfromUuid

```ts
MQfromUuid(uuid: FromUuidValidate<ConcreteDocument, Uuid> | null | undefined, options?: FromUuidSyncOptions): (__UnsetDocument extends ConcreteDocument ? FromUuid<Uuid> : ConcreteDocument) | AnyObject | null
```

Retrieve a Document by its Universally Unique Identifier (uuid) synchronously. If the uuid resolves to a compendium document, that document's index entry will be returned instead.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `uuid` | `FromUuidValidate<ConcreteDocument, Uuid> \| null \| undefined` | The uuid of the Document to retrieve. |
| `options?` | `FromUuidSyncOptions` | Options to configure how a UUID is resolved. |

**Returns** `(__UnsetDocument extends ConcreteDocument ? FromUuid<Uuid> : ConcreteDocument) | AnyObject | null`: The Document or its index entry if it resides in a Compendium, otherwise null.

Defined in `midi-qol.ts:554`

### outcomes

```ts
outcomes(workflow: Workflow): Map<string, TargetOutcome>
```

Each target's outcome, by TokenDocument uuid

**Parameters**

| Name | Type | Description |
|---|---|---|
| `workflow` | `Workflow` | the use whose targets are reported |

**Returns** `Map<string, TargetOutcome>`

Defined in `module/lib/outcomes.ts:92`

### pickEffect

```ts
pickEffect(actor: Actor.Implementation | undefined, effects: E[], options?: { content?: string, timeout?: number }): Promise<E | undefined>
```

One of the effects, asked of the actor's player (else the GM) as image buttons with the player save countdown (MidiQOL.pickEffect); undefined when closed or not answered

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation \| undefined` | the creature whose choice it is |
| `effects` | `E[]` | those offered |
| `options?` | `{ content?: string, timeout?: number }` | `content`: a line above the buttons; `timeout`: seconds (default the player save time-out). Default `{}` |

**Returns** `Promise<E | undefined>`

Defined in `module/utils.ts:4845`

### planTeleport

```ts
planTeleport(activity: TeleportingActivity, options?: { message?: ChatMessage.Implementation, workflow?: Workflow, listed?: Token.Implementation[] }): Promise<TeleportResult[] | null | undefined>
```

Teleport the movers: those planned by their owner move as dnd5e moves them; the others go where the user picks, within 5 ft of the caster's destination (casterAndTargets) or within the teleport distance of the caster (targets), and a GM moves those the user doesn't own. dnd5e's and midi's teleport hooks and midi's preTeleport/postTeleport on-use passes run as for dnd5e's own planning. A use's `midiOptions.teleport` destinations replace the planning and picking.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `activity` | `TeleportingActivity` | the teleport activity used |
| `options?` | `{ message?: ChatMessage.Implementation, workflow?: Workflow, listed?: Token.Implementation[] }` | `message`: the use's card; `workflow`: the use's workflow (default: the message's); `listed`: the tokens the card's targets list shows, in place of the workflow's targets. Default `{}` |

**Returns** `Promise<TeleportResult[] | null | undefined>`

Defined in `module/activities/teleport.ts:163`

### playerFor

```ts
playerFor(target?: TokenOrDocument | null): User | null | undefined
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `target?` | `TokenOrDocument \| null` |  |

**Returns** `User | null | undefined`

Defined in `module/utils.ts:4854`

### playerForActor

```ts
playerForActor(actor?: Actor | null): User | undefined
```

The user who acts for an actor: a player whose character it is or who owns it, active ones first; else the active GM.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor?` | `Actor \| null` | the actor; none gives undefined |

**Returns** `User | undefined`

Defined in `module/utils.ts:4873`

### preview

```ts
preview(activity: Activity, targets?: Iterable<Token.Implementation | TokenDocument.Implementation>, options?: PreviewOptions): Promise<UsePreview>
```

What a use of `activity` against `targets` would do, without making it (MidiQOL.preview)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `activity` | `Activity` | the activity that would be used |
| `targets?` | `Iterable<Token.Implementation \| TokenDocument.Implementation>` | the tokens or token documents it would target; the first is the one the issues are checked against. Default `[]` |
| `options?` | `PreviewOptions` | `token`: the attacker's token, else the activity's actor's. Default `{}` |

**Returns** `Promise<UsePreview>`

Defined in `module/lib/preview.ts:102`

### processWoundedStatus

```ts
processWoundedStatus(actor: Actor.Implementation): Promise<void>
```

Wounded/dead status from the actor's current HP and vitality. The caller must hold the actor's semaphore (getActorWoundedSemaphore).

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` | the actor whose statuses are brought up to date |

**Returns** `Promise<void>`

Defined in `module/patching.ts:475`

### queueActorEffects

```ts
queueActorEffects(actor: Actor.Implementation, fn: () => Promise<T>): Promise<T>
```

Runs `fn` after midi's earlier fixed-id effect changes for the actor (concurrent ones fail). `fn` must not queue for the same actor.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` | the actor whose queue is used |
| `fn` | `() => Promise<T>` | the effect change to run; its result, or its error, is the caller's |

**Returns** `Promise<T>`

Defined in `module/utils.ts:8661`

### raceOrType

```ts
raceOrType(entity: TokenOrDocument | Actor | string): string
```

A creature's race or species name in lower case, else its type (dnd5e's `details.type.value`); "" for none.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `entity` | `TokenOrDocument \| Actor \| string` | the actor, its token, or a uuid |

**Returns** `string`

Defined in `module/utils.ts:5539`

### reactionDialog

```ts
reactionDialog(actor: Actor.Implementation, triggerTokenUuid: string | undefined, reactionActivities: Activity[], rollFlavor: string, triggerType: string, options?: any): Promise<unknown>
```

Ask on this client which of an actor's reactions (and response offers) to take, and use a chosen activity here, targeting the trigger's token (or the actor's own for a self reaction).

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` | the reacting actor |
| `triggerTokenUuid` | `string \| undefined` | the token whose action triggered the reaction |
| `reactionActivities` | `Activity[]` | the activities offered |
| `rollFlavor` | `string` | text shown in the dialog |
| `triggerType` | `string` | the reaction trigger, recorded on the reaction's use |
| `options?` | `any` | `timeout`: seconds to answer (default the reaction timeout setting); `tokenUuid`: the reacting token; `reactionOffers`: response offers listed too; `workflow`: the triggering use; the rest go into the reaction's `midiOptions`. Default `{}` |

**Returns** `Promise<unknown>`: `{ name: "None" }` when nothing is taken; else the used activity's `name`, `uuid`, `itemName` and `itemUuid`, with `offerKey`/`offerKeys` for chosen offers

Defined in `module/utils.ts:4989`

### refreshTokenVisuals

```ts
refreshTokenVisuals(token: TokenDocument.Implementation, force?: boolean): Promise<unknown>
```

Bring `token` up to date; `force`: even when nothing seems to have changed (it was redrawn)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `token` | `TokenDocument.Implementation` | the token whose visuals are shown |
| `force?` | `boolean` | show them even when they are what was last shown. Default `false` |

**Returns** `Promise<unknown>`

Defined in `module/services/tokenVisuals/service.ts:145`

### registerActivityPolicy

```ts
registerActivityPolicy(type: string, policy: Partial<ActivityPolicy>): void
```

For a module's own activity type: how midi treats it. Merged over what is registered.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `type` | `string` | the activity type |
| `policy` | `Partial<ActivityPolicy>` | the policy fields set for it |

**Returns** `void`

Defined in `module/activities/activityPrototype.ts:69`

### registerCardAction

```ts
registerCardAction(action: string, handler: CardActionHandler, options?: { types?: string[], whenAbsent?: boolean, priority?: number }): void
```

A handler for a card button's action; `types` limits it to those activity types. Register at init or later.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `action` | `string` | the button's action name |
| `handler` | `CardActionHandler` | called as dnd5e's card action handlers, with `next` to hand the click on |
| `options?` | `{ types?: string[], whenAbsent?: boolean, priority?: number }` | `types`: the activity types it is for (default: all); `whenAbsent`: only fills an action nothing else handles; `priority`: higher is asked first. Default `{}` |

**Returns** `void`

Defined in `module/activities/cardActions.ts:33`

### registerCardButtonRule

```ts
registerCardButtonRule(action: string, id: string, rule: CardButtonRule, options?: RegistryOptions): void
```

A hide rule for the card buttons with `action` (another module's own button, or one of midi's). Rules for an action are asked before midi's own rule, higher priority first, then in registration order; the first answer that is not undefined decides. Not asked once the card's buttons are all removed (a finished use).

**Parameters**

| Name | Type | Description |
|---|---|---|
| `action` | `string` | the buttons' action name |
| `id` | `string` | the rule's id; a rule that throws is reported under it |
| `rule` | `CardButtonRule` | true hides the button, false shows it, undefined leaves it to the next rule |
| `options?` | `RegistryOptions` | `priority`: higher is asked first; `available`: false leaves the rule out. Default `{}` |

**Returns** `void`

Defined in `module/activities/usageButtons.ts:102`

### registerCardNoteRenderer

```ts
registerCardNoteRenderer(kind: string, renderer: CardNoteRenderer): void
```

Registers how card notes of a kind are drawn, replacing any renderer registered for it.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `kind` | `string` | the notes' `kind` |
| `renderer` | `CardNoteRenderer` | gives a note's HTML for this viewer from its card, data and messages |

**Returns** `void`

Defined in `module/ChatClasses/CardNoteMessage.ts:41`

### registerWorkflowOptionsSchema

```ts
registerWorkflowOptionsSchema(namespace: string, schema: ModelClass | (() => FieldMap) | "json"): void
```

Declare the data a module keeps under `workflowOptions.<namespace>`: a DataModel class or a schema function, or "json" for an open store of any keys (CAT's `workflowOptions.cat`): its plain data is kept, while documents, other class instances and functions stay per-use.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `namespace` | `string` | the key under `workflowOptions` the module's data is kept at |
| `schema` | `ModelClass \| (() => FieldMap) \| "json"` | a DataModel class, a function returning the fields of one, or "json" |

**Returns** `void`

Defined in `module/lib/workflowOptionsCodec.ts:28`

### removeActionUsed

```ts
removeActionUsed(actor: Actor.Implementation, force?: boolean): Promise<any>
```

The action back: `force` closes the turn window now (a rest, a macro); otherwise its own expiry ends it (turn start, combat end), as the reaction and bonus action markers' do: deleting it here as well races core's expiry, which fails the whole expiry batch. An older world's stored action flag is cleared either way.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` | the actor whose action is given back |
| `force?` | `boolean` | true resets the action budget now. Default `false` |

**Returns** `Promise<any>`

Defined in `module/utils.ts:6289`

### removeBonusActionUsed

```ts
removeBonusActionUsed(actor: Actor.Implementation, force?: boolean): Promise<void>
```

The bonus action back: `force` resets it now and clears the stored bonus action flags; otherwise the bonus action marker's own expiry ends it and nothing is done.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` | the actor whose bonus action is given back |
| `force?` | `boolean` | true resets the bonus action budget now. Default `false` |

**Returns** `Promise<void>`

Defined in `module/utils.ts:6380`

### removeCardNote

```ts
removeCardNote(target: CardTarget, key: string): Promise<number>
```

Remove the notes with this key that this user may delete. Returns how many were removed.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `target` | `CardTarget` | the card, its uuid or a workflow |
| `key` | `string` | the key the notes were added with |

**Returns** `Promise<number>`

Defined in `module/lib/cardNotes.ts:97`

### removeEffects

```ts
removeEffects(data: { actorUuid: string, effects: string[] }): Promise<any>
```

Deletes effects from an actor, as the GM, its items' transferred effects included. Returns false, logging an error, without an actor UUID or effects.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `data` | `{ actorUuid: string, effects: string[] }` | `actorUuid`: the actor; `effects`: effect ids, or status ids for status effects |

**Returns** `Promise<any>`

Defined in `midi-qol.ts:1761`

### removeHiddenCondition

```ts
removeHiddenCondition(tokenRef?: TokenOrDocument | string): Promise<void>
```

Remove hiding from a token's actor: the hidden and hiding statuses, midi's Hidden effect, and Perceptive's stealth.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `tokenRef?` | `TokenOrDocument \| string` | the token, or its uuid |

**Returns** `Promise<void>`

Defined in `module/utils.ts:3953`

### removeInvisibleCondition

```ts
removeInvisibleCondition(tokenRef?: TokenOrDocument | string): Promise<void>
```

Remove invisibility from a token's actor: midi's Invisible effect and the invisible status.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `tokenRef?` | `TokenOrDocument \| string` | the token, or its uuid |

**Returns** `Promise<void>`

Defined in `module/utils.ts:3936`

### removeMostRecentWorkflow

```ts
removeMostRecentWorkflow(): Promise<any>
```

Drop the most recent use's undo entry without undoing it (reaction entries after it are dropped too); resolves to the entry, or false when the queue is empty.

**Returns** `Promise<any>`

Defined in `module/undo.ts:264`

### removeReactionUsed

```ts
removeReactionUsed(actor: Actor.Implementation, force?: boolean): Promise<void>
```

The reaction back: `force` resets it now; otherwise the reaction marker's own expiry ends it and only an older world's stored reaction flag is cleared.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` | the actor whose reaction is given back |
| `force?` | `boolean` | true resets the reaction budget now. Default `false` |

**Returns** `Promise<void>`

Defined in `module/utils.ts:6302`

### renderLinkedMessage

```ts
renderLinkedMessage(message: ChatMessage.Implementation | undefined): Promise<string>
```

A message as a card draws it (dnd5e's summary), or "" if this viewer may not see it or it is in the log instead (dnd5e's *chat card summaries* off). The card masks it as it masks dnd5e's summaries: a private roll this viewer can't read shows as rolled, a forced-blind one not at all, an obscured one with ?? for its result.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `message` | `ChatMessage.Implementation \| undefined` | the linked message to draw; none gives "" |

**Returns** `Promise<string>`

Defined in `module/lib/cardNotes.ts:124`

### requiresTargetConfirmation

```ts
requiresTargetConfirmation(activity: Activity, options: MidiOptions): boolean
```

Whether a use of the activity asks the player to confirm its targets: the use's `targetConfirmation`, the activity's own setting, else the Target Confirmation settings checked against the use's targets.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `activity` | `Activity` | the activity being used |
| `options` | `MidiOptions` | the use's midiOptions: its `workflowOptions` and `targetsToUse` (else the user's targets are read) |

**Returns** `boolean`

Defined in `module/activities/activityHelpers.ts:140`

### resetConfigSettingsToDefaults

```ts
resetConfigSettingsToDefaults(): Promise<void>
```

Resets ConfigSettings and midi's world settings to their defaults (not PreferredGM, tracking data or sounds).

**Returns** `Promise<void>`

Defined in `module/settings.ts:315`

### resolveActivityMacro

```ts
resolveActivityMacro(macroSpec: string, context: { originItem?: Item.Implementation; originActivity?: Activity }): Promise<ResolvedActivityMacro | undefined>
```

Resolve an ActivityMacro specification to an activity and its macro. Supports: "ActivityMacro", "ActivityMacro.uuid", "ActivityMacro.identifier", "ActivityMacro.name", "ActivityMacro-id"

**Parameters**

| Name | Type | Description |
|---|---|---|
| `macroSpec` | `string` | The macro specification string (e.g., "ActivityMacro.cast") |
| `context` | `{ originItem?: Item.Implementation; originActivity?: Activity }` | Context for resolution |

**Returns** `Promise<ResolvedActivityMacro | undefined>`: The resolved item, activity and macro, or undefined if not found

Defined in `module/utils.ts:1764`

### resolveItemMacro

```ts
resolveItemMacro(macroSpec: string, context: { actor?: Actor.Implementation; originItem?: Item.Implementation }): Promise<ResolvedItemMacro | undefined>
```

Resolve an ItemMacro specification to an item and its macro data. Supports: "ItemMacro", "ItemMacro.itemName", "ItemMacro.itemUuid"

**Parameters**

| Name | Type | Description |
|---|---|---|
| `macroSpec` | `string` | The macro specification string (e.g., "ItemMacro.Fireball") |
| `context` | `{ actor?: Actor.Implementation; originItem?: Item.Implementation }` | Context for resolution |

**Returns** `Promise<ResolvedItemMacro | undefined>`: The resolved item and macro data, or undefined if not found

Defined in `module/utils.ts:1716`

### resolveTargetConfirmation

```ts
resolveTargetConfirmation(activity: Activity, options?: TargetConfirmationOptions): Promise<boolean>
```

Shows the Target Confirmation dialog for the activity, with the token targeting tool active and the actor's sheet minimised, and waits for it to close. Returns true when the targets are confirmed.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `activity` | `Activity` | the activity being used |
| `options?` | `TargetConfirmationOptions` | the dialog's options, with the use's `workflowOptions`. Default `{}` |

**Returns** `Promise<boolean>`

Defined in `module/activities/activityHelpers.ts:284`

### restoreWorkflowTokenSets

```ts
restoreWorkflowTokenSets(data: T): T
```

Workflow macro data that crossed a socket carries its token sets as uuid arrays; give it back the workflow's token sets (targets, hitTargets, failedSaves, ...). Other values pass through.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `data` | `T` | what the socket returned; a plain object is changed in place |

**Returns** `T`

Defined in `module/utils.ts:2522`

### reveals

```ts
reveals(query: QueryFor<RevealQuery>): boolean
```

May `query.user` (default: this user) learn `query.subject`: the active provider, else midi's settings

**Parameters**

| Name | Type | Description |
|---|---|---|
| `query` | `QueryFor<RevealQuery>` | `subject`: what would be learned; `user`: who asks; `caster`, `target`: the use's actor and the target; `playerOwned`: the target has a player owner; `card`: the use's card; `seen`: for "attacker", whether the target sees it |

**Returns** `boolean`

Defined in `module/services/revealPolicy/service.ts:132`

### safeGetGameSetting

```ts
safeGetGameSetting(moduleName: string, settingName: string): any | undefined
```

A setting's value, or undefined when it isn't registered (a module that isn't active) instead of core's error.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `moduleName` | `string` | the setting's namespace |
| `settingName` | `string` | the setting's key |

**Returns** `any | undefined`

Defined in `module/settings.ts:1949`

### saveUseTrace

```ts
saveUseTrace(workflow: Workflow, options?: { download?: boolean }): { filename: string, json: string }
```

The use's trace as a JSON file (the browser's download; `download: false` only returns it, as for a bug report)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `workflow` | `Workflow` | the use to trace |
| `options?` | `{ download?: boolean }` | `download`: false returns the file's name and JSON without downloading it. Default `{}` |

**Returns** `{ filename: string, json: string }`

Defined in `module/lib/useTrace.ts:78`

### selectTargetsFromTemplates

```ts
selectTargetsFromTemplates(templates: (foundry.canvas.placeables.MeasuredTemplate.Implementation | MeasuredTemplateDocument | RegionDocument.Implementation | string)[], selfTokenRef?: TokenOrDocument | string | null | undefined, ignoreSelf?: boolean, AoETargetType?: string, autoTarget?: string): Token.Implementation[]
```

The tokens inside the templates, as `computeTargetsFromTemplates`, made the user's targets.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `templates` | `(foundry.canvas.placeables.MeasuredTemplate.Implementation \| MeasuredTemplateDocument \| RegionDocument.Implementation \| string)[]` | the templates: placeables, documents, Regions or UUIDs |
| `selfTokenRef?` | `TokenOrDocument \| string \| null \| undefined` | the using creature's token, for dispositions and `ignoreSelf`. Default `""` |
| `ignoreSelf?` | `boolean` | leave out the self token. Default `false` |
| `AoETargetType?` | `string` | which dispositions count, relative to the self token ("any", "ally", "enemy", "notAlly"...). Default `"any"` |
| `autoTarget?` | `string` | the Auto target action; default midi's setting |

**Returns** `Token.Implementation[]`

Defined in `module/activities/activityHelpers.ts:779`

### setActionUsed

```ts
setActionUsed(actor: Actor.Implementation): Promise<void>
```

Spend the action (a facade over the economy ledger's turn window)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` | the actor whose action is spent |

**Returns** `Promise<void>`

Defined in `module/utils.ts:6259`

### setBonusActionUsed

```ts
setBonusActionUsed(actor: Actor.Implementation): Promise<void>
```

Spend a bonus action (a facade over the economy ledger)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` | the actor whose bonus action is spent |

**Returns** `Promise<void>`

Defined in `module/utils.ts:6277`

### setReactionUsed

```ts
setReactionUsed(actor: Actor.Implementation, active?: boolean): Promise<void>
```

Spend a reaction (a facade over the economy ledger); `active` false closes the window

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation` | the actor whose reaction is spent |
| `active?` | `boolean` | false gives the reaction back instead of spending one. Default `true` |

**Returns** `Promise<void>`

Defined in `module/utils.ts:6268`

### setTokenDocumentSets

```ts
setTokenDocumentSets(enabled: boolean, options?: { reload?: boolean }): Promise<void>
```

Turn workflow token sets' document mode on or off (a world setting: every client, after a reload)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `enabled` | `boolean` | the mode wanted |
| `options?` | `{ reload?: boolean }` | `reload`: ask to reload the world afterwards (default true). Default `{}` |

**Returns** `Promise<void>`

Defined in `module/settings.ts:1982`

### setupTargets

```ts
setupTargets(activity: MidiActivity, config: ActivityUseConfiguration, dialog: RollDialogConfig, message: RollMessageConfig): Promise<boolean>
```

Sets a use's targets on its workflow: those it was given, the player's (confirmed when target confirmation applies), or the actor's token for a self-targeting activity, less any failing the activity's target condition. Returns false without a workflow or when confirmation is cancelled.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `activity` | `MidiActivity` | the activity being used |
| `config` | `ActivityUseConfiguration` | the use's configuration: its `workflow` and `midiOptions` |
| `dialog` | `RollDialogConfig` | dnd5e's dialog configuration (not read) |
| `message` | `RollMessageConfig` | dnd5e's message configuration (not read) |

**Returns** `Promise<boolean>`

Defined in `module/activities/useTargets.ts:24`

### shouldDisplaySaveDC

```ts
shouldDisplaySaveDC(actor?: Actor): boolean
```

Whether save DCs are shown, by dnd5e's challengeVisibility ("player": only for a player-owned actor, or none given).

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor?` | `Actor` | the actor whose DC it is |

**Returns** `boolean`

Defined in `module/settings.ts:1970`

### showItemInfo

```ts
showItemInfo(item: Item.Implementation): Promise<ChatMessage<"base" | ModuleSubType | "midi-qol.damage" | "midi-qol.note"> | undefined>
```

Posts an item's card to chat, as dnd5e's display card does.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `item` | `Item.Implementation` | the item whose card is posted |

**Returns** `Promise<ChatMessage<"base" | ModuleSubType | "midi-qol.damage" | "midi-qol.note"> | undefined>`

Defined in `midi-qol.ts:1607`

### showUndoQueue

```ts
showUndoQueue(): void
```

Log this client's undo queue and the byte sizes of it and the started-uses queue (the queue is kept on the GM's client).

**Returns** `void`

Defined in `module/undo.ts:206`

### showUndoWorkflowApp

```ts
showUndoWorkflowApp(): void
```

Opens the Undo Workflow window; a player gets a warning that it is the GM's.

**Returns** `void`

Defined in `module/apps/UndoWorkflow.ts:79`

### sizeNumeric

```ts
sizeNumeric(size: string): number | undefined
```

A size's dnd5e `numerical` rank (tiny 0 ... gargantuan 5); undefined when the size is unknown.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `size` | `string` | an actorSizes key ("lg") or its localized label ("Large"), any case |

**Returns** `number | undefined`

Defined in `module/utils.ts:5522`

### socket

```ts
socket(): SaferSocket
```

midi's socketlib socket, wrapped: `executeAsGM` goes through midi's untimed GM call, the other calls straight to socketlib

**Returns** `SaferSocket`

Defined in `midi-qol.ts:1609`

### splitOvertimeSpec

```ts
splitOvertimeSpec(spec: string): Record<string, string>
```

Split an OverTime spec into its raw fields. A field is `key=` at the start or straight after a "," or "#"; its value runs to the next such field, so commas and "#" inside formulas, conditions and text stay in the value. A value that starts with a quote runs to the matching quote.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `spec` | `string` | an OverTime change's value, e.g. `turn=end, saveAbility=con, saveDC=15` |

**Returns** `Record<string, string>`

Defined in `module/utils.ts:2159`

### stanchDC

```ts
stanchDC(actor: Actor.Implementation | null | undefined, skill?: string): number | undefined
```

The lowest DC among the effects of `actor` that a check of `skill` can stanch, or undefined.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation \| null \| undefined` | the affected creature |
| `skill?` | `string` | the skill's id; Medicine (`med`) when not given. Default `"med"` |

**Returns** `number | undefined`

Defined in `module/lib/stanch.ts:70`

### sumRolls

```ts
sumRolls(rolls?: Array<Roll> | undefined, countHealing?: "ignore" | "negative" | "positive" | "negativeIgnoreTemp" | "positiveIgnoreTemp"): number
```

The total of damage rolls; rolls of type "midi-none" are left out.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `rolls?` | `Array<Roll> \| undefined` | the rolls. Default `[]` |
| `countHealing?` | `"ignore" \| "negative" \| "positive" \| "negativeIgnoreTemp" \| "positiveIgnoreTemp"` | healing and temporary hit points: "positive" (default) added, "negative" subtracted, "ignore" left out; the "IgnoreTemp" forms leave out temporary hit points |

**Returns** `number`

Defined in `module/utils.ts:7780`

### teleportToken

```ts
teleportToken(tokenRef: TokenOrDocument | string, destination: TeleportTokenDestination): Promise<any>
```

Teleports a token, as the GM, to a point on its scene or another scene. Does nothing for a token that can't be found.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `tokenRef` | `TokenOrDocument \| string` | the token, its document or UUID |
| `destination` | `TeleportTokenDestination` | the centre in canvas pixels, optional elevation, and the scene's UUID when it is another scene |

**Returns** `Promise<any>`

Defined in `midi-qol.ts:1734`

### testfunc

```ts
testfunc(...args: any[]): void
```

Logs its arguments as a console warning.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `...args` | `any[]` | what to log |

**Returns** `void`

Defined in `midi-qol.ts:1701`

### toggleStatus

```ts
toggleStatus(actor: Actor.Implementation | null | undefined, statusId: string, options?: Actor.ToggleStatusEffectOptions): Promise<ActiveEffect.Implementation | boolean | undefined>
```

actor.toggleStatusEffect, queued; losing a race with another module counts as done.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation \| null \| undefined` | the actor whose status changes; none gives undefined |
| `statusId` | `string` | the status's id, as `actor.toggleStatusEffect` takes |
| `options?` | `Actor.ToggleStatusEffectOptions` | `actor.toggleStatusEffect`'s options; a lost race counts as done only with `active` true or false. Default `{}` |

**Returns** `Promise<ActiveEffect.Implementation | boolean | undefined>`

Defined in `module/utils.ts:8717`

### tokenAtPosition

```ts
tokenAtPosition(token: Token.Implementation, position: CoverPosition): Token.Implementation
```

A view of a token as though it stood at `position`, to ask a cover backend about another square without moving it (an update, visible, and wrong if anything throws). Geometry is overridden; everything else forwards to the real token, as a backend may read any of it.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `token` | `Token.Implementation` | the real canvas token, left unchanged |
| `position` | `CoverPosition` | the view's top-left corner in scene pixels; without an elevation the token's is kept |

**Returns** `Token.Implementation`

Defined in `module/utils.ts:3332`

### tokenDocumentSets

```ts
tokenDocumentSets(): boolean
```

Whether token sets iterate TokenDocuments (the world setting tokenDocumentSets, read at init) rather than canvas tokens

**Returns** `boolean`

Defined in `module/lib/tokenDocumentSet.ts:11`

### tokenFor

```ts
tokenFor(ref: TokenRef, options?: TokenForOptions): TokenDocument.Implementation | undefined
```

The TokenDocument for an actor, token, uuid, item or effect (see above)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `ref` | `TokenRef` | an actor, token document, canvas Token, item, effect, or a uuid or world actor id |
| `options?` | `TokenForOptions` | `scene`: only that scene's tokens; `near`: prefer the token nearest this token or point; `create`: midi's stand-in when none is drawn on the viewed scene. Default `{}` |

**Returns** `TokenDocument.Implementation | undefined`

Defined in `module/lib/tokenResolver.ts:87`

### tokenForActor

```ts
tokenForActor(actor: Actor.Implementation | string | undefined | null): Token.Implementation | undefined
```

Legacy (MidiQOL.tokenForActor): the actor's drawn canvas Token. midi's code uses tokenOf(tokenFor(actor))

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation \| string \| undefined \| null` | an actor, or an actor's uuid |

**Returns** `Token.Implementation | undefined`

Defined in `module/utils.ts:7149`

### tokenName

```ts
tokenName(uuid: string, fallback?: string): string
```

The name this user may see of the token (or actor) with this uuid.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `uuid` | `string` | the token's or actor's uuid |
| `fallback?` | `string` | the name to use as its stored name, instead of the token's (or actor's) own |

**Returns** `string`

Defined in `module/lib/tokenNames.ts:24`

### tokenNameMarkup

```ts
tokenNameMarkup(uuid: string, fallback?: string): string
```

The token's name for this user, marked so the card renames it for each viewer it is drawn for.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `uuid` | `string` | the token's or actor's uuid, kept on the markup |
| `fallback?` | `string` | the name to use as its stored name, instead of the token's (or actor's) own |

**Returns** `string`

Defined in `module/lib/tokenNames.ts:33`

### tokenOf

```ts
tokenOf(document: TokenDocument.Implementation | null | undefined): Token.Implementation | undefined
```

A member's Token now: its canvas token, else midi's own for a token never created; none on another scene or level, or deleted. A document with no id is midi's own: Foundry's lazy `object` would create another Token for it.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `document` | `TokenDocument.Implementation \| null \| undefined` | the member's TokenDocument; none gives none |

**Returns** `Token.Implementation | undefined`

Defined in `module/lib/tokenDocumentSet.ts:91`

### tokenVisuals

```ts
tokenVisuals(token: TokenDocument.Implementation): TokenVisual[]
```

What `token` should show: its actor's applied effects' visuals

**Parameters**

| Name | Type | Description |
|---|---|---|
| `token` | `TokenDocument.Implementation` | the token whose actor's effects are read |

**Returns** `TokenVisual[]`

Defined in `module/services/tokenVisuals/service.ts:104`

### totalCoverTargets

```ts
totalCoverTargets(activity: Activity, token: TokenOrDocument | undefined, targets: Iterable<TokenOrDocument>): TokenOrDocument[]
```

The targets with total cover, which can't be targeted: with *Cover calculation* set, the Total Cover status, or a cover module's total cover. None with *Ignore total cover*.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `activity` | `Activity` | the activity used: its `ignoreFullCover` property and its kind of use barrier are read |
| `token` | `TokenOrDocument \| undefined` | the token using it; none reports no targets |
| `targets` | `Iterable<TokenOrDocument>` | the use's targets; the using token is never reported |

**Returns** `TokenOrDocument[]`

Defined in `module/utils.ts:3269`

### typeOrRace

```ts
typeOrRace(entity: TokenOrDocument | Actor | string): string
```

A creature's type in lower case (dnd5e's `details.type.value`), else its race or species name; "" for none.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `entity` | `TokenOrDocument \| Actor \| string` | the actor, its token, or a uuid |

**Returns** `string`

Defined in `module/utils.ts:5500`

### undoMostRecentWorkflow

```ts
undoMostRecentWorkflow(): Promise<any>
```

Undo the most recent use on the GM's client, with any reactions recorded after it; resolves to false when the queue is empty.

**Returns** `Promise<any>`

Defined in `module/undo.ts:257`

### unregisterCardNoteRenderer

```ts
unregisterCardNoteRenderer(kind: string): boolean
```

Removes the renderer for a kind of card note; its notes then show their `html`. Returns whether one was registered.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `kind` | `string` | the notes' `kind` |

**Returns** `boolean`

Defined in `module/ChatClasses/CardNoteMessage.ts:49`

### unseenTargets

```ts
unseenTargets(activity: Activity, token: TokenOrDocument | undefined, targets: Iterable<TokenOrDocument>): TokenOrDocument[]
```

The targets an activity that needs targets it can see is used against that its token can't see

**Parameters**

| Name | Type | Description |
|---|---|---|
| `activity` | `Activity` | the activity used; without its `targetMustBeSeen` property no target is reported |
| `token` | `TokenOrDocument \| undefined` | the token using it; none reports no targets |
| `targets` | `Iterable<TokenOrDocument>` | the use's targets; the using token is never reported |

**Returns** `TokenOrDocument[]`

Defined in `module/utils.ts:3244`

### updateEffects

```ts
updateEffects(data: { actorUuid: string, updates: ActiveEffect.UpdateData[] }): Promise<any>
```

Updates effects, as the GM, on an actor, a token's actor or an item. Returns false, logging an error, without a UUID or updates.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `data` | `{ actorUuid: string, updates: ActiveEffect.UpdateData[] }` | `actorUuid`: the actor's, token's or item's UUID; `updates`: the effect updates, each with its `_id` |

**Returns** `Promise<any>`

Defined in `midi-qol.ts:1785`

### useAs

```ts
useAs(used: MidiActivity, actor: Actor.Implementation | null | undefined, usage?: ActivityUseConfiguration, dialog?: RollDialogConfig, message?: RollMessageConfig): Promise<any>
```

Uses the activity as the actor `usage.midiOptions.rollAs` names, through a copy of its item on that actor. With none, the same actor, or an activity only its own actor may trigger, it is an ordinary use.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `used` | `MidiActivity` | the activity |
| `actor` | `Actor.Implementation \| null \| undefined` | not read: the actor is `usage.midiOptions.rollAs` |
| `usage?` | `ActivityUseConfiguration` | dnd5e's usage configuration, with `midiOptions.rollAs`. Default `{}` |
| `dialog?` | `RollDialogConfig` | dnd5e's dialog configuration. Default `{}` |
| `message?` | `RollMessageConfig` | dnd5e's message configuration. Default `{}` |

**Returns** `Promise<any>`

Defined in `module/activities/use.ts:46`

### useTrace

```ts
useTrace(workflow: Workflow): UseTrace
```

A use's trace as plain data: what it was given, the steps it ran, and its outcome per target.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `workflow` | `Workflow` | the use traced |

**Returns** `UseTrace`

Defined in `module/lib/useTrace.ts:43`

### validRollAbility

```ts
validRollAbility(rollType: string, ability: string): string | undefined
```

The ability or skill key a name refers to, by key or localized label in any case; undefined when none matches.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `rollType` | `string` | "test", "abil" or "save" for an ability, "skill" for a skill |
| `ability` | `string` | the key or label |

**Returns** `string | undefined`

Defined in `module/utils.ts:7435`

### visibleRollTotal

```ts
visibleRollTotal(message: ChatMessage.Implementation | undefined): number | undefined
```

A message's roll total if this viewer may see it: not a private roll they can't see, not hidden, and not one midi shows players obscured (*Blind roll display*). Otherwise undefined.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `message` | `ChatMessage.Implementation \| undefined` | the message whose first roll's total is wanted |

**Returns** `number | undefined`

Defined in `module/lib/cardNotes.ts:138`

### warn

```ts
warn(...args: any[]): void
```

Logs a console warning with midi's prefix, only when midi's debug level is warn or above.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `...args` | `any[]` | what to log |

**Returns** `void`

Defined in `midi-qol.ts:274`

### why

```ts
why(workflow: Workflow): UseWhy
```

Why a use's attack, saves and damage came out as they did

**Parameters**

| Name | Type | Description |
|---|---|---|
| `workflow` | `Workflow` | the use whose rolls are explained |

**Returns** `UseWhy`

Defined in `module/lib/why.ts:72`
