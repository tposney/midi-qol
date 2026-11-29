import { existsSync } from "node:fs";
import { join } from "node:path";

/** The content module's pack sources (midi-qol-content, checked out beside this repository, or MIDI_CONTENT_SRC) */
export const CONTENT_SRC = process.env.MIDI_CONTENT_SRC ?? join(__dirname, "..", "..", "midi-qol-content", "pack-src");
export const hasContent = existsSync(CONTENT_SRC);
