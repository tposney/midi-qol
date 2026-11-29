import type { Presenter } from "../module/services/presenters/service.js";
interface AnimationActivity {
    uuid: string;
    name?: string;
    type?: string;
    item?: AnimationItem;
    attack?: unknown;
    damage?: {
        parts?: unknown[];
    };
    target?: {
        template?: {
            type?: string;
        };
    };
}
interface AnimationItem {
    uuid: string;
    system?: {
        properties?: Set<string>;
    };
}
export interface AutoAnimationsPluginApi {
    services: {
        register(serviceId: "presenters", providerId: string, provider: Presenter, options?: {
            label?: string;
            priority?: number;
        }): unknown;
    };
    /** Whether a midi use of this activity (its uuid) is running on this client */
    inMidiUse(activityUuid: string): boolean;
}
/** The cue Automated Animations' own hooks would play this activity at (none: left to them) */
export declare function momentOf(activity: AnimationActivity): "attack" | "damage.rolled" | "use.start" | undefined;
export declare function registerAutoAnimationsPresenter(api: AutoAnimationsPluginApi): boolean;
export {};
