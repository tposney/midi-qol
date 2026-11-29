/** The highest levels first, as many as fit the total */
export declare function suggestSlots(spent: {
    level: number;
    spent: number;
}[], budget: number): Record<number, number>;
export declare function registerSlotActions(): void;
