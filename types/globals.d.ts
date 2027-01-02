import { AnyMutableObject, AnyObject, InexactPartial } from "fvtt-types/utils";
import type { OnUseTable } from "./module/lib/onUseTable";
import { AttributionMap, AugmentedEvent, DamageDescriptionObject, UndoData, Workflow, WorkflowOptions, WorkflowRollOptions } from "./module/Workflow";
import { MidiOptions } from "./module/utils";
import * as utils from "./module/utils";
import * as distanceService from "./module/services/distance/service";
import * as distanceProvider from "./module/services/distance/provider";
import * as cardNotes from "./module/lib/cardNotes";
import * as playerWaits from "./module/lib/playerWaits";
import type * as requestCore from "./module/lib/requests/core";
import * as tokenNames from "./module/lib/tokenNames";
import * as contestedRollModule from "./module/lib/contestedRoll";
import * as tokenHighlight from "./module/lib/tokenHighlight";
import * as settings from "./module/settings";
import { checkRule, configSettings, targetConfirmation } from "./module/settings";
import { StoredUndoEntry } from "./module/GMAction";
import { RegistryChangeEvent } from "./module/lib/MidiDependentsRegistry";
import { RollModifierTracker } from "./module/lib/RollModifierTracker";
declare module "fvtt-types/configuration" {
    interface AssumeHookRan {
        init: never;
    }
    namespace Hooks {
        interface HookConfig {
            "dae.addSpecialDurations": (daeSpecialDurations: Record<string, string>) => void;
            /** dnd5e 6: each roll's config built (the process, the roll's config, its index) */
            "dnd5e.postBuildRollConfig": (process: {
                midiOptions?: {
                    inboxMode?: string;
                };
            }, config: {
                options?: {
                    advantageMode?: number;
                };
            }, index: number) => void;
            /** dnd5e's activity usage dialog drawn */
            "renderActivityUsageDialog": (app: Parameters<typeof import("./module/services/useOptions/registry.js").renderUseOptions>[0], html: HTMLElement) => void;
            /** midi's bonus prompt drawn */
            "renderBonusPromptApp": (app: foundry.applications.api.ApplicationV2, html: HTMLElement) => void;
            /** Flash Rolls 5e: a roll it asked for is made (services/rollRequests/modules.ts) */
            "flash-rolls-5e.rollComplete": (data: {
                actorUuid: string;
                roll: Roll.Any;
                total: number;
            }) => void;
            /** Argon (Combat HUD) set up: its core HUD class (services/turnModel/argon.ts) */
            "argonInit": (CoreHUD: import("./module/services/turnModel/argon.js").ArgonCore) => void;
            /** An Argon button drawn (Argon names a component's class and its parent's: the dnd5e buttons extend these) */
            "renderItemButtonArgonComponent": (button: import("./module/services/turnModel/argon.js").ArgonButton, element: HTMLElement, actor: Actor.Implementation | null) => void;
            "renderActionButtonArgonComponent": (button: import("./module/services/turnModel/argon.js").ArgonButton, element: HTMLElement, actor: Actor.Implementation | null) => void;
            "renderButtonPanelButtonArgonComponent": (button: import("./module/services/turnModel/argon.js").ArgonButton, element: HTMLElement, actor: Actor.Implementation | null) => void;
            /** Foundry 14's region editor (fvtt-types 13 has no RegionConfig render hook). */
            "renderRegionConfig": (app: foundry.applications.sheets.RegionConfig, html: HTMLElement) => void;
            /** Custom D&D 5e, just before it replaces CONFIG.statusEffects with this list. */
            "customDnd5e.setStatusEffectsConfig": (statusEffects: typeof CONFIG.statusEffects) => void;
            "getChatMessageContextOptions": (app: unknown, options: ContextMenuEntryV14[]) => void;
            "dae.setFieldData": (fieldData: Record<string, string[]>) => void;
            "dae.addAutoFields": (addAutoFields: Function, fields: {
                BooleanFormulaField?: any;
            }) => void;
            "dae.ready": (api: any) => void;
            "catReady": () => void;
            /** Sequencer's module ready */
            "sequencerReady": () => void;
            /** Return false and the mover's leaving the reactor's reach doesn't provoke */
            /** A push, pull or slide about to be made; change `distance` or return false to cancel */
            /** A generic action was done (Hide, Grapple, a door...) */
            /** A creature's turn model changed (its actor's uuid): read it again with MidiQOL.turnModel.get */
            "midi-qol.turnModelChanged": (actorUuid: string) => void;
            /** A rule's event came up on this client: whether it ran (its actions, the choices made) or why not */
            "midi-qol.entryChecked": (check: import("./module/lib/entries/engine.js").EntryCheck) => void;
            "midi-qol.handsChanged": (actor: Actor.Implementation, hands: import("./module/services/hands.js").Hands) => void;
            "midi-qol.genericAction": (data: {
                id: string;
                subject: TokenDocument.Implementation;
                target?: TokenDocument.Implementation | WallDocument.Implementation | TileDocument.Implementation | RegionDocument.Implementation | Item.Implementation;
                result: unknown;
            }) => void;
            /** An genericActionTarget provider calls this when a user's non-token target changes */
            "midi-qol.genericActionTargetChanged": (user: User.Implementation) => void;
            "midi-qol.preForcedMovement": (request: import("./module/services/forcedMovement/service.js").ForcedMoveRequest) => boolean | void;
            "midi-qol.forcedMovement": (request: import("./module/services/forcedMovement/service.js").ForcedMoveRequest, result: import("./module/services/forcedMovement/service.js").ForcedMoveResult) => void;
            "midi-qol.preOpportunityAttack": (mover: TokenDocument.Implementation, reactor: TokenDocument.Implementation, data: {
                movementAction: string;
                forced?: boolean;
            }) => boolean | void;
            /** Click to attack: return false to take the click (midi then does nothing) */
            "midi-qol.claimClick": (data: {
                target: TokenDocument.Implementation;
                attacker: Actor.Implementation | null | undefined;
                activity: unknown;
                event: unknown;
            }) => boolean | void;
            /** A creature's Multiattack opened for the turn, on the client that used it (the run sheet opens) */
            "midi-qol.held": (workflow: import("./module/Workflow.js").Workflow, point: string) => void;
            "midi-qol.holdReleased": (workflow: import("./module/Workflow.js").Workflow, point: string) => void;
            "midi-qol.holdOpened": (card: string) => void;
            "midi-qol.deferredReady": (workflow: import("./module/Workflow.js").Workflow) => void;
            "midi-qol.deferredReleased": (workflow: import("./module/Workflow.js").Workflow) => void;
            "midi-qol.deferredDropped": (id: string) => void;
            "midi-qol.multiattackOpened": (actor: Actor.Implementation, run: import("./module/services/multiattack/run.js").MultiattackRun) => void;
            /** Condition data being built (createConditionData): add fields an item's conditions can refer to. */
            "midi-qol.conditionData": (conditionData: Record<string, unknown>, data: {
                workflow?: unknown;
                actor?: unknown;
                item?: unknown;
                target?: unknown;
            }) => void;
            "dae.setupComplete": (api: any) => void;
            "dnd5e.preTeleport": (activity: Activity, config: {
                maxDistance: number;
                tokens: Token.Implementation[];
            }) => boolean | void;
            "dnd5e.teleport": (activity: Activity, plans: {
                token: Token.Implementation;
                plan: unknown;
            }[]) => boolean | void;
            "dnd5e.postTeleport": (activity: Activity, results: {
                token: Token.Implementation;
                plan: unknown;
                moved: boolean;
            }[]) => void;
            "dnd5e.activityConsumption": (activity: Activity, usageConfig: ActivityUseConfiguration, messageConfig: RollMessageConfig, updates: unknown) => boolean | void;
            "dnd5e.applyDamage": (actor: Actor.Implementation, amount: number, options: DamageApplicationOptions) => void;
            /** A sheet filters an item: false hides it */
            "dnd5e.filterItem": (sheet: unknown, item: Item.Implementation, filters: Set<string>) => false | void;
            "midi-qol.premades.checkHitTarget": (hitCheck: {
                workflow: unknown;
                target: Token.Implementation | TokenDocument.Implementation;
                attackTotal: number;
                targetAC: number;
                isHit: boolean;
                isHitEC: boolean;
                isCritical: boolean;
                isFumble: boolean;
            }) => Promise<void> | void;
            "midi-qol.playerWaitStarted": (info: playerWaits.WaitInfo) => void;
            "midi-qol.playerWaitEnded": (info: playerWaits.WaitInfo, result: {
                choice?: string;
                claimed?: boolean;
            }) => void;
            /** lib/requests.ts: a request this client holds was sent, or settled (how) */
            "midi-qol.requestStarted": (request: requestCore.RequestView) => void;
            /** What this client is being asked changed (lib/requests.ts incomingRequests) */
            "midi-qol.incomingRequestsChanged": () => void;
            "midi-qol.requestSettled": (request: requestCore.RequestView, how: requestCore.SettledHow) => void;
            "midi-qol.playerWaitsChanged": (waits: playerWaits.WaitInfo[]) => void;
            /** A service's providers or wrappers changed (api/services.ts) */
            "midi-qol.servicesChanged": (serviceId: string) => void;
            /** A budget kind's window effect created, changed or deleted (economy ledger; read the state with MidiQOL.economy.budget) */
            "midi-qol.economyChanged": (event: {
                actor: Actor.Implementation;
                kind: string;
                combatant: Combatant.Implementation;
            }) => void;
            /** midi's init: register service providers */
            "midi-qol.registerServices": (services: typeof import("./module/api/services.js").servicesApi) => void;
            /** dnd5e's roll configuration dialogs (and midi's MidiRollChoiceDialog) when they render */
            "renderRollConfigurationDialog": (app: foundry.applications.api.ApplicationV2, element: HTMLElement, context: unknown, options: unknown) => void;
            "dnd5e.calculateDamage": (actor: Actor.Implementation, damages: DamageDescription[], options: DamageApplicationOptions) => boolean | void;
            "dnd5e.postAbilityCheckRollConfiguration": (rolls: Roll[], config: RollProcessConfig, dialog: RollDialogConfig, message: RollMessageConfig) => boolean | void;
            "dnd5e.postAttackRollConfiguration": (rolls: Roll[], config: RollProcessConfig, dialog: RollDialogConfig, message: RollMessageConfig) => boolean | void;
            "dnd5e.postRollConfiguration": (rolls: Roll[], config: RollProcessConfig, dialog: RollDialogConfig, message: RollMessageConfig) => boolean | void;
            "dnd5e.postBuildSkillRollConfig": (process: RollProcessConfig, config: BasicRollConfig, index: number) => void;
            "dnd5e.buildAttackRollConfig": (app: foundry.applications.api.ApplicationV2, config: BasicRollConfig, formData: foundry.applications.ux.FormDataExtended | undefined, index: number) => void;
            "dnd5e.buildDamageRollConfig": (app: foundry.applications.api.ApplicationV2, config: BasicRollConfig, formData: foundry.applications.ux.FormDataExtended | undefined, index: number) => void;
            "dnd5e.postBuildAbilityCheckRollConfig": (process: RollProcessConfig, config: BasicRollConfig, index: number) => void;
            "dnd5e.postBuildSavingThrowRollConfig": (process: RollProcessConfig, config: BasicRollConfig, index: number) => void;
            "dnd5e.postBuildDeathSaveRollConfig": (process: RollProcessConfig, config: BasicRollConfig, index: number) => void;
            "dnd5e.postBuildToolRollConfig": (process: RollProcessConfig, config: BasicRollConfig, index: number) => void;
            "dnd5e.postBuildAttackRollConfig": (process: RollProcessConfig & {
                ability?: string;
                attackMode?: string;
            }, config: BasicRollConfig, index: number) => void;
            "dnd5e.postBuildDamageRollConfig": (process: RollProcessConfig, config: BasicRollConfig, index: number) => void;
            "dnd5e.postSavingThrowRollConfiguration": (rolls: Roll[], config: RollProcessConfig, dialog: RollDialogConfig, message: RollMessageConfig) => boolean | void;
            "dnd5e.postSkillRollConfiguration": (rolls: Roll[], config: RollProcessConfig, dialog: RollDialogConfig, message: RollMessageConfig) => boolean | void;
            "dnd5e.postToolRollConfiguration": (rolls: Roll[], config: RollProcessConfig, dialog: RollDialogConfig, message: RollMessageConfig) => boolean | void;
            "dnd5e.postSummon": (activity: Activity, profile: unknown, tokens: TokenDocument.Implementation[], options: unknown) => void;
            "dnd5e.postUseActivity": (activity: Activity, usageConfig: ActivityUseConfiguration, results: unknown) => boolean;
            "dnd5e.postUseLinkedSpell": (activity: Activity, usageConfig: ActivityUseConfiguration, results: unknown) => void;
            "dnd5e.preActivityConsumption": (activity: Activity, usageConfig: ActivityUseConfiguration, messageConfig: RollMessageConfig) => boolean | void;
            "dnd5e.preApplyDamage": (actor: Actor.Implementation, amount: number, updates: Actor.UpdateData, options: DamageApplicationOptions) => boolean | void;
            "dnd5e.rollSkill": (rolls: Roll[], data: {
                skill?: string;
                subject?: Actor.Implementation;
            }) => void;
            "dnd5e.preCalculateDamage": (actor: Actor.Implementation, damages: DamageDescription[], options: DamageApplicationOptions) => boolean | void;
            "dnd5e.preConfigureInitiative": (actor: Actor.Implementation, rollConfig: {
                data: AnyMutableObject;
                parts: string[];
                options: D20RollOptions;
            }) => void;
            /** dnd5e 6 template placement: templates are Regions, so the payloads are region data. */
            "dnd5e.preCreateMeasuredTemplate": (activity: Activity, placementConfig: Record<string, unknown>) => boolean | void;
            "dnd5e.createMeasuredTemplate": (activity: Activity, regionData: Record<string, any>[]) => boolean | void;
            "dnd5e.postCreateMeasuredTemplate": (activity: Activity, templates: RegionDocument.Implementation[]) => void;
            "dnd5e.preRollAbilityCheck": (config: RollProcessConfig, dialog: RollDialogConfig, message: RollMessageConfig) => boolean | void;
            "dnd5e.preRollAttack": (rollConfig: RollProcessConfig & {
                attackMode: string;
            }, dialogConfig: RollDialogConfig, messageConfig: RollMessageConfig) => boolean | void;
            "dnd5e.preRollAttackV2": (rollConfig: RollProcessConfig & {
                attackMode: string;
            }, dialogConfig: RollDialogConfig, messageConfig: RollMessageConfig) => boolean | void;
            "dnd5e.preRollConcentration": (config: RollProcessConfig, dialog: RollDialogConfig, message: RollMessageConfig) => boolean | void;
            "dnd5e.preRollDamage": (config: RollProcessConfig, dialog: RollDialogConfig, message: RollMessageConfig) => boolean | void;
            "dnd5e.preRollDeathSave": (config: RollProcessConfig, dialog: RollDialogConfig, message: RollMessageConfig) => boolean | void;
            "dnd5e.preRollDeathSaveV2": (config: RollProcessConfig, dialog: RollDialogConfig, message: RollMessageConfig) => boolean | void;
            "dnd5e.preRollD20TestV2": (config: RollProcessConfig, dialog: RollDialogConfig, message: RollMessageConfig) => boolean | void;
            "dnd5e.preRollSavingThrow": (config: RollProcessConfig, dialog: RollDialogConfig, message: RollMessageConfig) => boolean | void;
            "dnd5e.preRollSkill": (config: RollProcessConfig, dialog: RollDialogConfig, message: RollMessageConfig) => boolean | void;
            "dnd5e.preRollTool": (config: RollProcessConfig, dialog: RollDialogConfig, message: RollMessageConfig) => boolean | void;
            "dnd5e.preUseActivity": (activity: Activity, usageConfig: AnyMutableObject, dialogConfig: AnyMutableObject, messageConfig: AnyMutableObject) => boolean | void;
            "dnd5e.preCreateUsageMessage": (activity: Activity, messageConfig: AnyMutableObject) => void;
            "dnd5e.postCreateUsageMessage": (activity: Activity, card: ChatMessage.Implementation | AnyMutableObject) => void;
            /** Foundry 14 calls these for each class in an application's chain: dnd5e's activity sheets */
            "preRenderActivitySheet": (app: unknown, context: AnyMutableObject, options: AnyMutableObject) => void;
            "preRenderBaseActorSheet": (app: {
                actor?: Actor.Implementation;
            }, context: AnyMutableObject, options: AnyMutableObject) => void;
            "renderActivitySheet": (app: unknown, element: HTMLElement, context: AnyMutableObject, options: AnyMutableObject) => void;
            "dnd5e.preUseLinkedSpell": (activity: Activity, usageConfig: AnyMutableObject, dialogConfig: AnyMutableObject, messageConfig: AnyMutableObject) => boolean | void;
            "dnd5e.preRestCompleted": (actor: Actor.Implementation, result: {
                updateData: Record<string, unknown>;
            }, config: unknown) => boolean | void;
            "dnd5e.restCompleted": (actor: Actor.Implementation, result: {
                longRest: boolean;
                newDay: boolean;
            }, config: unknown) => void;
            "dnd5e.rollAttack": (rolls: Roll[], data: {
                subject: Activity | null;
                ammoUpdate: {
                    id: string;
                    destroy: boolean;
                    quantity: number;
                } | null;
            }) => void;
            "dnd5e.rollConcentration": (rolls: Roll[], data: {
                subject?: Actor.Implementation;
            }) => void;
            "dnd5e.rollDamage": (rolls: Roll[], data?: {
                subject?: Activity;
            }) => void;
            "dnd5e.rollDeathSave": (rolls: Roll[], data: {
                chatString?: string;
                outcome?: "death" | "stable" | "revive" | null;
                updates: Actor.UpdateData;
                subject: Actor.Implementation;
            }) => boolean | void;
            "midi-qol.ConfigSettingsChanged": () => void;
            "midi-qol.RollComplete": (workflow: Workflow) => Promise<void>;
            "midi-qol.postCleanup": (workflow: Workflow) => Promise<void | boolean>;
            "midi-qol.workflowRebuilt": (workflow: Workflow, card: ChatMessage.Implementation, options: {
                readOnly: boolean;
            }) => void;
            "midi-qol.preAbort": (workflow: Workflow) => Promise<void | boolean>;
            "midi-qol.dnd5ePreCalculateDamage": (actor: Actor.Implementation, damages: DamageDescription[], options: DamageApplicationOptions) => boolean | void;
            "midi-qol.dnd5eCalculateDamage": (actor: Actor.Implementation, damages: DamageDescription[], options: DamageApplicationOptions) => void;
            "midi-qol.preItemRoll": (workflow: Workflow) => Promise<void | boolean>;
            "midi-qol.preAttackRoll": (workflow: Workflow) => Promise<void | boolean>;
            "midi-qol.preAttackRollConfig": (workflow: Workflow) => Promise<void | boolean>;
            "midi-qol.AttackRollComplete": (workflow: Workflow) => Promise<void | boolean>;
            "midi-qol.DamageRollComplete": (workflow: Workflow) => Promise<void | boolean>;
            /** A use's cue, as it is raised (lib/cues.ts) */
            "midi-qol.cue": (cue: import("./module/lib/cues.js").Cue) => void;
            "midi-qol.cueReceived": (cue: import("./module/lib/cues.js").Cue) => void;
            /** Automated Animations: a listener may set stopWorkflow (plugins/autoAnimations.ts) */
            "AutomatedAnimations-WorkflowStart": (data: Record<string, unknown>, animationData: unknown) => void;
            /** Sequencer: an effect starts / ends (plugins/autoAnimations.ts) */
            "createSequencerEffect": (effect: {
                data?: {
                    moduleName?: string;
                    persist?: boolean;
                };
            }) => void;
            "endedSequencerEffect": (effect: {
                data?: {
                    moduleName?: string;
                    persist?: boolean;
                };
            }) => void;
            "createSequencerSequence": (sequence: {
                moduleName?: string;
                sections?: {
                    forUsers?(users: string[]): unknown;
                }[];
            }) => void;
            "midi-qol.preSetReactionUsed": (actor: Actor.Implementation, effect: ActiveEffect.Implementation) => boolean | void;
            "midi-qol.setReactionUsed": (actor: Actor.Implementation, effect: ActiveEffect.Implementation) => void;
            "midi-qol.preSetBonusActionUsed": (actor: Actor.Implementation, effect: ActiveEffect.Implementation) => boolean | void;
            "midi-qol.setBonusActionUsed": (actor: Actor.Implementation, effect: ActiveEffect.Implementation) => void;
            "midi-qol.addUndoEntry": (data: UndoData) => void;
            "midi-qol.midiReady": () => void;
            "midi-qol.ready": () => void;
            "midi-qol.removeUndoEntry": (data?: UndoData) => void;
            "midi-qol.setup": (data: typeof globalThis.MidiQOL) => void;
            "midi-qol.dependentsRegistryChanged": (event: RegistryChangeEvent) => void;
            "midi-qol-setup-wizard.launch": () => void;
            "getHeaderControlsItemSheet5e": (app: foundry.applications.api.DocumentSheetV2<Item>, controls: foundry.applications.api.ApplicationV2.HeaderControlsEntry[]) => void;
            /** dnd5e's item sheet rendered (the item sheet's Automation section) */
            "renderItemSheet5e": (app: foundry.applications.api.DocumentSheetV2<Item>, html: HTMLElement) => void;
            "getHeaderControlsActivitySheet": (app: foundry.applications.api.Application, buttons: any[]) => void;
            "tidy5e-sheet.ready": (api: any) => void;
            "simplecover5eReady": () => void;
        }
    }
    /**
     * dnd5e's actor and item data, as far as midi reads it (Dnd5eActorSystem, Dnd5eItemSystem below). Every actor and
     * item is taken to be dnd5e's: "base" and other modules' sub-types are left out, which is what reading
     * `actor.system.attributes` without a check has always assumed.
     */
    interface DataConfig {
        Actor: Record<Dnd5eActorType, Dnd5eActorSystem>;
        Item: Record<Dnd5eItemType, Dnd5eItemSystem>;
    }
    interface SourceConfig {
        Actor: Record<Dnd5eActorType, Dnd5eActorSystem>;
        Item: Record<Dnd5eItemType, Dnd5eItemSystem>;
    }
    interface SystemConfig {
        Actor: {
            moduleSubtype: "ignore";
            base: "ignore";
        };
        Item: {
            moduleSubtype: "ignore";
            base: "ignore";
        };
    }
    interface ModuleConfig {
        /** AutoCover 5.0.1+ (the parts midi uses) */
        levelsautocover: {
            api?: {
                computeCover(attacker: TokenDocument.Implementation | object, target: TokenDocument.Implementation, options?: object): {
                    percent: number;
                    tier?: {
                        id: string;
                    };
                };
                area: {
                    POINT_HEIGHT?: number;
                    pointSource(scene: Scene.Implementation, point: {
                        x: number;
                        y: number;
                        elevation: number;
                    }, caster?: TokenDocument.Implementation | null): object;
                };
            };
        };
    }
    interface SettingConfig {
        "dnd5e.disableConcentration": boolean;
        "dnd5e.metricLengthUnits": boolean;
        "dnd5e.attackRollVisibility": string;
        "dnd5e.challengeVisibility": string;
        "dnd5e.chatCardSummary": boolean;
        "midi-qol.MidiSoundSettings": Record<string, any>;
        "midi-qol.playerControlsInvisibleTokens": boolean;
        "midi-qol.RollStats": Record<string, unknown>;
        "midi-qol.acknowledgedOverlaps": string[];
        /** The GM's Multiattack plans, by creature key (compendium source, else actor:<uuid>) */
        "midi-qol.multiattackPlans": Record<string, import("./module/lib/multiattack.js").MultiattackPlan>;
        /** The points the GM holds every use at (lib/holds.ts) */
        "midi-qol.gmHoldPoints": import("./module/lib/holds.js").HoldPoint[];
        /** The player's turn checklist window */
        "midi-qol.turnChecklist": boolean;
        /** The GM was offered removing the old Multiattack Automation sample's copies */
        "midi-qol.multiattackSampleOffered": boolean;
        "midi-qol.ConfigSettings": typeof configSettings;
        "midi-qol.showGM": boolean;
        "midi-qol.AutoRemoveTargets": string;
        "midi-qol.ConfirmSelfAttack": boolean;
        "midi-qol.ForceHideRoll": boolean;
        "midi-qol.EnableWorkflow": boolean;
        "midi-qol.BonusPrompt": string;
        /** Overlay items apply (world); an item's overlayMode overrides it */
        "midi-qol.OverlayItems": boolean;
        "midi-qol.OverlayCatGuard": boolean;
        "midi-qol.DispelEndsWholeSpell": boolean;
        "midi-qol.ShowAllBonusOffers": boolean;
        "midi-qol.SettingsHintsOpen": boolean;
        /** Per player, each channel's presenters in the order to try them */
        "midi-qol.PresenterOrder": Partial<Record<"visual" | "sound" | "text", string[]>>;
        "midi-qol.PresentationWait": number;
        "midi-qol.PresentationVolume": number;
        "midi-qol.PresentationVisuals": boolean;
        "midi-qol.PresentationReducedMotion": boolean;
        "midi-qol.hiddenGroundCue": boolean;
        "midi-qol.insideGhost": boolean;
        "midi-qol.stackPicker": boolean;
        "midi-qol.ownChatCardSummary": string;
        "midi-qol.hiddenGroundCueStyle": string;
        "midi-qol.hiddenGroundCueColor": foundry.data.fields.ColorField<{
            nullable: boolean;
            initial: string;
        }>;
        "midi-qol.hiddenGroundCueOpacity": number;
        "midi-qol.DragDropTarget": boolean;
        "midi-qol.TargetConfirmation": typeof targetConfirmation;
        "midi-qol.Debug": string;
        "midi-qol.ReplaceDefaultActivities": boolean;
        "midi-qol.UseWeakReferences": boolean;
        "midi-qol.tokenDocumentSets": boolean;
        "midi-qol.EntryEditorPlayers": boolean;
        "midi-qol.compatibilityLine": string;
        "midi-qol.last-run-version": string;
        "midi-qol.instanceId": string;
    }
    interface FlagConfig {
        /** Detect Magic: a region marked magical, and its school (a spell school key). */
        Region: {
            "midi-qol"?: {
                magical?: boolean;
                magicSchool?: string;
                /** A use's template region (midiTemplateFlags): its use and caster, and how far from the caster it may be placed */
                activityTemplate?: boolean;
                /** The use's choices (choices.<id>), kept for the area's rules as an effect keeps them */
                choices?: Record<string, import("./module/lib/choices.js").ChoiceValue>;
                itemUuid?: string;
                actorUuid?: string;
                sourceTokenUuid?: string;
                maxRange?: number;
                /** The use it was placed for: its workflow's id (its card's uuid) and card */
                workflowId?: string;
                itemCardUuid?: string;
            };
        };
        ActiveEffect: {
            ActiveAuras?: {
                isAura?: boolean;
                ignoreSelf?: boolean;
            };
            dnd5e?: {
                dependentOn?: string;
                dependents?: {
                    uuid: string;
                }[];
                itemUuid?: string;
                activity?: {
                    type: string;
                    id: string;
                    uuid: string;
                };
                item?: {
                    type: string;
                    id: string;
                    uuid: string;
                };
                riders?: {
                    effect?: string[];
                    activity?: string[];
                    statuses?: string[];
                };
            };
            dae?: {
                activity?: string;
                activityMacro?: string;
                autoCreated?: boolean;
                disableIncapacitated?: boolean;
                dontApply?: boolean;
                durationExpression?: string;
                enableCondition?: string;
                expiryMode?: "default" | "delete" | "suppress";
                itemData?: Item.InitializedData;
                itemMacro?: string;
                itemUuid?: string;
                itemsToDelete?: string[];
                selfTarget?: boolean;
                selfTargetAlways?: boolean;
                showIcon?: boolean;
                specialDuration?: string | string[];
                stackable?: "noneName" | "noneNameOnly" | "none" | "multi" | "count" | "countDeleteDecrement";
                stacks?: number;
                transfer?: boolean;
            };
            "midi-qol"?: {
                /** Entries (lib/entries) */
                entries?: import("./module/lib/entries/types.js").Entry[];
                /** An entry's counts on its effect (saves, fails, used), by entry id */
                entryState?: Record<string, Record<string, number>>;
                /** What the effect shows on its bearer's token (services/tokenVisuals) */
                visuals?: import("./module/services/tokenVisuals/service.js").VisualSpec[];
                /** Added by an overlay (true), or the marker enchantment recording which overlay and version */
                overlayPart?: true | {
                    overlay: string;
                    version: string;
                };
                /** The bearer is inside the creature the effect's origin names (services/genericActions/carried.ts) */
                inside?: boolean;
                /** An overlay's effect that only says what the base's effect of its name does: never added to the item */
                overlayRole?: boolean;
                /** The applying use's choices, copied to the effect */
                choices?: Record<string, unknown>;
                actionSaveSuccess?: boolean;
                /** Applied by a midi region rule: the region behaviour and the source effect */
                regionRule?: {
                    behavior?: string;
                    effect?: string;
                };
                castData?: {
                    castLevel?: number;
                    baseLevel?: number;
                    /** The applying save's DC (a repeated save uses it) */
                    saveDC?: number;
                };
                dependentOn?: string;
                overtime?: {
                    permanent?: boolean;
                    savesRemaining?: number;
                    failsRemaining?: number;
                };
                overtimeChatCardUuids?: string[];
                /** A check ends the effect (lib/stanch.ts): "dc=15, skill=med, range=5, healing=spell", a DC, or the fields */
                stanch?: string | number | {
                    dc?: number | string;
                    skill?: string;
                    range?: number | string;
                    healing?: string;
                };
                /** A hide (sample Hide action): the Stealth total to find the creature */
                hidden?: {
                    dc?: number;
                };
                transformedActorUuids?: string[];
                /** Detect Magic (Vision): the auras the caster sees, until `expires` (ms). Colours are 0xRRGGBB, levels 1-9. */
                magicSight?: {
                    expires: number;
                    entries: {
                        tokenUuid?: string;
                        regionUuid?: string;
                        rings: {
                            color: number;
                            level: number;
                        }[];
                    }[];
                };
            };
        };
        Actor: {
            dnd5e?: {
                DamageBonusMacro?: string;
                spellSniper?: boolean;
                sharpShooter?: string;
                isPolymorphed?: boolean;
                originalActor?: string;
                previousActorIds?: string[];
            };
            "midi-qol"?: {
                /** Per-turn and per-round entry limits, stamped (lib/entries/limits.ts) */
                entryLimits?: import("./module/lib/entries/limits.js").StoredLimit[];
                tallies?: import("./module/lib/entries/limits.js").TallyRecord[];
                /** Damage taken since its last turn started, by type and total (lib/takenSinceTurn.ts) */
                takenSinceTurn?: Record<string, number>;
                /** Entries offered as toggles, by toggle key (lib/entries/offers.ts): on or off */
                toggles?: Record<string, boolean>;
                /** Standing choices per bonus (services/rollBonuses/standing.ts) */
                bonusChoices?: import("./module/services/rollBonuses/standing.js").StoredStanding[];
                /** Choices remembered per question (lib/rememberedChoices.ts) */
                rememberedChoices?: import("./module/lib/rememberedChoices.js").RememberedChoice[];
                /** The points the GM holds this creature's uses at (lib/holds.ts) */
                gmHold?: import("./module/lib/holds.js").HoldPoint[];
                /** The creature's weapon sets and the one in hand (services/hands.ts) */
                hands?: import("./module/services/hands.js").Hands;
                dependentOn?: string;
                actions?: {
                    reaction?: boolean;
                    reactionsUsed?: number;
                    reactionsMax?: number;
                    reactionsReset?: "eachTurn" | "onTurnStart" | "rest" | "never";
                    action?: boolean;
                    bonus?: boolean;
                    bonusActionsUsed?: number;
                    bonusActionsMax?: number;
                    bonusActionsReset?: "eachTurn" | "onTurnStart" | "rest" | "never";
                    reactionCombatRound?: number;
                    bonusActionCombatRound?: number;
                };
                acBonus?: number;
                advantage?: {
                    ability?: {
                        all?: string;
                        check?: Record<string, string>;
                        save?: Record<string, string>;
                    };
                    all?: string;
                    attack?: Record<string, string>;
                    concentration?: string;
                    deathSave?: string;
                    skill?: Record<string, string>;
                };
                canFlank: string;
                carefulSpells?: boolean;
                concentrationSaveBonus?: number;
                critical?: Record<string, string>;
                damage?: {
                    advantage?: boolean;
                    "reroll-kh"?: boolean;
                    "reroll-kl"?: boolean;
                };
                deathSaveBonus?: number;
                noDeathSaveFailureFromDamage?: boolean;
                /** Makes no death saves (Stable, with the condition rules) */
                noDeathSaves?: boolean;
                disadvantage?: {
                    ability?: {
                        all?: string;
                        check?: Record<string, string>;
                        save?: Record<string, string>;
                    };
                    all?: string;
                    attack?: Record<string, string>;
                    concentration?: string;
                    deathSave?: string;
                    skill?: Record<string, string>;
                };
                fail?: {
                    ability?: {
                        all?: string;
                        check?: Record<string, string>;
                        save?: Record<string, string>;
                    };
                    all?: string;
                    attack?: Record<string, string>;
                    critical?: Record<string, string>;
                    deathSave?: string;
                    disadvantage?: {
                        heavy?: boolean;
                    };
                    skill?: Record<string, string>;
                    spell?: {
                        all?: string;
                        verbal?: string;
                        vocal?: string;
                        somatic?: string;
                        material?: string;
                    };
                    tool?: Record<string, string>;
                };
                grants?: {
                    advantage?: {
                        all?: string;
                        attack?: Record<string, string>;
                        check?: Record<string, string>;
                        save?: Record<string, string>;
                        skill?: Record<string, string>;
                    };
                    attack?: {
                        bonus?: Record<string, string>;
                        fail?: {
                            all?: string;
                        };
                        success?: Record<string, string>;
                    };
                    bonus?: {
                        damage?: Record<string, string>;
                    };
                    critical?: Record<string, string>;
                    criticalThreshold?: string;
                    disadvantage?: {
                        all?: string;
                        attack?: Record<string, string>;
                        check?: Record<string, string>;
                        save?: Record<string, string>;
                        skill?: Record<string, string>;
                    };
                    fail?: {
                        advantage?: {
                            attack?: Record<string, string>;
                        };
                        disadvantage?: {
                            attack?: Record<string, string>;
                        };
                    };
                    max?: {
                        damage?: Record<string, string>;
                    };
                    min?: {
                        damage?: Record<string, string>;
                    };
                    noAdvantage?: {
                        attack?: Record<string, string>;
                    };
                    noCritical?: Record<string, string>;
                    fumble?: Record<string, string>;
                    noFumble?: Record<string, string>;
                    noDisadvantage?: {
                        attack?: Record<string, string>;
                    };
                };
                ignoreCover?: boolean;
                ignoreNearbyFoes?: boolean;
                ignoreWalls?: boolean;
                initiativeAdv?: string;
                initiativeDisadv?: string;
                inMotion?: boolean;
                long?: Record<string, string>;
                magicResistance?: {
                    check?: {
                        all?: string;
                    };
                    save?: {
                        all?: string;
                    };
                    skill?: {
                        all?: string;
                    };
                } & Record<string, string>;
                magicVulnerability?: Record<string, string>;
                max?: {
                    ability?: {
                        all?: string;
                        check?: Record<string, string>;
                        save?: Record<string, string>;
                    };
                    damage?: Record<string, string>;
                    deathSave?: string;
                    skill?: {
                        all?: string;
                    };
                    tool?: Record<string, string>;
                };
                min?: {
                    ability?: {
                        all?: string;
                        check?: Record<string, string>;
                        save?: Record<string, string>;
                    };
                    damage?: Record<string, string>;
                    deathSave?: string;
                    skill?: {
                        all?: string;
                    };
                    tool?: Record<string, string>;
                };
                neverTarget?: boolean;
                noAdvantage?: {
                    ability?: {
                        all?: string;
                        check?: Record<string, string>;
                        save?: Record<string, string>;
                    };
                    all?: string;
                    attack?: Record<string, string>;
                    concentration?: string;
                    deathSave?: string;
                    initiative?: string;
                    skill?: Record<string, string>;
                    tool?: Record<string, string>;
                };
                noDisadvantage?: {
                    ability?: {
                        all?: string;
                        check?: Record<string, string>;
                        save?: Record<string, string>;
                    };
                    all?: string;
                    attack?: Record<string, string>;
                    concentration?: string;
                    deathSave?: string;
                    initiative?: string;
                    skill?: Record<string, string>;
                    tool?: Record<string, string>;
                };
                noCritical?: Record<string, string>;
                noFumble?: Record<string, string>;
                fumble?: Record<string, string>;
                onUseMacroName?: string;
                onUseMacroParts?: OnUseTable;
                optional?: Record<string, any>;
                OverTime?: string;
                potentCantrip?: boolean;
                range?: Record<string, string>;
                rangeOverride?: {
                    attack?: Record<string, string>;
                };
                rollModifiers?: {
                    attack?: Record<string, string>;
                    damage?: Record<string, Record<string, string>>;
                };
                save?: {
                    fail?: Record<string, string>;
                };
                sculptSpells?: boolean;
                semiSuperSaver?: Record<string, string>;
                sharpShooter?: string;
                success?: {
                    ability?: {
                        all?: string;
                        check?: Record<string, string>;
                        save?: Record<string, string>;
                    };
                    all?: boolean;
                    attack?: Record<string, string>;
                    deathSave?: string;
                    skill?: Record<string, string>;
                    tool?: Record<string, string>;
                };
                superSaver?: Record<string, string>;
                uncannyDodge?: boolean;
            };
        };
        ChatMessage: {
            dnd5e?: {
                "transform.uuid"?: string;
                "transform.profile"?: string;
            };
            "midi-qol"?: {
                /** A synthetic item's data, on its usage card */
                itemData?: Item.CreateData;
                /** Damage card: the attacker */
                actorUuid?: string;
                /** Damage card: what was applied, for its undo; older messages carry the full socket shape */
                undoDamage?: StoredUndoEntry[];
                /** Damage card format (GMAction DAMAGE_RECORD_VERSION); not read */
                damageRecord?: number;
                /** A use's damage message folded into its card (Workflow.createDamageMessages): its role, and its contribution's key */
                damage?: {
                    role: string;
                    key?: string;
                };
                /** Damage card: the raw damage lists its entries point to (rawIndex), each once */
                rawDamage?: DamageDescriptionObject[][];
                /** The workflow was undone: the card is drawn with the undo colour */
                undone?: boolean;
                /** One of a card note's messages (MidiQOL.cardNoteMessageData): its role, for the note's renderer */
                cardNote?: {
                    role?: string;
                };
                /** A save rolled from a usage card's button: the token it was rolled for */
                targetUuid?: string;
                /** A concentration check request has been rolled */
                concentrationRolled?: boolean;
                /** An over-time roll request: the actor it is for, and the message mode it asks for */
                overtimeActorUuid?: string;
                overtimeRollMode?: string;
                messageType?: string;
                /** A roll hidden from players (its result and dice) */
                obscureRoll?: boolean;
                forcedBlind?: boolean;
                isConcentrationCheck?: boolean;
                /** The actor that used the card's activity: read with cardSourceActor (CAT reads the flag) */
                sourceActorUuid?: string;
                /** @deprecated read the card's workflow */ targets?: {
                    uuid: string;
                    name: string;
                }[];
                /** @deprecated */ hitTargetUuids?: string[];
                /** @deprecated */ hitECTargetUuids?: string[];
                /** @deprecated */ saveUuids?: string[];
                /** @deprecated */ failedSaveUuids?: string[];
                /** @deprecated */ superSaverUuids?: string[];
                /** @deprecated */ semiSuperSaverUuids?: string[];
                /** @deprecated */ criticalSaveUuids?: string[];
                /** @deprecated */ fumbleSaveUuids?: string[];
                /** @deprecated */ advantageSaveUuids?: string[];
                /** @deprecated */ otherDamageMatchUuids?: string[];
                /** @deprecated */ ammunitionDamageMatchUuids?: string[];
                /** @deprecated */ isHit?: boolean;
                /** @deprecated */ isHitEC?: boolean;
                /** @deprecated */ isCritical?: boolean;
                /** @deprecated */ isFumble?: boolean;
                /** @deprecated */ templateUuid?: string;
                /** @deprecated */ templateUuids?: string[];
                /** @deprecated */ workflowOptions?: WorkflowOptions;
                /** @deprecated */ currentAction?: [string, string];
                /** @deprecated Structured save attribution map: targetUuid -> type -> source -> displayName */ saveAttribution?: Record<string, AttributionMap>;
                /** @deprecated */ damageDetail?: DamageDescriptionObject[];
                /** @deprecated */ otherDamageDetail?: DamageDescriptionObject[];
                /** @deprecated */ bonusDamageDetail?: DamageDescriptionObject[];
                /** @deprecated */ otherDamageTotal?: number;
                /** @deprecated */ bonusDamageTotal?: number;
                /** @deprecated */ attackRoll?: Roll.Data | Roll;
                /** @deprecated */ damageRolls?: Roll.Data[] | Roll[];
                /** @deprecated */ bonusDamageRolls?: Roll.Data[] | Roll[];
                /** @deprecated */ otherDamageRolls?: Roll.Data[] | Roll[];
                /** @deprecated */ utilityRolls?: Roll.Data[] | Roll[];
                /** @deprecated what the use consumed, and the other activity's scaling */ use?: {
                    consumed?: object | false;
                    otherScaling?: number | false;
                };
                /** @deprecated */ ammunitionData?: object;
                /** @deprecated */ type?: number;
                /** @deprecated */ playerDamageCard?: boolean;
                /** @deprecated */ gmHide?: boolean;
            };
        };
        Item: {
            dnd5e?: {
                scaling?: number;
                spellLevel?: {
                    base?: number;
                    value?: number;
                };
                cachedFor?: Item;
                dependentOn?: string;
                riders?: {
                    activity?: string[];
                };
            };
            "midi-qol"?: {
                /** Entries (lib/entries) */
                entries?: import("./module/lib/entries/types.js").Entry[];
                /** The automation's settings fields, and the owner's values (lib/entries/config.ts) */
                configSpec?: import("./module/lib/entries/config.js").ConfigField[];
                config?: Record<string, unknown>;
                /** An overlay item (only the difference, for items with this identifier: lib/entries/rules.ts) */
                overlay?: import("./module/lib/entries/rules.js").OverlayFlag;
                /** Added by an overlay (true), or the marker enchantment recording which overlay and version */
                overlayPart?: true | {
                    overlay: string;
                    version: string;
                };
                /** Whether overlays apply to this item: the world setting (default), or always / never */
                overlayMode?: "default" | "enable" | "disable";
                /** midi's part in CAT's Ignore item for an overlaid item: it ticked it ("set"), or the user unticked it ("declined") */
                overlayGuard?: "set" | "declined";
                /** The item's presentation override (and per activity), "none" for every channel */
                presentation?: "none" | (import("./module/lib/cues.js").Cue["presentation"] & {
                    activities?: Record<string, import("./module/lib/cues.js").Cue["presentation"] | "none">;
                });
                dependentOn?: string;
                onUseMacroParts?: OnUseTable;
                onUseMacroName?: string;
                noProvokeReaction?: boolean;
                isConcentrationCheck?: boolean;
                /** An item midi made for a use (an actor without the item, an over-time activity), never stored on the actor */
                syntheticItem?: boolean;
                optional?: Record<string, any>;
                trapWorkflow?: {
                    ignoreSelf?: boolean;
                };
                /** A Multiattack opened this turn (on the creature's Multiattack feature) */
                multiattackRun?: import("./module/services/multiattack/run.js").MultiattackRun;
                /** On a use's copy of its item: the facts of the use that started it (@trigger) */
                trigger?: import("./module/utils.js").TriggerFacts;
            };
            dae?: {
                macro?: Macro.CreateData;
            };
            itemacro?: {
                macro?: Macro.CreateData;
            };
            /** CAT's own flags midi reads or sets on an item: Ignore item (skipped by CAT's Mass Apply) */
            cat?: {
                ignoreItem?: boolean;
            };
        };
        MeasuredTemplate: {
            dnd5e?: {
                origin?: string;
                dependentOn?: string;
            };
        };
        MeasuredTemplateDocument: {
            dnd5e?: {
                origin?: string;
                dependentOn?: ActiveEffect.Implementation | null;
            };
        };
        TokenDocument: {
            dnd5e?: {
                dependentOn?: string;
            };
            "midi-qol"?: {
                dependentOn?: string;
                visionSourceHeight?: number;
                visionTargetHeight?: number;
            };
        };
        Token: {
            /** Token Magic FX's filters on the token (the token visuals provider reads them to change only what differs) */
            tokenmagic?: {
                filters?: {
                    tmFilters?: {
                        tmFilterId?: string;
                        tmParams?: Record<string, unknown>;
                    };
                }[];
            };
        };
        AmbientLightDocument: {
            "midi-qol"?: {
                dependentOn?: string;
            };
        };
        User: {
            "midi-qol"?: {
                /** The player's Show animations off, mirrored where the client running a use can read it */
                visualsOff?: boolean;
                /** The player's Reduced motion, mirrored the same way (animations that can't be reduced leave them out) */
                reducedMotion?: boolean;
            };
        };
    }
}
declare global {
    namespace ChatMessage.Database {
        interface Create<Temporary extends boolean | undefined = boolean | undefined> {
            /** Foundry 14: a CONFIG.ChatMessage.modes key; replaces the deprecated rollMode option. */
            messageMode?: string;
        }
    }
    namespace foundry.data.operators {
        class ForcedDeletion {
            constructor(value?: unknown);
        }
        /** v14: replaces the value at its path whole (an activity changing type, keeping its id) */
        class ForcedReplacement {
            constructor(value?: unknown);
        }
    }
    interface RegExpConstructor {
        escape(value: string): string;
    }
    /** midi's Foundry queries (User#query): bonus approval (services/rollBonuses/approval.ts), requests (lib/requests.ts) */
    namespace CONFIG {
        interface Queries {
            "midi-qol.bonusApproval": (data: {
                label: string;
                actorName: string;
                requester: string;
            }) => Promise<boolean>;
            /** lib/requests.ts: the asked client runs the request's handler; its answer settles the request */
            "midi-qol.request": (data: {
                type: string;
                id: string;
                holderId: string;
                remaining: number;
                data: object;
                label?: string;
                kind?: string;
                actorUuid?: string;
                gmCanAnswer?: boolean;
            }) => Promise<unknown>;
            /** lib/requests.ts: pause/resume/claim to the requester, settled/paused/resumed to the asked client */
            "midi-qol.requestEvent": (data: {
                to: "holder" | "asked";
                id: string;
                event: string;
                how?: string;
                remaining?: number;
            }) => {
                ok: boolean;
                remaining?: number;
            };
            /** lib/midiQueries.ts: one of midi's GM actions or commands to a user (a socketlib handler's name), in place of socketlib */
            "midi-qol.call": (data: {
                name: string;
                args: unknown[];
                userId?: string;
            }) => Promise<unknown>;
        }
    }
    /** fvtt-types brands module sub-types, so midi's message types need declaring to be assignable. */
    interface DataModelConfig {
        ChatMessage: {
            "midi-qol.damage": typeof import("./module/ChatClasses/DamageCardMessage.js").MidiDamageMessageData;
            "midi-qol.note": typeof import("./module/ChatClasses/CardNoteMessage.js").MidiNoteMessageData;
        };
        RegionBehavior: {
            "midi-qol.regionActivity": typeof import("./module/regionBehaviors/MidiRegionActivityBehaviorType.js").MidiRegionActivityBehaviorType;
        };
    }
    /** fvtt-types' v14 ChatLog is a stub; merged into `ui.chat`'s type. */
    interface UI {
        chat?: {
            /** Re-render a message in the log, or insert it if it has become visible to this user. */
            updateMessage(message: ChatMessage.Implementation, options?: {
                notify?: boolean;
            }): Promise<void>;
        };
    }
    namespace Roll {
        interface _Options {
            /** dnd5e D20Roll advantage mode: -1 (disadvantage), 0 (normal), 1 (advantage) */
            advantageMode?: number;
            /** dnd5e DamageRoll damage type. */
            type?: string;
            /** dnd5e DamageRoll properties (e.g. "mgc"). */
            properties?: string[];
        }
    }
    interface Actor<out SubType extends Actor.SubType = Actor.SubType> {
        /** dnd5e: false when a dnd5e.preCalculateDamage hook vetoes the calculation */
        calculateDamage(damages: DamageDescription[], options?: DamageApplicationOptions): DamageDescription[] | false;
    }
    interface TokenDocument {
        /** Token vertical depth in grid units; affects collision and elevation math. */
        depth: number;
        /** Movement-origin computation point (token center adjusted by half its depth). */
        getMovementOrigin(data?: {
            x?: number;
            y?: number;
            elevation?: number;
            width?: number;
            height?: number;
            depth?: number;
        }): {
            x: number;
            y: number;
            elevation: number;
        };
    }
    interface TokenDocument {
        /** Start a movement planned with Token#planMovement. */
        startMovement(id: string): Promise<boolean>;
    }
    interface Token {
        planMovement(options?: {
            allowedActions?: string[];
            direct?: boolean;
            maxDistance?: number;
            preventDrop?: boolean;
        }): Promise<{
            id: string;
            origin: {
                x: number;
                y: number;
                elevation?: number;
            };
            destination: {
                x: number;
                y: number;
                elevation?: number;
            };
            waypoints: unknown[];
        } | null>;
    }
    interface TokenLayer {
        placeTokens(data: object[], options?: {
            create?: boolean;
            allowRotation?: boolean;
            preConfirm?: (args: {
                document: TokenDocument.Implementation;
            }) => boolean | void;
            preSkip?: (args: {
                document: TokenDocument.Implementation;
            }) => boolean | void;
        }): Promise<TokenDocument.Implementation[]>;
    }
    var DAE: {
        actionQueue: foundry.utils.Semaphore;
        createSyntheticMacro: (command: string, name?: string) => Macro.Implementation;
        createFunctionMacro: (functionPath: string) => Macro.Implementation;
        resolveWorldMacro: (nameOrUuid: string) => Promise<Macro.Implementation | undefined>;
        getItemMacroCommand: (source: unknown) => string | undefined;
        /** DAE 14.6.2+ (dnd5e 6): where an effect came from */
        getEffectSource: (effect: unknown) => {
            actorUuid?: string;
            itemUuid?: string;
            activityUuid?: string;
            controllingEffectUuid?: string;
            sourceEffectUuid?: string;
            messageUuid?: string;
        };
        /** DAE 14.6.2+ (dnd5e 6): an effect's item as data (live, else its card's snapshot) */
        getEffectItemData: (effect: unknown) => Item.Source | undefined;
        getActorItemData: (actor: Actor.Implementation, uuid: string) => Item.Source | undefined;
        /** Ends an effect as its expiry settings say: delete, or suppress (disable) and keep */
        expireEffect: (effect: ActiveEffect.Implementation, options?: object) => Promise<void>;
        doEffects: (...args: any[]) => Promise<any>;
        doActivityEffects: (...args: any[]) => Promise<any>;
        DIMEditor: any;
        /** DAE 14.6.12+: approval of script text stored on documents */
        scriptApproval?: {
            check: (text: string, options?: {
                document?: unknown;
            }) => Promise<{
                allowed: boolean;
                reason: string;
            }>;
            request: (request: {
                text: string;
                name: string;
                kind: "macro" | "expression";
                source?: string;
            }) => void;
            notifyRefused: (name: string) => void;
            isFunctionPath: (path: string) => boolean;
        };
        localizationMap: Record<string, {
            name?: string;
            description?: string;
        }>;
        [key: string]: any;
    };
    /** Coven's Automation Toolkit, when active: the parts midi uses. */
    var cat: {
        api: {
            registerAutomationModule: (id: string, options?: {
                ignoredPackIds?: string[];
                infoFetcherCallback?: (entry: {
                    flags?: {
                        cat?: {
                            automation?: {
                                version?: string;
                            };
                        };
                    };
                }) => object;
            }) => Promise<unknown>;
        };
        utils: {
            automationUtils: {
                updateItem: (item: Item.Implementation, options?: object) => Promise<unknown>;
                /** An item's automation config value; "animation": the animation chosen for it ({ source, identifier }) */
                getConfigValue?: (item: Item.Implementation, key: string) => unknown;
            };
            effectUtils: {
                getOriginActivitySync: (effect: ActiveEffect.Implementation) => unknown;
            };
            /** CAT 0.1.x: push (positive) or pull (negative, with sourceToken) along a line, short of occupied spaces */
            tokenUtils?: {
                slideToken?: (token: TokenDocument.Implementation, options: {
                    sourceToken?: TokenDocument.Implementation;
                    distance?: number;
                    ray?: foundry.canvas.geometry.Ray;
                    action?: string;
                }) => Promise<unknown>;
            };
        };
        lib?: {
            /** The registered animations: an animation's config value for a document (its sound, impactSound...) */
            constants?: {
                animations?: {
                    getAnimationConfig?: (document: Item.Implementation, source: string, identifier: string, key: string) => unknown;
                };
            };
        };
    } | undefined;
    var MidiDAEEval: {
        testfunc: (...args: any[]) => void;
        canSee: typeof utils.canSee;
        canSense: typeof utils.canSense;
        canSenseModes: typeof utils.canSenseModes;
        checkIncapacitated: typeof utils.checkIncapacitated;
        checkDistance: typeof utils.checkDistance;
        checkNearby: typeof utils.checkNearby;
        checkActivityRange: typeof utils.checkActivityRange;
        checkRule: typeof checkRule;
        computeCoverBonus: typeof utils.computeCoverBonus;
        getCoverBonus: typeof utils.getCoverBonus;
        highlightTokens: typeof tokenHighlight.highlightTokens;
        tokenAtPosition: typeof utils.tokenAtPosition;
        computeDistance: typeof distanceProvider.computeDistance;
        getDistance: typeof distanceService.getDistance;
        playerWaits: {
            begin: typeof playerWaits.beginPlayerWait;
            track: typeof playerWaits.trackPlayerWait;
            settle: typeof playerWaits.settlePlayerWait;
            claim: typeof playerWaits.claimPlayerWait;
            known: typeof playerWaits.knownPlayerWaits;
            endOwnedBy: typeof playerWaits.endPlayerWaitsOwnedBy;
        };
        addCardNote: typeof cardNotes.addCardNote;
        removeCardNote: typeof cardNotes.removeCardNote;
        registerCardNoteRenderer: typeof cardNotes.registerCardNoteRenderer;
        cardNoteMessageData: typeof cardNotes.cardNoteMessageData;
        renderLinkedMessage: typeof cardNotes.renderLinkedMessage;
        visibleRollTotal: typeof cardNotes.visibleRollTotal;
        tokenName: typeof tokenNames.tokenName;
        tokenNameMarkup: typeof tokenNames.tokenNameMarkup;
        contestedRoll: typeof contestedRollModule.contestedRoll;
        displayDSNForRoll: typeof utils.displayDSNForRoll;
        doConcentrationCheck: typeof utils.doConcentrationCheck;
        chooseEffect: typeof utils.chooseEffect;
        findNearby: typeof utils.findNearby;
        findNearbyCount: typeof utils.findNearbyCount;
        getTraitMult: typeof utils.getTraitMult;
        hasCondition: typeof utils.hasCondition;
        hasUsedAction: typeof utils.hasUsedAction;
        hasUsedBonusAction: typeof utils.hasUsedBonusAction;
        hasUsedReaction: typeof utils.hasUsedReaction;
        humanoid: string[];
        isTargetable: typeof utils.isValidTarget;
        raceOrType: typeof utils.raceOrType;
        typeOrRace: typeof utils.typeOrRace;
        safeGetGameSetting: typeof settings.safeGetGameSetting;
        setActionUsed: typeof utils.setActionUsed;
        setBonusActionUsed: typeof utils.setBonusActionUsed;
        setReactionUsed: typeof utils.setReactionUsed;
    };
    /**
     * midi's API: its type is the objects midi-qol.ts assigns (midiLoadApi at module load, midiSetupApi at setup), so a
     * member is declared by being added there and other modules build against what they are given (@midi-qol/types).
     * Below: the members assigned on their own.
     */
    var MidiQOL: typeof import("./midi-qol").midiLoadApi & import("./midi-qol").MidiSetupApi & {
        actionQueue: foundry.utils.Semaphore;
        /** dnd5e's activity type entries (CONFIG.DND5E.activityTypes), whose classes carry midi's members */
        activityTypes: Record<string, {
            documentClass?: unknown;
        }> & {
            /** Deprecated (14.20.0, until 14.22.0): a pass-through; midi's behaviour is on dnd5e's own classes */
            MidiActivityMixin: <T>(Base: T) => T;
        };
        /** The damage type of an untyped damage roll when the use has nothing typed to take one from: "none" (midi's No Type) */
        MQdefaultDamageType: string;
        /** The bonus action marker effect, built from the `bonusaction` status at ready when bonus actions are enforced */
        midiBonusActionEffect: ActiveEffect.Implementation;
        /** The Flanked status effect, built at ready and rebuilt when the flanking settings change */
        midiFlankedEffect: ActiveEffect.Implementation;
        /** The Flanking status effect, built at ready and rebuilt when the flanking settings change */
        midiFlankingEffect: ActiveEffect.Implementation;
        /** The reaction marker effect, built from the `reaction` status at ready when reactions are enforced */
        midiReactionEffect: ActiveEffect.Implementation;
        /** midi's current settings (ConfigSettings), read live */
        readonly currentConfigSettings: typeof configSettings;
        /** The world setting MidiSoundSettings: midi's sound configuration */
        readonly midiSoundSettings: Record<string, any>;
        /** Changes to chat cards queued but not yet written, by message UUID */
        /** Each card's changes not yet written, by uuid */
        readonly updatesCache: Record<string, object>;
    };
    interface CONFIG {
        DND5E: {
            abilities: Record<string, {
                label: string;
            }>;
            abilityActivationTypes: Record<string, string>;
            itemProperties: Record<string, {
                label: string;
                isPhysical?: boolean;
            }>;
            activityTypes: Record<string, {
                documentClass: Function | Activity;
            }>;
            actorSizes: Record<string, {
                label: string;
                token?: number;
                numerical: number;
            }>;
            areaTargetTypes: Record<string, {
                label: string;
                counted: string;
                template: string;
                standard?: boolean;
            }>;
            armorClasses: Record<string, {
                label: string;
            }>;
            creatureTypes: Record<string, {
                label: string;
            }>;
            consumableTypes: Record<string, {
                label: string;
                subtypes?: Record<string, string>;
            }>;
            aggregateDamageDisplay: boolean;
            customDamageResistanceTypes: Record<string, string>;
            damageResistanceTypes?: Record<string, {
                label: string;
                icon?: string;
            }>;
            damageTypes: Record<string, {
                label: string;
                labelShort?: string;
                icon: string;
                isPhysical?: boolean;
                reference?: string;
                color?: Color;
            }>;
            equipmentTypes: Record<string, string>;
            healingTypes: Record<string, {
                label: string;
                labelShort?: string;
                icon: string;
                color?: Color;
            }>;
            itemActionTypes: Record<string, string>;
            skills: Record<string, {
                label: string;
                ability: string;
            }>;
            sourcePacks: {
                BACKGROUNDS: string;
                CLASSES: string;
                ITEMS: string;
                RACES: string;
            };
            spellSchools: Record<string, {
                label: string;
                icon: string;
                fullKey: string;
                reference?: string;
            }>;
            tools: Record<string, {
                ability: string;
                id: string;
            }>;
            toolTypes: Record<string, string>;
            traits: Record<string, {
                labels: {
                    title: string;
                    localization: string;
                    all?: string;
                };
                icon: string;
                actorKeyPath?: string;
                configKey?: string;
                dataType?: number | boolean;
                labelKeyPath?: string;
                subTypes?: {
                    keyPath?: string;
                    ids?: string[];
                };
                children?: Record<string, string>;
                sortCategories?: boolean;
                expertise?: boolean;
                mastery?: boolean;
            }>;
            weaponMasteries: Record<string, {
                label: string;
                reference?: string;
            }>;
            /** Source book codes to names (dnd5e and content modules add to it) */
            sourceBooks: Record<string, string>;
            /** Area behaviours an activity can give its template's region (midi adds movementCost) */
            activityBehaviorTypes: Record<string, {
                label: string;
                icon: string;
                model: unknown;
            }>;
            weaponTypes: Record<string, string>;
        };
    }
}
export type Dnd5eActorType = "character" | "encounter" | "faction" | "group" | "npc" | "vehicle";
export type Dnd5eItemType = "weapon" | "equipment" | "consumable" | "tool" | "loot" | "renown" | "race" | "background" | "class" | "subclass" | "spell" | "feat" | "container" | "backpack" | "facility";
/** A dnd5e damage or condition trait (di, dr, dv, ci...): its types, with what bypasses it */
export interface Dnd5eTrait {
    value: Set<string>;
    custom?: string;
    bypasses?: Set<string>; /** midi's per-type overrides */
    midi?: Record<string, unknown>;
    [type: string]: unknown;
}
/** A roll's part of an ability or skill (check, save, attack) */
/** dnd5e's Proficiency */
export interface Dnd5eProficiency {
    multiplier: number;
    flat: number;
    term: string;
    hasProficiency: boolean;
}
export interface Dnd5eRollPart {
    roll: {
        min: number | null;
        max: number | null;
        mode: number;
        bonus?: string;
    };
    value: number;
    bonus: number;
}
export interface Dnd5eAbility {
    value: number;
    mod: number;
    max: number;
    proficient: number;
    dc: number;
    bonuses: {
        check?: string;
        save?: string;
    };
    attack: Dnd5eRollPart;
    check: Dnd5eRollPart & {
        prof: Dnd5eProficiency;
    };
    save: Dnd5eRollPart & {
        prof: Dnd5eProficiency;
    };
}
export interface Dnd5eSkill {
    ability: string;
    value: number;
    total: number;
    mod: number;
    bonus: number;
    passive: number;
    proficient: number;
    effectValue: number;
    roll: Dnd5eRollPart["roll"];
    bonuses: {
        check?: string;
        passive?: string;
    };
    prof: Dnd5eProficiency;
}
/**
 * dnd5e's actor data as midi reads it (dnd5e 6.1, checked against a character and an NPC). A field only some actor
 * types have is optional; what is not listed here is still read under a `@ts-expect-error no dnd5e-types`: add it here instead.
 */
