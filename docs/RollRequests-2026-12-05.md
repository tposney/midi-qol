# Roll requests: one standard request, adapters per roller (design, 2026-12-05)

Status: built (stages 1 to 3; one item left, at the end of this paragraph). Stage 1 (request, routing, automatic roll, kinds, the activity-save caller) and stage 2 (the module adapters out of Workflow.ts into services/rollRequests/modules.ts, `recognises` and `fastForward` replacing getAdvantageSource's module checks, the save settings' drop-downs built from the registered adapters) are built; stage 3: a rule's save by another creature and the concentration check in chat mode (it follows the save settings; chat only stays dnd5e's card) are roll requests, and action and rule saves are decided by saveOutcome; contests (each side a request) and over-time action saves ("dialog": `tags.action`, the player may decline, nothing on a time-out) are requests, asked of the player's dialog or rolled here, as rule saves are. Contests, over-time action saves and a rule's save by another creature are tagged (`tags.contest`, `action`, `rule`) and go to the adapter the creature's save setting names only if its `supports.tags` lists the tag (2026-12-31, `askerFor`; a contest's two requests share `cause.contest`); otherwise midi's own player dialog asks (the deadline, a decline, the GM's roll for them), and a rule's save by a creature with no connected player is rolled here. Monk's TokenBar, Flash Rolls and Epic Rolls list none, so they answer only a use's requests. A target's `modes` gives midi's decision per choice when a request offers several; and a concentration check from dnd5e's card falls back to the owner's dialog, or the GM's roll with no owner connected (none of the three rolls one). The module code reads a use's description (`RollModuleUse`) and its `PendingSaves`, not the workflow. Left: over-time "roll" action saves stay an open prompt card.

## Why

Today `saveRequests` routes targets to providers, but it is not a standard request:

- The request is midi's internal `QueueSaveRollOptions` (globals.ts), and providers are handed the `Workflow`.
- The module code is not in the providers: Monk's TokenBar, Flash Rolls and Epic Rolls requests are built,
  dispatched and matched back by `Workflow.ts` (`buildMonksTokenBarRequest`, `dispatch*Saves`, `monksSavingCheck`,
  `flashSavingCheck`), and `patching.ts` (`getAdvantageSource`) recognises those modules' rolls separately.
- `Workflow#determineTargetRollSettings` maps the `mtb` / `ftb` / `rer` setting values to modules by hand.
- The answer is a bare `Roll`, matched to its token by the workflow (`pendingSaves`).
- It covers an activity's saves only. Action saves (`ACTION_SAVE_REQUEST`), concentration (`CONCENTRATION_REQUEST`),
  contests (`contestedRoll.ts`) and the rules engine's save actions (`activityActions.ts`, `SAVE_REQUEST` or a direct
  `actor.rollSavingThrow`) each build their own request; their success is `total >= dc`, not the `saveOutcome` service.

Adding a fourth roller module means editing four core files, and only an activity's saves can use it.

## Decisions (Tim, 2026-12-05)

