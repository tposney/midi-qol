/** Allowed and remaining for a speed, the movement spent and the dashes taken */
export declare function movementBudget(spent: number, speed: number, dashes: number): {
    allowed: number;
    remaining: number;
};
/**
 * The Dash and Disengage an activity takes: dnd5e's shared Dashing / Disengaged effects it applies (Monk's Focus,
 * Cunning Action), else by its identifier or name, or its item's when it is the item's only one
 */
export declare function actionKindsOf(activity: {
    name?: string | null;
    identifier?: string;
    item?: Item.Implementation;
    effects?: readonly {
        uuid?: string;
    }[];
} | undefined): ("dash" | "disengage")[];
