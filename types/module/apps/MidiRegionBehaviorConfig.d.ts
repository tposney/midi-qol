/**
 * RegionBehaviorConfig for midi-qol.regionActivity. Core's sheet skips the `rules` ArrayField (ArrayField has no
 * `hasFormSupport`), so rules are edited here as a working copy, saved on submit.
 */
declare const RegionBehaviorConfig: typeof import("fvtt-types/src/foundry/client/applications/sheets/region-behavior-config.mjs").default;
export declare class MidiRegionBehaviorConfig extends RegionBehaviorConfig {
    #private;
    /** Read from the document on first render */
    _workingRules: Array<{
        trigger: string;
        action: string;
        targetUuid: string;
    }>;
    static DEFAULT_OPTIONS: foundry.applications.api.ApplicationV2.DefaultOptions;
    static PARTS: {
        form: {
            template: string;
            scrollable: string[];
        };
        footer: {
            template: string;
        };
    };
    _prepareContext(options: any): Promise<any>;
    _prepareSubmitData(event: SubmitEvent, form: HTMLFormElement, formData: any, updateData?: any): Record<string, any>;
}
export {};
