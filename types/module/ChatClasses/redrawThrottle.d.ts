/** A card's held redraw made now (nothing until the throttle is installed) */
export declare let redrawNow: (id: string) => void;
/**
 * midi's chat log, a subclass of the configured one (dnd5e's), installed at setup before core builds the UI (popouts
 * are built from the log's own class): usage cards' redraws throttled, and no popup for a message hidden in the log.
 * Notifications render with canClose, which dnd5e treats as a popout and so doesn't hide a message a card summarises:
 * a message hidden in the log (a save or check on its card, a card note, a note's checks) would pop up on its own.
 */
export declare function installMidiChatLog(isCard: (message: ChatMessage.Implementation) => boolean): void;
