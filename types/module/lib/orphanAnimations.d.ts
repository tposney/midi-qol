interface EffectData {
    origin?: string;
    persist?: boolean;
    moduleName?: string;
    sceneId?: string;
}
export interface CanvasEffectLike {
    data?: EffectData;
}
export declare function registerOrphanAnimations(): void;
export {};
