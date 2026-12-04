import { TURN_EVENTS, type HandlerOptions, type EventHandler, type TurnEventName } from "./turnEventsCore.js";
export type { TurnEventName };
export { TURN_EVENTS };
export interface TurnEvent {
    eventId: TurnEventName;
    combat: Combat.Implementation;
    /** The combatant whose turn it is (turn events), or who joined or left (enter, exit) */
    combatant?: Combatant.Implementation;
    token?: TokenDocument.Implementation | null;
    actor?: Actor.Implementation | null;
    round: number;
    turn: number | null;
    /** Core passed over it on the way to the turn the combat moved to */
    skipped: boolean;
    /** The combat's state before the change */
    previous?: {
        round: number | null;
        turn: number | null;
        combatantId: string | null;
    };
}
export declare function setupTurnEvents(): void;
/**
 * MidiQOL.turnEvents: add (or replace, by id) a handler for a event; returns the function that removes it
 * @param eventId the turn event's name (one of TURN_EVENTS); an unknown one is warned about
 * @param id the handler's id, unique per event
 * @param handler called with the event: its combat, combatant, token, actor, round and turn
 * @param options `priority`: its place in the order handlers run; `detached`: started, not waited for; `uncapped`: waited for however long it takes
 */
export declare function onTurnEvent(eventId: TurnEventName, id: string, handler: EventHandler<TurnEvent>, options?: HandlerOptions): () => void;
/** Handlers for combat turn and round events (turn start and end, round start and end, combat start and end, rewind), raised once on core's active GM. */
export declare const turnEventsApi: {
    events: readonly ["enterCombat", "combatStart", "roundStart", "turnStart", "turnEnd", "roundEnd", "rewind", "exitCombat", "combatEnd"];
    on: typeof onTurnEvent;
    off: (eventId: TurnEventName, id: string) => boolean;
    handlers: (eventId: TurnEventName) => string[];
};
