import { evalCondition, speakerFor } from "../../utils.js";
import { registerAction, type ActionResult, type ActionRun } from "./engine.js";
import { actorsFor } from "./useEvents.js";

/*
 * `{ type: "whisper", text, value?, to? }`: a chat message whispered to the GMs and the owners of `to`'s creatures
 * (default the entry's bearer). `value` is an expression over the rule's condition data (the condition editor's), put
 * where `text` says `{{value}}`, else after the text; any other `{{ expression }}` in `text` is evaluated in place. A
 * list gives one item per line, and a line break in the text or a value starts a new line; the rest is shown as written.
 * Nothing is sent when the text comes out blank.
 *   { on: "use.end", do: [{ type: "whisper", text: "You sense: ", value: "nearby({ within: 30, wallsBlock: true }).length" }] }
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

/** `{ type: "whisper", text, value?, to? }`: a chat message to the GMs and the owners of `to`'s creatures (default the bearer); `value` (an expression) goes where `text` says `{{value}}`, else after it; other `{{ expression }}` parts are evaluated in place; a list is one item per line */
async function whisperAction(run: ActionRun): Promise<ActionResult> {
  const value = typeof run.action.value === "string" ? run.action.value : undefined;
  if (typeof run.action.text !== "string" && !value) return { success: false };
  const text = await whisperText(typeof run.action.text === "string" ? run.action.text : "", value, run.conditionData);
  if (!text) return { success: false };
  const actors = actorsFor(run.action.to, run, "self");
  const gms = game.users?.filter(user => user.isGM).map(user => user.id!) ?? [];
  const owners = game.users?.filter(user => !user.isGM && actors.some(actor => actor.testUserPermission(user, "OWNER"))).map(user => user.id!) ?? [];
  const label = typeof run.action.label === "string" ? run.action.label : typeof run.found.entry.label === "string" ? run.found.entry.label : undefined;
  await ChatMessage.create({
    speaker: speakerFor({ actor: actors[0] ?? run.found.actor ?? run.context.actor }),
    whisper: [...new Set([...gms, ...owners])],
    content: `${label ? `<p><strong>${escape(label)}</strong></p>` : ""}<p>${text}</p>`
  });
  return { success: true };
}

export function registerWhisperAction() {
  registerAction("whisper", whisperAction);
}