export interface Dnd5eActorSystem {
    attributes: {
        hp: {
            value: number;
            temp: number;
            max: number;
            tempmax: number;
            effectiveMax: number;
            damage: number;
            pct: number;
            bloodied: number;
            dt?: number | null;
            formula?: string;
            bonuses?: {
                level?: string;
                overall?: string;
            };
        };
        ac: {
            value: number;
            armor: number;
            base: number;
            bonus: number;
            calc: string;
            cover: number;
            flat: number | null;
            formula: string;
            min: number;
            shield: number;
            dex: number;
            override?: number | null;
            equippedArmor: Item.Implementation | null;
            equippedShield: Item.Implementation | null;
            label: string;
            /** Challenge mode armor (midi's rule): the armor reduction and evasion class */
            AR?: number;
            EC?: number;
        };
        death: {
            success: number;
            failure: number;
            roll: Dnd5eRollPart["roll"];
            bonuses: {
                save?: string;
            };
        };
        movement: {
            walk: number;
            burrow: number;
            climb: number;
            fly: number;
            swim: number;
            jump?: number;
            speed: number;
            max: number;
            units: string;
            hover: boolean;
            slowed: boolean;
        };
        senses: {
            darkvision: number;
            blindsight: number;
            tremorsense: number;
            truesight: number;
            units: string;
            special: string;
            ranges?: Record<string, number>;
        };
        prof: number;
        exhaustion: number;
    };
    traits: {
        size: string;
        sizeNumeric?: number;
        ci: Dnd5eTrait;
        di: Dnd5eTrait;
        dr: Dnd5eTrait;
        dv: Dnd5eTrait;
        da?: Dnd5eTrait;
        dm: {
            amount: Record<string, string>;
            bypasses: Set<string>;
            midi?: Record<string, unknown>;
        };
    };
    abilities: Record<string, Dnd5eAbility>;
    skills: Record<string, Dnd5eSkill>;
    details: {
        level?: number;
        cr?: number | null;
        alignment: string;
        type?: {
            value: string;
            subtype: string;
            swarm?: string;
            custom: string;
        };
        race?: Item.Implementation | string | null;
    };
    spells: Record<string, {
        value: number;
        max: number;
        level: number;
        type?: string;
        override?: number | null;
        label?: string;
    }>;
    bonuses: Record<string, Record<string, string>>;
}
/**
 * dnd5e's item data as midi reads it (dnd5e 6.1). One shape for every item type, so a field only some types have is
 * optional. `activities` is not listed: only the types that can be used have them, and each read of them is still
 * under a `@ts-expect-error no dnd5e-types`.
 */
