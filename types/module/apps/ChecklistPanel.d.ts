declare const ChecklistPanel_base: import("fvtt-types/src/foundry/client/applications/api/handlebars-application.mjs").default.Mix<typeof import("fvtt-types/src/foundry/client/applications/api/application.mjs").default>;
export declare class ChecklistPanel extends ChecklistPanel_base {
    #private;
    static DEFAULT_OPTIONS: foundry.applications.api.ApplicationV2.DefaultOptions;
    static PARTS: {
        body: {
            template: string;
        };
    };
    actor: Actor.Implementation;
    constructor(actor: Actor.Implementation);
    static open(actor: Actor.Implementation): undefined;
    get title(): string;
    _prepareContext(options: any): Promise<{
        now: {
            icon: string;
            label: string;
            kind: "pending" | "ending" | "limit" | "unused" | "held";
            detail?: string;
            phase: import("../lib/checklist.js").ChecklistPhase;
        }[];
        before: {
            icon: string;
            label: string;
            kind: "pending" | "ending" | "limit" | "unused" | "held";
            detail?: string;
            phase: import("../lib/checklist.js").ChecklistPhase;
        }[];
        canEnd: boolean;
        tabs?: Record<string, import("fvtt-types/src/foundry/client/applications/api/application.mjs").default.Tab>;
    }>;
}
export declare function registerChecklistSetting(): void;
export declare function setupChecklistPanel(): void;
export {};
