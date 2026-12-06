# World facts from document operations (plan)

Status: plan, for review. Follows the network work of 2026-12-06 (world facts sent only where a handler runs,
dbdcc44c; cues carried on card writes, 13e1906c / 96eabab3).

## Goal

Every client raises a world fact itself, from the document operation that records the event (an actor update, a
chat message created or updated), the client that caused it included. Nothing is sent for a fact: no query, no
reply, no announcement. Where the operation's data doesn't hold everything a fact says, midi puts the rest in the
operation's options (guiding options), which every client receives with the operation.

Today a relayed fact costs a user query and a reply per recipient (tens of ms each), and clients announce their
handlers to each other on connect and on change. A use of a GM creature now sends no facts; a player's use sends
the GM those it handles.

## Principles

1. **One derivation, everywhere.** A fact is derived by the same code on every client, from the operation's hook
   (`updateActor`, `createChatMessage`, `updateChatMessage`, ...). The originating client no longer raises relayed
   facts directly: it derives them from its own operation like the others. No second code path to drift.
2. **Lazy.** A client derives a fact only if it has a handler for it (any place). Placement (`gm`, `owner`, `user`,
   `all`) then decides, as now, whether that handler runs on this client.
3. **Transitions, not writes.** Card writes can be merged (several steps in one write), so a derivation reads what
   changed (the update's `changes` and guiding options), and one operation can yield several facts, in order.
4. **Guiding options** (`options.midiFacts`, one namespace) say what the data can't:
   - *markers*: a fact happened at this operation (needed where the data alone is ambiguous, e.g. a use's attack
     completion point, which comes after the attack section is written and after its hooks may have changed it);
   - *supplements*: payload the document doesn't hold (damage by type, unclamped amount, source message; a use's
     earlier ids and quiet profile; whether a use casts its spell);
   - *suppress*: an operation that must not yield facts (undo, a rebuilt use's restore writes, GM edits).
5. **Same carrier as cues.** A marker or supplement raised between writes waits for the document's next write and
   rides its options; the cue carrier (lib/cues.ts: held per card, taken by utils `_updateAction`) becomes a general
   operation carrier for cues and fact markers. With no write in time, see Fallback.
6. **Public contract unchanged.** `MidiQOL.facts.register/once/next/list`, the fact ids and payload shapes stay as
   they are. Only where and when a fact is raised changes (see Consequences).

## Fact by fact

| Fact | Derived from (every client) | In the data | Guiding options |
|---|---|---|---|
| `creature.hp.changed` | `updateActor` (dnd5e's previous hp in the options) | all | none (as now) |
| `concentration.started` / `ended` | concentration effect created / deleted | all | none (as now) |
| `creature.damaged` / `healed` / `tempHealed`, set directly | `updateActor`, no `applied` marker | all | none (as now) |
| `creature.damaged` / `healed` / `tempHealed`, through `applyDamage` | `updateActor` of the application | hp before/after (clamped) | supplement replacing today's `midiDamageApplied: true`: `{ amount, types, temp, messageUuid }` from `calculatedDamage` (damage/application.ts already stamps the actor update's options) |
| `activity.used` | `createChatMessage` of a usage card | `system.activity` (uuid, type), `system.item` (uuid), speaker actor, author | none |
| `spell.cast` | the same usage card | `system.item.type`, `system.level`, `system.scaling` | marker `casts` (the workflow's `isCasting`: not an area's, a tick's or a follow-up's use) |
| `attack.rolled` | an attack roll added to a card (`updateChatMessage`, a roll whose type is attack) or dnd5e's attack roll message created | the roll's total, the card's item and activity | none |
| `use.attackRolled` | `updateChatMessage` of the use card | rolls, `state.isCritical` / `isFumble`, records (targets, hit, failed saves) | marker at the completion point (`attackRollComplete`, after its hooks; not when aborted), supplement `ids`, `quiet` |
| `use.damageRolled` | as above | damage rolls, records | marker at `damageRollComplete`, supplements as above |
| `use.completed` | as above | records | marker at `rollComplete` |
| `use.ended` | as above | `progress.finished`, records | marker at the end, with `aborted` |
| `concentration.rolled` | the save's roll message created (a concentration save) | total, target (DC), success | none |
| `deathSave.rolled` | the death save's roll message, with the actor update of its counts | total, critical, fumble, counts after | supplement `outcome` (three failures, three successes, a natural 20) when the counts don't show it |

`creature.dropped` and `rule.action.ran` are local facts today and stay so.

## Fallback: no operation

A roll or use made without any chat message (`create: false`) leaves nothing to observe, and a marker whose
document isn't written again in time has no carrier. Proposed: the originating client broadcasts the fact once on
midi's socket with no reply (one frame out, one in per client), and each client applies placement. Rare; measured
in the perf runs (a count of fallback sends per use, expected 0 for the scenarios).

## What goes

- `relayed`, `tell`, `others`, `reaches` for recipients, `receiveWorldFact`, the `midiWorldFact` query.
- The fact announcer (`factListeners`, lib/announced.ts's use for facts) and `factPlacesHeard`.
- `setFactRuleRecipients` and the rules bridge's recipient code: the bridge handler runs where the fact is derived,
  and its `mine` filter keeps the rules of creatures this client is responsible for, as now.
- `DAMAGE_APPLIED_OPTION: true` becomes the damage supplement.

## Consequences

- **When a fact is raised on the originating client:** at its operation (the card write carrying its marker, the
  actor update) rather than at the step. Facts are already delivered after the event and can't change it; handlers
  narrowed to a use (`about: { use }`) still match (the supplement carries the use's earlier ids).
- **Order:** on every client, facts come in the order their operations arrive (the server orders one client's
  operations; the markers within one write keep their order). Facts from different documents (an actor update and
  a card write) are ordered by their operations, as every client sees them.
- **`userId`:** the operation's user (who caused it), as today for each fact (the applying client for damage, the
  use's client for use facts).
- **A client joining mid-use** misses earlier operations' facts; facts are after the event, so nothing waits on them.
- **Third-party handlers** registered on one client only still get the fact (every client derives it); their place
  decides where they run.

## Stages

1. **Before: baseline.** perf runs on midi-next at the current commit, matched modules, empty chat logs, targets
   pinned (tools/cdp/perf/perf.mjs, as in reference_perf_comparison): GM and player scenarios, 20 uses, profiles.
   Kept as the "before" result file. The breakdown records the fact queries per use (`midiWorldFact`).
2. **The operation carrier:** lib/cues.ts's card carrier generalised to any document operation and to fact markers
   (cues unchanged); `options.midiFacts` namespace; the derivation registry (fact id → hook, derive(operation,
   changes, options) → payloads), lazy by local handlers.
3. **Damage facts** from actor updates with the supplement; `onApplyDamage`'s relay removed.
4. **Use facts** by markers on card writes (completion points and the end); `raiseUseFact` sets markers instead of
   telling.
5. **Activity, spell and attack facts** from chat message creates and updates.
6. **Concentration and death saves** from their roll messages (and the actor update), the supplement for the death
   save's outcome.
7. **Fallback** broadcast for no-operation cases; **removal** of the relay, the announcer and the recipient code.
8. **After: comparison.** The same perf runs as stage 1 on the new commit, compared (compare.mjs --detail):
   messages per use by kind (fact queries expected 0), elapsed, CPU per tab, server CPU. Also a player-to-GM
   scenario (a player's use whose facts the GM handles) and a scenario with two players, where the saving grows
   with each client.

## Tests

- 205 (world facts): every fact's payload as derived matches what it was before (the existing assertions, run on
  the originating client), and a merged card write yields its facts in order.
- 124.10/124.11 rewritten: no `midiWorldFact` query at all; Player2's client derives `creature.damaged` (with its
  types) from the actor update; a GM use's facts are derived on Player2's client too, its handlers placed as before.
- 210 (rules on facts): rules on a nearby player creature run on the player's client from the derived fact.
- New: a roll made without a message is broadcast once (fallback); an undo's writes yield no use facts (suppress).
- vitest: the derivation functions (operation + options → payloads) as pure functions.

## Open questions

1. Rolls and uses made without a chat message: broadcast (proposed), or a fact only on the client that rolled?
2. Should the cue carrier and the fact markers share one option namespace (`options.midi`: `{ cues, facts }`)?
3. Third-party code that today raises nothing but reads `MidiQOL.facts` stays as is; any module relying on the
   announcer's query (none known) would lose it.