export interface Dnd5eItemSystem {
    /** The data model's schema */
    schema: object;
    identifier: string;
    properties: Set<string>;
    type: {
        value?: string;
        subtype?: string;
        baseItem?: string;
        label?: string | null;
    };
    uses?: {
        spent: number;
        max: number | string;
        value: number;
        recovery: {
            period: string;
            type: string;
            formula?: string;
        }[];
        label?: string;
    };
    /** A spell's level and school */
    level?: number;
    school?: string;
    equipped?: boolean;
    attuned?: boolean;
    attunement?: string;
    quantity?: number;
    mastery?: string;
    /** A spell's casting method (spell, pact, innate, atwill...) */
    method?: string;
    armor?: {
        value: number;
        dex?: number | null;
        magicalBonus?: number | null;
    };
}
export type SelectOptionValue = string | {
    label: string;
    hint: string;
    disabled?: boolean;
};
export type SelectOptions = Record<string, SelectOptionValue>;
/** A Foundry v14 context-menu entry; fvtt-types still describes the v13 shape (name/callback/condition). */
export interface ContextMenuEntryV14 {
    label: string;
    icon?: string;
    visible?: (li: HTMLElement) => boolean;
    onClick: (event: Event, li: HTMLElement) => unknown;
}
export type TokenOrDocument = foundry.canvas.placeables.Token.Implementation | TokenDocument.Implementation;
/** v14 change values are an AnyField; fvtt-types declares `string`. Forces narrowing before string ops. */
export type MidiChangeData = Omit<ActiveEffect.ChangeData, "value"> & {
    value: unknown;
};
export interface MoveTokenOptions {
    /** Animate the movement (default: true). When false, movement is instant but still respects wall/token constraints. */
    animate?: boolean;
    /** Instant movement, ignores walls and tokens (default: false). Implies animate: false. */
    teleport?: boolean;
    /** Ignore wall collisions during movement (default: false) */
    ignoreWalls?: boolean;
    /** Ignore token-token blocking during movement (default: false). Passed to dnd5e's constrainMovementPath. */
    ignoreTokens?: boolean;
    /** Rotate token to face movement direction (default: false) */
    autoRotate?: boolean;
    /** The movement action (default midi's "forced": no movement spent, never provokes; "blink" with teleport) */
    action?: string;
}
export interface TeleportTokenDestination {
    /** Center x in canvas pixels */
    x: number;
    /** Center y in canvas pixels */
    y: number;
    /** Elevation in grid units */
    elevation?: number;
    /** Destination scene UUID (omit for same scene) */
    sceneUuid?: string;
}
/** A class constructor, for mixins. */
export type Constructor<T = {}> = abstract new (...args: any[]) => T;
export type DamageApplicationOptions = {
    downgrade?: true | Set<string>;
    multiplier?: number;
    ignore?: true | {
        immunity: true | Set<string>;
        resistance: true | Set<string>;
        vulnerability: true | Set<string>;
        modification: true | Set<string>;
        superSaver?: true | Set<string>;
        semiSuperSaver?: true | Set<string>;
        saved?: true | Set<string>;
        DR?: Set<string>;
    };
    invertHealing?: boolean;
    only?: "damage" | "healing";
    /** dnd5e: the message the damage came from (midi's card, attached non-enumerable) */
    originatingMessage?: ChatMessage.Implementation;
    /** The damage card putting hit points back: not healing (attached non-enumerable) */
    midiUndo?: boolean;
    midi?: {
        noCalc?: boolean;
        superSaver?: boolean;
        semiSuperSaver?: boolean;
        saved?: boolean;
        saveMultiplier?: number;
        /** From midi's tray, which lists other damage for every target: whether each source's damage applies to this one. */
        otherApplies?: boolean;
        ammunitionApplies?: boolean;
        /** By added activity id (those added as the use ran) */
        addedApplies?: Record<string, boolean>;
        /** An added activity's damage takes the place of the base damage part for this target */
        baseReplaced?: boolean;
        ammunitionSaveMultiplier?: number;
        sourceActorUuid?: string;
        /** The card the damage came from, for dnd5e's damage hooks (origin / originatingMessage) */
        itemCardUuid?: string;
        uncannyDodge?: boolean;
        /** Image of whatever granted uncanny dodge; resolved while the reaction's effect still exists. */
        uncannyDodgeIcon?: string;
        /** Challenge mode armor: the AR this damage is reduced by (the challengeModeArmor step) */
        challengeModeAR?: number;
        /** Damage applied outside a use: the changes its target's damaging / healing rules made (a use's are kept by the use) */
        damageChanges?: {
            stage: import("./module/services/damageModifiers/rules").DamageStage;
            change: import("./module/services/damageModifiers/rules").DamageChange;
        }[];
    };
    midiIgnoreComputed?: boolean;
    midiVitalityHandled?: boolean;
    midiVitalityUpdatePending?: boolean;
};
export type CalcDamageOptions = DamageApplicationOptions & {
    invertHealing: boolean;
    multiplier: number;
    midi: {
        challengeModeAR?: number;
        criticalSave: boolean;
        fumbleSave: boolean;
        isCritical: boolean;
        isFumble: boolean;
        isHit: boolean;
        itemType?: string;
        save: boolean;
        saved: boolean;
        saveMultiplier: number;
        semiSuperSaver: boolean;
        sourceActorUuid?: string;
        /** The card the damage came from, for dnd5e's damage hooks (origin / originatingMessage) */
        itemCardUuid?: string;
        superSaver: boolean;
        targetUuid?: string;
        uncannyDodge: boolean;
    };
    ignore?: {
        immunity?: Set<string>;
        resistance?: Set<string>;
        vulnerability?: Set<string>;
        absorption?: Set<string>;
    };
};
/** A damage category's lists, by name: the calculated list and the raw one (`raw<category>`) */
export type DamageDetailsByCategory = {
    calcDamageOptions: Record<string, CalcDamageOptions | undefined>;
    combinedDamage: DamageDescription[];
    rawcombinedDamage: DamageDescription[];
    defaultDamage?: DamageDescription[];
    rawdefaultDamage?: DamageDescription[];
    otherDamage?: DamageDescription[];
    rawotherDamage?: DamageDescription[];
    bonusDamage?: DamageDescription[];
    rawbonusDamage?: DamageDescription[];
    injectedDamage?: DamageDescription[];
};
/**
 * A target's damage: one record, in dnd5e's terms. `damages` is the damage as rolled and `options` the damage
 * application options, as dnd5e's `Actor5e#applyDamage(damages, options)` takes them. `calculatedDamages` is
 * `calculateDamage(damages, options)` (each entry's applied `value`, `active`, `potential`, `midiCategory`): what is
 * applied, edited in place by macros. Totals and per-category lists are worked out from them.
 */
