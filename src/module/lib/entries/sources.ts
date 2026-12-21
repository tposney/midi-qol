/*
 * Sources (a module, a compendium the GM marked `world:<pack>`, the world's own items `world`): of the rules that
 * match an item, the one from the source of highest priority stands, never the one loaded last. A source's priority is
 * the GM's (the RuleSources world setting), else what it declared, else its kind's. The GM may also turn a source off.
 */
export const RULE_SOURCES_SETTING = "RuleSources";
export interface SourceChoice { priority?: number, off?: boolean }

const declaredPriority = new Map<string, number>();
export function declareSourcePriority(source: string, priority: number): void {
  if (Number.isFinite(priority)) declaredPriority.set(source, priority);
}
export function defaultSourcePriority(source: string): number {
  return declaredPriority.get(source) ?? (source === "world" ? 400 : source.startsWith("world:") ? 300 : 200);
}
let stored: Record<string, SourceChoice> | undefined;
/**
 * The setting, read once: Foundry cleans a setting's value on every read, and this is read for every effect's
 * isSuppressed (thousands of times as one actor is prepared). forgetStoredSources: the setting changed.
 */
export function storedSources(): Record<string, SourceChoice> {
  if (stored) return stored;
  if (!game.settings) return {};
  try { return stored = (game.settings.get("midi-qol", RULE_SOURCES_SETTING as never) as Record<string, SourceChoice> | undefined) ?? {}; }
  catch { return {}; }
}
export function forgetStoredSources(): void { stored = undefined; }
export function sourcePriority(source: string): number {
  const stored = storedSources()[source]?.priority;
  return typeof stored === "number" && Number.isFinite(stored) ? stored : defaultSourcePriority(source);
}
export function sourceOn(source: string): boolean {
  return !storedSources()[source]?.off;
}
/** Lowest priority first, so the last stands; of equal sources the one whose id sorts first, then the later registered */
export function byPriority<T extends { source: string }>(list: readonly T[], priorityOf: (source: string) => number = sourcePriority): T[] {
  return list.map((entry, index) => ({ entry, index, priority: priorityOf(entry.source) }))
    .sort((a, b) => a.priority - b.priority || (a.entry.source === b.entry.source ? a.index - b.index : a.entry.source < b.entry.source ? 1 : -1))
    .map(({ entry }) => entry);
}
