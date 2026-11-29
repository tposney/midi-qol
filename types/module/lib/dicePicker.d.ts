export interface DieControl {
    key: string;
    label: string;
    group?: string;
    faces?: number;
    result?: number;
}
/** The dice as checkboxes, `chosen` ticked; `max` is kept by wireDicePickers */
export declare function diceControlHTML(dice: DieControl[], { max, chosen }?: {
    max?: number;
    chosen?: string[];
}): string;
/** No more than a picker's max ticked: ticking one more unticks the earliest; `onChange` gets the ticked keys */
export declare function wireDicePickers(root: HTMLElement, onChange?: (keys: string[], picker: HTMLElement) => void): void;
export declare const pickedIn: (picker: HTMLElement) => string[];
