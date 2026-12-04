# MidiQOL.interception

[midi-qol API](../README.md) / Namespaces / interception

Step in at a named point before something happens: its context says what may change (api/contracts.ts)

Defined in `midi-qol.ts:352`

## Index

| Name | Summary |
|---|---|
| [list](#list) | *no comment* |
| [once](#once) | Step in at a point once (MidiQOL.interception.once): removed as it runs; what it returns removes it before then |
| [ownerHandlers](#ownerhandlers) | By user: the target points their client has said it answers as an owner (MidiQOL.interception.ownerHandlers) |
| [register](#register) | Step in at a point (MidiQOL.interception.register); what it returns steps out |
| [useOrder](#useorder) | Where midi's own handlers sit on every point of a use (higher first) |

## Functions

### list

```ts
list(): Declared[]
```

*No comment in the source.*

**Returns** `Declared[]`

Defined in `module/api/contracts.ts:320`

### once

```ts
once(point: string, handler: Interceptor<C>, options?: PointOptions & OnceOptions): () => void
```

Step in at a point once (MidiQOL.interception.once): removed as it runs; what it returns removes it before then

**Parameters**

| Name | Type | Description |
|---|---|---|
| `point` | `string` | the point's id |
| `handler` | `Interceptor<C>` | called with the point's context, and waited for |
| `options?` | `PointOptions & OnceOptions` | as register's, and `timeout`: milliseconds after which a handler that hasn't run is dropped. Default `{}` |

**Returns** `() => void`

Defined in `module/api/contracts.ts:275`

### ownerHandlers

```ts
ownerHandlers(): Record<string, string[]>
```

By user: the target points their client has said it answers as an owner (MidiQOL.interception.ownerHandlers)

**Returns** `Record<string, string[]>`

Defined in `module/lib/targetPlaces.ts:86`

### register

```ts
register(point: string, id: string, handler: Interceptor<C>, options?: PointOptions): () => void
```

Step in at a point (MidiQOL.interception.register); what it returns steps out

**Parameters**

| Name | Type | Description |
|---|---|---|
| `point` | `string` | the point's id |
| `id` | `string` | the handler's id; registering it again replaces the handler |
| `handler` | `Interceptor<C>` | called with the point's context, and waited for |
| `options?` | `PointOptions` | `priority`: higher runs first; `on`: the client that runs it for a placed point (default: the one running the point); `about`: the roles it is narrowed to. Default `{}` |

**Returns** `() => void`

Defined in `module/api/contracts.ts:265`

## Variables

### useOrder

```ts
useOrder: Readonly<{ readonly onUse: 400; readonly rules: 300; readonly cues: 200; readonly hooks: 100; }>
```

Where midi's own handlers sit on every point of a use (higher first)

Defined in `module/steps/usePoints.ts:30`