1. One request per use: an adapter never combines targets from two uses.
2. The player's own dialog is an adapter, so it can be replaced or wrapped like any other.
3. midi rolling the save itself (on the GM's client, no prompt) is not an adapter. It is the core's fallback, the one
   answer that is always available.
4. Death saves are asked by a `deathSaves` service (its own design): whether midi asks at all and when (automatic by
   default, or configurable), and what the result means. It is an area where tables choose different rules, so it is a
   single service with midi's 2024 rules as the default provider. It asks through roll requests like any caller.
5. A contest is two requests, one per side.
6. Kinds of roll are registered, midi's own through the same call as a module's, so a module can add one (a sanity
   save, a custom check).
7. The settings stay where they are (Workflow settings: who rolls players', NPCs' and linked NPCs' saves). Each is a
   drop-down of the adapters, built from the registered ones: an adapter whose module isn't installed or active is
   listed but can't be chosen. A module's own adapter appears in the list when it registers.

## The three layers

```
caller (activity save, action save, concentration, contest, rule action, death save)
   │  RollRequest (one use, many targets)
   ▼
core: route each target to an adapter ─ deadline ─ match results ─ fallback: automatic roll ─ success (saveOutcome)
   │  per adapter: its targets
   ▼
adapters: player dialog · chat card · Monk's TokenBar · Flash Rolls · Epic Rolls · a module's own
   │  RollResult per target, as each arrives
   ▼
caller gets RollResults (with success) per target
```

### 1. The request (midi builds it; nothing about modules)

```ts
interface RollRequest {
  id: string;                       // one request = one use (decision 1)
  /** A registered kind (see Roll kinds): midi's save, check, skill, tool, deathSave, concentration, or a module's */
  kind: string;
  /** What may be rolled: one or more abilities, skills or tools (Athletics or Acrobatics) */
  choices: { abilities?: string[], skills?: string[], tools?: string[] };
  dc?: number;
  /** Whether the DC is shown to the roller (challengeVisibleToPlayers, autoCheckSaves "whisper") */
  showDC: boolean;
  /** How the request and its rolls are seen (a message mode: public, gm, blind, self) */
  messageMode: string;
  /** For deciding only; 0 = none (the request core's Deadline) */
  timeoutMs: number;
  /** Shown to the roller and on cards */
  cause: { label: string, activityUuid?: string, effectUuid?: string, itemUuid?: string, workflowId?: string, requester?: string };
  /** A save against magic (Magic Resistance), a concentration check, and other facts the roll reads */
  tags: { magic?: boolean, concentration?: boolean, friendly?: boolean };
  targets: RollTarget[];
}

interface RollTarget {
  id: string;                        // stable within the request (the token's uuid)
  tokenUuid?: string; actorUuid: string;
  /** Who should roll it: the owning player, a GM, or no one (midi rolls) */
  roller: { kind: "player" | "gm" | "auto", userId?: string };
  /** midi's advantage decision for this target, with its reasons (RollModifierTracker attributions) */
  mode: "normal" | "advantage" | "disadvantage"; reasons?: string[];
  /** Per-target options: a bonus only this creature gets, a forced choice */
  options?: Record<string, unknown>;
}
```

Built by midi only: callers fill it from what they have today (`SaveDetails`, the action save's details, the
concentration DC, a contest's sides). `RollTarget.mode` is midi's decision; an adapter passes it on and never works
it out again.

### 2. The adapter

```ts
interface RollAdapter {
  label: string;
  /** What it can do: which kinds, several choices or one, tools, a hidden DC, per-target advantage */
  supports: { kinds: RollRequest["kind"][], choices: "one" | "many", tools: boolean, hiddenDC: boolean, perTargetMode: boolean };
  /** A module's claim on a target, whatever the settings say (today's `claims`) */
  claims?(request: RollRequest, target: RollTarget): boolean;
  /** Ask for its targets of the request: report each result as it comes; resolves when it has sent the request */
  send(request: RollRequest, targets: RollTarget[], report: (targetId: string, result: AdapterResult) => void): Promise<void>;
  /** The request was settled without it (deadline, GM, cancel): close its dialogs, cards */
  cancel?(requestId: string): void;
  /** Whether a dnd5e roll config is one of its module's rolls (moves getAdvantageSource's module checks here) */
  recognises?(rollConfig: object): boolean;
}
```

Registered as now: `MidiQOL.services.register("rollRequests", id, adapter, { available })`. An adapter whose
`supports` can't express a target's request (Monk's TokenBar and a tool check, several choices for a one-choice
adapter, a hidden DC it can't hide) is not given that target: the next choice takes it (see Routing).

### 3. The result

```ts
interface AdapterResult { roll: Roll | null; choice?: string; rolledBy?: string /* user id */ }

interface RollResult {
  targetId: string;
  roll: Roll | null;               // null: not rolled (declined, cancelled)
  total?: number; natural?: number;
  mode: "normal" | "advantage" | "disadvantage";   // as actually rolled
  choice?: string;                  // the ability/skill/tool rolled
  success?: boolean;                // midi's decision: the saveOutcome service, never the adapter's
  how: "adapter" | "gm" | "auto" | "timeout" | "cancelled";
  adapter?: string;                 // which adapter answered
}
```

Success is decided by the core through `saveOutcome` (house rules, Legendary Resistance, critical saves) for every
source the same way. That also fixes today's `total >= dc` sites: `utils.ts` action and over-time saves,
`activityActions.ts` (164, 205).

## Roll kinds

```ts
MidiQOL.rolls.registerKind("my-module.sanity", {
  label: "MYMOD.Sanity",
  /** What may be chosen for an actor (none: one roll) */
  choices?(actor): { id: string, label: string }[],
  /** The roll itself, on whichever client rolls it: the automatic roll, the player dialog and the chat card call it */
  roll(actor, { choice, mode, dc, dialog, message }): Promise<Roll | null>,
  /** The flag keys midi's roll modifiers read for it (advantage.<key>, disadvantage.<key>, bonuses); default its id */
  modifierKey?: string,
  /** Shown to Monk's TokenBar style adapters that can only roll a die formula */
  formula?(actor, choice): string
});
```

midi registers its six kinds through this call (each `roll` is dnd5e's own method). A request's `kind` must be
registered on every client (a module registers at init, as it registers its services). Success is still the
`saveOutcome` service against the DC. An adapter lists the kinds it handles in `supports.kinds`; a module's kind goes to
the adapters that accept any kind with a `roll` function (the player dialog, the chat card) or to the automatic roll.
Monk's TokenBar can take one only through a `formula` (its `dice:` request), so it says so in `supports`.

## Routing and the fallback

For each target, in order:

1. A module adapter that `claims` the target (and `supports` the request).
2. The adapter the settings name for its roller: player-owned, NPC, linked NPC, GM (`playerRollSaves`,
   `rollNPCSaves`, `rollNPCLinkedSaves`, which stay where they are on the config panel), if available and it supports
   the request. Their drop-downs are built from the registered adapters: each adapter's label, disabled when its
   `available` is false (a module not installed or not active), so a module's adapter is offered once it registers
   and no module id is hard-coded in the panel (decision 7). The GM-side choices that are display variants of midi's
   own roll (`noneDialogPublic`, `noneDialogPrivate`...) stay as options of the automatic roll.
3. Otherwise, or a setting of "no prompt": the automatic roll.

The core then sends each adapter its targets once (one call per adapter per request). A target the adapter fails
(throws, reports an error) or that passes the deadline is rolled automatically, and the adapter's `cancel` is
called. Each fallback for a missing or failed adapter is reported to the TroubleShooter (as today). The GM can still
roll any pending target from the player list (the request core's `settle`), which is an answer with `how: "gm"`.

The automatic roll is the core's own: `actor.rollSavingThrow` / `rollAbilityCheck` / `rollSkill` / `rollToolCheck` /
`rollDeathSave` on the GM's client with `mode`, `dc` and the request's tag in its options, no dialog. A module
changes what it rolls through `rollModifiers`, `rollBonuses` and `diceReroll`, never by replacing it.

Every roll made for a request carries `midiOptions.rollRequest = { id, targetId }` where the adapter can set it
(midi's adapters always). midi's roll wrappers then know the advantage was decided already and don't apply it twice;
for a module that can't pass options, its adapter's `recognises` does the same job.

## Callers

| Today | Becomes |
|---|---|
| Activity saves and checks (`Workflow` targets' saves, `requestSaves`) | one RollRequest per use; the workflow reads RollResults |
| Trap workflow saves | the same |
| Action saves from an effect's card (`ACTION_SAVE_REQUEST`, `rollActionSave`) | kind `save`, one target |
| Over-time saves (`gmOverTimeEffect` / `localActivityOverTimeEffect`) | kind `save`; finishes the move off socketlib that StepsAndReactions-2026-11-19 planned |
| Concentration checks (`CONCENTRATION_REQUEST`) | kind `concentration` (the `concentration.check` point still sets its DC first) |
| Contests (`contestedRoll.ts`: grapple, shove, rules) | two requests, one per side (decision 5) |
| Rules engine save and check actions (`activityActions.ts` `directRoll`, the `SAVE_REQUEST` path) | kind `save` / `check` / `skill` |
| Death saves (`GMAction` `rollAbility("deathSave")`; dnd5e's turn-start prompt) | the `deathSaves` service's default provider, kind `deathSave` (its own design) |

Hooks kept, called at the same points: `midi-qol.preTargetSave` and its on-use pass (before the request is built),
and the step points around a use's saves (`use.preSave` / `use.postSave`).

## The adapters midi ships

| Adapter | Kinds | Choices | Tools | Hidden DC | Per-target mode | Answer arrives by |
|---|---|---|---|---|---|---|
| player dialog (request core, `SAVE_REQUEST`) | all | many | yes | yes | yes | the request's answer |
| chat card | save, check, skill, tool | many | yes | yes | yes | the roll message (matched by `rollRequest`) |
| Monk's TokenBar | save, check, skill | one (`save:dex`, `ability:str`, `skill:prc`) | no | yes (`showdc`) | yes | its message updates and the token's roll |
| Flash Rolls 5e | save, check, skill, tool | one | yes | to confirm | yes | `flash-rolls-5e.rollComplete` |
| Epic Rolls 5e | save, check, skill | to confirm | to confirm | yes (`showDC`) | yes | its own roll hooks |

Each module adapter moves out of `Workflow.ts` into its own file under `services/rollRequests/adapters/`, with its
request building, dispatch, answer matching and `recognises`. "To confirm" items are checked against the installed
module's API while writing its adapter; a gap only narrows its `supports`.

## Compatibility

- midi-next is unreleased: `saveRequests` is renamed `rollRequests` and its contract changes (decision on alias:
  none, unless a known module registers `saveRequests`; none found).
- `MIDI_SAVE_PROVIDERS` ids become adapter ids; stored setting values (`mtb`, `ftb`, `rer`, `chat`, …) are read as the
  matching adapter ids by a setting migration through `tools/settings-layout/table.json`.
- The GM socket action `rollAbility` (GMAction.ts, used to roll for another client) stays, and its save, check and
  death save cases build a one-target request.

## Tests

- Vitest (pure): routing (claims, settings, `supports`, fallback), deadline and late answers, result assembly.
- Quench: each caller through the player adapter and the automatic roll; a test adapter registered by the test that
  claims one target of two (split request); an adapter that fails and one that never answers (fallback, reported);
  success through `saveOutcome` for an action save and a rule's save. Monk's TokenBar, Flash Rolls and Epic Rolls
  adapters gated on their module being active.

## Size

- Roll kinds: about 150 lines in stage 1 (the registry, midi's six kinds through it, the dialog and chat card calling a
  kind's `roll`), and a test kind registered by the Quench tests. Added later instead, it would cost more: the kind
  would be a fixed union across the core and every adapter first.
- New: `services/rollRequests/` (service, core routing, automatic roll, 5 adapters), about 900 lines, much of it moved
  from `Workflow.ts` (`build*Request`, `dispatch*Saves`, `*SavingCheck`, `determineTargetRollSettings`, about 600
  lines) and `patching.ts` (`getAdvantageSource` module checks).
- Changed: the 8 callers above, `ConfigPanel` (adapter list), settings migration, `docs/surface.json`.
- Done in stages, each with its tests green: (1) the request, result, core and automatic roll with the activity-save
  caller and the player and chat adapters; (2) the module adapters; (3) the other callers.

## Open questions

1. The `deathSaves` service: designed separately (with the `lifeState` candidate from the service review: 0 HP,
   dying, dead, massive damage), after roll requests' first stage.
