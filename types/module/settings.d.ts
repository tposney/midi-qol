import type { SelectOptions } from "../globals.js";
/** @deprecated Removed in favor of granular configSettings.autoFastForward[] and configSettings.gmAutoFastForward[] arrays */
export declare let autoRemoveTargets: string;
export declare let coloredBorders: string;
export declare let criticalDamage: string;
export declare let criticalDamageGM: string;
export declare let chatCardUpdates: string;
export declare let dragDropTargeting: boolean;
/** Retired: roll automation is always supported (how much is automated is the Table settings'). Kept, and true, for modules that still read it */
export declare const enableWorkflow = true;
export declare let forceHideRoll: boolean;
export declare let itemRollButtons: boolean;
export declare let midiSoundSettings: any;
export declare let midiSoundSettingsBackup: any;
export declare let nsaFlag: boolean;
export declare let playerControlsInvisibleTokens: boolean;
export declare let targetConfirmation: typeof defaultTargetConfirmationSettings;
export declare let useWeakReferences: boolean;
export declare const defaultTargetConfirmationSettings: {
    enabled: boolean;
    always: boolean;
    noneTargeted: boolean;
    hasAttack: boolean;
    hasCreatureTarget: boolean;
    targetSelf: boolean;
    hasAoE: boolean;
    hasRangedAoE: boolean;
    longRange: boolean;
    inCover: boolean;
    allies: boolean;
    mixedDisposition: boolean;
    gridPosition: {
        x: number;
        y: number;
    };
};
export declare class ConfigSettings {
    addDead: string;
    addFakeDice: boolean;
    addWounded: number;
    addWoundedStyle: string;
    activityNamePrefix: boolean;
    conditionEditorEnabled: boolean;
    rulesTextFill: boolean;
    rulesTextCompendium: string;
    activationAutomation: string;
    midiWoundedCondition: string;
    midiDeadCondition: string;
    midiUnconsciousCondition: string;
    allowUseMacro: boolean;
    allowActorUseMacro: boolean;
    attackPerTarget: boolean;
    autoApplyDamage: string;
    playerDamageCard: string;
    playerCardDamageDifferent: boolean;
    autoCEEffects: string;
    autoCheckHit: string;
    autoCheckSaves: string;
    saveSummaryStyle: string;
    chatCardSummaries: string;
    autoFastForward: string[];
    autoItemEffects: string;
    autoRemoveSummonedCreature: boolean;
    autoUndoTransformations: boolean;
    autoRemoveTemplate: boolean;
    autoRemoveInstantaneousTemplate: boolean;
    constrainTemplatePlacement: boolean;
    templateSnapping: string;
    autoRollAttack: boolean;
    autoRollDamage: string;
    autoCompleteWorkflow: boolean;
    saveDROrder: string;
    autoTarget: string;
    defaultOtherActivity: string;
    averageDamage: string;
    checkTwoHanded: boolean;
    collapsibleTargets: boolean;
    coloredBorders: string;
    concentrationAutomation: boolean;
    confirmAmmunition: boolean;
    gmConfirmAmmunition: boolean;
    consumeResource: string;
    criticalDamage: string;
    criticalDamageGM: string;
    damageImmunities: string;
    damageImmunityMultiplier: number;
    damageResistanceMultiplier: number;
    damageVulnerabilityMultiplier: number;
    defaultSaveMult: number;
    doConcentrationCheck: string;
    griddedGridless: boolean;
    gridlessFudge: number | undefined;
    doReactions: string;
    enforceReactions: string;
    enforceBonusActions: string;
    /** The action already used this turn: as Enforce reactions (displayOnly: tracked, nothing asked) */
    enforceActions: string;
    /** M6: the movement budget: not checked, shown, a warning past it, or a move past it refused (the GM's moves never) */
    enforceMovement: string;
    /** M6c: a creature leaving a hostile's reach offers the hostile an opportunity attack (the move split there) */
    opportunityAttacks: string;
    /** M6d: which provider pushes and pulls: auto (CAT's when CAT is active, else midi's), midi-qol, cat */
    forcedMovementProvider: string;
    /** M6: standing up from prone costs half the creature's speed in combat (combat) or nothing (none) */
    proneStanding: string;
    /** M8: interactions (Hide, Search, Stabilize, Help, Grapple / Shove) on the Token HUD and to macros */
    interactions: boolean;
    /** M8: doors and the free object interaction (a fourth economy kind); off by default */
    objectInteractions: boolean;
    multiattack: boolean;
    multiattackRunSheet: boolean;
    legendaryActions: boolean;
    lairActions: boolean;
    legendaryResistance: string;
    /** M8: who makes grapples: auto (CAT's when CAT is active), midi-qol, cat */
    grappleProvider: string;
    /** M7b: the table's HUD per role (a player's "Table default"): a registered HUD's id, foundry (combat: the hotbar), none */
    /** M7: click to attack (a HUD's primed attack, Alt+click, the Attack interaction); off by default */
    clickToAttack: boolean;
    hudDefaultCombat: string;
    hudDefaultParty: string;
    hudDefaultTurnOrder: string;
    enforceSingleWeaponTarget: boolean;
    gmAttackDisplay: string;
    gmDamageDisplay: string;
    gmAttackDsn: string;
    gmDamageDsn: string;
    gmAttackDamageCards: boolean;
    /** The GM sees who midi waits for in the player list and can answer for them; a disconnect leaves it to the GM */
    playerWaitGM: boolean;
    /** Players see, read-only, which players midi waits for and on what kind of prompt */
    playerWaitShowPlayers: boolean;
    /** Gambit's Premades reaction prompts mirrored to the GM are listed on their player's row, hidden until the GM shows one */
    playerWaitGambit: boolean;
    gmAutoAttack: boolean;
    gmAutoDamage: string;
    gmAutoFastForward: string[];
    gmConsumeResource: string;
    gmDoReactions: string;
    gmRemoveButtons: string;
    preferredGM: string;
    ignoreSpellReactionRestriction: boolean;
    itemTypeList: string[] | undefined;
    mergeCardCondensed: boolean;
    addSheetButtons: boolean;
    mergeCardMulti: boolean;
    displayProperties: boolean;
    midiPropertiesTabRole: number;
    confirmAttackDamage: string;
    highlightSuccess: boolean;
    showAttackRollDetails: boolean;
    highLightCriticalAttackOnly: boolean;
    markPlayerDefeated: boolean;
    markNonPlayerDefeated: boolean;
    paranoidGM: boolean;
    playerRollSaves: string;
    playerSaveTimeout: number;
    rangeTarget: string;
    reactionTimeout: number;
    recordAOO: string;
    removeButtons: string;
    removeConcentration: boolean;
    removeConcentrationEffects: string;
    playerRequireAmmunition: boolean;
    gmRequireAmmunition: boolean;
    requireMagical: string;
    requiresTargets: string;
    rollNPCLinkedSaves: string;
    rollNPCSaves: string;
    rollChecksBlind: string[];
    rollSavesBlind: string[];
    rollSkillsBlind: string[];
    blindRollDisplay: string;
    savesBeforeDamage: boolean;
    showFastForward: boolean;
    showItemDetails: string;
    showReactionAttackRoll: string;
    showReactionChatMessage: boolean;
    singleConcentrationRoll: boolean;
    singleDamageCalculation: boolean;
    tempHPDamageConcentrationCheck: boolean;
    concentrationIncapacitatedConditionCheck: boolean;
    useCustomSounds: boolean;
    usePlayerPortrait: boolean;
    useTokenNames: boolean;
    hideNPCNames: string;
    undoChatColor: string;
    undoWorkflow: boolean;
    /** Players may undo their own last use from the hub (when it is the most recent) */
    playerUndo: boolean;
    waitForDamageApplication: boolean;
    enforceDeathSaves: boolean;
    rollAlternate: string;
    optionalRules: {
        actionSpecialDurationImmediate: boolean;
        activeDefence: boolean;
        activeDefenceModifier: number;
        activeDefenceShow: string;
        activeDefenceDC: boolean;
        autoRerollInitiative: boolean;
        challengeModeArmor: string;
        checkFlanking: string;
        flankingBonus: string;
        flankingRequiresVisibility: boolean;
        showFlankingHighlight: boolean;
        checkRange: string;
        targetMustBeSeen: string;
        conditionRules: boolean;
        coverCalculation: string;
        criticalNat20: boolean;
        criticalSaves: boolean;
        displayBonusRolls: boolean;
        distanceIncludesHeight: boolean;
        distanceMeasurement: string;
        mountedUseMountSpace: boolean;
        hiddenAdvantage: string;
        incapacitated: string;
        raging: string;
        invisAdvantage: string;
        invisVision: boolean;
        attackObjects: boolean;
        maxDRValue: boolean;
        nearbyAllyRanged: number;
        nearbyFoe: number;
        optionalCritRule: number;
        vitalityItem: string;
        vitalityDeadCondition: string;
        vitalityDeathRequires: string;
        visionTestHeight: string;
        templateOriginHeight: string;
        templatePlacedOrigin: string;
        surfaceOcclusion: boolean;
        wallsBlockRange: string;
    };
}
export declare let configSettings: ConfigSettings;
export declare function checkMechanic(mechanic: keyof (typeof configSettings.optionalRules)): string | number | boolean;
/** A rule's value (each rule is on by its own setting: there is no switch over them all) */
export declare function checkRule(rule: keyof (typeof configSettings.optionalRules)): string | number | boolean;
/**
 * The value that means "off" for each rule the retired Optional rules switch gated: what a world that had the switch off
 * is given once, and what a new world starts with (as when the switch defaulted to off).
 */
