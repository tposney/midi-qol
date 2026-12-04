export interface DieControl {
    key: string;
    label: string;
    group?: string;
    faces?: number;
    result?: number;
}
/**
 * The dice as checkboxes, `chosen` ticked; `max` is kept by wireDicePickers
 * @param dice the dice to offer, one checkbox each
 * @param options `max`: how many may be ticked (default 1); `chosen`: keys of the dice ticked at first
 */
export declare function diceControlHTML(dice: DieControl[], { max, chosen }?: {
    max?: number;
    chosen?: string[];
}): string;
/**
 * No more than a picker's max ticked: ticking one more unticks the earliest; `onChange` gets the ticked keys
 * @param root the element holding the pickers
 * @param onChange called on each change with the picker's ticked keys and the picker
 */
export declare function wireDicePickers(root: HTMLElement, onChange?: (keys: string[], picker: HTMLElement) => void): void;
export declare const pickedIn: (picker: HTMLElement) => string[];
