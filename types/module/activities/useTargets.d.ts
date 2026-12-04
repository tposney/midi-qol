import { MidiActivity } from "./midiActivity.js";
import { ActivityUseConfiguration, RollDialogConfig, RollMessageConfig } from "../../globals.js";
/**
 * Sets a use's targets on its workflow: those it was given, the player's (confirmed when target confirmation applies),
 * or the actor's token for a self-targeting activity, less any failing the activity's target condition. Returns false
 * without a workflow or when confirmation is cancelled.
 * @param activity the activity being used
 * @param config the use's configuration: its `workflow` and `midiOptions`
 * @param dialog dnd5e's dialog configuration (not read)
 * @param message dnd5e's message configuration (not read)
 */
export declare function setupTargets(activity: MidiActivity, config: ActivityUseConfiguration, dialog: RollDialogConfig, message: RollMessageConfig): Promise<boolean>;
export declare function confirmTargets(activity: MidiActivity): Promise<void>;
