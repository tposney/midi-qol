import { evalCondition, speakerFor } from "../../utils.js";
import { registerAction, type ActionResult, type ActionRun } from "./engine.js";
import { actorsFor } from "./useEvents.js";

/*
 * `{ type: "whisper", text, to? }`: a chat message whispered to the GMs and the owners of `to`'s creatures (default
 * the entry's bearer). Each `{{ expression }}` in `text` is evaluated over the rule's condition data (a list is joined
 * with commas); the rest is shown as written. Nothing is sent when the text comes out blank.
 *   { on: "use.end", do: [{ type: "whisper", text: "You sense {{ nearby({ within: 30, walls: true }).length }} creatures" }] }
 */

const EXPRESSION = /\{\{([\s\S]+?)\}\}/g;
const escape = (text: string) => foundry.utils.escapeHTML(text);

async function whisperText(text: string, conditionData: Record<string, unknown>): Promise<string> {
  let out = "";
  let last = 0;
  for (const match of text.matchAll(EXPRESSION)) {
    out += escape(text.slice(last, match.index));
    const value: unknown = await evalCondition(match[1].trim(), conditionData, { errorReturn: "", async: true });
    out += escape(Array.isArray(value) ? value.join(", ") : String(value ?? ""));
    last = (match.index ?? 0) + match[0].length;
  }
  return out + escape(text.slice(last));
}

async function whisperAction(run: ActionRun): Promise<ActionResult> {
  if (typeof run.action.text !== "string") return { success: false };
  const text = (await whisperText(run.action.text, run.conditionData)).trim();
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
