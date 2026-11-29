interface TargetRow {
    uuid: string;
    name: string;
    img?: string | null;
    hit: boolean;
    saved: boolean;
    multiplier: number;
    amount: number;
}
declare const HoldPanel_base: import("fvtt-types/src/foundry/client/applications/api/handlebars-application.mjs").default.Mix<typeof import("fvtt-types/src/foundry/client/applications/api/application.mjs").default>;
export declare class HoldPanel extends HoldPanel_base {
    #private;
    static DEFAULT_OPTIONS: foundry.applications.api.ApplicationV2.DefaultOptions;
    static PARTS: {
        body: {
            template: string;
            scrollable: string[];
        };
    };
    static open(): undefined;
    _prepareContext(options: any): Promise<{
        where: {
            point: "effects" | "damage" | "attack" | "saves";
            label: string;
            world: boolean;
            selected: boolean;
        }[];
        selectedNames: string;
        held: {
            card: string | null;
            point: string;
            speaker: string;
            item: string;
            attack: boolean;
            saves: boolean;
            damage: boolean;
            critical: boolean;
            criticalValue: boolean;
            multipliers: {
                value: number;
                label: string;
            }[];
            targets: TargetRow[];
        }[];
        tabs?: Record<string, import("fvtt-types/src/foundry/client/applications/api/application.mjs").default.Tab>;
    }>;
}
export declare function setupHoldPanel(): void;
export {};
