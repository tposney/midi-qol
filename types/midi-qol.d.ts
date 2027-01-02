import { consumeUsage, usageChoices, usageConfig, usageLevel } from "./module/lib/usage.js";
import { announcedTargetHandlers } from "./module/lib/targetPlaces.js";
import { answerForm, askOwner, registerOwnerForm } from "./module/lib/askOwner.js";
import { diceControlHTML, wireDicePickers } from "./module/lib/dicePicker.js";
import { diceChoices, pickDice, rerollChosen, rerollDice, suggestLowChoices } from "./module/services/diceReroll/service.js";
import { isEphemeralToken, tokenFor, tokenOf } from "./module/lib/tokenResolver.js";
import { compactRow, isOwnSheet, registerConfigPart, statusLine } from "./module/services/genericActions/configSection.js";
import { ObjectSettings } from "./module/apps/ObjectSettings.js";
import { HoldPanel } from "./module/apps/HoldPanel.js";
import { offerRelease, readierOf, whoMatches } from "./module/lib/deferredTriggers.js";
import { TurnHudConfig as PlayerSettingsView } from "./module/apps/TurnHudConfig.js";
import { VisualsEditor } from "./module/apps/VisualsEditor.js";
import { ruleProblems } from "./module/lib/entries/entryModel.js";
import { formatRuleText, parseRuleText } from "./module/lib/entries/ruleText.js";
import { mountEntries } from "./module/apps/entriesForm.js";
import { refreshTokenVisuals, tokenVisuals } from "./module/services/tokenVisuals/service.js";
import { activityTypeSteps, activityTypeStepsMarkdown } from "./module/activities/activityTypeSteps.js";
import { reveals } from "./module/services/revealPolicy/service.js";
import { applyOverviewLevels, overviewFeatures, overviewProfiles } from "./module/lib/settingsOverview.js";
import { useTrace, saveUseTrace } from "./module/lib/useTrace.js";
import { why } from "./module/lib/why.js";
import { preview } from "./module/lib/preview.js";
import { registeredEvents } from "./module/lib/entries/engine.js";
import { registerTriggers } from "./module/lib/entries/triggerTypes.js";
import { offerOpportunity } from "./module/lib/entries/movementEvents.js";
import { registerCreatureSettings } from "./module/lib/entries/config.js";
import { overlayToEdit, overlayDiff, applyOverlayData, registerOverlay, registerOverlayPack, overlaySources, saveAsOverlay, unregisterOverlayPack, automationReport } from "./module/lib/entries/overlays.js";
import { cueForViewer } from "./module/lib/cues.js";
import { takeAction } from "./module/lib/entries/activityActions.js";
import { outcomes } from "./module/lib/outcomes.js";
import { registerTag, tagValue, tagNames, tagDefinition, replacedTags, tagsView } from "./module/lib/tags.js";
import { withFixedDice } from "./module/lib/fixedDice.js";
import { run as runTestUse } from "./module/lib/testKit.js";
import { useAs } from "./module/activities/use.js";
import { confirmTargets, setupTargets } from "./module/activities/useTargets.js";
import { attachRegionActivityBehavior } from "./module/activities/regions.js";
import { planTeleport } from "./module/activities/teleport.js";
import { cardDamageRolls } from "./module/lib/cardState.js";
import { computeDistance } from "./module/services/distance/provider.js";
import { compatibilityLine } from './module/lib/compatLine.js';
import { getDistance, measureTokens } from "./module/services/distance/service.js";
import "./module/damageAbsorption.js";
import { PlayerView } from './module/apps/PlayerView.js';
import { checkRule, collectSettingData, exportSettingsToJSON, importSettingsFromJSON, safeGetGameSetting, shouldDisplaySaveDC, resetConfigSettingsToDefaults, setTokenDocumentSets, migrateClientToUserSettings } from './module/settings.js';
import { registerWorkflowOptionsSchema } from "./module/lib/workflowOptionsCodec.js";
import { computeAbilityAdvantage, computeSkillAdvantage, computeToolAdvantage, processWoundedStatus, getActorWoundedSemaphore, actorEffectsSettled } from './module/patching.js';
import { MidiDependentsRegistry } from './module/lib/MidiDependentsRegistry.js';
import { drawnMagicSight } from './module/magicSight.js';
import { SaferSocket, unTimedExecuteAsGM } from './module/GMAction.js';
import { TrapWorkflow, DamageOnlyWorkflow, Workflow, DummyWorkflow } from './module/Workflow.js';
import { addConcentrationDependent, sumRolls, addRollTo, addRollToAsync, applyTokenDamage, applyTokenDamageMany, canSee, canSense, canSenseModes, checkDistance, checkIncapacitated, checkNearby, chooseEffect, pickEffect, completeItemUse, computeCoverBonus, getCoverBonus, tokenAtPosition, createConditionData, displayDSNForRoll, doConcentrationCheck, doOverTimeEffect, evalAllConditions, evalCondition, findNearby, findNearbyCount, getCachedDocument, getChanges, getConcentrationEffect, getTokenDocument, getOrCreateTokenForActor, getOrCreateTokenForActorAsSet, getTokenPlayerName, getTokenPlayerNameForUser, hasCondition, hasUsedBonusAction, hasUsedReaction, isValidTarget, midiRenderAttackRoll, midiRenderBonusDamageRoll, midiRenderDamageRoll, midiRenderOtherDamageRoll, midiRenderRoll, fromActorUuid, playerFor, playerForActor, answererFor, configLabel, raceOrType, reactionDialog, removeHiddenCondition, removeInvisibleCondition, removeReactionUsed, setActionUsed, setBonusActionUsed, setReactionUsed, hasUsedAction, tokenForActor, typeOrRace, validRollAbility, actorFromUuid, removeActionUsed, removeBonusActionUsed, getCheckRollModeFor, getSaveRollModeFor, completeActivityUse, checkActivityRange, unseenTargets, totalCoverTargets, modifyDamageBy, convertDuration, splitOvertimeSpec, isRangeCheckable, activityRanges, getItemFromEffectOrigin, addDependent, createDamageDetail, activityHasEmanationNoTemplate, getVitalityItem, getVitalityValue, getVitalityMax, hasVitalitySystem, resolveItemMacro, resolveActivityMacro, ReactionDialog, sizeNumeric, restoreWorkflowTokenSets, toggleStatus, queueActorEffects } from "./module/utils.js";
import { addFollowUp } from './module/followUps.js';
import { highlightTokens } from './module/lib/tokenHighlight.js';
import { ConfigPanel, openSettingsPanel } from './module/apps/ConfigPanel.js';
import { MidiSounds } from './module/midi-sounds.js';
import { addUndoChatMessage, getUndoQueue, removeMostRecentWorkflow, showUndoQueue, undoMostRecentWorkflow } from './module/undo.js';
import { UndoWorkflow, showUndoWorkflowApp } from './module/apps/UndoWorkflow.js';
import { TroubleShooter } from './module/apps/TroubleShooter.js';
import { TargetConfirmationDialog } from './module/apps/TargetConfirmation.js';
import { TargetConfirmationConfig } from './module/apps/TargetConfirmationConfig.js';
import { RollModifierTracker } from './module/lib/RollModifierTracker.js';
import { TokenDocumentSet, tokenSetDocumentMode } from './module/lib/tokenDocumentSet.js';
import { rulesFromOnUse } from './module/lib/entries/onUseConvert.js';
import { ConditionEditor } from './module/apps/ConditionEditor.js';
import { ConditionBuilder } from './module/apps/ConditionBuilder.js';
import { DependentsExplorer } from './module/apps/DependentsExplorer.js';
import { MidiActivityChoiceDialog } from './module/apps/MidiActivityChoiceDialog.js';
import { MidiRollChoiceDialog } from './module/apps/MidiRollChoiceDialog.js';
import { ModuleReviewDialog } from './module/apps/ModuleReviewDialog.js';
import { SoundConfigPanel } from './module/apps/SoundConfigPanel.js';
import { MidiRegionActivityBehaviorType } from './module/regionBehaviors/MidiRegionActivityBehaviorType.js';
import { MidiRegionLightBehaviorType } from './module/regionBehaviors/MidiRegionLightBehaviorType.js';
import { registerChoiceKind, registerChoiceSource } from "./module/lib/choices.js";
export declare function getCanvas(): foundry.canvas.Canvas | undefined;
export declare let ceInterface: {
    findEffects: () => ActiveEffect.Implementation[];
    findEffect: (input: {
        folderId?: string;
        effectId?: string;
        effectName?: string;
    }) => ActiveEffect.Implementation | null;
    hasEffectApplied: (input: {
        effectId?: string;
        effectName?: string;
        uuid?: string;
    }) => boolean;
    addEffect: (input: {
        effectId?: string;
        effectName?: string;
        effectData?: ActiveEffect.CreateData;
        uuid?: string;
        overlay?: boolean;
        origin?: string | null;
    }) => Promise<ActiveEffect.Implementation[]>;
    removeEffect: (input: {
        effectId?: string;
        effectName?: string;
        uuid?: string;
        origin?: string | null;
    }) => Promise<void>;
    toggleEffect: (input: {
        effectId?: string;
        effectName?: string;
        uuids?: string[];
        overlay?: boolean;
        prioritizeTargets?: boolean;
        origin?: string | null;
    }) => Promise<void>;
} | undefined;
export declare let debugEnabled: number;
/**
 * Logs to the console with midi's prefix, only when midi's debug level is debug or all.
 * @param args what to log
 */
export declare let debug: (...args: any[]) => void;
/**
 * Logs to the console with midi's prefix.
 * @param args what to log
 */
export declare let log: (...args: any[]) => void;
/**
 * Logs a console warning with midi's prefix, only when midi's debug level is warn or above.
 * @param args what to log
 */
