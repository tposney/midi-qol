interface About {
    actorUuid: string;
    userId: string;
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
    /** The chat message the damage came from, if any */
    messageUuid?: string;
}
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
export declare const PLACES: readonly ["gm", "owner", "user", "all"];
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
/** Another client's fact (GMAction's socket) */
export declare function receiveWorldFact(id: string, payload: About): void;
export declare const DAMAGE_APPLIED_OPTION = "midiDamageApplied";
export declare function registerWorldFacts(): void;
export {};
