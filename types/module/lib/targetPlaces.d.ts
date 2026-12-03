import { type TargetUse } from "../steps/usePoints.js";
interface TargetRequest {
    point: string;
    pass: string;
    targetUuid: string;
    use: TargetUse;
    data: Record<string, unknown>;
}
/** On the target's client: another client's point (GMAction's socket) */
export declare function receiveTargetPoint(request: TargetRequest): Promise<{
    cancelled: boolean;
}>;
export declare function registerTargetPlaces(): void;
/** By user: the target points their client has said it answers as an owner (MidiQOL.interception.ownerHandlers) */
export declare function announcedTargetHandlers(): Record<string, string[]>;
export {};