export declare let warn: (...args: any[]) => void;
export declare let error: (...args: any[]) => void;
export declare const MODULE_ID = "midi-qol";
export declare let i18n: (key: SelectOptionValue) => string;
export declare let i18nFormat: (key: string, data?: {}) => string;
export declare function getStaticID(id: string): string;
export declare let setDebugLevel: (debugText: string) => void;
export declare function busyWait(milliSeconds: number): Promise<unknown>;
/** The `flags.midi-qol.*` effect change keys midi registers with DAE, each with the field type DAE applies it as */
export declare let midiFlags: {
    name: string;
    type?: string | foundry.data.fields.DataField.Any | (abstract new (...args: never[]) => unknown);
}[];
export declare let allAttackTypes: string[];
export declare let MQItemMacroLabel: string;
export declare let MQActivityMacroLabel: string;
/** The onUse macro passes with their labels: midi's named passes and a pre/post pair for each workflow state. Filled at ready */
export declare let MQOnUseOptions: Record<string, string>;
export declare let GameSystemConfig: typeof CONFIG.DND5E;
export declare let systemConcentrationId: string;
export declare let midiReactionEffect: ActiveEffect.Implementation | undefined;
export declare let midiBonusActionEffect: ActiveEffect.Implementation | undefined;
export declare let midiFlankingEffect: ActiveEffect.Implementation | undefined;
export declare let midiFlankedEffect: ActiveEffect.Implementation | undefined;
export declare const MESSAGE_TYPES: {
    HITS: number;
    SAVES: number;
    ATTACK: number;
    DAMAGE: number;
    OTHER: number;
    ITEM: number;
};
export declare let MQDamageRollTypes: string[];
export declare const midiLoadApi: {
    apiVersion: string;
    isRunning: typeof isRunning;
    services: {
        define: typeof import("./module/api/services.js").defineModuleService;
        register: typeof import("./module/api/services.js").register;
        unregister: typeof import("./module/api/services.js").unregister;
        wrap: typeof import("./module/api/services.js").wrap;
        unwrap: typeof import("./module/api/services.js").unwrap;
        get: typeof import("./module/api/services.js").get;
        all: typeof import("./module/api/services.js").all;
        entries: typeof import("./module/api/services.js").entries;
        isProvider: typeof import("./module/api/services.js").isProvider;
        providers: typeof import("./module/api/services.js").providers;
        list: typeof import("./module/api/services.js").list;
        activeProviderId: typeof import("./module/api/services.js").activeProviderId;
        hasOwnSelector: typeof import("./module/api/services.js").hasOwnSelector;
        setting: typeof import("./module/api/services.js").serviceSetting;
        setSetting: typeof import("./module/api/services.js").setServiceSetting;
        reportProblem: typeof import("./module/api/services.js").reportServiceProblem;
        problems: typeof import("./module/api/services.js").serviceProblems;
    };
    /** Hear what happened: raised once, after it happened; a handler can't change or cancel it (api/contracts.ts). World facts
     * (lib/worldFacts.ts) are raised on every client: `on` (one of `places`) says which runs the handler */
    facts: {
        places: readonly ["gm", "owner", "user", "all"];
        placedOn: (place: string, payload: Readonly<import("./module/lib/worldFacts.js").About>) => boolean;
        register: typeof import("./module/api/contracts.js").onFact;
        once: typeof import("./module/api/contracts.js").onceFact;
        next: typeof import("./module/api/contracts.js").nextFact;
        define: typeof import("./module/api/contracts.js").defineOwnFact;
        list: () => import("./module/api/contracts.js").Declared[];
    };
    /** Step in at a named point before something happens: its context says what may change (api/contracts.ts) */
    interception: {
        useOrder: Readonly<{
            readonly onUse: 400;
            readonly rules: 300;
            readonly cues: 200;
            readonly hooks: 100;
        }>;
        ownerHandlers: typeof announcedTargetHandlers;
        register: typeof import("./module/api/contracts.js").intercept;
        once: typeof import("./module/api/contracts.js").interceptOnce;
        list: () => import("./module/api/contracts.js").Declared[];
    };
    /** Where midi's own reactions to a use sit, in order as they are reached (api/trace.ts) */
    trace: {
        listen(listener: import("./module/api/trace.js").TraceListener): () => void;
    };
    coverFor: typeof coverFor;
    chooseTokens: typeof chooseTokens;
    registerActivityPolicy: typeof registerActivityPolicy;
    activityPolicy: typeof activityPolicy;
    registerCardAction: typeof registerCardAction;
    registerCardButtonRule: typeof registerCardButtonRule;
    fillRulesText: typeof fillRulesText;
    activityHasEmanationNoTemplate: typeof activityHasEmanationNoTemplate;
    addDependent: typeof addDependent;
    addConcentrationDependent: typeof addConcentrationDependent;
    addRollTo: typeof addRollTo;
    addRollToAsync: typeof addRollToAsync;
    addUndoChatMessage: typeof addUndoChatMessage;
    applyTokenDamage: typeof applyTokenDamage;
    applyTokenDamageMany: typeof applyTokenDamageMany;
    actorFromUuid: typeof actorFromUuid;
    canSee: typeof canSee;
    drawnMagicSight: typeof drawnMagicSight;
    canSense: typeof canSense;
    canSenseModes: typeof canSenseModes;
    checkActivityRange: typeof checkActivityRange;
    unseenTargets: typeof unseenTargets;
    totalCoverTargets: typeof totalCoverTargets;
    isRangeCheckable: typeof isRangeCheckable;
    activityRanges: typeof activityRanges;
    checkDistance: typeof checkDistance;
    checkIncapacitated: typeof checkIncapacitated;
    checkNearby: typeof checkNearby;
    chooseEffect: typeof chooseEffect;
    pickEffect: typeof pickEffect;
    completeItemUse: typeof completeItemUse;
    completeActivityUse: typeof completeActivityUse;
    addFollowUp: typeof addFollowUp;
    computeAbilityAdvantage: typeof computeAbilityAdvantage;
    computeCoverBonus: typeof computeCoverBonus;
    getCoverBonus: typeof getCoverBonus;
    highlightTokens: typeof highlightTokens;
    tokenAtPosition: typeof tokenAtPosition;
    computeDistance: typeof computeDistance;
    convertDuration: typeof convertDuration;
    splitOvertimeSpec: typeof splitOvertimeSpec;
    computeSkillAdvantage: typeof computeSkillAdvantage;
    computeToolAdvantage: typeof computeToolAdvantage;
    /** Waits on a player's answer (a save, check, reaction or bonus): begun and settled by the holder, shown to the GMs, who can answer for the player */
    playerWaits: {
        begin: typeof beginPlayerWait;
        track: typeof trackPlayerWait;
        settle: typeof settlePlayerWait;
        claim: typeof claimPlayerWait;
        known: typeof knownPlayerWaits;
        endOwnedBy: typeof endPlayerWaitsOwnedBy;
    };
    applyStatusCondition: typeof applyStatusConditionFn;
    getTokenDocument: typeof getTokenDocument;
    shouldDisplaySaveDC: typeof shouldDisplaySaveDC;
    stanchDC: typeof stanchDC;
    /** The Hiding condition: a creature's hide and its DC, whom it is hidden from, where it can hide, the light at a point, passive Perception, ending a hide */
    hiding: {
        endHide: typeof endHide;
        hiddenDC: typeof hiddenDC;
        hiddenFrom: typeof hiddenFrom;
        hidingCondition: typeof hidingCondition;
        hidingConditionId: typeof hidingConditionId;
        hidingSpot: typeof hidingSpot;
        lightLevelAt: typeof lightLevelAt;
        markHidden: typeof markHidden;
        passivePerception: typeof passivePerception;
        perObserver: () => boolean;
    };
    /** The kinds of midi's own card notes, by name: `influence`, the Influence action's check */
    cardNoteKinds: {
        influence: string;
    };
    addCardNote: typeof addCardNote;
    removeCardNote: typeof removeCardNote;
    registerCardNoteRenderer: typeof registerCardNoteRenderer;
    unregisterCardNoteRenderer: typeof unregisterCardNoteRenderer;
    cardNoteMessageData: typeof cardNoteMessageData;
    renderLinkedMessage: typeof renderLinkedMessage;
    visibleRollTotal: typeof visibleRollTotal;
    tokenName: typeof tokenName;
    tokenNameMarkup: typeof tokenNameMarkup;
    contestedRoll: typeof contestedRoll;
    createConditionData: typeof createConditionData;
    createDamageDetail: typeof createDamageDetail;
    cardDamageRolls: typeof cardDamageRolls;
    useAs: typeof useAs;
    confirmTargets: typeof confirmTargets;
    setupTargets: typeof setupTargets;
    attachRegionActivityBehavior: typeof attachRegionActivityBehavior;
    planTeleport: typeof planTeleport;
    /** The test harness: fixed dice for code outside a use (a use takes workflowOptions.fixedDice); the author test kit:
     * run(activity, { targets, dice }) is a use with those dice and its outcome per target */
    testing: {
        fixedDice: typeof withFixedDice;
        run: typeof runTestUse;
    };
    useTrace: typeof useTrace;
    saveUseTrace: typeof saveUseTrace;
    outcomes: typeof outcomes;
    why: typeof why;
    preview: typeof preview;
    turnEvents: {
        events: readonly ["enterCombat", "combatStart", "roundStart", "turnStart", "turnEnd", "roundEnd", "rewind", "exitCombat", "combatEnd"];
        on: typeof import("./module/lib/turnEvents.js").onTurnEvent;
        off: (eventId: import("./module/lib/turnEventsCore.js").TurnEventName, id: string) => boolean;
        handlers: (eventId: import("./module/lib/turnEventsCore.js").TurnEventName) => string[];
    };
    economy: {
        ledger: typeof import("./module/services/economy/ledger.js").ledger;
        budget: typeof import("./module/services/economy/ledger.js").budget;
        spend: typeof import("./module/services/economy/ledger.js").spend;
        refund: typeof import("./module/services/economy/ledger.js").refund;
        reset: typeof import("./module/services/economy/ledger.js").reset;
        cost: typeof import("./module/services/economy/cost.js").cost;
        issues: typeof import("./module/services/economy/issues.js").issues;
        usableNow: typeof import("./module/lib/usableNow.js").usableNow;
        uses: typeof import("./module/lib/usableNow.js").usesOf;
        spellSlots: typeof import("./module/utils.js").spellSlots;
        maxCastLevel: typeof import("./module/utils.js").maxCastLevel;
        policy: typeof import("./module/services/economy/issues.js").economyPolicy;
        registerKind: typeof import("./module/services/economy/ledger.js").registerBudgetKind;
        kinds: typeof import("./module/services/economy/ledger.js").budgetKinds;
        movement: typeof import("./module/services/economy/movement.js").movementState;
        checkMovement: typeof import("./module/services/economy/movement.js").checkMovement;
        takeDash: typeof import("./module/services/economy/movement.js").takeDash;
        takeDisengage: typeof import("./module/services/economy/movement.js").takeDisengage;
        isDisengaged: typeof import("./module/services/economy/movement.js").isDisengaged;
        isForcedAction: typeof import("./module/services/economy/movement.js").isForcedAction;
        standUp: typeof import("./module/services/economy/prone.js").standUp;
        attacksMax: typeof import("./module/services/economy/cost.js").attacksMax;
        grantAttacks: typeof import("./module/services/economy/cost.js").grantAttacks;
        grantedAttacks: typeof import("./module/services/economy/cost.js").grantedAttacks;
        openAttacks: typeof import("./module/services/economy/openAttacks.js").openAttacks;
        attackCoveredBy: typeof import("./module/services/economy/openAttacks.js").attackCoveredBy;
        opportunity: {
            meleeReach: typeof import("./module/services/economy/reach.js").meleeReach;
            footprintDistance: typeof import("./module/services/economy/opportunity.js").footprintDistance;
            possibleReactors: typeof import("./module/services/economy/opportunity.js").possibleReactors;
            provokes: typeof import("./module/services/economy/opportunity.js").provokes;
        };
        costContributors: {
            register: typeof import("./module/services/economy/cost.js").registerCostContributor;
            entries: () => string[];
        };
        issueContributors: {
            register: typeof import("./module/services/economy/issues.js").registerIssueContributor;
            entries: () => string[];
        };
    };
    /** What using an activity spends, chosen without dnd5e's dialog: its slot options as dnd5e offers them, dnd5e's usage config for one, spent by dnd5e (lib/usage.ts) */
    usage: {
        choices: typeof usageChoices;
        config: typeof usageConfig;
        level: typeof usageLevel;
        consume: typeof consumeUsage;
    };
    reveals: typeof reveals;
    cueForViewer: typeof cueForViewer;
    /** Tags: named facts about a use and its targets that conditions and entries read; a module registers its own or replaces one */
    tags: {
        register: typeof registerTag;
        get: typeof tagValue;
        names: typeof tagNames;
        definition: typeof tagDefinition;
        replaced: typeof replacedTags;
        view: typeof tagsView;
    };
    /** The settings registry: every setting declared once; modules register their own (shown in the panel's Modules tab) */
    settings: {
        migrateClientToUser: typeof migrateClientToUserSettings;
        /** The Table settings' Overview: features with their levels, profiles, setting levels, opening the panel at a section */
        overview: {
            features: typeof overviewFeatures;
            profiles: typeof overviewProfiles;
            apply: typeof applyOverviewLevels;
            open: typeof openSettingsPanel;
        };
        register: typeof import("./module/lib/settingsRegistry.js").registerSetting;
        declarations: typeof import("./module/lib/settingsRegistry.js").declarations;
        registered: typeof import("./module/lib/settingsRegistry.js").registeredSettings;
        get: typeof import("./module/lib/settingsRegistry.js").settingValue;
    };
    activityTypeSteps: typeof activityTypeSteps;
    activityTypeStepsMarkdown: typeof activityTypeStepsMarkdown;
    decodeWorkflowOptions: <T>(options: T) => T;
    encodeWorkflowOptions: <T>(options: T) => T;
    createEffects: typeof createEffects;
    DamageOnlyWorkflow: typeof DamageOnlyWorkflow;
    debug: (...args: any[]) => void;
    displayDSNForRoll: typeof displayDSNForRoll;
    doConcentrationCheck: typeof doConcentrationCheck;
    doOverTimeEffect: typeof doOverTimeEffect;
    DummyWorkflow: typeof DummyWorkflow;
    evalAllConditions: typeof evalAllConditions;
    evalCondition: typeof evalCondition;
    findNearby: typeof findNearby;
    findNearbyCount: typeof findNearbyCount;
    fromUuidSync: typeof fromUuidSync;
    getCachedChatMessage: typeof getCachedDocument;
    getChanges: typeof getChanges;
    getConcentrationEffect: typeof getConcentrationEffect;
    getDistance: typeof getDistance;
    measureTokens: typeof measureTokens;
    applyCalculatedDamage: typeof applyCalculatedDamage;
    /** Flows: the order each kind of use meets the steps, and the coarse steps a module inserts around */
    flows: {
        get: typeof getFlow;
        list: typeof allFlows;
        coarseStepOf: typeof coarseStepOf;
        /**
         * What a use of `activity` would run (steps/api.ts previewFlow); `flow` defaults to the one the settings pick.
         * @param activity the activity whose use is previewed
         * @param options `flow`: the id of the flow to preview; `steps`: step changes for the use, as its `workflowOptions.steps`
         */
        preview: (activity: Activity, options?: {
            flow?: string;
            steps?: unknown[];
        }) => import("./module/steps/api.js").FlowPreview;
    };
    steps: {
        register(step: {
            id: string;
            name?: string;
            reads?: string[];
            writes?: string[];
            actsOn?: import("./module/steps/steps.js").ActivityCapability[];
            run: (ctx: import("./module/steps/steps.js").StepContext) => unknown;
        }): void;
        unregister(id: string): boolean;
        insert(change: {
            step: string;
            before?: string;
            after?: string;
        } & {
            when?: (workflow: import("./module/steps/steps.js").StepUse) => boolean;
            priority?: number;
            source?: string;
        }): void;
        replace(change: {
            target: string;
            step: string;
        } & {
            when?: (workflow: import("./module/steps/steps.js").StepUse) => boolean;
            priority?: number;
            source?: string;
        }): void;
        wrap(change: {
            target: string;
            wrapper: string;
        } & {
            when?: (workflow: import("./module/steps/steps.js").StepUse) => boolean;
            priority?: number;
            source?: string;
        }): void;
        remove(change: {
            target: string;
        } & {
            when?: (workflow: import("./module/steps/steps.js").StepUse) => boolean;
            priority?: number;
            source?: string;
        }): void;
        removeChanges(source: string): number;
        get(id: string): import("./module/steps/steps.js").Step | undefined;
    };
    /** `problems(list)`: what in a document's rules their schema can't hold (lib/entries/entryModel.ts) */
    /** `mount(container, host)`: a document's rules edited in place (apps/entriesForm.ts: sentences, or the form) */
    entries: {
        takeAction: typeof takeAction;
        problems: typeof ruleProblems;
        mount: typeof mountEntries;
        /** On-use macro text as the rules that say the same, and the effect change giving them (lib/entries/onUseConvert.ts) */
        fromOnUse: typeof rulesFromOnUse;
        /** Rule text (lib/entries/ruleText.ts): `formatText(rules, { width, indent })` writes keys unquoted; `parseText(text)` reads that or strict JSON */
        formatText: typeof formatRuleText;
        parseText: typeof parseRuleText;
        registerEvent: typeof import("./module/lib/entries/engine.js").registerEvent;
        registerAction: typeof import("./module/lib/entries/engine.js").registerAction;
        branchKeys: typeof import("./module/lib/entries/branches.js").branchKeys;
        extendAction: typeof import("./module/lib/entries/actionExtensions.js").extendAction;
        registerHome: typeof import("./module/lib/entries/homes.js").registerEntryHome;
        restrictEditing: typeof import("./module/lib/entries/homes.js").restrictEntryEditing;
        registerTriggers: typeof registerTriggers;
        triggersFor: typeof import("./module/lib/entries/triggerTypes.js").triggersFor;
        inWords: (document: foundry.abstract.Document.Any) => string[];
        registerVocabulary: typeof import("./module/lib/entries/vocabulary.js").registerVocabulary;
        vocabularies: typeof import("./module/lib/entries/vocabulary.js").loadedVocabularies;
        registerEditorSection: typeof import("./module/lib/entries/editorSections.js").registerEditorSection;
        unregisterEditorSection: typeof import("./module/lib/entries/editorSections.js").unregisterEditorSection;
        editorSections: typeof import("./module/lib/entries/editorSections.js").editorSections;
        listening: typeof import("./module/lib/entries/engine.js").actorListening;
        responders: typeof import("./module/lib/entries/engine.js").eventResponders;
        audit: typeof import("./module/lib/entries/engine.js").auditResponders;
        objectsAnswering: typeof import("./module/lib/entries/engine.js").objectsAnswering;
        collect: typeof import("./module/lib/entries/engine.js").collectEntries;
        run: typeof import("./module/lib/entries/engine.js").runEvent;
        state: typeof import("./module/lib/entries/engine.js").entryState;
        toggles: typeof import("./module/lib/entries/offers.js").listToggles;
        setToggle: typeof import("./module/lib/entries/offers.js").setToggle;
        editToggles: typeof import("./module/lib/entries/offers.js").editToggles;
        events: () => string[];
        of: (item: Item.Implementation) => import("./module/lib/entries/engine.js").ItemEntryView[];
        eventsOf: (item: Item.Implementation) => string[];
        actions: () => string[];
        fields: () => import("./module/api/public.js").ModelFieldClasses;
    };
    /** Rules as data: entries for an item by its identifier, registered by a source; overlay items registered as rules; the automation report */
    rules: {
        registerOverlays: typeof registerOverlayPack;
        unregisterOverlays: typeof unregisterOverlayPack;
        registerOverlay: typeof registerOverlay;
        applyOverlayData: typeof applyOverlayData;
        saveAsOverlay: typeof saveAsOverlay;
        overlayDiff: typeof overlayDiff;
        registerCreatureSettings: typeof registerCreatureSettings;
        overlayToEdit: typeof overlayToEdit;
        overlaySources: typeof overlaySources;
        automation: typeof automationReport;
        report: typeof import("./module/lib/entries/rules.js").rulesReport;
        register: typeof import("./module/lib/entries/rules.js").registerRule;
        for: typeof import("./module/lib/entries/rules.js").describeRuleFor;
        aliases: {
            register: typeof import("./module/lib/entries/rules.js").registerAliases;
            of: typeof import("./module/lib/entries/rules.js").aliasOf;
            registered: () => {
                [k: string]: {
                    [x: string]: string;
                };
            };
        };
        sources: () => {
            source: string;
            identifier: string;
            rules: "2024" | "2014" | undefined;
            type: string | undefined;
        }[];
    };
    requests: {
        askOwner: typeof askOwner;
        answerForm: typeof answerForm;
        registerForm: typeof registerOwnerForm;
        ask: typeof import("./module/lib/requests.js").askUser;
        registerHandler: typeof import("./module/lib/requests.js").registerRequestHandler;
        unregisterHandler: typeof import("./module/lib/requests.js").unregisterRequestHandler;
        settle: typeof import("./module/lib/requests.js").settleRequest;
        pause: typeof import("./module/lib/requests.js").pauseRequest;
        held: typeof import("./module/lib/requests.js").heldRequests;
        for: typeof import("./module/lib/requests.js").requestsFor;
        incoming: typeof import("./module/lib/requests.js").incomingRequests;
    };
    /** midi's steps in dnd5e's damage calculation, by id: get, replace or add one, remove one, and the order they run in */
    damageCalculation: {
        get: typeof getDamageCalculationStep;
        register: typeof registerDamageCalculationStep;
        remove: typeof removeDamageCalculationStep;
        order: typeof damageCalculationOrder;
    };
    UNMEASURABLE_DISTANCE: number;
    getItemFromEffectOrigin: typeof getItemFromEffectOrigin;
    getTokenPlayerName: typeof getTokenPlayerName;
    tokenVisuals: typeof tokenVisuals;
    refreshTokenVisuals: typeof refreshTokenVisuals;
    getTokenPlayerNameForUser: typeof getTokenPlayerNameForUser;
    getTokenForActor: typeof getOrCreateTokenForActor;
    getTokenForActorAsSet: typeof getOrCreateTokenForActorAsSet;
    getTraitMult: (actor: Actor.Implementation, dmgTypeString: string, item: Item.Implementation, damageProperties?: string[]) => number;
    getUndoQueue: typeof getUndoQueue;
    getActorWoundedSemaphore: typeof getActorWoundedSemaphore;
    getVitalityItem: typeof getVitalityItem;
    getVitalityMax: typeof getVitalityMax;
    getVitalityValue: typeof getVitalityValue;
    hasCondition: typeof hasCondition;
    hasUsedAction: typeof hasUsedAction;
    hasUsedBonusAction: typeof hasUsedBonusAction;
    hasUsedReaction: typeof hasUsedReaction;
    hasVitalitySystem: typeof hasVitalitySystem;
    isTargetable: typeof isValidTarget;
    log: (...args: any[]) => void;
    MidiDependentsRegistry: typeof MidiDependentsRegistry;
    midiRenderRoll: typeof midiRenderRoll;
    midiRenderAttackRoll: typeof midiRenderAttackRoll;
    midiRenderDamageRoll: typeof midiRenderDamageRoll;
    midiRenderBonusDamageRoll: typeof midiRenderBonusDamageRoll;
    midiRenderOtherDamageRoll: typeof midiRenderOtherDamageRoll;
    MidiSounds: typeof MidiSounds;
    MidiRegionActivityBehaviorType: typeof MidiRegionActivityBehaviorType;
    MidiRegionLightBehaviorType: typeof MidiRegionLightBehaviorType;
    modifyDamageBy: typeof modifyDamageBy;
    /** Figures worked out from a damage entry or a use's rolls: amounts, healingAdjusted, healingAdjustedRolls, byCategory, sumRolls */
    damageTotals: {
        amounts: typeof import("./module/utils.js").calculateDamageAmounts;
        healingAdjusted: typeof import("./module/utils.js").healingAdjustedTotalDamage;
        healingAdjustedRolls: typeof import("./module/utils.js").healingAdjustedRollTotal;
        byCategory: typeof import("./module/utils.js").damageDetailsByCategory;
        sumRolls: typeof sumRolls;
    };
    sumRolls: typeof sumRolls;
    moveToken: typeof moveToken;
    moveTokenAwayFromPoint: typeof moveTokenAwayFromPoint;
    forcedMovement: {
        push(target: string | Actor<"character" | "encounter" | "faction" | "group" | "npc" | "vehicle" | import("fvtt-types/src/foundry/common/abstract/document.mjs").default.ModuleSubType> | TokenOrDocument | null | undefined, options: {
            from: (string | Actor<"character" | "encounter" | "faction" | "group" | "npc" | "vehicle" | import("fvtt-types/src/foundry/common/abstract/document.mjs").default.ModuleSubType> | TokenOrDocument | null | undefined) | import("./module/services/forcedMovement/service.js").Point;
            distance: number;
        }): Promise<import("./module/services/forcedMovement/service.js").ForcedMoveResult>;
        pull(target: string | Actor<"character" | "encounter" | "faction" | "group" | "npc" | "vehicle" | import("fvtt-types/src/foundry/common/abstract/document.mjs").default.ModuleSubType> | TokenOrDocument | null | undefined, options: {
            towards: (string | Actor<"character" | "encounter" | "faction" | "group" | "npc" | "vehicle" | import("fvtt-types/src/foundry/common/abstract/document.mjs").default.ModuleSubType> | TokenOrDocument | null | undefined) | import("./module/services/forcedMovement/service.js").Point;
            distance: number;
        }): Promise<import("./module/services/forcedMovement/service.js").ForcedMoveResult>;
        slide(target: string | Actor<"character" | "encounter" | "faction" | "group" | "npc" | "vehicle" | import("fvtt-types/src/foundry/common/abstract/document.mjs").default.ModuleSubType> | TokenOrDocument | null | undefined, options: {
            angle: number;
            distance: number;
        }): Promise<import("./module/services/forcedMovement/service.js").ForcedMoveResult>;
        move: (request: import("./module/services/forcedMovement/service.js").ForcedMoveRequest) => Promise<import("./module/services/forcedMovement/service.js").ForcedMoveResult>;
    };
    MQfromActorUuid: typeof fromActorUuid;
    MQfromUuid: typeof fromUuidSync;
    playerFor: typeof playerFor;
    playerForActor: typeof playerForActor;
    answererFor: typeof answererFor;
    configLabel: typeof configLabel;
    processWoundedStatus: typeof processWoundedStatus;
    raceOrType: typeof raceOrType;
    reactionDialog: typeof reactionDialog;
    removeActionUsed: typeof removeActionUsed;
    removeBonusActionUsed: typeof removeBonusActionUsed;
    removeEffects: typeof removeEffects;
    removeHiddenCondition: typeof removeHiddenCondition;
    removeInvisibleCondition: typeof removeInvisibleCondition;
    removeMostRecentWorkflow: typeof removeMostRecentWorkflow;
    removeReactionUsed: typeof removeReactionUsed;
    resolveItemMacro: typeof resolveItemMacro;
    resolveActivityMacro: typeof resolveActivityMacro;
    requiresTargetConfirmation: typeof requiresTargetConfirmation;
    resolveTargetConfirmation: typeof resolveTargetConfirmation;
    RollModifierTracker: typeof RollModifierTracker;
    setActionUsed: typeof setActionUsed;
    setBonusActionUsed: typeof setBonusActionUsed;
    setReactionUsed: typeof setReactionUsed;
    sizeNumeric: typeof sizeNumeric;
    showUndoQueue: typeof showUndoQueue;
    showUndoWorkflowApp: typeof showUndoWorkflowApp;
    teleportToken: typeof teleportToken;
    testfunc: typeof testfunc;
    toggleStatus: typeof toggleStatus;
    actorEffectsSettled: typeof actorEffectsSettled;
    queueActorEffects: typeof queueActorEffects;
    tokenForActor: typeof tokenForActor;
    /** Generic actions (Hide, Search, Help, Grapple; a module adds doors, locks, objects): register, available, run */
    genericActions: {
        config: {
            row: typeof compactRow;
            status: typeof statusLine;
            number: (name: string, value: unknown, placeholder?: string) => HTMLInputElement;
            text: (name: string, value: unknown, placeholder?: string) => HTMLInputElement;
            check: (name: string, value: unknown) => HTMLInputElement;
            registerPart: typeof registerConfigPart;
            open: (document: Parameters<typeof ObjectSettings.open>[0], part?: string) => ObjectSettings;
            parts: {
                readonly search: 10;
                readonly access: 15;
                readonly lock: 20;
                readonly trap: 25;
                readonly object: 30;
                readonly rules: 40;
            };
            /** Whether an application is one of a document's own sheets that take midi's additions (configSection.ts) */
            isOwnSheet: typeof isOwnSheet;
        };
        register: typeof import("./module/api/public.js").registerGenericAction;
        unregister: typeof import("./module/api/public.js").unregisterGenericAction;
        available: typeof import("./module/api/public.js").availableGenericActions;
        run: typeof import("./module/api/public.js").runGenericAction;
        list: typeof import("./module/api/public.js").registeredGenericActions;
        searchSkills: typeof import("./module/api/public.js").searchSkills;
        has: typeof import("./module/api/public.js").hasGenericActions;
        registerTargetKind: typeof import("./module/api/public.js").registerTargetKind;
        targetKind: (subject: Token | PlaceableObject.Any | import("./module/api/public.js").GenericActionTarget | null | undefined, ref: Token | PlaceableObject.Any | import("./module/api/public.js").GenericActionTarget | null | undefined) => import("./module/api/public.js").GenericActionTargetKind | undefined;
        reach: {
            rule: typeof import("./module/api/public.js").reachRule;
            defaultRule: typeof import("./module/api/public.js").defaultReachRule;
            set: typeof import("./module/api/public.js").setReachRule;
            reason: typeof import("./module/api/public.js").reachReason;
            rows: typeof import("./module/api/public.js").reachRows;
        };
        providers: {
            register: typeof import("./module/api/public.js").registerActionProvider;
            list: typeof import("./module/api/public.js").actionProviders;
            set: typeof import("./module/api/public.js").setActionProvider;
        };
    };
    /** `userInitiated()`: whether the targeting under way is the user's own (a click, right-click or box select), not code's */
    targets: {
        userInitiated: () => boolean;
    };
    hands: {
        get: typeof import("./module/services/hands.js").handsOf;
        held: typeof import("./module/services/hands.js").heldIn;
        ammunition: typeof import("./module/services/hands.js").ammunitionOf;
        pickUp: typeof import("./module/services/hands.js").pickUpThrown;
        attackMode: typeof import("./module/services/hands.js").handsAttackMode;
        switch: typeof import("./module/services/hands.js").switchHands;
        cycle: typeof import("./module/services/hands.js").cycleHands;
        place: typeof import("./module/services/hands.js").placeInHand;
        clear: typeof import("./module/services/hands.js").clearHand;
        save: typeof import("./module/services/hands.js").saveHands;
    };
    /** Items let go of: `drop` (the itemDrop service), `letGo` (unequipped, out of hand) */
    items: {
        drop: typeof import("./module/services/itemDrop.js").dropItems;
        letGo: typeof import("./module/services/itemDrop.js").letGo;
    };
    /** Choices: `registerKind` (a preset of a choice's fields), `registerSource` (where options come from), `kinds`, `sources` */
    choices: {
        registerKind: typeof registerChoiceKind;
        registerSource: typeof registerChoiceSource;
        kinds: () => {
            id: string;
            label: string;
        }[];
        sources: () => string[];
    };
    /** A creature's reaction offered against another outside a use's own steps (a world generic action it may punish) */
    reactions: {
        offerOpportunity: typeof offerOpportunity;
    };
    turnModel: {
        get: typeof import("./module/services/turnModel/model.js").getTurnModel;
        peek: typeof import("./module/services/turnModel/model.js").peekTurnModel;
        build: typeof import("./module/services/turnModel/model.js").buildTurnModel;
    };
    hud: {
        register: typeof import("./module/services/turnModel/hud.js").registerHud;
        list: typeof import("./module/services/turnModel/hud.js").listHuds;
        active: typeof import("./module/services/turnModel/hud.js").activeHud;
        choice: typeof import("./module/services/turnModel/hud.js").hudChoice;
        playerChoice: typeof import("./module/services/turnModel/hud.js").playerChoice;
        tableChoice: typeof import("./module/services/turnModel/hud.js").tableChoice;
        choose: typeof import("./module/services/turnModel/hud.js").setHudChoice;
        chooseForTable: typeof import("./module/services/turnModel/hud.js").setTableChoice;
        cycle: typeof import("./module/services/turnModel/hud.js").cycleHud;
        token: typeof import("./module/services/turnModel/hud.js").hudToken;
        refresh: typeof import("./module/services/turnModel/hud.js").hudChanged;
        roles: typeof import("./module/services/turnModel/hud.js").HUD_ROLES;
        switcher: (anchor: HTMLElement, role?: import("./module/services/turnModel/hud.js").HudRole) => void;
        openSettings: () => void;
    };
    attack: {
        prime: typeof import("./module/services/clickToAttack/service.js").primeAttack;
        cancel: typeof import("./module/services/clickToAttack/service.js").cancelPrimed;
        enabled: () => boolean;
        allowed: () => boolean;
        defaultAttack: typeof import("./module/services/clickToAttack/service.js").defaultAttack;
        attack: typeof import("./module/services/clickToAttack/service.js").attackTarget;
    };
    useOptions: {
        register: typeof import("./module/services/useOptions/registry.js").registerUseOptions;
    };
    /** midi's optional rules as registered providers and contributors: listed with their settings, set, unregistered; `conditions`: the rules applied to a condition */
    optionalRules: {
        conditions: {
            register: typeof import("./rules/conditionRules.js").registerConditionRule;
            get: (status: string) => import("./rules/conditionRules.js").ConditionRule | undefined;
            remove: (status: string) => boolean;
            list: () => string[];
        };
        list: () => {
            on: boolean;
            registered: boolean;
            available: boolean;
            settings: {
                value: unknown;
                key: string;
                type: "boolean" | "number" | "string";
                label: string;
                hint?: string;
                choices?: Record<string, unknown>;
                default?: unknown;
                field?: foundry.data.fields.DataField.Any;
                get?(): unknown;
                set?(value: unknown): Promise<void>;
            }[];
            id: string;
            setting: import("./rules/registry.js").RuleSetting | string;
            service: string;
            label: string;
            get?(key: string): unknown;
            set?(key: string, value: unknown): Promise<void> | void;
            mechanic?: boolean;
        }[];
        declare: (info: import("./rules/registry.js").RuleInfo) => import("./rules/registry.js").RuleInfo;
        undeclare: (id: string) => void;
        set: typeof import("./rules/registry.js").setRuleSetting;
        on: typeof import("./rules/registry.js").ruleOn;
        active: typeof import("./rules/registry.js").ruleActive;
    };
    /** Picking and rerolling dice: the picker helpers, and reroll(rolls, { max, keep, actor }) asking the roller (diceReroll service) */
    dice: {
        choices: typeof diceChoices;
        suggestLow: typeof suggestLowChoices;
        pick: typeof pickDice;
        reroll: typeof rerollDice;
        rerollChosen: typeof rerollChosen;
        controlHTML: typeof diceControlHTML;
        wire: typeof wireDicePickers;
    };
    multiattack: {
        plan: typeof import("./module/services/multiattack/plans.js").multiattackPlan;
        providers: () => string[];
        setPlan: typeof import("./module/services/multiattack/plans.js").setGmPlan;
        key: typeof import("./module/services/multiattack/plans.js").planKey;
        keys: typeof import("./module/lib/creatureKeys.js").creatureKeys;
        item: typeof import("./module/services/multiattack/plans.js").multiattackItem;
        parse: typeof import("./module/lib/multiattack.js").parseMultiattack;
        resolve: typeof import("./module/lib/multiattack.js").resolvePlan;
        open: (actor: Actor.Implementation) => import("./module/services/multiattack/run.js").MultiattackRun | undefined;
        state: typeof import("./module/services/multiattack/service.js").multiattackState;
        start: typeof import("./module/services/multiattack/run.js").openMultiattack;
        sheet: (actor: Actor.Implementation) => import("./module/apps/multiattack/MultiattackRunSheet.js").MultiattackRunSheet;
        edit: (actor: Actor.Implementation) => Promise<import("./module/apps/multiattack/MultiattackPlanEditor.js").MultiattackPlanEditor>;
        sampleCopies: () => Actor<"character" | "encounter" | "faction" | "group" | "npc" | "vehicle" | import("fvtt-types/src/foundry/common/abstract/document.mjs").default.ModuleSubType>[];
        removeSampleCopies: () => Promise<number>;
    };
    /** The GM's hold: uses stopped at a hold point (attack, saves, damage, effects) or a Confirm Roll stop; listed, released, dropped; the world's and an actor's points; the panel */
    holds: {
        open: () => undefined;
        points: readonly ["attack", "saves", "damage", "effects"];
        list: typeof import("./module/lib/holds.js").heldUses;
        release: typeof import("./module/lib/holds.js").releaseHold;
        drop: typeof import("./module/lib/holds.js").dropHold;
        pointsFor: typeof import("./module/lib/holds.js").holdPointsFor;
        world: typeof import("./module/lib/holds.js").worldHoldPoints;
        setWorld: (value: import("./module/lib/holds.js").HoldPoint[]) => Promise<("effects" | "damage" | "attack" | "saves")[]>;
        setActor: (actor: Actor.Implementation, value: import("./module/lib/holds.js").HoldPoint[]) => Promise<Actor<"character" | "encounter" | "faction" | "group" | "npc" | "vehicle" | import("fvtt-types/src/foundry/common/abstract/document.mjs").default.ModuleSubType> | undefined>;
    };
    /** Deferred (readied) uses: ready one, paying its cost now; list, release with targets, or drop them */
    deferred: {
        watchesTriggers: boolean;
        offer: typeof offerRelease;
        matches: typeof whoMatches;
        readier: typeof readierOf;
        ready: typeof import("./module/lib/deferred.js").readyActivity;
        list: typeof import("./module/lib/deferred.js").deferredUses;
        release: typeof import("./module/lib/deferred.js").releaseDeferred;
        drop: typeof import("./module/lib/deferred.js").dropDeferred;
    };
    /** The turn checklist: what a creature's owner should know at its turn's start and before ending it; contributors add items; the panel */
    checklist: {
        open: (actor: Actor.Implementation) => undefined;
        for: typeof import("./module/lib/checklist.js").checklistFor;
        register: typeof import("./module/lib/checklist.js").registerChecklistContributor;
        contributors: () => string[];
    };
    tokenFor: typeof tokenFor;
    tokenOf: typeof tokenOf;
    isEphemeralToken: typeof isEphemeralToken;
    TokenDocumentSet: typeof TokenDocumentSet;
    setTokenDocumentSets: typeof setTokenDocumentSets;
    tokenDocumentSets: typeof tokenSetDocumentMode;
    TrapWorkflow: typeof TrapWorkflow;
    typeOrRace: typeof typeOrRace;
    undoMostRecentWorkflow: typeof undoMostRecentWorkflow;
    updateEffects: typeof updateEffects;
    validRollAbility: typeof validRollAbility;
    warn: (...args: any[]) => void;
    Workflow: typeof Workflow;
    workflowClass: typeof Workflow;
    /** midi's workflow classes by name */
    Workflows: {
        Workflow: typeof Workflow;
        DamageOnlyWorkflow: typeof DamageOnlyWorkflow;
        TrapWorkflow: typeof TrapWorkflow;
        DummyWorkflow: typeof DummyWorkflow;
    };
    /** midi's ChatMessage document class and its damage application element */
    ChatClasses: {
        ChatMessageMidi: import("./module/ChatClasses/ChatMessageMidi.js").ChatMessageMidiClass;
        DamageApplicationElementMidi: typeof DamageApplicationElementMidi;
    };
    /** Kept at the top level as well as in apps: users are told to open it as MidiQOL.TroubleShooter */
    TroubleShooter: typeof TroubleShooter;
    /** A usage card's midi data: MidiQOL.cards.data(message), .records, .tokens(message, "hit"), .rolls */
    cards: {
        data: typeof import("./module/lib/cardState.js").cardMidi;
        records: (message: ChatMessage.Implementation | null | undefined) => import("./module/lib/cardState.js").CardRecord[];
        tokens: (message: ChatMessage.Implementation | null | undefined, set: import("./module/lib/cardState.js").RecordSet) => string[];
        rolls: (message: ChatMessage.Implementation | null | undefined, types: string | readonly string[]) => Roll[];
    };
    /** midi's application classes: panels, dialogs and editors */
    apps: {
        ConditionEditor: typeof ConditionEditor;
        ConditionBuilder: typeof ConditionBuilder;
        ConfigPanel: typeof ConfigPanel;
        DependentsExplorer: typeof DependentsExplorer;
        MidiActivityChoiceDialog: typeof MidiActivityChoiceDialog;
        MidiRollChoiceDialog: typeof MidiRollChoiceDialog;
        ModuleReviewDialog: typeof ModuleReviewDialog;
        PlayerView: typeof PlayerView;
        ReactionDialog: typeof ReactionDialog;
        BonusPromptApp: typeof BonusPromptApp;
        SoundConfigPanel: typeof SoundConfigPanel;
        TargetConfirmationConfig: typeof TargetConfirmationConfig;
        TargetConfirmationDialog: typeof TargetConfirmationDialog;
        TroubleShooter: typeof TroubleShooter;
        VisualsEditor: typeof VisualsEditor;
        PlayerSettingsView: typeof PlayerSettingsView;
        UndoWorkflow: typeof UndoWorkflow;
    };
    /** Set true to have `evalCondition` log each expression with its sandbox, and its result, to the console */
    logEvaluationData: boolean;
    /** midi's own functions for modules released with it (api/internals.ts): not a public contract */
    internals: {
        version: number;
        readonly isOwnSheet: typeof isOwnSheet;
        refreshCreatureKinds: () => Promise<string[]>;
        optionList: typeof import("./module/api/public.js").optionList;
        readonly CONFIG_PARTS: {
            readonly search: 10;
            readonly access: 15;
            readonly lock: 20;
            readonly trap: 25;
            readonly object: 30;
            readonly rules: 40;
        };
        readonly knowledgeStore: {
            ownTrait: typeof import("./module/lib/creatureKnowledge.js").ownTrait;
            records: () => Record<string, import("./module/lib/creatureKnowledge.js").KindRecord>;
            kindName: (tokenUuid: string) => string | undefined;
            merge(records: Record<string, import("./module/lib/creatureKnowledge.js").KindRecord | null>): Promise<void>;
        };
        readonly ConditionBuilder: typeof ConditionBuilder;
        readonly actionLabel: typeof import("./module/lib/entries/engine.js").actionLabel;
        readonly actionModel: typeof import("./module/lib/entries/engine.js").actionModel;
        readonly actionFields: typeof import("./module/lib/entries/entryModel.js").actionFields;
        readonly entryFields: typeof import("./module/lib/entries/entryModel.js").entryFields;
        readonly registeredActionKeys: typeof import("./module/lib/entries/engine.js").registeredActionKeys;
        readonly setSentenceDrawer: typeof import("./module/apps/entriesOutline.js").setSentenceDrawer;
        readonly actionProblems: typeof import("./module/lib/entries/engine.js").actionProblems;
        readonly activityOvertimeEntries: typeof import("./module/lib/entries/overtime.js").activityOvertimeEntries;
        readonly addWorldTerm: typeof import("./module/lib/entries/vocabulary.js").addWorldTerm;
        readonly adoptOverlay: typeof import("./module/lib/entries/overlays.js").adoptOverlay;
        readonly applyingActivity: typeof import("./module/lib/effectSource.js").applyingActivity;
        readonly ask: typeof import("./module/api/public.js").ask;
        readonly askTermWords: typeof import("./module/lib/entries/vocabulary.js").askTermWords;
        readonly automationNotes: typeof import("./module/api/public.js").automationNotes;
        readonly formatRuleText: typeof formatRuleText;
        readonly parseRuleText: typeof parseRuleText;
        readonly canEditEntries: typeof import("./module/lib/entries/homes.js").canEditEntries;
        readonly convertOvertime: typeof import("./module/lib/entries/overtime.js").convertOvertime;
        readonly convertOnUse: typeof import("./module/lib/entries/onUseConvert.js").convertOnUse;
        readonly onUseConversion: typeof import("./module/lib/entries/onUseConvert.js").onUseConversion;
        readonly onUseTable: typeof import("./module/lib/onUseTable.js").onUseTable;
        readonly convertRegionRules: typeof import("./module/lib/entries/areaEvents.js").convertRegionRules;
        readonly overtimeConversion: typeof import("./module/lib/entries/overtime.js").overtimeConversion;
        readonly conditionInWords: typeof import("./module/lib/entries/sentences.js").conditionInWords;
        readonly conditionText: typeof import("./module/lib/entries/conditionVocabulary.js").conditionText;
        readonly configOptions: typeof import("./module/lib/entries/config.js").configOptions;
        readonly configSchema: typeof import("./module/lib/entries/config.js").configSchema;
        readonly configSettings: import("./module/settings.js").ConfigSettings;
        readonly contributedEventText: typeof import("./module/api/public.js").contributedEventText;
        readonly defineService: typeof import("./module/api/services.js").defineService;
        readonly describeRuleFor: typeof import("./module/lib/entries/rules.js").describeRuleFor;
        readonly drawRulesSummary: typeof import("./module/apps/rulesSummary.js").drawRulesSummary;
        readonly editorSections: typeof import("./module/lib/entries/editorSections.js").editorSections;
        readonly engineWho: typeof import("./module/lib/entries/names.js").engineWho;
        readonly entries: typeof import("./module/api/services.js").entries;
        readonly entriesOfDocument: typeof import("./module/lib/entries/homes.js").entriesOfDocument;
        readonly entryHomeOf: typeof import("./module/lib/entries/homes.js").entryHomeOf;
        readonly entryRoot: typeof import("./module/lib/entries/homes.js").entryRoot;
        readonly entrySentence: typeof import("./module/lib/entries/sentences.js").entrySentence;
        readonly eventRecord: typeof import("./module/lib/entries/engine.js").eventRecord;
        readonly i18n: (key: SelectOptionValue) => string;
        readonly isActivity: typeof import("./module/lib/entries/homes.js").isActivity;
        readonly isReactionRule: typeof import("./module/lib/entries/engine.js").isReactionRule;
        readonly effectSourceItem: typeof import("./module/lib/effectSource.js").effectSourceItem;
        readonly effectSourceActor: typeof import("./module/lib/effectSource.js").effectSourceActor;
        readonly matchesRole: typeof import("./module/lib/entries/rules.js").matchesRole;
        readonly mergeOverlay: typeof import("./module/lib/entries/overlayMerge.js").mergeOverlay;
        readonly mountConditionRows: typeof import("./module/apps/ConditionBuilder.js").mountConditionRows;
        readonly mountEntries: typeof mountEntries;
        readonly onUseMacroOptions: import("./globals.js").SelectOptions;
        readonly overlayBase: typeof import("./module/lib/entries/overlays.js").overlayBase;
        readonly overlayModeOf: typeof import("./module/lib/entries/overlays.js").overlayModeOf;
        readonly overlayNoteFor: typeof import("./module/lib/entries/overlays.js").overlayNoteFor;
        readonly overlayReach: typeof import("./module/lib/entries/overlays.js").overlayReach;
        readonly overlayRemovedParts: typeof import("./module/lib/entries/overlays.js").overlayRemovedParts;
        readonly overlaySummary: typeof import("./module/lib/entries/overlays.js").overlaySummary;
        readonly overlaysOn: typeof import("./module/lib/entries/overlays.js").overlaysOn;
        readonly overtimeEntries: typeof import("./module/lib/entries/overtime.js").overtimeEntries;
        readonly regionRuleCount: typeof import("./module/lib/entries/areaEvents.js").regionRuleCount;
        readonly regionRulesAsEntries: typeof import("./module/lib/entries/regionRuleEntries.js").regionRulesAsEntries;
        readonly recipe: typeof import("./module/lib/entries/recipes.js").recipe;
        readonly recipeHint: (r: import("./module/api/public.js").Recipe) => string;
        readonly recipeLabel: (r: import("./module/api/public.js").Recipe) => string;
        readonly recipesFor: typeof import("./module/lib/entries/recipes.js").recipesFor;
        readonly recognisedTrigger: typeof import("./module/api/public.js").recognisedTrigger;
        readonly register: typeof import("./module/api/services.js").register;
        readonly registerConfigPart: typeof registerConfigPart;
        readonly registeredEvents: typeof registeredEvents;
        readonly reportServiceProblem: typeof import("./module/api/services.js").reportServiceProblem;
        readonly ruleFor: typeof import("./module/lib/entries/rules.js").ruleFor;
        readonly openRulesAt: typeof import("./module/apps/entriesPart.js").openRulesAt;
        readonly rulesInWords: typeof import("./module/lib/entries/rulesSummary.js").rulesInWords;
        readonly sectionValues: typeof import("./module/lib/entries/editorSections.js").sectionValues;
        readonly setOverlayChange: typeof import("./module/lib/entries/overlays.js").setOverlayChange;
        readonly setOverlayOpener: typeof import("./module/lib/entries/overlays.js").setOverlayOpener;
        readonly setRulesOpener: typeof import("./module/apps/rulesSummary.js").setRulesOpener;
        readonly specialDurationChoices: Record<string, string>;
        readonly storedWhoName: typeof import("./module/lib/entries/names.js").storedWhoName;
        readonly termName: typeof import("./module/lib/entries/vocabulary.js").termName;
        readonly triggerGroups: typeof import("./module/lib/entries/sentences.js").triggerGroups;
        readonly triggerTypeOf: typeof import("./module/lib/entries/triggerTypes.js").triggerTypeOf;
        readonly triggersFor: typeof import("./module/lib/entries/triggerTypes.js").triggersFor;
        readonly unusedRuleFor: typeof import("./module/lib/entries/rules.js").unusedRuleFor;
        readonly workingItem: typeof import("./module/lib/entries/overlays.js").workingItem;
        readonly writeOverlayFrom: typeof import("./module/lib/entries/overlays.js").writeOverlayFrom;
        readonly hands: typeof import("./module/services/hands.js");
        readonly activeHud: typeof import("./module/services/turnModel/hud.js").activeHud;
        readonly hudApi: {
            register: typeof import("./module/services/turnModel/hud.js").registerHud;
            list: typeof import("./module/services/turnModel/hud.js").listHuds;
            active: typeof import("./module/services/turnModel/hud.js").activeHud;
            choice: typeof import("./module/services/turnModel/hud.js").hudChoice;
            playerChoice: typeof import("./module/services/turnModel/hud.js").playerChoice;
            tableChoice: typeof import("./module/services/turnModel/hud.js").tableChoice;
            choose: typeof import("./module/services/turnModel/hud.js").setHudChoice;
            chooseForTable: typeof import("./module/services/turnModel/hud.js").setTableChoice;
            cycle: typeof import("./module/services/turnModel/hud.js").cycleHud;
            token: typeof import("./module/services/turnModel/hud.js").hudToken;
            refresh: typeof import("./module/services/turnModel/hud.js").hudChanged;
            roles: typeof import("./module/services/turnModel/hud.js").HUD_ROLES;
            switcher: (anchor: HTMLElement, role?: import("./module/services/turnModel/hud.js").HudRole) => void;
            openSettings: () => void;
        };
        readonly hudChanged: typeof import("./module/services/turnModel/hud.js").hudChanged;
        readonly registerHud: typeof import("./module/services/turnModel/hud.js").registerHud;
        readonly turnModelApi: {
            get: typeof import("./module/services/turnModel/model.js").getTurnModel;
            peek: typeof import("./module/services/turnModel/model.js").peekTurnModel;
            build: typeof import("./module/services/turnModel/model.js").buildTurnModel;
        };
        readonly OFFER_DIALOG: string;
        readonly setOfferCloser: typeof import("./module/services/multiattack/legendary.js").setOfferCloser;
        readonly setOfferPresenter: typeof import("./module/services/multiattack/legendary.js").setOfferPresenter;
        readonly isMultiattackItem: (item: Item.Implementation) => boolean;
        readonly heldRequests: typeof import("./module/lib/requests.js").heldRequests;
        readonly incomingRequests: typeof import("./module/lib/requests.js").incomingRequests;
        readonly registerRequestPresenter: typeof import("./module/lib/requests.js").registerRequestPresenter;
        readonly getDistance: typeof getDistance;
        readonly possibleReactors: typeof import("./module/services/economy/opportunity.js").possibleReactors;
        readonly budget: typeof import("./module/services/economy/ledger.js").budget;
        readonly coverFor: typeof coverFor;
        readonly isFlanking: typeof import("./module/api/public.js").isFlanking;
        readonly combatOfToken: typeof import("./module/lib/tokenResolver.js").combatOfToken;
        readonly tokenFor: typeof tokenFor;
        readonly usableNow: typeof import("./module/lib/usableNow.js").usableNow;
        readonly checkActivityRange: typeof checkActivityRange;
        readonly checkIncapacitated: typeof checkIncapacitated;
        readonly configLabel: typeof configLabel;
        readonly displayTokenName: typeof import("./module/utils.js").displayTokenName;
        readonly getTokenPlayerName: typeof getTokenPlayerName;
        readonly spellSlots: typeof import("./module/utils.js").spellSlots;
        readonly creatureKnowledge: typeof import("./module/lib/creatureKnowledge.js").creatureKnowledge;
        readonly preview: typeof preview;
        readonly useOrPrime: typeof import("./module/services/clickToAttack/service.js").useOrPrime;
        readonly reveals: typeof reveals;
        readonly unTimedExecuteAsGM: typeof unTimedExecuteAsGM;
        readonly listToggles: typeof import("./module/lib/entries/offers.js").listToggles;
        readonly setToggle: typeof import("./module/lib/entries/offers.js").setToggle;
        readonly bonusActionHint: typeof import("./module/lib/entries/castingOffers.js").bonusActionHint;
        readonly isCastingOption: typeof import("./module/lib/entries/castingOffers.js").isCastingOption;
        readonly setStandingChoice: typeof import("./module/services/rollBonuses/standing.js").setStandingChoice;
        readonly STANDING_CHOICES: readonly import("./module/api/internals.js").StandingChoice[];
        readonly storedStandings: typeof import("./module/services/rollBonuses/standing.js").storedStandings;
        readonly autoChoices: (actor: Actor.Implementation | null | undefined) => import("./module/lib/rememberedChoices.js").RememberedChoice[];
        readonly forgetChoice: typeof import("./module/lib/rememberedChoices.js").forgetChoice;
        readonly runGenericAction: typeof import("./module/api/public.js").runGenericAction;
        readonly genericActionTarget: typeof import("./module/api/public.js").genericActionTarget;
        readonly deferredUses: typeof import("./module/lib/deferred.js").deferredUses;
        readonly dropDeferred: typeof import("./module/lib/deferred.js").dropDeferred;
        readonly releaseDeferred: typeof import("./module/lib/deferred.js").releaseDeferred;
        readonly heldUses: typeof import("./module/lib/holds.js").heldUses;
        readonly HoldPanel: typeof HoldPanel;
        readonly MidiActivityChoiceDialog: typeof MidiActivityChoiceDialog;
        readonly computeSkillAdvantage: typeof computeSkillAdvantage;
        readonly skillBonusSources: typeof import("./module/lib/rollParts.js").skillBonusSources;
        readonly recordEvents: typeof import("./module/services/combatRecord/service.js").recordEvents;
        readonly activityTargetFilter: typeof import("./module/lib/targetFilter.js").activityTargetFilter;
        readonly fieldFor: typeof import("./module/apps/TurnHudConfig.js").fieldFor;
    };
};
/** DAE's special durations with midi's, for choosing them outside DAE's effect sheet (activity statuses). */
export declare let specialDurationChoices: Record<string, string>;
import { beginPlayerWait, trackPlayerWait, settlePlayerWait, claimPlayerWait, knownPlayerWaits, endPlayerWaitsOwnedBy } from "./module/lib/playerWaits.js";
import { addCardNote, cardNoteMessageData, registerCardNoteRenderer, unregisterCardNoteRenderer, removeCardNote, renderLinkedMessage, visibleRollTotal } from './module/lib/cardNotes.js';
import { contestedRoll } from './module/lib/contestedRoll.js';
import { endHide, hiddenDC, hiddenFrom, hidingCondition, hidingConditionId, markHidden, passivePerception } from './module/lib/hiding.js';
import { hidingSpot, lightLevelAt } from './module/lib/hidingSpot.js';
import { stanchDC } from './module/lib/stanch.js';
import { applyStatusCondition as applyStatusConditionFn } from './module/utils.js';
import { tokenName, tokenNameMarkup } from './module/lib/tokenNames.js';
import { computeTargetsFromTemplates, requiresTargetConfirmation, resolveTargetConfirmation, selectTargetsFromTemplates } from './module/activities/activityHelpers.js';
import { registerCardAction } from './module/activities/cardActions.js';
import { registerCardButtonRule } from './module/activities/usageButtons.js';
import { registerActivityPolicy, activityPolicy } from './module/activities/activityPrototype.js';
import { MoveTokenOptions, TeleportTokenDestination, TokenOrDocument, SelectOptionValue } from './globals.js';
import { DamageApplicationElementMidi } from './module/ChatClasses/DamageApplicationElementMidi.js';
import { fillRulesText } from "./module/lib/rulesText.js";
import { isRunning } from "./module/api/contract.js";
import { coverFor } from "./module/services/cover/service.js";
import { chooseTokens } from "./module/services/targetConfirmation/chooseTokens.js";
import { allFlows, coarseStepOf, getFlow } from "./module/steps/flows.js";
import { damageCalculationOrder, getDamageCalculationStep, registerDamageCalculationStep, removeDamageCalculationStep } from "./module/steps/damageCalculation.js";
import { requestRolls, rollRequest, settleRolls } from "./module/services/rollRequests/service.js";
import { workflowAutoRoll } from "./module/services/rollRequests/adapters.js";
import { registerRollKind, rollKind, rollKindIds } from "./module/services/rollRequests/kinds.js";
import { routeRequest, supportsRequest } from "./module/services/rollRequests/route.js";
import { PendingSaves } from "./module/services/rollRequests/pending.js";
import { moduleRequest, moduleUse } from "./module/services/rollRequests/modules.js";
import type { Activity } from "./globals.js";
import { applyCalculatedDamage } from "./module/damage/application.js";
import { BonusPromptApp } from "./module/services/rollBonuses/promptApp.js";
/** Phase 2's members (setup: they need CONFIG, settings, i18n or game state); their type is part of MidiQOL's (globals.ts) */
declare function midiSetupApi(humanoid: string[], InvisibleDisadvantageVisionModes: string[]): {
    checkRule: typeof checkRule;
    collectSettingData: typeof collectSettingData;
    computeTargetsFromTemplates: typeof computeTargetsFromTemplates;
    /** midi's current settings (ConfigSettings) */
    configSettings: () => import("./module/settings.js").ConfigSettings;
    /** The 14.x release whose deprecation state midi-next matches (the compatibility line) */
    compatibilityLine: typeof compatibilityLine;
    /** Roll requests (saves, checks, a module's kinds): a whole request, its parts, the kinds, midi's own adapters */
    rollRequests: {
        request: typeof rollRequest;
        send: typeof requestRolls;
        settle: typeof settleRolls;
        route: typeof routeRequest;
        supports: typeof supportsRequest;
        registerKind: typeof registerRollKind;
        kind: typeof rollKind;
        kinds: typeof rollKindIds;
        midiAdapter: (id: string) => import("./module/api/public.js").RollAdapter;
        adapters: {
            readonly player: "midi-qol.player";
            readonly chat: "midi-qol.chat";
            readonly monks: "midi-qol.monks-tokenbar";
            readonly flash: "midi-qol.flash-rolls";
            readonly epic: "midi-qol.epic-rolls";
        };
        workflowAutoRoll: typeof workflowAutoRoll;
        PendingSaves: typeof PendingSaves;
        /** The roll modules midi's adapters ask (each one's dispatch, listeners and answer), a target's entry in their batches, a use's description for them */
        modules: {
            monks: import("./module/services/rollRequests/modules.js").RollModule & {
                answer(waits: PendingSaves, message: ChatMessage.Implementation, update: ChatMessage.UpdateData): boolean;
            };
            flash: import("./module/services/rollRequests/modules.js").RollModule & {
                answer(waits: PendingSaves, data: {
                    actorUuid: string;
                    roll: Roll.Any;
                    total: number;
                }): void;
            };
            epic: import("./module/services/rollRequests/modules.js").RollModule;
        };
        moduleRequest: typeof moduleRequest;
        moduleUse: typeof moduleUse;
    };
    debouncedUpdate: (document: ChatMessage.Implementation, updates: ChatMessage.UpdateData) => Promise<ChatMessage<"base" | import("fvtt-types/src/foundry/common/abstract/document.mjs").default.ModuleSubType | "midi-qol.damage" | "midi-qol.note"> | undefined>;
    enableWorkflow: boolean;
    exportSettingsToJSON: typeof exportSettingsToJSON;
    fetchParams: () => void;
    getCheckRollModeFor: typeof getCheckRollModeFor;
    getSaveRollModeFor: typeof getSaveRollModeFor;
    /** Race and creature type names that count as humanoid; condition data has them as `humanoid` */
    humanoid: string[];
    importSettingsFromJSON: typeof importSettingsFromJSON;
    /** Statuses and effect names that make a creature incapacitated for `checkIncapacitated` and the concentration check on incapacitation */
    incapacitatedConditions: string[];
    /** The detection modes that are not imprecise: a use's attacker and targets sense each other only through these */
    InvisibleDisadvantageVisionModes: string[];
    midiFlags: {
        name: string;
        type?: string | foundry.data.fields.DataField.Any | (abstract new (...args: never[]) => unknown);
    }[];
    /** The choices for an activity's triggered activity Targets and Roll As fields, as `{ value, label }` lists */
    midiPropertiesOptions: {
        triggeredActivityTargetOptions: {
            value: string;
            label: string;
        }[];
        triggeredActivityRollAsOptions: {
            value: string;
            label: string;
        }[];
    };
    MQOnUseOptions: Record<string, string>;
    registerWorkflowOptionsSchema: typeof registerWorkflowOptionsSchema;
    restoreWorkflowTokenSets: typeof restoreWorkflowTokenSets;
    resetConfigSettingsToDefaults: typeof resetConfigSettingsToDefaults;
    safeGetGameSetting: typeof safeGetGameSetting;
    selectTargetsFromTemplates: typeof selectTargetsFromTemplates;
    shouldDisplaySaveDC: typeof shouldDisplaySaveDC;
    /**
     * Posts an item's card to chat, as dnd5e's display card does.
     * @param item the item whose card is posted
     */
    showItemInfo: (item: Item.Implementation) => Promise<ChatMessage<"base" | import("fvtt-types/src/foundry/common/abstract/document.mjs").default.ModuleSubType | "midi-qol.damage" | "midi-qol.note"> | undefined>;
    /** midi's socketlib socket, wrapped: `executeAsGM` goes through midi's untimed GM call, the other calls straight to socketlib */
    socket: () => SaferSocket;
    /** Statuses whose creatures can't be targeted, by range or by an area, while Walls block range is on */
    WallsBlockConditions: string[];
};
export type MidiSetupApi = ReturnType<typeof midiSetupApi>;
/**
 * Logs its arguments as a console warning.
 * @param args what to log
 */