export type PreSetupDamageListEntry = {
    actorId: string;
    actorUuid: string;
    options: CalcDamageOptions;
    challengeModeScale?: number;
    challengeModeAR?: number;
    critical: boolean;
    calculatedDamages: DamageDescription[];
    damages: DamageDescription[];
    isCharacter?: boolean;
    isHit: boolean;
    isNpc?: boolean;
    newVitality?: number;
    oldVitality?: number;
    oldVitalitySpent?: number;
    oldDeathFailures?: number;
    newDeathFailures?: number;
    newVitalitySpent?: number;
    rawTotalDamage?: number;
    saved: boolean;
    sceneId: string;
    semiSuperSaver: boolean;
    superSaver: boolean;
    totalDamage: number;
    targetUuid: string;
    uncannyDodge?: boolean;
};
/** Per-entry display data for the damage card tooltip, stored only by older cards (raw lists, no `active` markers). */
export type DamageModDisplay = {
    type: string;
    value: number;
    mods: string[];
};
export type DamageListEntry = PreSetupDamageListEntry & {
    /** Older cards only */
    damageMods?: DamageModDisplay[];
    updateOptions: any;
    details: string[];
    hpDamage: number;
    newHP: number;
    newTempHP: number;
    newTempMax?: number;
    oldHP: number;
    oldTempHP: number;
    oldTempMax?: number;
    tempDamage: number;
    wasHit: boolean;
    /** @deprecated since 14.7.0: `calculatedDamages` */
    damageDetail?: DamageDescription[];
    /** @deprecated since 14.7.0: `damages` */
    rawDamageDetail?: DamageDescription[];
    /** @deprecated since 14.7.0: `options` */
    calcDamageOptions?: CalcDamageOptions;
    /** @deprecated since 14.7.0: `calculatedDamages` / `damages` filtered by `midiCategory` */
    readonly damageDetails?: DamageDetailsByCategory;
    /** @deprecated since 14.7.0: `hpDamage` + `tempDamage` */
    healingAdjustedTotalDamage?: number;
};
export type ActivitySave = {
    ability: Set<string>;
    bonus?: string;
    dc: {
        calculation: string;
        formula: string;
        value: number;
    };
};
export type ActivityCheck = {
    ability: string;
    associated: Set<string>;
    bonus?: string;
    dc: {
        calculation: string;
        formula: string;
        value: number;
    };
};
/**
 * A dnd5e 6 activity effect profile: a local effect on the item by `_id`, or a standalone one (such as
 * a compendium effect) by `uuid`. `getEffect()` is synchronous for a local effect, async for a uuid.
 */
