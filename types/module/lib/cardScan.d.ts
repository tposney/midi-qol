export interface CardReader {
    /** A message to take in: one of the latest at ready, or one created since */
    add(message: ChatMessage.Implementation): void;
    /** A message changed; none: taken in again */
    update?(message: ChatMessage.Implementation, changed: object): void;
    remove(message: ChatMessage.Implementation): void;
}
/**
 * An index of cards kept from the one read of the chat log and the messages after it
 * @param id the reader's id (registering it again replaces it)
 * @param reader what it does with each message
 */
export declare function registerCardReader(id: string, reader: CardReader): void;
export declare function setupCardScan(): void;
