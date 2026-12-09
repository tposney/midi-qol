/** The exploration row of the Actions tab (out of combat) */
export declare function explorationHtml(): string;
/** The turn area out of combat: light sources */
export declare function outOfCombatHtml(actor: Actor.Implementation): string;
export declare const outOfCombatActions: {
    exploreSkill: ({ actor }: {
        actor: Actor.Implementation;
    }, target: HTMLElement, event?: Event) => Promise<void>;
};