export interface ActivityEffectData {
    _id: string | null;
    uuid?: string | null;
    level?: {
        min?: number | null;
        max?: number | null;
    };
    onSave?: boolean;
    /** `.ActiveEffect.<id>` for a local effect, otherwise its uuid. */
    readonly relativeUUID: string;
    getEffect(): ActiveEffect.Implementation | undefined | Promise<ActiveEffect.Implementation | null>;
}
export interface Activity extends AnyMutableObject {
    /** dnd5e 6.1: this type, or one that behaves as it (`metadata.like`) */
    isLike(type: string): boolean;
    get applicableEffects(): ActivityEffectData[] | null;
    /** The level effect profiles are filtered against. */
    relevantLevel: number;
    actor?: Actor.Implementation;
    item: Item.Implementation;
    ammunitionItem?: Item.Implementation;
    name: string;
    uses: {
        spent: number;
        max: number;
        get value(): number;
        recovery: unknown[];
    };
    consumption: {
        scaling: {
            allowed: boolean;
            max: string;
        };
        spellSlot: boolean;
        targets: {
            type: string;
            target: string;
            value: string;
            scaling: {
                mode: string;
                formula: string;
            };
        }[];
    };
    effects: ActivityEffectData[];
    attack?: {
        ability: string;
        bonus: string;
        critical: {
            threshold: number;
        };
        flat: boolean;
        type: {
            value: string;
            classification: string;
        };
        damage: {};
    };
    damage?: {
        critical: {
            allow: boolean;
            bonus: string;
        };
        parts: {
            number: number;
            denomination: number;
            bonus: string;
            types: Set<string>;
            custom: {
                enabled: boolean;
                formula: string;
            };
            scaling: {
                mode: string;
                number: number;
                formula: string;
            };
        }[];
        onSave: string;
    };
    range?: {
        units?: string;
        reach?: number;
        value?: number;
        long?: number;
    };
    healing?: {
        number: number;
        denomination: number;
        bonus: string;
        types: Set<string>;
        custom: {
            enabled: boolean;
            formula: string;
        };
        scaling: {
            mode: string;
            number: number;
            formula: string;
        };
    };
    overTimeProperties?: {
        turnChoice?: string;
        saveRemoves?: boolean;
        rollAs?: string;
        preRemoveConditionText?: string;
        postRemoveConditionText?: string;
        removeConditionBeforeActivity?: boolean;
        removeConditionText?: string;
    };
    metadata: {
        title: string;
        img: string;
        label: string;
        name: string;
        type: string;
        usage: {
            actions: unknown;
            chatCard: string;
            dialog: unknown;
        };
    };
    refund: (consumed: unknown) => Promise<void>;
    getRollData: () => AnyMutableObject;
    spellcastingAbility?: string;
    rollAttack?(config: RollProcessConfig, dialog: RollDialogConfig, message: RollMessageConfig): Promise<Roll[] | null>;
    rollDamage(config: RollProcessConfig, dialog: RollDialogConfig, message: RollMessageConfig): Promise<Roll[] | void>;
    rollFormula?(config: RollProcessConfig, dialog: RollDialogConfig, message: RollMessageConfig): Promise<Roll[] | void>;
    canScale?: boolean;
    _prepareUsageConfig: (config: object) => object;
    _prepareUsageUpdates: (config: object, options?: {
        returnErrors?: boolean;
    }) => Promise<any>;
    consume: (usageConfig: object, messageConfig: object) => Promise<object | false>;
    roll?: {
        formula?: string;
        name: string;
        prompt: boolean;
        visible: boolean;
    };
    duration: {
        concentration?: boolean;
        override?: boolean;
        scalar?: boolean;
        special: string;
        units: string;
        value: number;
    };
    target: {
        template: {
            count: string;
            contiguous: boolean;
            type: string;
            size: string;
            width: string;
            height: string;
            units: string;
            stationary?: boolean;
        };
        affects: {
            count: string;
            type: string;
            choice: boolean;
            special: string;
        };
    };
    activation: {
        type: string;
        value: number;
        condition: string;
        cost?: number;
    };
    save?: ActivitySave;
    check?: ActivityCheck;
    getAbility?: (associated: string) => string | null;
    hasDamage: boolean;
    hasHealing: boolean;
    actionType: string;
    id: string;
    uuid: string;
    /** The activity's data (DataModel#toObject) */
    toObject(source?: boolean): AnyMutableObject;
    otherActivity?: Activity | null;
    type: string;
    useCondition: string;
    effectCondition: string;
    setupCanSeeSense: (usage: {
        workflow?: Workflow;
    }) => Promise<void>;
    getTriggeredActivity: () => Promise<Activity | undefined>;
    macro: Macro.Implementation;
    midiProperties?: {
        ignoreTraits: Set<string>;
        triggeredActivityId: string;
        triggeredActivityConditionText?: string;
        followUp?: boolean;
        followUpCondition?: string;
        followUpTargets?: string;
        triggeredActivityTargets: string;
        triggeredActivityRollAs?: string;
        triggeredActivityConsume?: boolean;
        triggeredActivityConfigure?: boolean;
        triggeredActivityNearWithin?: number;
        triggeredActivityNearMax?: string;
        triggeredActivityNearDisposition?: string;
        triggeredActivityChainLimit?: string;
        autoConsume: boolean;
        forceConsumeDialog?: string;
        forceRollDialog?: string;
        forceDamageDialog?: string;
        confirmTargets: string;
        autoTargetType: string;
        targetCondition?: string;
        autoTargetAction?: string;
        /** Where the template goes: default (asked; an emanation on the caster), caster, target, area */
        templatePlacement?: string;
        automationOnly?: boolean;
        otherActivityCompatible?: boolean;
        identifier?: string;
        displayActivityName?: boolean;
        rollMode: keyof CONFIG.Dice.RollModes;
        chooseEffects?: boolean;
        toggleEffect?: boolean;
        ignoreFullCover?: boolean;
        areaUpTo?: boolean;
        targetMustBeSeen?: boolean;
        removeChatButtons: string;
        magicEffect?: boolean;
        magicDamage?: boolean;
        noConcentrationCheck?: boolean;
        skipConcentrationCheck?: boolean;
        autoCEEffects: string;
        /** Conditions applied to the targets as the condition itself, with extra special durations */
        statuses?: {
            id: string;
            specialDuration: string[];
            onSave: boolean;
        }[];
    };
    hasConsumption: () => boolean;
    shouldAutoConsume: (workflow?: Workflow) => boolean;
    deferOtherDamage: (config: RollProcessConfig, dialog: RollDialogConfig) => boolean;
    rollOtherDamage: (config: RollProcessConfig, dialog: RollDialogConfig) => Promise<Roll[] | undefined>;
}
export type DamageDescription = {
    value: number;
    type: string;
    properties: Set<string>;
    active?: {
        multiplier?: number;
        threshold?: boolean;
        modifications?: boolean;
        resistance?: boolean;
        vulnerability?: boolean;
        immunity?: boolean;
        all?: {
            modification?: boolean;
            resistance?: boolean;
            vulnerability?: boolean;
            immunity?: boolean;
        };
        type?: {
            modification?: boolean;
            resistance?: boolean;
            vulnerability?: boolean;
            immunity?: boolean;
        };
        absorption?: boolean;
        DR?: boolean;
        inlined?: boolean;
        spell?: boolean;
        magic?: boolean;
        nonmagic?: boolean;
        superSaver?: boolean;
        semiSuperSaver?: boolean;
        saved?: boolean;
        uncannyDodge?: boolean;
        [key: string]: any;
    };
    /** dnd5e 6.1: what immunity, resistance, vulnerability, modification and threshold would apply without ignores */
    potential?: {
        threshold?: boolean;
        all?: {
            modification?: boolean;
            resistance?: boolean;
            vulnerability?: boolean;
            immunity?: boolean;
        };
        type?: {
            modification?: boolean;
            resistance?: boolean;
            vulnerability?: boolean;
            immunity?: boolean;
        };
        /** Resistances matched by a filter, keyed by CONFIG.DND5E.damageResistanceTypes (falling) */
        special?: Record<string, {
            modification?: boolean;
            resistance?: boolean;
            vulnerability?: boolean;
            immunity?: boolean;
        }>;
    };
    damage?: number;
    formula?: string;
    allActives?: string[];
    displayValue?: number;
    midiCategory?: "defaultDamage" | "otherDamage" | "bonusDamage";
    midiSaveMultiplier?: number;
    /** Other damage from the ammunition's activity rather than the item's other activity. */
    midiAmmunition?: boolean;
    /** The added activity the other damage is of (lib/addedActivities.ts), when not the item's own other activity. */
    midiAdded?: string;
    /** Whether the target saved against this damage's own save, when that was rolled apart from the use's (an added activity's). */
    midiSaved?: boolean;
    /** The item's base damage part, kept apart when an added activity may take its place (the damage tray). */
    midiBase?: boolean;
    /** Absorbed damage as dealt, before the target's own reductions (set before dnd5e's calculation). */
    midiAbsorbed?: {
        value: number;
        active?: DamageDescription["active"];
    };
};
export type BasicRollConfig = {
    parts?: string[];
    data?: AnyObject;
    situational?: boolean;
    options?: {
        target?: number;
        "midi-qol"?: {
            modifiers?: string[];
            /** The cover the save was rolled with, a use's (lib/saveCover.ts) */
            saveCover?: number;
            /** The item's base damage part's roll */
            base?: boolean;
        };
        properties?: string[];
        maximum?: number;
        minimum?: number;
        /** The minimum/maximum is midi's auto-success/fail, which forces the result without a natural crit/fumble */
        midiAutoResult?: "fail" | "success";
        advantage?: boolean;
        disadvantage?: boolean;
        advantageMode?: number;
        rollMode?: keyof CONFIG.Dice.RollModes;
    };
};
export type RollProcessConfig = {
    rolls?: BasicRollConfig[];
    evaluate?: boolean;
    event?: AugmentedEvent;
    hookNames?: string[];
    subject?: foundry.abstract.Document.Any;
    target?: number;
    ability?: string;
    ammunition?: Item.Implementation;
    workflow?: Workflow;
    midiOptions?: MidiOptions;
    advantageMode?: number;
    advantage?: boolean;
    disadvantage?: boolean;
    attackMode?: string;
    rollOptions?: WorkflowRollOptions;
    isCritical?: boolean;
    workflowOptions?: WorkflowOptions;
    skill?: string;
    tool?: string;
    bonus?: number | string;
    prof?: object;
    item?: Item.Implementation;
    rollMode?: keyof CONFIG.Dice.RollModes;
    simulate?: boolean;
    critical?: {
        allow: boolean;
    };
    flags?: unknown;
    scaling?: number | false;
    /** dnd5e 6.1: the attacker's damage rules for a damage roll (AppliedRules#toDamageApplicationOptions) */
    applicationOptions?: {
        downgrade?: Set<string>;
        ignore?: Partial<Record<"immunity" | "resistance" | "vulnerability", Set<string>>>;
    };
};
export type RollDialogConfig = {
    configure?: boolean;
    applicationClass?: unknown;
    options?: {
        rollType?: string;
        default?: {
            rollMode?: keyof CONFIG.Dice.RollModes;
            buildConfig?: unknown;
            rendering?: unknown;
        };
        attackModeOptions?: string[];
        abilityOptions?: {
            value: string;
            label: string;
        }[];
        defaultButton?: string;
        advantageMode?: number;
        /** buildConfig callback for SkillTool/MidiRollChoiceDialog pattern */
        buildConfig?: (...args: any[]) => void;
        /** Multi-ability choice dialog: available roll choices */
        rollChoices?: unknown[];
        /** Multi-ability/skill choice dialog: pre-computed advantage per choice */
        advantageByChoice?: Record<string, unknown>;
        /** Choice dropdown type: "ability" for saves, "skill" for skill checks, "tool" for tool checks */
        choiceType?: "ability" | "skill" | "tool";
        /** Skill/tool choice dialog: the ability each choice rolls with */
        abilityForChoice?: (id: string) => string | undefined;
        window?: {
            subtitle?: string;
        };
    };
};
/** dnd5e roll data as midi reads it: an item's system data is under `item`, a roll's own under `roll` */
export type Dnd5eRollData = Record<string, unknown> & {
    item?: Record<string, unknown> & {
        properties?: Iterable<string>;
    };
    roll?: Record<string, unknown> & {
        properties?: string[];
    };
};
/**
 * `game.system` with dnd5e's additions. fvtt-types' `System` is a default-exported class, which a
 * module augmentation cannot extend, so this is applied as `(game.system as Dnd5eSystem)`.
 */
