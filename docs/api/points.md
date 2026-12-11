# Points

[midi-qol API](README.md) / Points

Named places to step in before something happens. `MidiQOL.interception.register(id, handlerId, handler, { priority })`; `MidiQOL.interception.list()` at run time. A use's passes (`use.<pass>`, `target.<pass>`) are declared from a table and are not listed here.

| Id | Description | Defined in |
|---|---|---|
| `concentration.check` | A concentrating creature is about to be asked to save to keep concentrating (the DC may be changed). Cancel: no save, it keeps concentrating | module/lib/creaturePoints.ts:29 |
| `deathSave.roll` | A creature is about to roll a death save. Cancel: no roll | module/lib/creaturePoints.ts:30 |
| `opportunity.provoke` | A creature leaving a hostile's reach by its own movement is about to provoke an opportunity attack. Cancel: it doesn't provoke | module/lib/creaturePoints.ts:32 |
| `reaction.spend` | A creature is about to spend its reaction, however it is spent. Cancel: it isn't spent | module/lib/creaturePoints.ts:31 |
| `rule.action` | A rule's action is about to run. A handler may change the action's values for this run (context.action) or cancel it. | module/lib/entries/engine.ts:1255 |
