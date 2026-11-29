import { type VisualSpec } from "../services/tokenVisuals/service.js";
type CountMode = "fixed" | "less" | "formula";
interface Row {
    kind: string;
    mode: CountMode;
    fixed: number;
    start: number;
    counter: string;
    formula: string;
    color: string;
    file: string;
}
export declare function rowOf(spec: VisualSpec): Row;
export declare function specOf(row: Row): VisualSpec;
/** The counts an effect's entries keep (`entry.key`): its entry state and every `state` action's keys */
export declare function effectCounters(effect: ActiveEffect.Implementation): string[];
declare const VisualsEditor_base: import("fvtt-types/src/foundry/client/applications/api/handlebars-application.mjs").default.Mix<typeof import("fvtt-types/src/foundry/client/applications/api/application.mjs").default>;
export declare class VisualsEditor extends VisualsEditor_base {
    #private;
    constructor(effect: ActiveEffect.Implementation, options?: {});
    static DEFAULT_OPTIONS: foundry.applications.api.ApplicationV2.DefaultOptions;
    static PARTS: {
        editor: {
            template: string;
        };
    };
    get title(): string;
    get rows(): readonly Row[];
    _prepareContext(options: any): Promise<{
        providerLabel: string;
        rows: {
            index: number;
            kinds: {
                value: string;
                label: string;
                selected: boolean;
            }[];
            counted: boolean;
            coloured: boolean;
            animated: boolean;
            modes: {
                value: string;
                label: string;
                selected: boolean;
            }[];
            fixedMode: boolean;
            lessMode: boolean;
            formulaMode: boolean;
            counters: {
                value: string;
                label: string;
                selected: boolean;
            }[];
            files: string[];
            unsupported: string;
            kind: string;
            mode: CountMode;
            fixed: number;
            start: number;
            counter: string;
            formula: string;
            color: string;
            file: string;
        }[];
        previewCounts: {
            counter: string;
            label: string;
            value: number;
        }[];
        canPreview: boolean;
        tabs?: Record<string, import("fvtt-types/src/foundry/client/applications/api/application.mjs").default.Tab>;
    }>;
}
export declare function registerVisualsEditorControls(): void;
export {};
