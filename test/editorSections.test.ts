import { describe, expect, it } from "vitest";
import { editorSections, registerEditorSection, sectionValues, unregisterEditorSection } from "../src/module/lib/entries/editorSections.js";

describe("editor sections", () => {
  it("registers, replaces and unregisters by id", () => {
    registerEditorSection({ id: "a-pane", label: "A", template: "a.hbs" });
    registerEditorSection({ id: "b_pane", label: "", template: "b.hbs" });
    registerEditorSection({ id: "a-pane", label: "A2", template: "a.hbs" });
    expect(editorSections().map(s => [s.id, s.label])).toEqual([["a-pane", "A2"], ["b_pane", "b_pane"]]);
    expect(unregisterEditorSection("a-pane")).toBe(true);
    expect(unregisterEditorSection("a-pane")).toBe(false);
    unregisterEditorSection("b_pane");
    expect(editorSections()).toEqual([]);
  });

  it("refuses an id that can't prefix a field name, and a pane with no template", () => {
    expect(() => registerEditorSection({ id: "a.b", label: "", template: "a.hbs" })).toThrow();
    expect(() => registerEditorSection({ id: "", label: "", template: "a.hbs" })).toThrow();
    expect(() => registerEditorSection({ id: "ok", label: "", template: "" })).toThrow();
  });

  it("takes a pane's own fields from the form's data", () => {
    const data = { "cat.version": "2", "cat.notes.text": "x", "catalog.other": 1, id: "entry" };
    expect(sectionValues("cat", data)).toEqual({ version: "2", "notes.text": "x" });
    expect(sectionValues("none", data)).toBeUndefined();
  });
});
