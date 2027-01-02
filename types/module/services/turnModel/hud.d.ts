export type HudRole = "combat" | "party" | "turnOrder";
export declare const HUD_ROLES: readonly HudRole[];
export interface HudProvider {
    /** The role it fills (default: combat) */
    role?: HudRole;
    label: string;
    /** Show the HUD (for this token, the combat role's: a TokenDocument, or none) */
    show(token: TokenDocument.Implementation | undefined): void | Promise<void>;
    hide?(): void | Promise<void>;
    /** False when it can't be used now (its module is off) */
    available?(): boolean;
    /** Its settings, drawn in midi's Turn HUD window; providers of one module share one object (shown once) */
    settings?: HudSettings;
    /** A HUD with its own settings window: a button for it in midi's window */
    openSettings?(): void;
    /** Credit shown in midi's window (HTML), e.g. the work it is built from */
    credit?: string;
    /** It shows the turn itself (what is left to do): midi's turn checklist isn't shown with it */
    showsTurn?: boolean;
}
/** A HUD's settings, by tab: registered settings ("namespace.key"; world ones shown only to the GM) and tool buttons. A
 * tab with roles is shown only while one of them has this module's HUD */
export interface HudSettings {
    tabs: {
        id: string;
        label: string;
        icon?: string;
        keys: string[];
        tools?: HudTool[];
        roles?: HudRole[];
    }[];
}
export interface HudTool {
    label: string;
    hint?: string;
    icon?: string;
    button?: string;
    open(): void;
    gmOnly?: boolean;
}
/** The choices' own values: the table's default (a player's), Foundry's hotbar (combat), none */
export declare const DEFAULT_HUD = "default";
export declare const FOUNDRY_HUD = "foundry";
export declare const NO_HUD = "none";
/** The roles a player chooses for themselves (the others are the table's only) */
export declare const PLAYER_ROLES: readonly HudRole[];
/** The player's choice per role (a user setting each), and the table's per role (midi's config) */
export declare const PLAYER_SETTING = "turnHud";
export declare const PLAYER_SETTINGS: Partial<Record<HudRole, string>>;
export declare const ROLE_DEFAULT_KEY: Record<HudRole, "hudDefaultCombat" | "hudDefaultParty" | "hudDefaultTurnOrder">;
/** A role's choices: none (or Foundry's hotbar for combat), the registered HUDs; `withDefault`: a player's, "Table default" first */
export declare function hudChoices(role: HudRole, { withDefault }?: {
    withDefault?: boolean;
}): Record<string, string>;
/** The HUD chosen for a role shows the turn itself (the turn checklist isn't shown with it): only a registered one can */
export declare function hudShowsTurn(role?: HudRole, userId?: string): boolean;
export declare function registerHud(id: string, provider: HudProvider): () => void;
/** A registered HUD's provider */
export declare function hudProvider(id: string): HudProvider | undefined;
/** The HUDs registered (all roles, or one) */
export declare function listHuds(role?: HudRole): {
    id: string;
    label: string;
    role: HudRole;
    available: boolean;
}[];
/** The table's choice for a role (midi's config) */
export declare function tableChoice(role: HudRole): string;
/** The player's own setting for a role: a HUD's id, foundry, none, or default (the table's); the table's roles: default */
export declare function playerChoice(role?: HudRole, userId?: string): string;
/** The choice in effect for a role: the player's, else the table's */
export declare function hudChoice(role?: HudRole, userId?: string): string;
/** Sets the player's choice (combat, turn order), or the table's (party: the GM only) */
export declare function setHudChoice(id: string, role?: HudRole, userId?: string): Promise<undefined>;
/** Sets the table's choice for a role (the GM; midi's config) */
export declare function setTableChoice(id: string, role: HudRole): Promise<void>;
/** The next combat HUD (the keybinding): hotbar, each available HUD, none, then round again */
export declare function cycleHud(): Promise<void>;
/** The HUD in use for a role: the choice, when registered for that role and available */
export declare function activeHud(role?: HudRole): {
    id: string;
    provider: HudProvider;
} | undefined;
/** The token the HUD shows: the user's controlled token (the last controlled, with several); none controlled, none */
export declare function hudToken(): TokenDocument.Implementation | undefined;
/** The player's combat and turn order HUDs (init): a user setting each, "default" follows the table's */
export declare function registerHudSetting(): void;
export declare function setupHuds(): void;
/** A choice or the registry changed: HUDs not in use hidden, those in use shown, the hotbar shown or hidden */
export declare function hudChanged(): Promise<void>;
/** The HUD registry by role (combat, party, turn order): register a HUD, and read or set the table's and each player's choice. */
export declare const hudApi: {
    register: typeof registerHud;
    list: typeof listHuds;
    active: typeof activeHud;
    choice: typeof hudChoice;
    playerChoice: typeof playerChoice;
    tableChoice: typeof tableChoice;
    choose: typeof setHudChoice;
    chooseForTable: typeof setTableChoice;
    cycle: typeof cycleHud;
    token: typeof hudToken;
    refresh: typeof hudChanged;
    roles: typeof HUD_ROLES;
    /**
     * The switcher menu at an element (a HUD's own switcher button); set by apps/TurnHudConfig.ts
     * @param anchor the element the menu opens above; a second call closes an open menu
     */
    switcher: (anchor: HTMLElement, role?: HudRole) => void;
    /** midi's Turn HUD window; set by apps/TurnHudConfig.ts */
    openSettings: () => void;
};
