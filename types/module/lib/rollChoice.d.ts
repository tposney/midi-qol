/**
 * The choice with a higher bonus than the one rolled, and why it wasn't taken ("disadvantage": it has; "advantage":
 * the rolled one has), for the roll's flavour. Nothing when the highest bonus was rolled.
 */
export declare function passedOverChoice(rollChoices: {
    value: string;
    label: string;
    modifier: string;
}[], advantageMap: Record<string, {
    hasAdvantage: boolean;
    hasDisadvantage: boolean;
}> | undefined, chosenId: string | undefined): {
    label: string;
    modifier: string;
    reason: "advantage" | "disadvantage";
} | undefined;
