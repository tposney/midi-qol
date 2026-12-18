/**
 * An Enforce setting (actions, bonus actions, reactions) for an actor: off, show (the status icon), warn (asked when
 * spent again) or enforce (refused when spent again). character / refuseCharacter only for characters; all /
 * refuseAll for every actor.
 * @param setting the setting's value: none, displayOnly, character, all, refuseCharacter, refuseAll
 * @param actor the creature it is about
 */
export declare function enforceLevel(setting: string | undefined, actor: {
    type: string;
}): "off" | "show" | "warn" | "enforce";
