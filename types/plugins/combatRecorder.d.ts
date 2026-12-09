import type { CombatRecordProvider } from "../module/services/combatRecord/service.js";
export interface RecorderApi {
    services: {
        register(serviceId: string, providerId: string, provider: CombatRecordProvider, options?: {
            label?: string;
            priority?: number;
        }): unknown;
    };
    reveals(query: {
        subject: string;
        user?: User.Implementation | null;
        target?: Actor.Implementation;
    }): boolean;
    tokenFor(ref: Actor.Implementation | TokenDocument.Implementation | null | undefined): TokenDocument.Implementation | undefined;
}
/**
 * What an attack's total tells of AC: a hit, at most the total; a miss, more than it. One that contradicts the range
 * means the AC changed (a spell, an effect): the range starts again from it.
 */
export declare function narrowAC(range: {
    atLeast?: number;
    atMost?: number;
}, hit: boolean, total: number): void;
export declare function registerCombatRecorder(api: RecorderApi): void;
