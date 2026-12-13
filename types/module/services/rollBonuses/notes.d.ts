import { type BonusSession } from "./session.js";
import type { Workflow } from "../../Workflow.js";
import { type OfferedBonus } from "./service.js";
/**
 * Notes the bonuses a roll took on its section of the use card
 * @param card the use card (its uuid or message); none: nothing noted
 * @param anchor the roll's section (attack, damage, saves)
 * @param session the roll's bonus session, which keeps the lines already noted for it
 * @param key the roll's key within the use
 * @param bonuses the bonuses taken now
 * @param actor the roller
 * @param rollData the data the bonuses' formulas were filled from
 */
export declare function noteRollBonuses(card: string | ChatMessage.Implementation | undefined, anchor: string, session: BonusSession, key: string, bonuses: readonly OfferedBonus[], actor: Actor.Implementation, rollData: object): Promise<void>;
/**
 * Notes the bonuses taken before a use's attack or damage roll (parts of it) on the use card, with that roll's others
 * @param workflow the use
 * @param kind the roll
 * @param bonuses the bonuses the roll carries
 */
export declare function noteUseRollBonuses(workflow: Workflow, kind: "attack" | "damage", bonuses: readonly OfferedBonus[]): Promise<void>;
