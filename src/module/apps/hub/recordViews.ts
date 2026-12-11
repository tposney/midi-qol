import { configLabel, getTokenPlayerName } from "../../utils.js";
import { i18n, i18nFormat } from "../../../midi-qol.js";
import { escape, hubRow } from "./sections.js";
import { recordEvents, type RecordEvent } from "../../services/combatRecord/service.js";
import { creatureKnowledge, type Knowledge } from "../../lib/creatureKnowledge.js";

/*
 * From the combatRecord service: "since your last turn" in the hub's turn section and what is known about the
 * user's targets in Around me. Nothing shows without a provider's answer.
 */

// The card floats over the canvas: room for a busy round
const MAX_LINES = 12;

/** A damage type's label (the record keeps dnd5e's id) */
const damageTypeLabel = (t: string) => configLabel("damage", t);
const conditionLabel = (c: string) => configLabel("condition", c);

function line(event: RecordEvent): string {
  const say = (key: string) => i18n(`midi-qol.Record.${key}`);
  const from = event.source?.name ? ` ${say("From").replace("{name}", event.source.name)}` : "";
  const what = event.item ? ` (${event.item})` : "";
  switch (event.kind) {
    case "damaged": return `${say("Damaged").replace("{n}", String(event.amount ?? 0)).replace("{type}", event.damageType ? damageTypeLabel(event.damageType) : "")}${from}${what}`;
    case "healed": return `${say("Healed").replace("{n}", String(event.amount ?? 0))}${from}${what}`;
    case "attacked": return `${say("Attacked").replace("{result}", say(`Result.${event.outcome ?? "miss"}`))}${from}${what}`;
    case "saved": return `${say("Saved").replace("{result}", say(`Result.${event.outcome ?? "failure"}`))}${what}${from}`;
    case "effectGained": return say("Gained").replace("{name}", event.effect ?? "") + from;
    case "effectEnded": return say("Ended").replace("{name}", event.effect ?? "");
  }
}

/** The events as totals, in the words of their lines: damage and healing summed, attacks and saves counted by result, effects named */
function totals(events: RecordEvent[]): string {
  const say = (key: string) => i18n(`midi-qol.Record.${key}`);
  const sum = (kind: RecordEvent["kind"]) => events.filter(e => e.kind === kind).reduce((n, e) => n + (e.amount ?? 0), 0);
  const counted = (kind: RecordEvent["kind"], fallback: string) => {
    const by = new Map<string, number>();
    for (const e of events.filter(e => e.kind === kind)) by.set(e.outcome ?? fallback, (by.get(e.outcome ?? fallback) ?? 0) + 1);
    return [...by].map(([outcome, n]) => `${say(`Result.${outcome}`)}${n > 1 ? ` ×${n}` : ""}`).join(", ");
  };
  const named = (kind: RecordEvent["kind"]) => [...new Set(events.filter(e => e.kind === kind).map(e => e.effect ?? "").filter(Boolean))].join(", ");
  const parts: string[] = [];
  if (sum("damaged")) parts.push(say("Damaged").replace("{n}", String(sum("damaged"))).replace("{type}", "").replace(/\s+/g, " "));
  if (sum("healed")) parts.push(say("Healed").replace("{n}", String(sum("healed"))));
  if (counted("attacked", "miss")) parts.push(say("Attacked").replace("{result}", counted("attacked", "miss")));
  if (counted("saved", "failure")) parts.push(say("Saved").replace("{result}", counted("saved", "failure")));
  if (named("effectGained")) parts.push(say("Gained").replace("{name}", named("effectGained")));
  if (named("effectEnded")) parts.push(say("Ended").replace("{name}", named("effectEnded")));
  return parts.join(" · ");
}

/** "Since your last turn", on the creature's turn: how many things, and the card that says them (totals, then each) */
export function sinceLastTurn(token: TokenDocument.Implementation | undefined): { count: number, card: string } | undefined {
  if (!token?.uuid) return undefined;
  const events = recordEvents({ subject: token.uuid, since: "lastTurn" });
  if (!events.length) return undefined;
  const shown = events.slice(-MAX_LINES).map(e => `<li>${escape(line(e))}</li>`).join("");
  const more = events.length > MAX_LINES ? `<li class="hint">${escape(i18nFormat("midi-qol.Reminders.More", { n: String(events.length - MAX_LINES) }))}</li>` : "";
  return { count: events.length, card: `<div class="midi-hub-card midi-hub-since"><strong>${escape(i18n("midi-qol.Record.Since"))}</strong><div class="midi-hub-card-totals">${escape(totals(events))}</div><ul>${shown}${more}</ul></div>` };
}

/** What is known about a creature, as chips' texts: AC and HP ranges, saves seen, resistances, immunities, vulnerabilities, condition immunities, uses, notes */
export function knowledgeChips(known: Knowledge): string[] {
  const say = (key: string) => i18n(`midi-qol.Record.${key}`);
  const type = damageTypeLabel;
  const ability = (a: string) => i18n((CONFIG.DND5E.abilities as Record<string, { abbreviation?: string, label?: string } | undefined>)[a]?.abbreviation ?? a);
  const parts: string[] = [];
  if (known.ac) {
    const { atLeast, atMost } = known.ac;
    parts.push(`${say("AC")} ${atLeast !== undefined && atMost !== undefined ? (atLeast === atMost ? atLeast : `${atLeast}–${atMost}`) : atLeast !== undefined ? `≥ ${atLeast}` : `≤ ${atMost}`}`);
  }
  if (known.hp) parts.push(`${say("HP")} ${known.hp.atLeast === known.hp.atMost ? known.hp.atLeast : `${known.hp.atLeast}–${known.hp.atMost}`}`);
  if (known.saves?.length) parts.push(`${say("Saves")}: ${known.saves.map(s => `${ability(s.ability)} ${s.succeeded}/${s.seen}`).join(", ")}`);
  if (known.resists?.length) parts.push(`${say("Resists")} ${known.resists.map(type).join(", ")}`);
  if (known.immune?.length) parts.push(`${say("Immune")} ${known.immune.map(type).join(", ")}`);
  if (known.vulnerable?.length) parts.push(`${say("Vulnerable")} ${known.vulnerable.map(type).join(", ")}`);
  if (known.conditionImmune?.length) parts.push(`${say("ConditionImmune")} ${known.conditionImmune.map(conditionLabel).join(", ")}`);
  if (known.uses?.length) parts.push(`${say("Uses")}: ${known.uses.join(", ")}`);
  if (known.notes?.length) parts.push(...known.notes);
  return parts;
}

/** What is known about each of the user's targets (Around me) */
export function knowledgeHtml(): string {
  const rows: string[] = [];
  for (const target of game.user?.targets ?? []) {
    const known = target.document.uuid ? creatureKnowledge(target.document.uuid) : undefined;
    if (!known) continue;
    const say = (key: string) => i18n(`midi-qol.Record.${key}`);
    const parts = knowledgeChips(known);
    if (!parts.length) continue;
    rows.push(hubRow(escape(say("Known").replace("{name}", getTokenPlayerName(target) ?? known.name)), parts.map(p => `<span class="midi-hub-chip">${escape(p)}</span>`).join(""), "midi-hub-around midi-hub-known"));
  }
  return rows.join("");
}
