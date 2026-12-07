# World facts carried on document operations (plan)

Status: decided 2026-12-06, built (c9cd1444, lib/carried.ts). Follows the network work of 2026-12-06 (world facts sent only where a
handler runs, dbdcc44c; cues carried on card writes, 13e1906c / 96eabab3). An earlier version of this plan had every
client derive facts from the documents; carrying the payload was chosen instead (less code, no second way of building
a fact, no change where the fact happens).

## Goal

A world fact known only to the client where it happened (damage applied, an attack rolled, an activity used, a use's
facts, a concentration or death save) is still raised there, as now, and reaches the other clients with a document
operation they receive anyway: its payload rides that operation's options. No query, no reply, no announcement.
Today each such fact costs a user query and a reply per client that announced a handler for it.

## How

- **One namespace** on operation options: `options["midi-qol"] = { cues, facts }` (cues move there from
  `options.midiCues`). `facts` is a list of `{ id, payload }`, in the order raised.
- **The carrier** (lib/carried.ts, from lib/cues.ts's card carrier): what is raised between writes waits for its
  document's next write and rides it (utils `_updateAction` takes it); each kind (cues, facts) says what goes in the
  options and what to do when no write comes in time. Facts wait at most 1 s, then go by the fallback.
- **Receiving:** every client, on the operation's hook (`updateChatMessage`, `updateActor`), raises the facts in the
  options that another user's operation carried. A client raises a fact only where it has a handler (the fact's
  `raise` already returns at once without one); placement (`gm`, `owner`, `user`, `all`) decides as now.
- **Fallback:** a fact with no operation to ride (or whose write didn't come or wasn't made) goes on midi's socket,
  one broadcast, no reply.
- **What is worth carrying:** a fact is carried or sent only if this client has a handler for it (handlers come
  from the same code and world settings on every client), and a use's end always (it drops what waits on the use).

## Fact by fact

| Fact | Raised (as now) | Rides |
|---|---|---|
| `creature.damaged` / `healed` / `tempHealed` through `applyDamage` | `dnd5e.applyDamage`, on the applying client | the actor update: the payload is built and attached where midi stamps every application (`preApplyDamage`, the damage types already calculated), replacing `midiDamageApplied: true`; if no update is made (nothing changed), the fallback |
| `creature.hp.changed`, `concentration.started` / `ended`, damage set directly | every client, from the actor update or the effect (as now) | nothing (not carried) |
| `attack.rolled` | `dnd5e.rollAttack` | the use card's next write (`Workflow.workflowFor`), else the fallback |
| `activity.used`, `spell.cast` | `dnd5e.postUseActivity` | the usage card's next write, else the fallback |
| `use.attackRolled` / `damageRolled` / `completed` / `ended` | the step's completion point | the use card's next write |
| `concentration.rolled`, `deathSave.rolled` | dnd5e's roll hooks, after their message and before the death save's update | the fallback (their operations happen before the hook or take no options) |

`creature.dropped` and `rule.action.ran` are local facts and stay so.

## What goes

- The relay's recipients (`others`, the rules bridge's `setFactRuleRecipients` / `factRuleRecipients`), the
  `midiWorldFact` query and its handler, `factPlacesHeard`, the announcer's fact channel (`factListeners`).
- lib/announced.ts stays: target points' owner handlers keep their channel (interception run on the target's client
  during the use; can be registered on one client only; spares the query and wait when nobody has one).

## Consequences

- On the client where a fact happens nothing changes. Other clients get it when its operation arrives (the card's
  next write, the actor update), or with the fallback broadcast.
- Every client now gets every carried fact; a client with no handler drops it at once.
- Payloads ride operations being sent anyway: bandwidth, not messages. The perf breakdown reports the size of the
  `midi-qol` option per use (cues and facts), to keep an eye on it.

## Stages

1. **Before:** the perf scenarios on the current commit (matched modules, empty chat logs, targets pinned; with the
   option size measured), kept as the baseline.
2. The carrier generalised (cues and facts, the `midi-qol` namespace); cues moved onto it unchanged.
3. Facts carried as above; the fallback; the relay, the fact announcer channel and the recipient code removed.
4. Tests: 205 / 210 unchanged (facts where they happen); 124.10 (no fact query to the player), 124.11 rewritten (no
   query; Player2's client raises `creature.damaged` with its types from the actor update); new: Player2's client
   gets a GM use's use facts with the card's writes, in order; a concentration save reaches it by the fallback.
5. **After:** the same perf runs, compared with the baseline (messages by kind, fact queries expected 0, option size,
   elapsed, CPU).
