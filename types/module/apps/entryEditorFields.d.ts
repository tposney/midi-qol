/** Of a card's fields, the ones a chip edits (its data-field): what its in-place editor shows */
export declare function chipFields(fields: Record<string, unknown>, field: string): Record<string, unknown>;
/** The chip of an activity's card that shows a stored field (an overlay's change is marked on it) */
export declare function chipField(path: string): string | undefined;
/** The card field a built-in part edits (its chip's data-field) */
export declare function cardFieldName(part: string): string;