export declare const GATED_RULES_OFF: {
    readonly activeDefence: false;
    readonly challengeModeArmor: "none";
    readonly checkFlanking: "off";
    readonly conditionRules: false;
    readonly criticalNat20: false;
    readonly criticalSaves: false;
    readonly hiddenAdvantage: "none";
    readonly invisAdvantage: "none";
    readonly maxDRValue: false;
    readonly nearbyAllyRanged: 0;
    readonly nearbyFoe: 0;
    readonly optionalCritRule: -1;
    readonly vitalityItem: "";
};
/**
 * Reset all midi-qol settings to their default values.
 * This resets ConfigSettings and all game.settings (except tracking/stats settings).
 * @returns Promise that resolves when settings have been saved
 */
export declare function resetConfigSettingsToDefaults(): Promise<void>;
export declare const checkedModuleList: (string | RegExp)[];
export declare const CheckedAuthorsList: string[];
export declare function collectSettingData(): {
    configSettings: {
        addDead: string;
        addFakeDice: boolean;
        addWounded: number;
        addWoundedStyle: string;
        activityNamePrefix: boolean;
        conditionEditorEnabled: boolean;
        rulesTextFill: boolean;
        rulesTextCompendium: string;
        activationAutomation: string;
        midiWoundedCondition: string;
        midiDeadCondition: string;
        midiUnconsciousCondition: string;
        allowUseMacro: boolean;
        allowActorUseMacro: boolean;
        attackPerTarget: boolean;
        autoApplyDamage: string;
        playerDamageCard: string;
        playerCardDamageDifferent: boolean;
        autoCEEffects: string;
        autoCheckHit: string;
        autoCheckSaves: string;
        saveSummaryStyle: string;
        chatCardSummaries: string;
        autoFastForward: string[];
        autoItemEffects: string;
        autoRemoveSummonedCreature: boolean;
        autoUndoTransformations: boolean;
        autoRemoveTemplate: boolean;
        autoRemoveInstantaneousTemplate: boolean;
        constrainTemplatePlacement: boolean;
        templateSnapping: string;
        autoRollAttack: boolean;
        autoRollDamage: string;
        autoCompleteWorkflow: boolean;
        saveDROrder: string;
        autoTarget: string;
        defaultOtherActivity: string;
        averageDamage: string;
        checkTwoHanded: boolean;
        collapsibleTargets: boolean;
        coloredBorders: string;
        concentrationAutomation: boolean;
        confirmAmmunition: boolean;
        gmConfirmAmmunition: boolean;
        consumeResource: string;
        criticalDamage: string;
        criticalDamageGM: string;
        damageImmunities: string;
        damageImmunityMultiplier: number;
        damageResistanceMultiplier: number;
        damageVulnerabilityMultiplier: number;
        defaultSaveMult: number;
        doConcentrationCheck: string;
        griddedGridless: boolean;
        gridlessFudge: number | undefined;
        doReactions: string;
        enforceReactions: string;
        enforceBonusActions: string;
        /** The action already used this turn: as Enforce reactions (displayOnly: tracked, nothing asked) */
        enforceActions: string;
        /** M6: the movement budget: not checked, shown, a warning past it, or a move past it refused (the GM's moves never) */
        enforceMovement: string;
        /** M6c: a creature leaving a hostile's reach offers the hostile an opportunity attack (the move split there) */
        opportunityAttacks: string;
        /** M6d: which provider pushes and pulls: auto (CAT's when CAT is active, else midi's), midi-qol, cat */
        forcedMovementProvider: string;
        /** M6: standing up from prone costs half the creature's speed in combat (combat) or nothing (none) */
        proneStanding: string;
        /** M8: interactions (Hide, Search, Stabilize, Help, Grapple / Shove) on the Token HUD and to macros */
        interactions: boolean;
        /** M8: doors and the free object interaction (a fourth economy kind); off by default */
        objectInteractions: boolean;
        multiattack: boolean;
        multiattackRunSheet: boolean;
        legendaryActions: boolean;
        lairActions: boolean;
        legendaryResistance: string;
        /** M8: who makes grapples: auto (CAT's when CAT is active), midi-qol, cat */
        grappleProvider: string;
        /** M7b: the table's HUD per role (a player's "Table default"): a registered HUD's id, foundry (combat: the hotbar), none */
        /** M7: click to attack (a HUD's primed attack, Alt+click, the Attack interaction); off by default */
        clickToAttack: boolean;
        hudDefaultCombat: string;
        hudDefaultParty: string;
        hudDefaultTurnOrder: string;
        enforceSingleWeaponTarget: boolean;
        gmAttackDisplay: string;
        gmDamageDisplay: string;
        gmAttackDsn: string;
        gmDamageDsn: string;
        gmAttackDamageCards: boolean;
        /** The GM sees who midi waits for in the player list and can answer for them; a disconnect leaves it to the GM */
        playerWaitGM: boolean;
        /** Players see, read-only, which players midi waits for and on what kind of prompt */
        playerWaitShowPlayers: boolean;
        /** Gambit's Premades reaction prompts mirrored to the GM are listed on their player's row, hidden until the GM shows one */
        playerWaitGambit: boolean;
        gmAutoAttack: boolean;
        gmAutoDamage: string;
        gmAutoFastForward: string[];
        gmConsumeResource: string;
        gmDoReactions: string;
        gmRemoveButtons: string;
        preferredGM: string;
        ignoreSpellReactionRestriction: boolean;
        itemTypeList: string[] | undefined;
        mergeCardCondensed: boolean;
        addSheetButtons: boolean;
        mergeCardMulti: boolean;
        displayProperties: boolean;
        midiPropertiesTabRole: number;
        confirmAttackDamage: string;
        highlightSuccess: boolean;
        showAttackRollDetails: boolean;
        highLightCriticalAttackOnly: boolean;
        markPlayerDefeated: boolean;
        markNonPlayerDefeated: boolean;
        paranoidGM: boolean;
        playerRollSaves: string;
        playerSaveTimeout: number;
        rangeTarget: string;
        reactionTimeout: number;
        recordAOO: string;
        removeButtons: string;
        removeConcentration: boolean;
        removeConcentrationEffects: string;
        playerRequireAmmunition: boolean;
        gmRequireAmmunition: boolean;
        requireMagical: string;
        requiresTargets: string;
        rollNPCLinkedSaves: string;
        rollNPCSaves: string;
        rollChecksBlind: string[];
        rollSavesBlind: string[];
        rollSkillsBlind: string[];
        blindRollDisplay: string;
        savesBeforeDamage: boolean;
        showFastForward: boolean;
        showItemDetails: string;
        showReactionAttackRoll: string;
        showReactionChatMessage: boolean;
        singleConcentrationRoll: boolean;
        singleDamageCalculation: boolean;
        tempHPDamageConcentrationCheck: boolean;
        concentrationIncapacitatedConditionCheck: boolean;
        useCustomSounds: boolean;
        usePlayerPortrait: boolean;
        useTokenNames: boolean;
        hideNPCNames: string;
        undoChatColor: string;
        undoWorkflow: boolean;
        /** Players may undo their own last use from the hub (when it is the most recent) */
        playerUndo: boolean;
        waitForDamageApplication: boolean;
        enforceDeathSaves: boolean;
        rollAlternate: string;
        optionalRules: {
            actionSpecialDurationImmediate: boolean;
            activeDefence: boolean;
            activeDefenceModifier: number;
            activeDefenceShow: string;
            activeDefenceDC: boolean;
            autoRerollInitiative: boolean;
            challengeModeArmor: string;
            checkFlanking: string;
            flankingBonus: string;
            flankingRequiresVisibility: boolean;
            showFlankingHighlight: boolean;
            checkRange: string;
            targetMustBeSeen: string;
            conditionRules: boolean;
            coverCalculation: string;
            criticalNat20: boolean;
            criticalSaves: boolean;
            displayBonusRolls: boolean;
            distanceIncludesHeight: boolean;
            distanceMeasurement: string;
            mountedUseMountSpace: boolean;
            hiddenAdvantage: string;
            incapacitated: string;
            raging: string;
            invisAdvantage: string;
            invisVision: boolean;
            attackObjects: boolean;
            maxDRValue: boolean;
            nearbyAllyRanged: number;
            nearbyFoe: number;
            optionalCritRule: number;
            vitalityItem: string;
            vitalityDeadCondition: string;
            vitalityDeathRequires: string;
            visionTestHeight: string;
            templateOriginHeight: string;
            templatePlacedOrigin: string;
            surfaceOcclusion: boolean;
            wallsBlockRange: string;
        };
    };
    midiSoundSettings: any;
    itemRollButtons: boolean;
    autoRemoveTargets: string;
    coloredBorders: string;
    criticalDamage: string;
    criticalDamageGM: string;
    chatCardUpdates: string;
    dragDropTargeting: boolean;
    forceHideRoll: boolean;
    nsaFlag: boolean;
    playerControlsInvisibleTokens: boolean;
    targetConfirmation: {
        enabled: boolean;
        always: boolean;
        noneTargeted: boolean;
        hasAttack: boolean;
        hasCreatureTarget: boolean;
        targetSelf: boolean;
        hasAoE: boolean;
        hasRangedAoE: boolean;
        longRange: boolean;
        inCover: boolean;
        allies: boolean;
        mixedDisposition: boolean;
        gridPosition: {
            x: number;
            y: number;
        };
    };
    useWeakReferences: boolean;
    flags: {};
};
export declare function collectModuleData(): Record<string, any>;
export declare function exportSettingsToJSON(): void;
export declare function importSettingsFromJSON(json: any): Promise<void>;
export declare let fetchSoundSettings: () => void;
export declare let fetchParams: () => void;
export declare function readySettingsSetup(): void;
export declare const criticalDamageChoices: Record<string, string>;
export declare const coloredBordersOptions: Record<string, string>;
export declare const autoRemoveTargetsOptions: Record<string, string>;
export declare const debugOptions: Record<string, string>;
export declare const autoRollDamageOptions: SelectOptions;
export declare const autoCheckHitOptions: SelectOptions;
export declare const autoTargetOptions: SelectOptions;
export declare const saveSummaryStyleOptions: SelectOptions;
export declare const chatCardSummariesOptions: SelectOptions;
export declare const autoCheckSavesOptions: SelectOptions;
export declare const rangeTargetOptions: SelectOptions;
export declare const autoApplyDamageOptions: SelectOptions;
export declare const playerDamageCardOptions: SelectOptions;
export declare const removeButtonsOptions: Record<string, string>;
export declare const damageImmunitiesOptions: SelectOptions;
export declare const showItemDetailsOptions: SelectOptions;
export declare const rollNPCSavesOptions: SelectOptions;
export declare const playerRollSavesOptions: SelectOptions;
export declare const gmAttackDisplayOptions: SelectOptions;
export declare const gmDamageDisplayOptions: SelectOptions;
export declare const gmDsnDisplayOptions: SelectOptions;
export declare const blindRollDisplayOptions: SelectOptions;
export declare const showReactionAttackRollOptions: SelectOptions;
export declare const onUseMacroOptions: SelectOptions;
export declare const ammunitionPerTargetOptions: Record<string, string>;
export declare const confirmTargetOptions: Record<string, string>;
export declare const triggeredActivityTargetOptions: Record<string, string>;
export declare const triggeredActivityRollAsOptions: Record<string, string>;
/** Key for "downgrade immunity to resistance". Lives alongside the ignore keys in the same set. */
export declare const DOWNGRADE_IMMUNITY_KEY = "ddi";
/** dnd5e's trait value for "All Damage". Not a member of CONFIG.DND5E.damageTypes. */
export declare const ALL_DAMAGE_KEY = "ALL";
export declare const ignoreTraitsOptionsBase: {
    idi: {
        label: string;
        hint: string;
    };
    idr: {
        label: string;
        hint: string;
    };
    idv: {
        label: string;
        hint: string;
    };
    ida: {
        label: string;
        hint: string;
    };
    idm: {
        label: string;
        hint: string;
    };
    ddi: {
        label: string;
        hint: string;
    };
};
export declare const ignoreTraitsOptions: {
    idi: {
        label: string;
        hint: string;
    };
    idr: {
        label: string;
        hint: string;
    };
    idv: {
        label: string;
        hint: string;
    };
    ida: {
        label: string;
        hint: string;
    };
    idm: {
        label: string;
        hint: string;
    };
    ddi: {
        label: string;
        hint: string;
    };
};
export declare const ignoreTraitsCategoryLabels: {
    idi: string;
    idr: string;
    idv: string;
    ida: string;
    idm: string;
    ddi: string;
};
/**
 * Get ignore traits options including damage-type specific options.
 * Returns options in format: { value, label, group? }
 * Values are either "idi" (all) or "idi.fire" (specific damage type)
 */