export type Dnd5eSystem = foundry.packages.System & {
    dice: {
        aggregateDamageRolls(rolls: Roll[], options?: {
            respectProperties?: boolean;
        }): Roll[];
        DamageRoll: typeof Roll;
    };
};
/** Core v14 region members fvtt-types 13 lacks. */
export type V14RegionDocument = Omit<RegionDocument.Implementation, "shapes"> & {
    attachment: {
        token: string | null;
    };
    shapes: Array<{
        origin: {
            x: number;
            y: number;
        };
        clone(data: object, options: {
            parent: Scene.Implementation;
        }): {
            move(origin: {
                x: number;
                y: number;
            }): void;
            _source: RegionDocument.Source["shapes"][number];
        };
    }>;
};
/** Core v14's emanation region shape, which fvtt-types' shape union does not include. */
export type EmanationShapeData = {
    type: "emanation";
    radius: number;
    base: {
        type: string;
        x: number;
        y: number;
        width: number;
        height: number;
        shape?: number;
        rotation?: number;
    };
};
/** A dnd5e chat message with the dnd5e 6 accessors for the item/activity/actor a card came from (optional: older dnd5e). */
export type Dnd5eChatMessage = ChatMessage.Implementation & {
    getAssociatedActivity?(options?: {
        scaled?: boolean;
    }): Activity | undefined;
    getAssociatedActor?(): Actor.Implementation | undefined;
    getAssociatedItem?(options?: {
        scaled?: boolean;
    }): Item.Implementation | undefined;
    /** dnd5e's registry of messages linked to this one (`system.origin`), optionally of one message type. */
    getAssociatedRolls?(type?: string): ChatMessage.Implementation[];
    getAssociatedToken?(): TokenDocument.Implementation | undefined;
};
/**
 * Render options passed to `ChatMessageDataModel#_prepareContext`. dnd5e reads only `summary` (summaryTemplate over
 * template); open, as renderHTML's callers may add their own.
 */
