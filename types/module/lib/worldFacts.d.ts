import { type UseInPlainTerms } from "./useCause.js";
import { Workflow } from "../Workflow.js";
export interface About extends Links {
    actorUuid: string;
    userId: string;
}
/** What a fact comes from: see Links above */
export interface Links {
    messageUuid?: string;
    workflowId?: string;
}
export interface HpChanged extends About {
    hp: {
        before: number;
        after: number;
        max: number;
    };
    temp: {
        before: number;
        after: number;
    };
    /** Hit points and temporary hit points together: negative lost, positive gained */
    delta: number;
    /** Through applyDamage: a creature.damaged, creature.healed or creature.tempHealed with the amounts follows */
    applied: boolean;
}
export interface DamageApplied extends About {
    /** As calculated for the creature, before its hit points clamp it (damage at 0 hit points counts) */
    amount: number;
    /** By damage or healing type; empty when hit points were set directly */
    types: Record<string, number>;
    /** Hit points set directly (a sheet, a macro's update, a rest), not applied as damage or healing */
    direct?: boolean;
    /** Its `damaged` rules are raised elsewhere (the request that applied it), or not at all (a damage card's undo) */
    rulesRaised?: boolean;
}
/** The activity uuid is the item's own activity; the one the use ran with is in its workflow (Links) */
export interface AttackRolled extends About {
    itemUuid?: string;
    activityUuid?: string;
    total: number;
}
export interface ActivityUsed extends About {
    itemUuid: string;
    activityUuid: string;
    activityType: string;
}
export interface SpellCast extends ActivityUsed {
    level: number;
}
export interface UseFact extends About, UseInPlainTerms {
    actorUuid: string;
    /** Token uuids */
    targets: string[];
    hitTargets: string[];
    failedSaves: string[];
}
export type UseCompleted = UseFact;
export interface UseEnded extends UseFact {
    aborted: boolean;
}
export interface UseAttackRolled extends UseFact {
    attack: {
        total: number;
        critical: boolean;
        fumble: boolean;
    };
}
export interface UseDamageRolled extends UseFact {
    damage: {
        total: number;
    };
}
export interface ConcentrationChanged extends About {
    effectUuid: string;
    /** What is concentrated on: the effect's origin (an activity or an item) */
    originUuid?: string;
}
export interface ConcentrationRolled extends About {
    dc: number;
    total: number;
    success: boolean;
}
export interface DeathSaveRolled extends About {
    total: number;
    success: boolean;
    critical: boolean;
    fumble: boolean;
    /** As they stand after this save (a save that ends them leaves 0) */
    successes: number;
    failures: number;
    /** What the save decided, if anything: three failures, three successes, or a natural 20 */
    outcome?: "death" | "stable" | "revive";
}
export interface Rested extends About {
    /** dnd5e's rest type: short, long (or a custom type's id) */
    rest: string;
    /** A long rest that began a new day */
    newDay: boolean;
}
export interface ItemChanged extends About {
    itemUuid: string;
}
export interface Summoned extends About {
    itemUuid?: string;
    activityUuid?: string; /** The summoned creatures' token uuids */
    tokens: string[];
}
/** Whether a handler placed there runs on this client for the payload */
declare function here(place: string, payload: Readonly<About>): boolean;
export declare const PLACES: readonly ["gm", "owner", "user", "all"];
/** midi's placement for a fact a module declares (`here: MidiQOL.facts.placedOn`): its payload names `actorUuid` and `userId` */
export declare const placedOn: typeof here;
export declare const hpChanged: {
    raise(payload: HpChanged): void;
    readonly heard: boolean;
};
export declare const damaged: {
    raise(payload: DamageApplied): void;
    readonly heard: boolean;
};
export declare const healed: {
    raise(payload: DamageApplied): void;
    readonly heard: boolean;
};
export declare const tempHealed: {
    raise(payload: DamageApplied): void;
    readonly heard: boolean;
};
export declare const attackRolled: {
    raise(payload: AttackRolled): void;
    readonly heard: boolean;
};
export declare const activityUsed: {
    raise(payload: ActivityUsed): void;
    readonly heard: boolean;
};
export declare const spellCast: {
    raise(payload: SpellCast): void;
    readonly heard: boolean;
};
export declare const useAttackRolled: {
    raise(payload: UseAttackRolled): void;
    readonly heard: boolean;
};
export declare const useDamageRolled: {
    raise(payload: UseDamageRolled): void;
    readonly heard: boolean;
};
export declare const useCompleted: {
    raise(payload: UseFact): void;
    readonly heard: boolean;
};
export declare const useEnded: {
    raise(payload: UseEnded): void;
    readonly heard: boolean;
};
export declare const concentrationStarted: {
    raise(payload: ConcentrationChanged): void;
    readonly heard: boolean;
};
export declare const concentrationEnded: {
    raise(payload: ConcentrationChanged): void;
    readonly heard: boolean;
};
export declare const concentrationRolled: {
    raise(payload: ConcentrationRolled): void;
    readonly heard: boolean;
};
export declare const rested: {
    raise(payload: Rested): void;
    readonly heard: boolean;
};
export declare const itemEquipped: {
    raise(payload: ItemChanged): void;
    readonly heard: boolean;
};
export declare const itemUnequipped: {
    raise(payload: ItemChanged): void;
    readonly heard: boolean;
};
export declare const itemAttuned: {
    raise(payload: ItemChanged): void;
    readonly heard: boolean;
};
export declare const itemUnattuned: {
    raise(payload: ItemChanged): void;
    readonly heard: boolean;
};
export declare const summoned: {
    raise(payload: Summoned): void;
    readonly heard: boolean;
};
export declare const deathSaveRolled: {
    raise(payload: DeathSaveRolled): void;
    readonly heard: boolean;
};
declare const relayed: {
    "use.ended": {
        raise(payload: UseEnded): void;
        readonly heard: boolean;
    };
    "use.attackRolled": {
        raise(payload: UseAttackRolled): void;
        readonly heard: boolean;
    };
    "use.damageRolled": {
        raise(payload: UseDamageRolled): void;
        readonly heard: boolean;
    };
    "use.completed": {
        raise(payload: UseFact): void;
        readonly heard: boolean;
    };
    "concentration.rolled": {
        raise(payload: ConcentrationRolled): void;
        readonly heard: boolean;
    };
    "deathSave.rolled": {
        raise(payload: DeathSaveRolled): void;
        readonly heard: boolean;
    };
    "creature.rested": {
        raise(payload: Rested): void;
        readonly heard: boolean;
    };
    "creature.summoned": {
        raise(payload: Summoned): void;
        readonly heard: boolean;
    };
    "creature.damaged": {
        raise(payload: DamageApplied): void;
        readonly heard: boolean;
    };
    "creature.healed": {
        raise(payload: DamageApplied): void;
        readonly heard: boolean;
    };
    "creature.tempHealed": {
        raise(payload: DamageApplied): void;
        readonly heard: boolean;
    };
    "attack.rolled": {
        raise(payload: AttackRolled): void;
        readonly heard: boolean;
    };
    "activity.used": {
        raise(payload: ActivityUsed): void;
        readonly heard: boolean;
    };
    "spell.cast": {
        raise(payload: SpellCast): void;
        readonly heard: boolean;
    };
};
type Relayed = keyof typeof relayed;
interface CarriedFact {
    id: Relayed;
    payload: About;
    token?: string;
}
export declare const DAMAGE_APPLIED_OPTION = "midiDamageApplied";
/**
 * The application's damage facts, put on its actor update's options (midi's stamp of every application,
 * dnd5e.preApplyDamage): the update every client receives carries them
 * @param actor the actor damaged
 * @param amount dnd5e's amount
 * @param options dnd5e's applyDamage options (the facts are kept on them for the application's end)
 * @returns the value for the update's carried facts, if any is worth sending
 */
export declare function damageFactsForUpdate(actor: Actor.Implementation, amount: number, options: object): CarriedFact[] | undefined;
/** A use's attack rolled, its damage rolled, the use finished, or the use over: raised by the step, after the hook of the same place */
export declare function raiseUseFact(id: "use.attackRolled" | "use.damageRolled" | "use.completed" | "use.ended", workflow: Workflow): void;
export declare function registerWorldFacts(): void;
export {};
