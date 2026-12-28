# Object stand-ins and non-creature actors

Decided 2026-12-29.

## What a stand-in is

A door, tile or other object is attacked through a hidden token that stands in for it. Since 2026-12-29 the stand-in
is its own actor type (`midi-qol-world.standIn`, Midi QOL World's `genericActions/standInActor.ts`), not an NPC:

- built on dnd5e's common actor data with AC, hit points and damage traits, so attack rolls, dnd5e's damage
  calculation and the damage card work unchanged;
- `system.isCreature` is false. dnd5e's own test is whether an actor's data class is built on its creature class, so
  dnd5e gives a stand-in no Bloodied and does not let it block movement;
- `system.standsFor` is the object's uuid, and `system.rulesDocument` is that document.

No token flag marks a stand-in (the old `flags.midi-qol.standInFor` is gone).

## How midi decides

Two helpers in `lib/rulesDocument.ts`, read from the actor's data only:

- `isObjectStandIn(actor)`: the actor is not a creature and its data names a rules document. Such an actor gets no
  wounded or dead marker (`patching.ts` processWoundedStatus), is a valid target only in an explicit target list or
  for a use that can target objects, and when hidden is still sensed where its place is seen (`utils.ts`
  isValidTarget, _canSenseModes).
- `rulesDocumentOf(actor)`: the document whose rules the actor runs: the one its data names, else the actor itself.
  The rule engine collects that document's rules as the object's own (`engine.ts` standInObjectEntries); their
  limits are counted on the object. `actor.rulesDocument` is the same answer as a getter.

Any module can give an actor type of its own the same two properties.

## Vehicles: left as they are (to review)

dnd5e counts only characters and NPCs as creatures. A vehicle is also "not a creature" (it has hit points, AC and
damage traits; groups, encounters and factions have none). By the rules a vehicle is an object, so a plain "not a
creature" test would be defensible. It was not used, because it would change behaviour for anyone using midi with
vehicles:

- vehicles would stop getting midi's wounded and dead markers;
- vehicles would stop being picked up by scans for creatures (nearby creatures, flanking, auras) and by areas and
  uses that affect "each creature".

So midi's object handling asks for both: not a creature, and a named rules document. Vehicles name none and are
treated as before. If this is revisited, the change is in `isObjectStandIn` only; check `Workflow.ts`'s existing
vehicle branch in the hit handling and what dnd5e's vehicle sheet shows for a destroyed vehicle first.
