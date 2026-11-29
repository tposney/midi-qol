/** Allowed and remaining for a speed, the movement spent and the dashes taken */
export declare function movementBudget(spent: number, speed: number, dashes: number): {
    allowed: number;
    remaining: number;
};
/** An activity that is a Dash or a Disengage: by its identifier or name, or its item's when it is the item's only one */
export declare function actionKindOf(activity: {
    name?: string | null;
    identifier?: string;
    item?: Item.Implementation;
} | undefined): "dash" | "disengage" | undefined;