export type ChatMessageRenderOptions = AnyObject & {
    summary?: boolean;
};
/**
 * midi's part of the usage-card render context: decisions settled when the activity is used and stored on the card,
 * as the workflow may be gone when the card is drawn again. dnd5e supplies the rest.
 */
export type MidiUsageChatContext = AnyMutableObject & {
    hasAttack?: boolean;
    hasDamage?: boolean;
    hasEffects?: boolean;
    condensed?: boolean;
    mergeCardMulti?: boolean;
    confirmAttackDamage?: boolean;
    hideItemDetails?: boolean;
    displayProperties?: boolean;
    dmgBtnText?: string;
};
export type RollMessageConfig = {
    create?: boolean;
    document?: ChatMessage.Implementation;
    rollMode?: keyof CONFIG.Dice.RollModes;
    data?: AnyMutableObject;
    hasConsumption?: boolean;
    workflow?: Workflow;
    systemCard?: boolean;
};
export type ActivityUseConfiguration = InexactPartial<{
    create: {
        measuredTemplate?: boolean;
        /** Create a summon activity's creatures (dnd5e's default: only when the activity prompts) */
        summons?: boolean;
    };
    concentration: {
        begin: boolean;
        end: string | null;
    };
    /** dnd5e's fields and midi's bonusAction/reaction (lib/useConsume.ts); false: nothing spent */
    consume: boolean | {
        action?: boolean;
        bonusAction?: boolean;
        reaction?: boolean;
        resources?: boolean | number[];
        spellSlot?: boolean;
    };
    event: Event;
    scaling: false | number;
    spell: {
        slot: string;
    };
    subsequentActions?: boolean;
    cause: {
        activity: string;
        resources: boolean | number[];
    };
    workflow: Workflow;
    midiOptions: MidiOptions;
    advantage: boolean;
    disadvantage: boolean;
    midi: {
        workflowClass: typeof Workflow;
    };
    /** A use dnd5e cancelled in preUseActivity and midi started again */
    useRelaunch: {
        relaunched?: boolean;
        useKey?: string;
    };
    sequenceId: string;
    activity: Activity;
}>;
export type D20RollOptions = {
    advantage?: boolean;
    disadvantage?: boolean;
    advantageMode?: number;
    criticalSuccess?: number;
    criticalFailure?: number;
    elvenAccuracy?: boolean;
    halflingLucky?: boolean;
    maximum?: number;
    minimum?: number;
};
/** An entry of a usage card's `system.targets` (dnd5e's TargetsField): actor and token are uuids. */
export type DND5ETargetDescriptor = {
    name: string;
    img: string;
    actor: string;
    token?: string;
    ac: number | null;
};
export type MidiTargetDescriptor = {
    saved?: boolean;
    semiSuperSaver?: boolean;
    superSaver?: boolean;
    saveMults?: {
        otherDamage: number;
        defaultDamage: number;
        bonusDamage: number;
        ammunition?: number;
    };
    uncannyDodge?: boolean;
    uncannyDodgeIcon?: string;
};
export type CombinedTargetDescriptor = MidiTargetDescriptor & DND5ETargetDescriptor;
export type SaveRollInfo = {
    type: string;
    abilities: string[];
    skills: string[];
    tools: string[];
    action: Function;
};
export type SaveDisplayOptions = {
    whisper: boolean;
    showRoll: boolean;
    showRollDialog: boolean;
    simulate: boolean;
};
export type SavePlayerInfo = {
    player: User | null | undefined;
    /** The GM's setting for the target's saves when a GM rolls it, else "none" */
    GMprompt: string;
};
/** A target's entry in a roll module's batch (rollRequests modules.ts): Monk's TokenBar and Flash Rolls name the token, Epic Rolls the actor */
export type RollModuleRequest = {
    token: string;
    actorUuid: string;
    advantage: boolean | undefined;
    disadvantage: boolean | undefined;
};
/** Pre-computed advantage data for a single choice (ability/skill/tool) */
export type PreComputedAdvantageData = {
    hasAdvantage: boolean;
    hasDisadvantage: boolean;
    defaultButton: "advantage" | "disadvantage" | "normal";
    /** RollModifierTracker instance (or plain object after socketlib serialization) */
    tracker?: RollModifierTracker | object;
};
export type SaveDetails = {
    actorUuid: string;
    /** A save or check a rule makes: the uuid of the effect whose rule asked for it (roll.preRoll's event.against) */
    against?: string;
    advantage: boolean | undefined;
    disadvantage: boolean | undefined;
    modifierTracker: RollModifierTracker | undefined;
    isFriendly: boolean;
    isMagicSave: boolean;
    isConcentrationCheck: boolean | undefined;
    rollDC: number | undefined;
    saveItemUuid: string;
    saveActivityUuid?: string;
    workflowId: string;
    itemCardUuid: string;
    workflowOptions: object;
    /** Type of roll: "save", "check", "skill", or "tool" */
    rollType: string;
    /** Available abilities for multi-choice saves/checks */
    rollAbilities?: string[];
    /** Available skills for multi-choice skill checks */
    rollSkills?: string[];
    /** Available tools for multi-choice tool checks */
    rollTools?: string[];
    /** Activity's item ID */
    itemId: string;
    /** The roll's message is one of a card note's (itemCardUuid is the note): its role, e.g. a contested roll's check */
    cardNote?: {
        role?: string;
    };
    /** The save roll for this target */
    saveRoll?: Roll;
    /** Pre-computed advantage per choice, for multi-choice dialogs (a roll is of one type only). */
    advantageByChoice?: Record<string, PreComputedAdvantageData>;
    /** The modifier keys held when the activity was used, for the roll of the creature that used it */
    heldModifiers?: {
        altKey: boolean;
        ctrlKey: boolean;
        metaKey: boolean;
        shiftKey: boolean;
    };
    /** The use provokes reactions, so a failed save's bonuses are asked with its saveFailed reactions, not in the roll */
    failBonusesWithReactions?: boolean;
};
export type ProcessTargetSaveContext = {
    rollDC: number | undefined;
    rollAbility: string | undefined;
    rollType: string | undefined;
    D20Roll: typeof Roll;
    /** The event's reaction batch ticket (one request per user) */
    reactionTicket?: import("./module/lib/reactionBatch.js").ReactionTicket;
    /** Targets run at once up to their answer, then finish in target order */
    order?: {
        turn(): Promise<void>;
        done(): void;
    };
};
export type QueueSaveRollOptions = {
    target: TokenOrDocument;
    saveDetails: SaveDetails;
    rollInfo: SaveRollInfo;
    isMagicSave: boolean;
    displayOptions: SaveDisplayOptions;
    playerInfo: SavePlayerInfo;
};
