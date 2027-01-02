import { Activity } from "../../globals.js";
import ApplicationV2 = foundry.applications.api.ApplicationV2;
import { WorkflowOptions } from "../Workflow.js";
/**
 * What the dialog picks among and shows. Plain data (a pick asked of another client is sent as this), but for
 * `selectable` and `details`, which only a use's own confirmation has (activityPick)
 */
export interface TargetPick {
    /** Whose token sides and ranges are from, and whose sheet is put aside */
    actorUuid?: string;
    /** How many may be picked (no `max`: any number) */
    min?: number;
    max?: number;
    /** The only tokens that may be picked, and those that may not (uuids) */
    include?: string[];
    exclude?: string[];
    /** Targeted to start with (uuids); none: the user's targets as they are */
    start?: string[];
    /** Each target's distance is shown from this token (a uuid) */
    from?: string;
    title?: string;
    /** What the pick is for (with an image), what to pick (in place of the count), and why a confirmation was asked for */
    about?: {
        text: string;
        img?: string;
    };
    hint?: string;
    reason?: string;
    /** What is picked, in the instructions ("creature", "enemy"); none: targets */
    targetType?: string;
    /** "Roll" on the button that confirms (a use's); else "Confirm" */
    rolls?: boolean;
    selectable?(token: Token.Implementation): boolean;
    /** The lines under a target (range, cover) */
    details?(target: Token.Implementation): string[] | Promise<string[]>;
}
/** A use's own confirmation: what its activity targets, how many, and each target's range, cover and flanking */
export declare function activityPick(activity: Activity, options?: TargetConfirmationOptions): TargetPick;
declare const TargetConfirmationDialog_base: import("fvtt-types/src/foundry/client/applications/api/handlebars-application.mjs").default.Mix<typeof ApplicationV2>;
export declare class TargetConfirmationDialog extends TargetConfirmationDialog_base {
    #private;
    callback: ((data: any) => {}) | undefined;
    pick: TargetPick;
    data: {
        targets: Token.Implementation[];
        options: any;
    };
    notAllowedTexture: PIXI.Texture | null;
    hookId: number | undefined;
    hoverHookId: number | undefined;
    moveHookId: number | undefined;
    /** `(pick, options)`; also as released: `(actor, activity, user, options)`, a use's own confirmation */
    constructor(pick: TargetPick | Actor.Implementation, second?: Activity | TargetConfirmationOptions, _user?: User.Implementation | null, third?: TargetConfirmationOptions);
    get title(): string;
    static get xPosition(): number;
    static get yPosition(): number;
    static PARTS: {
        main: {
            template: string;
            scrollable: string[];
        };
        footer: {
            template: string;
        };
    };
    static DEFAULT_OPTIONS: foundry.applications.api.ApplicationV2.DefaultOptions;
    validateAndUpdateTargets(): void;
    /** Remove a token's overlay sprite; the shared texture is kept. */
    removeNotAllowedOverlay(token: Token.Implementation | undefined): void;
    /** Clear all overlays on close, so the hovered token isn't left with an orphan. */
    removeAllNotAllowedOverlays(): void;
    hoverToken(token: Token.Implementation, hovered: boolean): void;
    isTargetSelectable(token: Token.Implementation): boolean;
    _prepareContext(options: ApplicationV2.RenderOptions): Promise<ApplicationV2.RenderContext & {
        blurb?: string;
        about?: TargetPick["about"];
        reason?: string;
        buttons?: {
            type?: string;
            icon?: string;
            label?: string;
            action?: string;
            default?: boolean;
            hidden?: boolean;
            disabled?: boolean;
        }[];
        targets: (Token.Implementation | {
            name: string;
            img: string;
            displayedDisposition?: string;
            details: string;
            hasDetails: boolean;
            uuid: string | null;
        })[];
    }>;
    _onRender(context: any, options: any): Promise<void>;
    /** Hooks are added once shown and removed on any close, so a dialog that never renders leaves none behind. */
    _onFirstRender(context: any, options: any): Promise<void>;
    _onClose(options: any): Promise<void>;
    close(options?: {}): Promise<void | this>;
    doCallback(value?: boolean): void;
}
export type TargetConfirmationOptions = Partial<ApplicationV2.Configuration> & {
    callback?: (value: unknown) => void;
    workflowOptions?: WorkflowOptions;
    title?: string;
    /** Why the confirmation was asked for, shown above the instructions (most confirmations have none) */
    targetConfirmationReason?: string;
    /** Targeted to start with (uuids): an area's creatures; none: the user's targets */
    startTargets?: string[];
    /** The only tokens that may be picked (uuids): an area's creatures, for one that chooses among them */
    onlyTargets?: string[];
};
export {};
