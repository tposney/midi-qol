import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MIDI_EVENTS } from "../src/module/lib/entries/eventVocabulary.js";

const lang = JSON.parse(readFileSync("lang/en.json", "utf8")) as Record<string, string>;

describe("midi's event vocabulary", () => {
  it("every event has its list label and its sentence", () => {
    // A wording may name another key for a word (core's own words for combatStart / combatEnd)
    const missing = Object.entries(MIDI_EVENTS).flatMap(([id, w]) => (["label", "sentence"] as const).filter(form => !w[form] && !lang[`midi-qol.Event.${id}.${form}`]).map(form => `${id}.${form}`));
    expect(missing).toEqual([]);
  });
  it("every step of a use has its lead-in", () => {
    const steps = Object.entries(MIDI_EVENTS).filter(([id, w]) => w.about === "use" && id.startsWith("use."));
    expect(steps.filter(([id]) => !lang[`midi-qol.Event.${id}.step`]).map(([id]) => id)).toEqual([]);
  });
  it("a sentence about a subject names it", () => {
    // An area's events are about one thing only, the area of the activity whose rule it is ("its area")
    const bare = Object.keys(MIDI_EVENTS).filter(id => MIDI_EVENTS[id].group && MIDI_EVENTS[id].group !== "time" && MIDI_EVENTS[id].group !== "other"
      && !id.startsWith("area.") && !lang[`midi-qol.Event.${id}.sentence`]?.includes("{s}"));
    expect(bare).toEqual([]);
  });
  it("the creatures a sentence names have a sentence form", () => {
    const ids = ["this", "owner", "bearer", "origin", "near", "target", "source", "anyone", "choice"];
    expect(ids.filter(id => !lang[`midi-qol.Creature.${id}.sentence`])).toEqual([]);
  });
  it("the vocabulary files use the public route, not the editor's internals", () => {
    for (const file of ["eventVocabulary", "actionSentences", "midiRecipes", "midiVocabulary"]) {
      const source = readFileSync(`src/module/lib/entries/${file}.ts`, "utf8");
      const imports = [...source.matchAll(/^import (type )?.* from "([^"]+)";$/gm)].filter(m => !m[1]).map(m => m[2]);
      expect(imports.filter(path => /sentences|apps\/|editorServices/.test(path))).toEqual([]);
    }
  });
  it("midi registers what it says by the call a module uses", () => {
    const own = readFileSync("src/module/lib/entries/midiVocabulary.ts", "utf8");
    expect(own).toContain("registerVocabulary(\"midi-qol\"");
    // No private route left: the engine and the sentence code never name midi's own vocabulary
    for (const file of ["engine", "sentences", "recipes"]) {
      const source = readFileSync(`src/module/lib/entries/${file}.ts`, "utf8");
      expect(source).not.toMatch(/MIDI_EVENTS|MIDI_ACTION_SENTENCES|MIDI_RECIPES|eventVocabulary\.js|actionSentences\.js|midiRecipes\.js/);
    }
  });
});