export declare function testfunc(...args: any[]): void;
/**
 * Moves a token, as the GM, so its centre lands at a point (snapped as the token snaps). Does nothing for a token that can't be found.
 * @param tokenRef the token, its document or UUID
 * @param newCenter the destination centre in canvas pixels, with an optional elevation and level
 * @param options how it moves: animate, teleport, ignore walls or tokens, rotate, the movement action (default "forced")
 */
export declare function moveToken(tokenRef: TokenOrDocument | string, newCenter: {
    x: number;
    y: number;
    elevation?: number;
    level?: string;
}, options?: MoveTokenOptions): Promise<any>;
/**
 * Pushes a token, as the GM, a distance further along the line from a point through its centre. Does nothing without a token, point or distance.
 * @param targetRef the token, its document or UUID
 * @param distance how far, in scene distance units
 * @param point the point it is pushed away from, in canvas pixels
 * @param options how it moves, as for `moveToken`
 */
export declare function moveTokenAwayFromPoint(targetRef: TokenOrDocument | string, distance: number, point: {
    x: number;
    y: number;
}, options?: MoveTokenOptions): Promise<any>;
/**
 * Teleports a token, as the GM, to a point on its scene or another scene. Does nothing for a token that can't be found.
 * @param tokenRef the token, its document or UUID
 * @param destination the centre in canvas pixels, optional elevation, and the scene's UUID when it is another scene
 */
