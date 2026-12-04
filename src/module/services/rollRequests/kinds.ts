import type { RollMode } from "./types.js";

/*
 * Roll kinds: what a request asks to be rolled. midi registers its own (save, check, skill, tool, deathSave,
 * concentration) through the call a module uses for a kind of its own (a sanity save):
 *
 *   MidiQOL.rollRequests.registerKind("my-module.sanity", {
 *     label: "MYMOD.Sanity",
 *     roll: (actor, { mode, dc, dialog, message }) => myModule.rollSanity(actor, { mode, dc }, dialog, message)
 *   });
 *
 * A kind is registered on every client (at init, as services are): whichever client rolls it calls its `roll`.
 */

export interface RollKindOptions {
  /** The ability, skill or tool chosen (a kind with choices) */
  choice?: string;
  mode: RollMode;
  dc?: number;
  /** dnd5e's dialog configuration ({ configure: false }: no dialog) */
  dialog?: Record<string, unknown>;
  /** dnd5e's message configuration ({ create: false }: no message) */
  message?: Record<string, unknown>;
  /** Merged into the roll's configuration (midi's options) */
  config?: Record<string, unknown>;
}

export interface RollKind {
  label: string;
  /** Which part of a request's choices it rolls (a save: abilities); none: it takes no choice */
  choiceFrom?: "abilities" | "skills" | "tools";
  /** The roll, on whichever client rolls it */
  roll(actor: Actor.Implementation, options: RollKindOptions): Promise<Roll[] | Roll | null>;
  /** The key midi's roll modifiers read (advantage.<key>); default the kind's id */
  modifierKey?: string;
  /** A die formula, for adapters that can roll only a formula */
  formula?(actor: Actor.Implementation, choice?: string): string;
}

const kinds = new Map<string, RollKind>();

/** Register (or replace) a kind of roll */
export function registerRollKind(id: string, kind: RollKind): () => void {
  kinds.set(id, kind);
  return () => { if (kinds.get(id) === kind) kinds.delete(id); };
}

export function rollKind(id: string): RollKind | undefined {
  return kinds.get(id);
}

export function rollKindIds(): string[] {
  return [...kinds.keys()];
}

type Rolling = (config: Record<string, unknown>, dialog: Record<string, unknown>, message: Record<string, unknown>) => Promise<Roll[] | null>;

/** A dnd5e actor roll method, with the request's mode, DC and choice in its configuration */
function dnd5eRoll(method: string, choiceKey?: string): RollKind["roll"] {
  return async (actor, { choice, mode, dc, dialog = {}, message = {}, config = {} }) => {
    const roll = (actor as unknown as Record<string, Rolling | undefined>)[method];
    if (typeof roll !== "function") return null;
    const full: Record<string, unknown> = { ...config, ...(choiceKey && choice ? { [choiceKey]: choice } : {}), ...(dc !== undefined ? { target: dc } : {}) };
    if (mode === "advantage") full.advantage = true;
    if (mode === "disadvantage") full.disadvantage = true;
    return roll.call(actor, full, dialog, message);
  };
}

/** midi's own kinds: dnd5e's rolls */
export function registerMidiRollKinds() {
  registerRollKind("save", { label: "DND5E.ActionSave", choiceFrom: "abilities", roll: dnd5eRoll("rollSavingThrow", "ability"), modifierKey: "save" });
  registerRollKind("check", { label: "DND5E.ActionAbil", choiceFrom: "abilities", roll: dnd5eRoll("rollAbilityCheck", "ability"), modifierKey: "check" });
  registerRollKind("skill", { label: "DND5E.Skill", choiceFrom: "skills", roll: dnd5eRoll("rollSkill", "skill"), modifierKey: "skill" });
  registerRollKind("tool", { label: "DND5E.ToolCheck", choiceFrom: "tools", roll: dnd5eRoll("rollToolCheck", "tool"), modifierKey: "tool" });
  registerRollKind("deathSave", { label: "DND5E.DeathSave", roll: dnd5eRoll("rollDeathSave"), modifierKey: "deathSave" });
  registerRollKind("concentration", { label: "DND5E.Concentration", roll: dnd5eRoll("rollConcentration"), modifierKey: "concentration" });
}
