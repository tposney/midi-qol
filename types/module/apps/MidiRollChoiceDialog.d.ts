import { PreComputedAdvantageData } from "../../globals.js";
/** A choice in the roll dialog's dropdown */
export interface RollChoice {
    value: string;
    label: string;
    modifier: string;
}
/** Alias of PreComputedAdvantageData (globals.ts) */
export type PreComputedAdvantage = PreComputedAdvantageData;
/**
 * A D20 roll dialog with a dropdown of the abilities, skills or tools a save/check may use, as dnd5e's
 * SkillToolRollConfigurationDialog. Used via `dialog.applicationClass = MidiRollChoiceDialog` with
 * `dialog.options.rollChoices`, `advantageByChoice` and `choiceType` ("ability" (default), "skill" or "tool").
 */
declare const D20RollConfigurationDialog: any;
export declare class MidiRollChoiceDialog extends D20RollConfigurationDialog {
    static get rollType(): any;
    get config(): any;
    get message(): any;
    get rolls(): any;
    /** midi's options, typed */
    get midiOptions(): {
        rollChoices: RollChoice[];
        choiceType: string;
        advantageByChoice?: Record<string, PreComputedAdvantage>;
        abilityForChoice?: (id: string) => string | undefined;
    };
    private _midiUpdateFrame;
    private _midiRenderParts;
    /** The default button: ApplicationV2's options are frozen */
    _midiDefaultButton: string | undefined;
    /** @override */
    static DEFAULT_OPTIONS: {
        rollChoices: RollChoice[];
        advantageByChoice: Record<string, PreComputedAdvantage>;
        choiceType: "ability" | "skill" | "tool";
    };
    /** Refocuses the autofocus button after a buttons-only render */
    _syncPartState(partId: any, newElement: any, priorElement: any, state: any): void;
    _prepareButtonsContext(context: any, options: any): Promise<any>;
    /** @override */
    _prepareConfigurationContext(context: any, options: any): Promise<any>;
    /** @override */
    _onChangeForm(formConfig: any, event: any): void;
    /** Sets a roll config's advantageMode from pre-computed advantage, for D20Roll.fromConfig → configureModifiers() */
    static applyPreComputedAdvantage(rollConfig: any, preComputed: PreComputedAdvantage | undefined): void;
    /**
     * A buildConfig callback rebuilding the roll's parts when the dropdown's choice changes: dnd5e's
     * actor._buildSkillToolConfig() for a skill/tool, midi's own for a save/check (dnd5e has no public method).
     * @param advantageByChoice - Pre-computed advantage by choice id
     */
    static createBuildConfig(actor: Actor.Implementation, rollType: "save" | "check" | "skill" | "tool", advantageByChoice?: Record<string, PreComputedAdvantage>): (processConfig: any, rollConfig: any, formData: FormData | null, index: number) => void;
    /** @deprecated Use createBuildConfig(actor, "save", advantageByChoice) instead */
    static createSaveBuildConfig(actor: Actor.Implementation, advantageByChoice?: Record<string, PreComputedAdvantage>): (processConfig: any, rollConfig: any, formData: FormData | null, index: number) => void;
    /** @deprecated Use createBuildConfig(actor, "check", advantageByChoice) instead */
    static createCheckBuildConfig(actor: Actor.Implementation, advantageByChoice?: Record<string, PreComputedAdvantage>): (processConfig: any, rollConfig: any, formData: FormData | null, index: number) => void;
    /** @deprecated Use createBuildConfig(actor, "skill", advantageByChoice) instead */
    static createSkillBuildConfig(actor: Actor.Implementation, advantageByChoice?: Record<string, PreComputedAdvantage>): (processConfig: any, rollConfig: any, formData: FormData | null, index: number) => void;
    /** @deprecated Use createBuildConfig(actor, "tool", advantageByChoice) instead */
    static createToolBuildConfig(actor: Actor.Implementation, advantageByChoice?: Record<string, PreComputedAdvantage>): (processConfig: any, rollConfig: any, formData: FormData | null, index: number) => void;
}
export {};
