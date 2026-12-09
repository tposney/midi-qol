type Light = "bright" | "dim" | "dark";
/** The light at `point`: the scene's global light, else the brightest light source that reaches it; inside darkness: dark */
export declare function lightAt(point: {
    x: number;
    y: number;
}): Light;
/** The Around me tab's body */
export declare function aroundMeHtml(token: TokenDocument.Implementation | undefined, actor: Actor.Implementation): Promise<string>;
export {};
