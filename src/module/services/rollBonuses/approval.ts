import { responsibleUser } from "../../lib/responsible.js";
import type { BonusCandidate, BonusContext } from "./service.js";
import { answerForm, askOwner, yesNo } from "../../lib/askOwner.js";
import { configSettings } from "../../settings.js";

/*
 * Approval of a bonus that belongs to someone else (another player's inspiration, an ally's feature). A candidate
 * brings its own `approve` (CAT's request), or names an `approver` actor whose player is asked (askOwner)
 * (deadline: the reaction timeout; the GM can answer for them from the player list). No player online for that actor,
 * or the roller owning it, approves at once; a time-out, a disconnect or an error declines.
 */

/** Kept for other modules that ask it directly; midi asks through askOwner */
export const BONUS_APPROVAL_QUERY = "midi-qol.bonusApproval";
const APPROVAL_TIMEOUT_MS = 30_000;

type ApprovalData = { label: string, actorName: string, requester: string };

const approvalText = (data: ApprovalData) => game.i18n?.format("midi-qol.BonusApproval.Content", { requester: data.requester, label: data.label, actor: data.actorName }) ?? data.label;
const approvalForm = (data: ApprovalData) => {
  const esc = foundry.utils.escapeHTML;
  return { title: game.i18n?.localize("midi-qol.BonusApproval.Title") ?? "Bonus", buttons: yesNo(),
    content: `<p>${game.i18n?.format("midi-qol.BonusApproval.Content", { requester: esc(data.requester), label: esc(data.label), actor: esc(data.actorName) })}</p>` };
};

/** The query a player answers: may this bonus of theirs be used? */
export function registerBonusApprovalQuery() {
  CONFIG.queries[BONUS_APPROVAL_QUERY] = async (data: ApprovalData) => (await answerForm(approvalForm(data))) === "yes";
}

/** Whether a chosen bonus may be applied. */
export async function approveBonus(bonus: BonusCandidate, ctx: BonusContext): Promise<boolean> {
  try {
    if (bonus.approve) return !!(await bonus.approve(ctx));
    if (!bonus.approver) return true;
    const actor = fromUuidSync(bonus.approver);
    if (!(actor instanceof Actor)) return false;
    // The approver's player (lib/responsible.ts); with none connected nobody is asked
    const owner = responsibleUser(actor as Actor.Implementation);
    if (!owner || owner.isGM || owner.isSelf) return true;
    const data: ApprovalData = { label: bonus.label, actorName: actor.name ?? "", requester: game.user?.name ?? "" };
    const answer = await askOwner<string>(actor as Actor.Implementation, { ...approvalForm(data), user: owner as User.Implementation, kind: "approval",
      inline: { hint: approvalText(data), choices: [{ value: "yes", label: game.i18n?.localize("Yes") ?? "Yes" }, { value: "no", label: game.i18n?.localize("No") ?? "No" }] },
      timeoutMs: ((configSettings.reactionTimeout ?? 0) * 1000) || APPROVAL_TIMEOUT_MS,
      fallback: () => "no",
      gmChoices: { approve: () => "yes", decline: () => "no" } });
    return answer === "yes";
  } catch {
    return false;
  }
}
