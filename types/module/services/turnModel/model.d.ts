import { type OpenAttack } from "../economy/openAttacks.js";
import { type TokenRef } from "../../lib/tokenResolver.js";
import { type AttackGrant, type UseCost } from "../economy/cost.js";
import { type UseIssue } from "../economy/issues.js";
import { type BudgetKindId } from "../economy/ledger.js";
import { type MovementState } from "../economy/movement.js";
import { type GenericActionOffer } from "../genericActions/registry.js";
import { type MultiattackState } from "../multiattack/service.js";
import { type ChecklistItem } from "../../lib/checklist.js";
export interface WindowState {
    used: number;
    max: number;
    exhausted: boolean;
    tracked: boolean;
    label: string;
    img?: string;
    core: boolean;
}
export interface ActivityCell {
    uuid: string;
    /** Allowed next by the creature's open Multiattack */
    multiattack?: boolean;
    /** What pays for it without another action: an open attack's source (openAttacks) */
    openAttack?: OpenAttack["source"];
    itemUuid: string;
    itemName: string;
    name: string;
    img: string;
    /** dnd5e's activation type (action, bonus, reaction, minute...) */
    activation: string;
    type: string;
    cost: UseCost;
    issues: UseIssue[];
    /** No issue that stops it (a "show" issue only marks it) */
    usable: boolean;
    /** The first issue's label, for a greyed cell's tooltip */
    reason?: string;
    uses?: {
        value: number;
        max: number;
    };
    spellLevel?: number;
    slotsLeft?: number;
    concentration?: boolean;
    ritual?: boolean;
    /** Used after its spell is cast (inferred: lib/afterCast); `running`: that spell is running */
    afterCast?: boolean;
    running?: boolean;
    /** A spell its caster hasn't prepared */
    unprepared?: boolean;
    /** Not in midi's chooser list for its item (left out by midi's filter or a module's prune: CAT's hidden activities) */
    hidden?: boolean;
}
export interface TurnModel {
    actorUuid: string;
    tokenUuid?: string;
    inCombat: boolean;
    isTurn: boolean;
    economy: {
        windows: Record<BudgetKindId, WindowState>;
        /** Attacks left of the Attack action (Extra Attack) */
        attacksLeft: number;
        /** The weapon attacks made this turn, whatever paid for them */
        attacksMade: number;
        granted: AttackGrant[];
        /** Every attack open this turn without another action: a Multiattack's, granted ones, the Attack action's */
        openAttacks: OpenAttack[];
        objectInteraction: {
            tracked: boolean;
            used: boolean;
        };
        movement?: MovementState;
        /** The creature's Multiattack opened this turn: attacks left (null: unbounded), uses made, the activities allowed next and used */
        multiattack?: MultiattackState;
        /** dnd5e's legendary action uses, for a creature that has them */
        legendary?: {
            max: number;
            value: number;
        };
    };
    activities: ActivityCell[];
    genericActions: {
        self: GenericActionOffer[];
        target: GenericActionOffer[];
        targetUuid?: string;
    };
    /** Requests waiting on this creature (saves, reactions, offers) */
    pending: number;
    /** The turn checklist: `start` items (now), `end` items (before ending) */
    checklist: ChecklistItem[];
    computedAt: number;
}
/**
 * The turn model for a creature, built now
 * @param ref the creature: its actor, its token or a uuid
 */
export declare function buildTurnModel(ref: TokenRef): Promise<TurnModel | undefined>;
/**
 * The creature's turn model: the cached one, else built
 * @param ref the creature: its actor, its token or a uuid
 */
export declare function getTurnModel(ref: TokenRef): Promise<TurnModel | undefined>;
/**
 * The last model built for the creature, without building one (it may be stale: listen to turnModelChanged)
 * @param ref the creature: its actor, its token or a uuid
 */
export declare function peekTurnModel(ref: TokenRef): TurnModel | undefined;
export declare function setupTurnModel(): void;
/** A creature's turn model, what a HUD shows for it (what it can do and what that costs): cached, built when needed, or built now. */
export declare const turnModelApi: {
    get: typeof getTurnModel;
    peek: typeof peekTurnModel;
    build: typeof buildTurnModel;
};
