import type { V14RegionDocument } from "../../../globals.js";
/** The regions an item placed on a scene (dnd5e's flags.dnd5e.item), not attached to a token */
export declare function itemAreas(item: Item.Implementation, scene: Scene.Implementation | null | undefined): V14RegionDocument[];
export declare function registerAreaMoveActions(): void;
