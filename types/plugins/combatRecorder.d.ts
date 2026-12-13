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
export declare function registerCombatRecorder(api: RecorderApi): void;
