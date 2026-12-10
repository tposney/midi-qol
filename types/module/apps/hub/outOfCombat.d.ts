/** The exploration row of the Actions tab (out of combat) */
export declare function explorationHtml(): string;
/** The turn area out of combat: the light sources on the creature (its effects that change its token's light), with
 * the time left */
export declare function lightsHtml(actor: Actor.Implementation): string;
/** An exploration action's skill button: the roll */
export declare const exploreSkill: ({ actor }: {
    actor: Actor.Implementation;
}, target: HTMLElement, event?: Event) => Promise<void>;
