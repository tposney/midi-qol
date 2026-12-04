# MidiQOL.turnEvents

[midi-qol API](../README.md) / Namespaces / turnEvents

Handlers for combat turn and round events (turn start and end, round start and end, combat start and end, rewind), raised once on core's active GM.

Defined in `module/lib/turnEvents.ts:150`

## Index

| Name | Summary |
|---|---|
| [events](#events) | *no comment* |
| [handlers](#handlers) | *no comment* |
| [off](#off) | *no comment* |
| [on](#on) | MidiQOL.turnEvents: add (or replace, by id) a handler for a event; returns the function that removes it |

## Functions

### handlers

```ts
handlers(eventId: TurnEventName): string[]
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `eventId` | `TurnEventName` |  |

**Returns** `string[]`

Defined in `module/lib/turnEvents.ts:154`

### off

```ts
off(eventId: TurnEventName, id: string): boolean
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `eventId` | `TurnEventName` |  |
| `id` | `string` |  |

**Returns** `boolean`

Defined in `module/lib/turnEvents.ts:153`

### on

```ts
on(eventId: TurnEventName, id: string, handler: EventHandler<TurnEvent>, options?: HandlerOptions): () => void
```

MidiQOL.turnEvents: add (or replace, by id) a handler for a event; returns the function that removes it

**Parameters**

| Name | Type | Description |
|---|---|---|
| `eventId` | `TurnEventName` | the turn event's name (one of TURN_EVENTS); an unknown one is warned about |
| `id` | `string` | the handler's id, unique per event |
| `handler` | `EventHandler<TurnEvent>` | called with the event: its combat, combatant, token, actor, round and turn |
| `options?` | `HandlerOptions` | `priority`: its place in the order handlers run; `detached`: started, not waited for; `uncapped`: waited for however long it takes. Default `{}` |

**Returns** `() => void`

Defined in `module/lib/turnEvents.ts:144`

## Variables

### events

```ts
events: readonly ["enterCombat", "combatStart", "roundStart", "turnStart", "turnEnd", "roundEnd", "rewind", "exitCombat", "combatEnd"]
```

*No comment in the source.*

Defined in `module/lib/turnEventsCore.ts:12`
