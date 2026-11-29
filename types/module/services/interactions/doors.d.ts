import { type LockData } from "./locks.js";
export declare const DOOR_LOCK = "midi-qol.door";
export declare function doorData(wall: WallDocument.Implementation): LockData;
export declare function registerDoorInteractions(): void;
