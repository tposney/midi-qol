import { evalCondition, speakerFor } from "../../utils.js";
import { registerAction, type ActionResult, type ActionRun } from "./engine.js";
import { actorsFor } from "./useEvents.js";

/*
 * `{ type: "tell", text?, value?, page?, to? }`: a chat message to the GMs and the owners of `to`'s creatures (default the
 * rule's creature; on an object, the creature using it); `to: "gm"` only the GMs, `to: "all"` everyone. `value` is an
 * expression over the rule's condition data (the condition editor's), put where `text` says `{{value}}`, else after the
 * text; any other `{{ expression }}` in `text` is evaluated in place. A list gives one item per line, and a line break
 * in the text or a value starts a new line; the rest is shown as written. `page`: a journal page (uuid) shown after
 * the text. An object's rule speaks as the object. Nothing is sent when there is nothing to say.
 *   { on: "use.end", do: [{ type: "tell", text: "You sense: ", value: "nearby({ within: 30, wallsBlock: true }).length" }] }
 */

const EXPRESSION = /\{\{([\s\S]+?)\}\}/g;
const escape = (text: string) => foundry.utils.escapeHTML(text);

const shown = (value: unknown) => escape(Array.isArray(value) ? value.join("\n") : String(value ?? ""));

async function whisperText(text: string, value: string | undefined, conditionData: Record<string, unknown>): Promise<string> {
  const valueText = value?.trim() ? shown(await evalCondition(value, conditionData, { errorReturn: "", async: true })) : undefined;
  let out = "";
  let last = 0;
  let placed = false;
  for (const match of text.matchAll(EXPRESSION)) {
    out += escape(text.slice(last, match.index));
    const expression = match[1].trim();
    if (expression === "value") {
      out += valueText ?? "";
      placed = true;
    } else out += shown(await evalCondition(expression, conditionData, { errorReturn: "", async: true }));
    last = (match.index ?? 0) + match[0].length;
  }
  out += escape(text.slice(last));
  return (placed || valueText === undefined ? out : out + valueText).trim().replace(/\n/g, "<br>");
}

async function tellAction(run: ActionRun): Promise<ActionResult> {
  const { action, found, context } = run;
  const value = typeof action.value === "string" ? action.value : undefined;
  const text = typeof action.text === "string" || value ? await whisperText(typeof action.text === "string" ? action.text : "", value, run.conditionData) : "";
  const page = typeof action.page === "string" && action.page ? fromUuidSync(action.page, { strict: false }) as { name?: string, text?: { content?: string } } | null : null;
  const shownPage = page ? await foundry.applications.ux.TextEditor.implementation.enrichHTML(`<h3>${escape(page.name ?? "")}</h3>${page.text?.content ?? ""}`, { secrets: false }) : "";
  if (!text && !shownPage) return { success: false };
  const everyone = action.to === "all";
  const actors = everyone || action.to === "gm" ? [] : actorsFor(action.to, run, "self");
  const whisper = game.users?.filter(user => user.isGM || actors.some(actor => actor.testUserPermission(user, "OWNER"))).map(user => user.id!) ?? [];
  const label = typeof action.label === "string" ? action.label : typeof found.entry.label === "string" ? found.entry.label : undefined;
  const object = found.home === "object" ? (found.document as { name?: string }).name : undefined;
  await ChatMessage.create({
    speaker: object ? { alias: object } : speakerFor({ actor: actors[0] ?? found.actor ?? context.actor }),
    ...(everyone ? {} : { whisper }),
    content: `${label ? `<p><strong>${escape(label)}</strong></p>` : ""}${text ? `<p>${text}</p>` : ""}${text && shownPage ? "<hr>" : ""}${shownPage}`
  });
  return { success: true };
}

export function registerTellAction() {
  registerAction("tell", tellAction);
}
