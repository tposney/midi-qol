import { toMessageMode } from "../../module/utils.js";
import { ruleValue } from "../registry.js";

/** How the defence roll is shown (a message mode; "self" unless set) */
export const defenceMessageMode = () => toMessageMode((ruleValue("activeDefenceShow") as string) || "self");
