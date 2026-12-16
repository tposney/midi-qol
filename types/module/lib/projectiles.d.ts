import type { Activity } from "../../globals.js";
import { Workflow } from "../Workflow.js";
/**
 * Whether a use is an ordinary projectile (Wind Wall): a weapon attack with an Ammunition weapon (ranged), or with a Thrown
 * one that isn't natural, improvised or siege, thrown (its use's attack mode) or ranged. `flags.midi-qol.projectile`
 * (true or false) on the item decides instead.
 */
export declare function isProjectileUse(activity: Activity | undefined | null, workflow?: Workflow): boolean;
