# Derived damage: a damage change `into` another type (shelved, 2026-12-07)

Built and tested on midi-next on 2026-12-07, then removed at Tim's request ("drop the into until we need it"). This
records the design, the code and the tests so it can be restored as it was.

## Why it was built

Life Drain (maximum hit points lost equal to the necrotic damage taken) was first done with a `damageChange` that
derives a `maximum` part from the necrotic part inside the target's damage calculation. Tim chose a simpler form for
drains instead: a rule at `use.target.each` that deals `maximum` damage of `@taken.necrotic` at once (the apply-now
path for `damage`, as `heal` already has). `into` is kept here for conversions, should one be needed.

## Design

`DamageChange` (the `damageModifiers` service's change and the `damageChange` rule action's) gains:

- `into`: the type of a part derived from the matching parts (`types`, as they stand at the change's stage): a damage
  type, or midi's `maximum`, `temphp`, `healing`, `vitality`;
- `multiplier` (default 1): the share taken; `amount` is not allowed with `into`;
- `keep` (default true): true copies (the source keeps its value), false converts (the share moves out of the
  matching parts, in proportion, as the reductions spread).

The stage decides what the derived part goes through: at `bonus`/`flatReduction` (before resistances) it meets the
target's resistances as its own type; at `percentReduction`/`complete` it is the damage taken. Derived changes run
after their stage's other changes, so a `complete` copy sees the final values. A derived part is rounded down
(`maximum` and `temphp` are summed apart from the damage total). On the card it is listed under its label.

What it would cover: Life Drain / Vampire Bite (copy into `maximum` at `complete`), absorption-like "heals instead"
(convert into `healing` at `bonus`, `keep: false`; midi's Damage Absorption trait could be reimplemented on it,
keeping the trait, its effect key and bypasses), "half the fire is radiant instead", Black Absorbing Tattoo (a copy
into `healing` at `percentReduction`, the necrotic zeroed at `complete`). Not covered: damage to another creature
(`transfer`), vitality overflow (depends on current hit points), healing the attacker by damage dealt (`@taken`).

## Tests (all passed on :30004, 2026-12-07)

- vitest `test/damageModifiers.test.ts`: copy (rounded down, damage unchanged), share, several source types summed;
  conversion (lightning into healing moves it all; half the fire into radiant); nothing derived from 0; an amount or a
  negative multiplier is a problem. 10/10 with the existing cases.
- Quench 145.27 (midi-qol-tests-next, removed with the code): a Longsword rule copying slashing into `maximum`: the
  maximum lowered by the slashing taken, and by the halved slashing when the orc resists slashing. Batches 145, 151
  and 168: 68/68.
- Live, ember-packs' Vampyre Spawn Bite overlay on :30004: a failed Con save took 3 necrotic and carried a
  `maximum: 3` part; Orc2's `hp.tempmax` went to -3.

## The Quench test (145-use-events-tests.ts)

```ts
        it("145.27 a damage change into another type: maximum hit points lost equal to the slashing taken, after resistance (Life Drain)", async function () {
          await testMessage("145.27", "damageChange into maximum");
          this.timeout(30000);
          await easyToHit();
          const hp = foundry.utils.duplicate(orc._source.system.attributes.hp);
          cleanup.push(() => orc.update({ "system.attributes.hp": hp }));
          await feat([{ id: "drain", on: "use.damageRolled", who: { is: "owner" }, do: [{ type: "damageChange", stage: "complete", damageTypes: ["slashing"], into: "maximum", label: "Entry Drain" }] }]);
          const lost = (workflow: any) => workflow.damageList.find((d: any) => d.actorUuid === orc.uuid || d.targetUuid === getToken(target2Name)!.document.uuid)?.hpDamage;
          let taken = lost(await attack());
          assert.isAbove(taken, 0, "the slashing taken");
          assert.equal(orc.system.attributes.hp.tempmax, -taken, "the maximum lowered by the slashing taken");
          await orc.update({ "system.attributes.hp": hp });
          const [resist] = await orc.createEmbeddedDocuments("ActiveEffect", [{ name: "145 Resist Slashing", img: "icons/svg/aura.svg", system: { changes: [{ key: "system.traits.dr.value", type: "add", value: "slashing" }] } }]);
          cleanup.push(async () => { if (orc.effects.get(resist.id)) await resist.delete(); });
          taken = lost(await attack());
          assert.equal(orc.system.attributes.hp.tempmax, -taken, "resisted: lowered by the halved slashing taken");
        });

```

## The code (git diff against midi-next, apply with `git apply`)

```diff
diff --git a/lang/en.json b/lang/en.json
index df5f2630..b6e9268b 100644
--- a/lang/en.json
+++ b/lang/en.json
@@ -3528,6 +3528,7 @@
   "midi-qol.Template.damageChange.percentReduction": "reduce the damage taken by {amount}%[ ({damageTypes})][ for {for}]",
   "midi-qol.Template.damageChange.bonus": "add {amount} to the damage taken[ ({damageTypes})][ for {for}]",
   "midi-qol.Template.damageChange.other": "change the damage taken ({stage} {amount})[ ({damageTypes})][ for {for}]",
+  "midi-qol.Template.damageChange.into": "the damage taken[ ({damageTypes})][ times {multiplier}] also as {into} ({stage})[, moved out of it: {keep}][ for {for}]",
   "midi-qol.TemplateWord.cover.level.none": "no",
   "midi-qol.TemplateWord.cover.level.half": "half",
   "midi-qol.TemplateWord.cover.level.threeQuarters": "three-quarters",
@@ -3630,6 +3631,7 @@
   "midi-qol.Entries.Field.kind": "Kind",
   "midi-qol.Entries.Field.mode": "Mode",
   "midi-qol.Entries.Field.keep": "Keep",
+  "midi-qol.Entries.Field.into": "Also as (a part of this type from the matching damage)",
   "midi-qol.Entries.Field.modifier": "Modifier",
   "midi-qol.Entries.Field.value": "Value",
   "midi-qol.Entries.Field.for": "For",
@@ -4251,6 +4253,10 @@
   "midi-qol.Entries.Option.bonus.keep.new": "keep the new roll",
   "midi-qol.Entries.Option.bonus.keep.higher": "keep the higher",
   "midi-qol.Entries.Option.bonus.keep.lower": "keep the lower",
+  "midi-qol.Entries.Option.maximum": "maximum hit points",
+  "midi-qol.Entries.Option.temphp": "temporary hit points",
+  "midi-qol.Entries.Option.healing": "healing",
+  "midi-qol.Entries.Option.vitality": "vitality",
   "midi-qol.Entries.Option.damageChange.stage.bonus": "extra damage",
   "midi-qol.Entries.Option.damageChange.stage.flatReduction": "reduced by an amount",
   "midi-qol.Entries.Option.damageChange.stage.percentReduction": "reduced by a share",
diff --git a/src/module/lib/entries/actionModels.ts b/src/module/lib/entries/actionModels.ts
index a1b510e0..4c085bef 100644
--- a/src/module/lib/entries/actionModels.ts
+++ b/src/module/lib/entries/actionModels.ts
@@ -30,6 +30,8 @@ function words(action: string, field: string, values: readonly string[], creatur
 }
 
 /** A named list's values in words (midi's and modules' entryOptions), with any extra values first */
+/** The types a damage change can derive besides damage types: midi's maximum hit points, temporary hit points, healing, vitality */
+const DERIVED_TYPES = ["maximum", "temphp", "healing", "vitality"];
 const listed = (list: string, include: readonly string[] = []): Choices => () => ({
   ...Object.fromEntries(include.map(value => [value, has(`midi-qol.Entries.Option.${value}`) ? say(`midi-qol.Entries.Option.${value}`) : value])),
   ...Object.fromEntries(optionList(list).map(o => [o.value, o.label]))
@@ -136,7 +138,9 @@ export function registerMidiActionModels(): void {
     value: num(F("value")), rolls: rolls(), for: whom(F("for"), words("modifier", "for", ["self", "target", "attacker"], true)), label: label() }), { mode: "advantage" }, "mode");
   model("damageChange", () => ({ stage: select(F("stage"), words("damageChange", "stage", ["bonus", "flatReduction", "percentReduction", "complete"])),
     amount: formula(F("amount")), multiplier: formula(F("multiplier"), true), damageTypes: multi(F("types"), listed("damageTypes")),
-    for: whom(F("for"), words("damageChange", "for", ["target"], true)), label: label() }), { stage: "flatReduction" }, "multiplier?,stage");
+    // A part of another type derived from the matching ones: copied, or moved (keep: false)
+    into: select(F("into"), listed("damageTypes", DERIVED_TYPES)), keep: tri(F("keep")),
+    for: whom(F("for"), words("damageChange", "for", ["target"], true)), label: label() }), { stage: "flatReduction" }, "into?,multiplier?,stage");
   const filter = group(F("what"), { spell: bool(F("filterSpell")), maxLevel: formula(F("filterMaxLevel"), true), check: bool(F("filterCheck")),
     statuses: multi(F("filterStatuses"), listed("statuses")), fromTypes: multi(F("filterFromTypes"), listed("creatureTypes")), changes: list(F("filterChanges")) });
   model("effect", () => ({ mode: select(F("effectMode"), words("effect", "mode", ["apply", "remove"])),
diff --git a/src/module/lib/entries/useEvents.ts b/src/module/lib/entries/useEvents.ts
index 953e6825..45615107 100644
--- a/src/module/lib/entries/useEvents.ts
+++ b/src/module/lib/entries/useEvents.ts
@@ -354,9 +354,13 @@ export async function useDamageAction(run: ActionRun, healing: boolean) {
 /** `{ type: "damageChange", stage, amount?, multiplier?, damageTypes?, for? }`: a change to the damage a target takes (the event's target, else every target) */
 async function damageChangeAction(run: ActionRun) {
   const workflow = run.context.workflow;
-  const action = run.action as { stage?: DamageStage, amount?: number | string, multiplier?: number | string, damageTypes?: string[] };
-  const spec = { stage: action.stage, amount: action.amount, multiplier: action.multiplier, types: action.damageTypes };
+  const action = run.action as { stage?: DamageStage, amount?: number | string, multiplier?: number | string, damageTypes?: string[], into?: string, keep?: boolean };
+  const spec = { stage: action.stage, amount: action.amount, multiplier: action.multiplier, types: action.damageTypes, into: action.into, keep: action.keep };
   if (!workflow) return;
+  if (spec.into && !(spec.into in (CONFIG.DND5E.damageTypes ?? {})) && !(spec.into in (CONFIG.DND5E.healingTypes ?? {})) && !["maximum", "vitality"].includes(spec.into)) {
+    console.warn(`midi-qol | entry ${run.found.entry.id}: damageChange into ${spec.into}: not a damage or healing type`);
+    return;
+  }
   const stage = spec.stage ?? "complete";
   if (!DAMAGE_STAGES.includes(stage)) {
     console.warn(`midi-qol | entry ${run.found.entry.id}: unknown damage stage ${stage}`);
@@ -365,7 +369,8 @@ async function damageChangeAction(run: ActionRun) {
   const changeFor = async (rollData: Record<string, unknown>): Promise<DamageChange> => {
     const amount = typeof spec.amount === "string" ? await rolled(spec.amount, rollData) : spec.amount;
     const multiplier = typeof spec.multiplier === "string" ? await rolled(spec.multiplier, rollData) : spec.multiplier;
-    return { label: labelOf(run), ...(amount !== undefined ? { amount } : {}), ...(multiplier !== undefined ? { multiplier } : {}), ...(spec.types ? { types: spec.types } : {}) };
+    return { label: labelOf(run), ...(amount !== undefined ? { amount } : {}), ...(multiplier !== undefined ? { multiplier } : {}), ...(spec.types ? { types: spec.types } : {}),
+      ...(spec.into ? { into: spec.into, ...(spec.keep === false ? { keep: false } : {}) } : {}) };
   };
   const store = contributionsOf(workflow).damageChanges;
   const target = run.context.target;
diff --git a/src/module/services/damageModifiers/rules.ts b/src/module/services/damageModifiers/rules.ts
index b805f408..01526eea 100644
--- a/src/module/services/damageModifiers/rules.ts
+++ b/src/module/services/damageModifiers/rules.ts
@@ -9,6 +9,11 @@
  *
  * Parts are not rounded here: a spread or scaled part may be fractional, as dnd5e's own halved parts are, and dnd5e
  * rounds the target's total once (down for damage). A change says either an amount or a multiplier, never both.
+ *
+ * A change `into` another type derives a part from the matching parts as they stand at its stage (their total times
+ * `multiplier`, default 1, rounded down): copied (`keep`, the default) or moved out of them. Before resistances (bonus,
+ * flatReduction) the new part meets the target's resistances as its own type; after them (percentReduction, complete)
+ * it is the damage taken (Life Drain's maximum hit points). Derived changes run after their stage's others.
  */
 
 export type DamageStage = "bonus" | "flatReduction" | "percentReduction" | "complete";
@@ -25,6 +30,10 @@ export interface DamageChange {
   multiplier?: number;
   /** Shown on the damage card. */
   label: string;
+  /** A part of this type derived from the matching parts (a damage type, or maximum, temphp, healing, vitality) */
+  into?: string;
+  /** With `into`: the matching parts keep their value (a copy, the default), or give it up (a conversion) */
+  keep?: boolean;
 }
 
 export interface ChangeResult {
@@ -57,6 +66,7 @@ export function applyDamageChange(stage: DamageStage, parts: DamagePart[], chang
   const named = (p: DamagePart) => !!change.types?.includes(p.type) && ["healing", "temphp"].includes(p.type);
   const matching = parts.filter(p => (counts(p) || named(p)) && (!change.types || change.types.includes(p.type)));
   const { amount, multiplier } = change;
+  if (change.into !== undefined) return derive(matching, change, counts);
   if (amount !== undefined && multiplier !== undefined) return { applied: 0, problem: "a change gives an amount or a multiplier, not both" };
   switch (stage) {
     case "bonus": {
@@ -85,3 +95,19 @@ export function applyDamageChange(stage: DamageStage, parts: DamagePart[], chang
     }
   }
 }
+
+/** A part derived from the matching parts (`into`): copied, or moved out of them */
+function derive(matching: DamagePart[], change: DamageChange, counts: (part: DamagePart) => boolean): ChangeResult {
+  if (typeof change.into !== "string" || !change.into) return { applied: 0, problem: "into names the new part's type" };
+  if (change.amount !== undefined) return { applied: 0, problem: "a change into another type takes a multiplier, not an amount" };
+  const share = change.multiplier ?? 1;
+  if (!finite(share) || share < 0) return { applied: 0, problem: "a change into another type needs a multiplier of 0 or more" };
+  const value = Math.floor(matching.reduce((sum, part) => sum + Math.max(0, part.value), 0) * share);
+  if (value <= 0) return { applied: 0 };
+  const moved = change.keep === false ? distribute(matching, -value) : 0;
+  const added = { type: change.into, value };
+  return { applied: moved + (counts(added) ? value : 0), added };
+}
+
+/** Whether a change derives a part (`into`): run after its stage's other changes */
+export const isDerived = (change: DamageChange): boolean => change.into !== undefined;
diff --git a/src/module/services/damageModifiers/service.ts b/src/module/services/damageModifiers/service.ts
index 8ca104d1..f9b5b3e7 100644
--- a/src/module/services/damageModifiers/service.ts
+++ b/src/module/services/damageModifiers/service.ts
@@ -1,6 +1,6 @@
 import type { DamageApplicationOptions, DamageDescription } from "../../../globals.js";
 import { defineService, entries, reportServiceProblem } from "../../api/services.js";
-import { applyDamageChange, DamageChange, DamageStage } from "./rules.js";
+import { applyDamageChange, isDerived, DamageChange, DamageStage } from "./rules.js";
 
 /*
  * damageModifiers (contributors): changes to the damage one target takes, in stages, inside dnd5e's damage calculation.
@@ -11,6 +11,8 @@ import { applyDamageChange, DamageChange, DamageStage } from "./rules.js";
  *     stage: "flatReduction",
  *     for({ actor, damage }) { return [{ types: ["bludgeoning", "piercing", "slashing"], amount: -3, label: "Heavy Armor Master" }]; }
  *   });
+ * A change `into` another type derives a part from others (rules.ts): `{ types: ["necrotic"], into: "maximum" }` at
+ * complete is maximum hit points lost equal to the necrotic taken.
  */
 
 export type { DamageChange, DamageStage } from "./rules.js";
@@ -61,6 +63,7 @@ function displayEntry(label: string, applied: number): DamageDescription {
 export function applyDamageModifierStage(stage: DamageStage, actor: Actor.Implementation, sourceActor: Actor.Implementation | undefined,
   damages: DamageDescription[], options: DamageApplicationOptions, counts: (damage: DamageDescription) => boolean): void {
   if (!damageModifiersService) return;
+  const plain: { id: string, change: DamageChange }[] = [], derived: { id: string, change: DamageChange }[] = [];
   for (const { id, provider } of entries<DamageModifierContributor>("damageModifiers")) {
     const stages: readonly DamageStage[] = typeof provider.stage === "string" ? [provider.stage] : provider.stage;
     if (!stages.includes(stage)) continue;
@@ -79,14 +82,18 @@ export function applyDamageModifierStage(stage: DamageStage, actor: Actor.Implem
       continue;
     }
     if (!Array.isArray(changes)) continue;
-    for (const change of changes as DamageChange[]) {
-      const result = applyDamageChange(stage, damages, change, part => counts(part as DamageDescription));
-      if (result.problem) {
-        reportServiceProblem("damageModifiers", id, `${change.label}: ${result.problem}`);
-        continue;
-      }
-      if (result.added) damages.push({ type: result.added.type, value: result.added.value, properties: new Set(), allActives: [change.label] });
-      else if (result.applied) damages.push(displayEntry(change.label, result.applied));
+    for (const change of changes as DamageChange[]) (isDerived(change) ? derived : plain).push({ id, change });
+  }
+  // A derived part is worked out from the stage's final values: after the stage's other changes
+  for (const { id, change } of [...plain, ...derived]) {
+    const result = applyDamageChange(stage, damages, change, part => counts(part as DamageDescription));
+    if (result.problem) {
+      reportServiceProblem("damageModifiers", id, `${change.label}: ${result.problem}`);
+      continue;
     }
+    if (result.added) damages.push({ type: result.added.type, value: result.added.value, properties: new Set(), allActives: [change.label] });
+    else if (result.applied) damages.push(displayEntry(change.label, result.applied));
+    // A conversion also shows what it moved out of the source parts
+    if (result.added && change.keep === false && result.applied !== result.added.value) damages.push(displayEntry(change.label, result.applied - (counts(result.added as DamageDescription) ? result.added.value : 0)));
   }
 }
diff --git a/test/damageModifiers.test.ts b/test/damageModifiers.test.ts
index 3bef103d..cf38aa97 100644
--- a/test/damageModifiers.test.ts
+++ b/test/damageModifiers.test.ts
@@ -64,4 +64,29 @@ describe("applyDamageChange", () => {
     applyDamageChange("flatReduction", p, { amount: -4, label: "DR" }, part => part.type !== "healing");
     expect(p).toEqual(parts(["healing", 10], ["fire", 6]));
   });
+
+  const counts = (part: DamagePart) => !["maximum", "temphp", "healing", "vitality"].includes(part.type);
+
+  it("into: a copy of the matching parts as another type, rounded down; the damage unchanged (Life Drain)", () => {
+    const p = parts(["piercing", 7], ["necrotic", 9]);
+    expect(applyDamageChange("complete", p, { types: ["necrotic"], into: "maximum", label: "Life Drain" }, counts)).toEqual({ applied: 0, added: { type: "maximum", value: 9 } });
+    expect(p).toEqual(parts(["piercing", 7], ["necrotic", 9]));
+    expect(applyDamageChange("complete", parts(["necrotic", 9]), { types: ["necrotic"], into: "maximum", multiplier: 0.5, label: "x" }, counts).added).toEqual({ type: "maximum", value: 4 });
+    expect(applyDamageChange("complete", parts(["fire", 3], ["cold", 4]), { into: "temphp", label: "x" }, counts).added?.value).toBe(7);
+  });
+
+  it("into with keep false: moved out of the matching parts (absorbed: lightning heals instead)", () => {
+    const p = parts(["lightning", 12], ["slashing", 5]);
+    expect(applyDamageChange("bonus", p, { types: ["lightning"], into: "healing", keep: false, label: "Absorb" }, counts)).toEqual({ applied: -12, added: { type: "healing", value: 12 } });
+    expect(p).toEqual(parts(["lightning", 0], ["slashing", 5]));
+    const half = parts(["fire", 10]);
+    expect(applyDamageChange("bonus", half, { types: ["fire"], into: "radiant", multiplier: 0.5, keep: false, label: "x" }, counts)).toEqual({ applied: 0, added: { type: "radiant", value: 5 } });
+    expect(half).toEqual(parts(["fire", 5]));
+  });
+
+  it("into: nothing to derive from (a saved target took no necrotic) adds nothing; an amount or a bad multiplier is a problem", () => {
+    expect(applyDamageChange("complete", parts(["necrotic", 0]), { types: ["necrotic"], into: "maximum", label: "x" }, counts)).toEqual({ applied: 0 });
+    expect(applyDamageChange("complete", parts(["necrotic", 5]), { types: ["necrotic"], into: "maximum", amount: 2, label: "x" }, counts).problem).toMatch(/multiplier, not an amount/);
+    expect(applyDamageChange("complete", parts(["necrotic", 5]), { types: ["necrotic"], into: "maximum", multiplier: -1, label: "x" }, counts).problem).toMatch(/0 or more/);
+  });
 });
```
