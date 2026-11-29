import type { EffectPresetDef } from "./editorServices.js";
export declare const MIDI_EFFECT_PRESETS: readonly EffectPresetDef[];
/** A bonus as dnd5e writes one ("2" -> "+2", "-1d4" kept) */
export declare function signed(value: string): string;
