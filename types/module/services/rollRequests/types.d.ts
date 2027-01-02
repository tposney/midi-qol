export type RollMode = "normal" | "advantage" | "disadvantage";
/** Who should roll a target's request: its player, a GM, or no one (midi's automatic roll) */
export interface RollRoller {
    kind: "player" | "gm" | "auto";
    userId?: string;
}
export interface RollTarget {
    /** Stable within the request: the token's uuid (else the actor's) */
    id: string;
    tokenUuid?: string;
    actorUuid: string;
    roller: RollRoller;
    /** midi's advantage decision for this target, and its reasons */
    mode: RollMode;
    /** With a choice of several: midi's decision for each choice */
    modes?: Record<string, RollMode>;
    reasons?: string[];
    /** The adapter the settings name for this target (a registered adapter's id; none: the automatic roll) */
    adapter?: string;
    /** Per-target options; `midi`: what midi's own adapters need (their request builders), which others may ignore */
    options?: Record<string, unknown>;
}
export interface RollRequest {
    /** One request is one use */
    id: string;
    /** A registered roll kind: midi's save, check, skill, tool, deathSave, concentration, or a module's */
    kind: string;
    /** What may be rolled: abilities, skills or tools (a choice of several), or nothing for a kind with one roll */
    choices: {
        abilities?: string[];
        skills?: string[];
        tools?: string[];
    };
    dc?: number;
    /** The DC is shown to the roller */
    showDC: boolean;
    /** How the request and its rolls are seen: public, gm (whispered), blind, self */
    messageMode: "public" | "gm" | "blind" | "self";
    /** For deciding only; 0: none */
    timeoutMs: number;
    /** Shown to the roller and on cards */
    cause: {
        label: string;
        activityUuid?: string;
        effectUuid?: string;
        itemUuid?: string;
        workflowId?: string;
        requester?: string;
        /** A chat card already asking for the roll (dnd5e's concentration card): the chat card adapter waits on it */
        card?: string;
        /** Shared by a contest's two requests */
        contest?: string;
    };
    /**
     * `action`: the roller spends their action on it and may decline; nothing is rolled on a time-out (an over-time
     * action save). `contest`: one side of a contest (shown as a contest while it waits). `rule`: a rule's save or check
     * by another creature (Sanctuary's attacker). Only an adapter whose `supports.tags` has them is given these.
     */
    tags: {
        magic?: boolean;
        concentration?: boolean;
        friendly?: boolean;
        action?: boolean;
        contest?: boolean;
        rule?: boolean;
    };
    targets: RollTarget[];
}
/** An adapter's answer for a target */
export type AdapterAnswer = Roll[] | Roll | null;
/** What an adapter gives for each target it was sent: its answer, and a request card deleted once that answer is in */
export interface AdapterEntry {
    answer: Promise<AdapterAnswer> | null;
    requestCard?: Promise<ChatMessage | undefined>;
}
export interface RollResult {
    targetId: string;
    /** null: not rolled */
    roll: Roll | null;
    /** Every roll the answer had (a module may answer with several) */
    rolls: Roll[];
    total?: number;
    natural?: number;
    /** The ability, skill or tool rolled, when the roll says */
    choice?: string;
    /** midi's decision (saveOutcome) when the request has a DC */
    success?: boolean;
    how: "adapter" | "auto" | "fallback";
    /** The adapter that answered (none: the automatic roll) */
    adapter?: string;
}
/** What the request's caller gives the adapters for this use */
export interface RollRequestContext {
    /** Listen to a hook until every answer of the request is in (once per key) */
    listen<H extends Hooks.HookName>(hook: H, key: string, fn: Hooks.Function<H>): void;
    /** How the caller rolls a target with no prompt (the workflow's standard save roll); none: the kind's own roll */
    autoRoll?(target: RollTarget): Promise<AdapterAnswer>;
    /** The use's workflow, for midi's own adapters until their module code moves out of it (stage 2) */
    workflow?: unknown;
}
export interface AdapterSupport {
    /** The kinds it can roll; "any": every registered kind (it rolls through the kind's own roll) */
    kinds: string[] | "any";
    /** A choice of several abilities/skills/tools, or one only */
    choices: "one" | "many";
    tools: boolean;
    hiddenDC: boolean;
    /** The requests it takes beyond a use's: action saves, contests, rules' saves by another creature */
    tags?: ("action" | "contest" | "rule")[];
}
export interface RollAdapter {
    label?: string;
    supports: AdapterSupport;
    /** A module's claim on a target, whatever the settings say */
    claims?(request: RollRequest, target: RollTarget): boolean;
    /** Ask for its targets of the request at once: an entry per target, in the same order */
    send(request: RollRequest, targets: RollTarget[], context: RollRequestContext): AdapterEntry[];
    /** The request was settled without it (cancelled): close its dialogs and cards */
    cancel?(requestId: string): void;
    /** Whether a dnd5e roll config is one of its module's rolls: midi then keeps the advantage it carries */
    recognises?(rollConfig: object): boolean;
    /** Whether its module's rolls skip the roll dialog (the module's own setting); none: midi's fast-forward settings */
    fastForward?(): boolean;
}
