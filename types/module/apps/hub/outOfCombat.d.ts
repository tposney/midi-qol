/** The exploration row of the Actions tab (out of combat) */
export declare function explorationHtml(): string;
/**
 * A skill button's hover: the check's total, what makes it up (the ability, proficiency, each bonus with where it comes
 * from) and its advantage or disadvantage with their sources, as the roll would get them now
 */
export declare function skillTooltip(actor: Actor.Implementation, skill: string): Promise<string>;
/** The turn area out of combat: the light sources on the creature (its effects that change its token's light), with
 * the time left */
export declare function lightsHtml(actor: Actor.Implementation): string;
/** An exploration action's skill button: the roll */
export declare const exploreSkill: ({ actor }: {
    actor: Actor.Implementation;
}, target: HTMLElement, event?: Event) => Promise<void>;
