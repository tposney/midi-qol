# Combat service: initiative requests and turn notices (assessed, 2026-12-31)

Status: **not planned.** Assessed while reviewing Roll Call's integration; Tim's view: not worth doing for now. Kept so
the analysis isn't repeated if a second module or a table's need brings it back.

## The question

Should midi-next own what happens when a combat is created or started (how users are asked for initiative, how it is
rolled) and when the turn advances (what users are shown), as services modules plug into?

It came up because Roll Call takes these over itself: its Initiative suite replaces `Combat#startCombat` by
assignment on the prototype (a "Begin Encounter" dialog asking for initiative) and its Reminders suite shows turn
banners, sounds and panning. None of that follows midi's choices; midi's turn order HUD choice switches only Roll Call's
dock.

## What already exists

**midi-next**
- Turn events (`lib/turnEvents.ts`, ~250 lines): combat start, round start and end, turn start and end, joining and
  leaving, rewind, combat end. They ride core's combat lifecycle on the active GM, after dnd5e's use recovery and before
  core's effect expiry; handlers are ordered, isolated, capped in time, or detached when they ask a player. Over-time
  effects, the economy's resets, deferred triggers, legendary actions, "taken since your turn" and rule events use them.
- Initiative: only the optional automatic reroll (`patching.ts`, a libWrapper wrapper on `startCombat` and
  `nextRound`).
- Turn presentation: the turn checklist (`apps/ChecklistPanel.ts`: opens for a player's creature at turn start, a user
  setting, stands down when midi's hub is the combat HUD), the hub, the HUD roles (combat, party, turn order).

**dnd5e 6.1.2**
- `Combat5e`: Roll All / Roll NPCs skip combatants with initiative; `rollInitiative` asks once per group (the
  *initiative group roll* setting, before the combat starts) and recovers uses on initiative, combat start and end,
  round start, turn start and end.
- The player's roll dialog (`Actor#rollInitiativeDialog`) with advantage and bonuses; the tracker's button uses it.
- Settings: Dex tiebreaker, initiative score instead of a roll (everyone or NPCs), group roll, group combatants;
  encounter placement can add tokens to the combat and roll their initiative.
- Request cards (`type: "request"`, `CONFIG.DND5E.requests`): rest, save, skill. **No initiative handler**, but the
  config takes new handlers.
- Nothing prompts players for initiative when a combat is created or started; no turn notice.

**dnd5e's plans** (GitHub, checked 2026-12-31): the 6.2.0 milestone has two combat bug fixes (#7538 linked tokens of one
actor each rolling initiative; #2090 the tracker's roll not forwarding the event). No open request for initiative
prompts or turn notices; the nearest is #6392 (prompting lair actions on initiative counts).

**Modules** that do parts of it: Roll Call (initiative dialog and request cards, reminders, VS screen), Monk's TokenBar
(initiative requests), the DAS HUD (an initiative strip as midi's turn order HUD).

## The two pieces

### 1. Combat start and initiative

- An `initiative` roll kind (dnd5e's initiative roll, its groups).
- At combat start, and when a combatant joins, one roll request for every combatant without initiative, routed as
  saves are: the player's dialog, a module's adapter (Roll Call's cards already have an initiative row type), or midi
  rolling it. A setting for who is asked (players only; NPCs too, rolled by the GM). Optionally: don't start until
  everyone has rolled.
- Results written through `Combat5e#rollInitiative`'s rules (groups, scores), not set by midi.
- dnd5e's request card with a registered `initiative` handler could be the ask, rather than a UI of midi's.
- A single `combatStart` service (midi's default: core's behaviour) so modules register instead of each patching
  `startCombat` (today Roll Call assigns it, midi wraps it with libWrapper).

What it adds: one owner of combat start; the roll-request route's deadlines, GM takeover, adapters and fast-forward for
initiative; midi's roll rules on every route. Against: core and dnd5e already give "Roll All", "Roll NPCs" and a roll
button, enough for most tables; it isn't midi's core job (a use done right); midi-next is already too big, so it would
belong in a companion module with only the kind and the service in midi.

| Part | Lines |
|---|---|
| `initiative` kind | ~25 |
| Caller (extend the `startCombat` wrapper, combatant joins, results, groups) | ~80–120 |
| Setting and choices | ~20, plus lang keys |
| `combatStart` service | ~40 |
| Tests | ~100 |

About 250–350 lines and tests; a little less with dnd5e's request card as the ask.

### 2. Turn advance

The automation is turn events, with interception points for modules; a replaceable pipeline (expiry, resets,
over-time effects as swappable steps) is not worth it: their order is the hard part. What's missing is only a choice of
what shows a player their turn: a `turnNotice` single service with the checklist as midi's default, replaceable by a
module's notice (Roll Call's reminders) or none. ~40–60 lines and a few tests; low value until a second module needs it.

## If it is picked up

- Check dnd5e's changelog first: an initiative request handler in dnd5e would replace most of piece 1.
- Coordinate with Roll Call: its initiative request cards and reminders would become providers, and it should wrap
  `startCombat` with libWrapper (untested today with midi's automatic reroll on).
- The checklist and a module's turn banner open at the same moment for the same players; until a `turnNotice` choice
  exists, a module should say so in its settings.
