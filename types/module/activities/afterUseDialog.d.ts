import type { ActivityUseConfiguration } from "../../globals.js";
export declare function installAfterUseDialog(): void;
/** dnd5e.preActivityConsumption: a use the checks after the dialog refused stops here, before any cost */
export declare function stoppedAfterDialog(usageConfig: ActivityUseConfiguration): boolean;