export declare function getIgnoreTraitsOptions(): {
    value: string;
    label: string;
    group?: string;
}[];
export declare const aoeTargetTypeOptions: Record<string, string>;
export declare const autoCEEffectsOptions: SelectOptions;
export declare const visionTestHeightOptions: SelectOptions;
export declare const templatePlacedOriginOptions: SelectOptions;
export declare const templateOriginHeightOptions: SelectOptions;
export declare const wallsBlockRangeOptionsNew: SelectOptions;
export declare const coverCalculationOptions: SelectOptions;
export declare const hiddenAdvantageOptions: SelectOptions;
export declare const addDeadOptions: SelectOptions;
export declare const requiresTargetsOptions: SelectOptions;
export declare const doReactionsOptions: SelectOptions;
export declare const gmDoReactionsOptions: SelectOptions;
export declare const recordAOOOptions: SelectOptions;
export declare const EnforceMovementOptions: SelectOptions;
export declare const OpportunityAttacksOptions: SelectOptions;
export declare const ForcedMovementProviderOptions: SelectOptions;
export declare const ProneStandingOptions: SelectOptions;
export declare const EnforceReactionsOptions: SelectOptions;
export declare const autoEffectsOptions: SelectOptions;
export declare const requireMagicalOptions: SelectOptions;
export declare const checkFlankingOptions: SelectOptions;
export declare const flankingBonusOptions: {
    advantage: string;
    "1": string;
    "2": string;
    "3": string;
    "4": string;
    "5": string;
};
export declare const rollAlternateOptions: SelectOptions;
export declare const consumeResourceOptions: SelectOptions;
export declare const averageDamageOptions: SelectOptions;
export declare const removeConcentrationEffectsOptions: SelectOptions;
export declare const incapacitatedOptions: SelectOptions;
export declare const targetMustBeSeenOptions: SelectOptions;
export declare const checkRangeOptions: SelectOptions;
export declare const distanceMeasurementOptions: SelectOptions;
export declare const invisAdvantageOptions: SelectOptions;
export declare const legendaryResistanceOptions: SelectOptions;
export declare const confirmAttackDamageOptions: SelectOptions;
export declare const challengeModeArmorOptions: SelectOptions;
export declare const defaultOtherActivityOptions: SelectOptions;
export declare const saveDROrderOptions: SelectOptions;
export declare const doConcentrationCheckOptions: SelectOptions;
export declare const activationAutomationOptions: Record<string, string>;
export declare const rollConfigOptions: Record<string, string>;
export declare const damageConfigOptions: Record<string, string>;
export declare const consumeConfigOptions: Record<string, string>;
export declare const registerSettings: () => void;
/**
 * A player's value of a setting that moved from this device to the player: copied once, when the player has no value
 * of their own yet. The device's copy stays (other worlds on this server, on midi 14.x, read it).
 */
export declare function migrateClientToUserSettings(): Promise<void>;
/** Show animations off and Reduced motion, mirrored on the user (the client running a use leaves them out of the
 * broadcast animations they shouldn't get) */
export declare function syncVisualsFlag(): void;
export declare function safeGetGameSetting(moduleName: string, settingName: string): any | undefined;
export declare function safeSetGameSetting(moduleName: string, settingName: string, value: unknown): Promise<unknown> | undefined;
/**
 * Helper to check if save DCs should be displayed, based on dnd5e's challengeVisibility setting.
 * Replaces the deprecated midi-qol displaySaveDC setting.
 * @param actor Optional actor to check ownership for "player" visibility setting.
 *              When visibility is "player", DC is only shown if the actor has player ownership.
 * @returns true if DCs should be shown, false if hidden
 */
export declare function shouldDisplaySaveDC(actor?: Actor): boolean;
/** Turn workflow token sets' document mode on or off (a world setting: every client, after a reload) */
export declare function setTokenDocumentSets(enabled: boolean, { reload }?: {
    reload?: boolean;
}): Promise<void>;
