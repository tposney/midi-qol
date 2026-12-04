import { validTargets } from "./targetHighlight.js";
import { registerHubSection } from "./sections.js";
export declare const HUB_ID = "midi-qol.hub";
/** The hub runs for this user (chosen as their combat HUD and shown) */
export declare const hubRunning: () => boolean;
export declare function setupHub(): void;
/** midi's hub, the HUD a creature's turn is run from: its sections, showing it for a token, whether it runs, docked or popped out */
export declare const hubApi: {
    sections: {
        register: typeof registerHubSection;
        list: () => string[];
    };
    show: (token?: TokenDocument.Implementation) => Promise<void>;
    running: () => boolean;
    switchMode: () => Promise<void>;
    /** The tokens an activity could be used on from a token (in range, of the kind it affects, seen): what the hub rings */
    validTargets: typeof validTargets;
};