export declare function teleportToken(tokenRef: TokenOrDocument | string, destination: TeleportTokenDestination): Promise<any>;
/**
 * Creates effects on an actor, as the GM. Returns false, logging an error, without an actor UUID or effects.
 * @param data `actorUuid`: the actor; `effects`: the effects' data; `options`: creation options (default `{ keepId: true }`)
 */
export declare function createEffects(data: {
    actorUuid: string;
    effects: ActiveEffect.CreateData[];
    options: {
        keepId: boolean;
    };
}): Promise<any>;
/**
 * Deletes effects from an actor, as the GM, its items' transferred effects included. Returns false, logging an error, without an actor UUID or effects.
 * @param data `actorUuid`: the actor; `effects`: effect ids, or status ids for status effects
 */
export declare function removeEffects(data: {
    actorUuid: string;
    effects: string[];
}): Promise<any>;
/**
 * Updates effects, as the GM, on an actor, a token's actor or an item. Returns false, logging an error, without a UUID or updates.
 * @param data `actorUuid`: the actor's, token's or item's UUID; `updates`: the effect updates, each with its `_id`
 */
export declare function updateEffects(data: {
    actorUuid: string;
    updates: ActiveEffect.UpdateData[];
}): Promise<any>;
export declare function createMidiMacros(): Promise<void>;
/** midi's statuses that also carry another status: the self-ending Invisible carries invisible. */
export declare const MIDI_IMPLYING_STATUSES: Record<string, string>;
/** midi's statuses, added to `statusEffects` where missing. */
export declare function addMidiStatusEffects(statusEffects?: typeof CONFIG.statusEffects): void;
export declare function setupMidiStatusEffects(): void;
export declare function updateFlankingStatusEffects(): void;
export {};
