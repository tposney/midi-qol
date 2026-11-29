import { Activity } from "../../globals.js";
declare const ActivityChoiceDialog: any;
/** dnd5e's context for one choice; `uses` from dnd5e 6.1 */
type ActivityChoiceContext = {
    id: string;
    name: string;
    img: string;
    sort: number;
    uses?: {
        value: number;
        max: number;
    } | null;
    /** Used after its spell is cast (lib/afterCast); `running`: the spell is running */
    afterCast?: boolean;
    running?: boolean;
};
export declare class MidiActivityChoiceDialog extends ActivityChoiceDialog {
    _prepareActivityContext: (activity: Activity) => ActivityChoiceContext;
    element: HTMLElement;
    /** The item's usable activities after midi's filter and the `midi-qol.itemUseActivitySelect` prune hook, as dnd5e's
     *  choice contexts, sorted. The dialog and the item-use entry points both decide from this. */
    static getActivities(item: Item.Implementation): Promise<ActivityChoiceContext[]>;
    /** The activity to use: null when none survives (skip the item), the only one without a dialog unless
     *  chooseActivity, else the one picked (null if dismissed). */
    static create(item: Item.Implementation, { chooseActivity, ...options }?: {
        chooseActivity?: boolean;
    } & Record<string, unknown>): Promise<any>;
    get item(): any;
    _prepareContext(options: any): Promise<any>;
    /** After-cast activities: a divider before them, greyed while their spell isn't running (still usable) */
    _onRender(context: {
        activities?: ActivityChoiceContext[];
    }, options: object): Promise<void>;
}
export {};
