# MidiQOL.deferred

[midi-qol API](../README.md) / Namespaces / deferred

Deferred (readied) uses: ready one, paying its cost now; list, release with targets, or drop them

Defined in `midi-qol.ts:601`

## Index

| Name | Summary |
|---|---|
| [drop](#drop) | *no comment* |
| [list](#list) | The uses readied now. |
| [matches](#matches) | *no comment* |
| [offer](#offer) | Ask the readier's owner whether to release now; released at the creature (or the prompt's targets) |
| [readier](#readier) | The readier's token: its card's speaker, else the actor's |
| [ready](#ready) | Ready an activity: its use pays its cost and waits. |
| [release](#release) | Release a readied use with its targets (token document uuids): run where the use runs |
| [watchesTriggers](#watchestriggers) | A provider watches readied uses' triggers (the deferredTriggers service: midi's by default) |

## Functions

### drop

```ts
drop(id: string, options?: { refund?: boolean }): Promise<string | undefined>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` |  |
| `options?` | `{ refund?: boolean }` | Default `{}` |

**Returns** `Promise<string | undefined>`

Defined in `module/lib/deferred.ts:163`

### list

```ts
list(filter?: { actor?: Actor.Implementation }): DeferredUse[]
```

The uses readied now.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `filter?` | `{ actor?: Actor.Implementation }` | `actor`: only that actor's readied uses. Default `{}` |

**Returns** `DeferredUse[]`

Defined in `module/lib/deferred.ts:68`

### matches

```ts
matches(trigger: DeferredTrigger, readier: TokenDocument.Implementation, subject: TokenDocument.Implementation): boolean
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `trigger` | `DeferredTrigger` |  |
| `readier` | `TokenDocument.Implementation` |  |
| `subject` | `TokenDocument.Implementation` |  |

**Returns** `boolean`

Defined in `module/lib/deferredTriggers.ts:76`

### offer

```ts
offer(use: DeferredUse, subject: TokenDocument.Implementation | undefined, reason: string, options?: { awaitUse?: boolean, on?: DeferredTriggerOn, item?: string, attacked?: string }): Promise<boolean>
```

Ask the readier's owner whether to release now; released at the creature (or the prompt's targets)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `use` | `DeferredUse` | the readied use |
| `subject` | `TokenDocument.Implementation \| undefined` | the triggering creature's token: the target when released, unless the prompt chose others |
| `reason` | `string` | what happened, given to the prompt |
| `options?` | `{ awaitUse?: boolean, on?: DeferredTriggerOn, item?: string, attacked?: string }` | `awaitUse`: wait for the released use to finish (up to a minute); `on`, `item`: the trigger and item name given to the prompt. Default `{}` |

**Returns** `Promise<boolean>`

Defined in `module/lib/deferredTriggers.ts:120`

### readier

```ts
readier(use: DeferredUse): TokenDocument.Implementation | undefined
```

The readier's token: its card's speaker, else the actor's

**Parameters**

| Name | Type | Description |
|---|---|---|
| `use` | `DeferredUse` | the readied use |

**Returns** `TokenDocument.Implementation | undefined`

Defined in `module/lib/deferredTriggers.ts:70`

### ready

```ts
ready(activity: Activity, options?: DeferredOptions & { midiOptions?: Record<string, unknown>, usage?: Record<string, unknown>, dialog?: Record<string, unknown>, message?: Record<string, unknown> }): Promise<string | undefined>
```

Ready an activity: its use pays its cost and waits. Resolves to its id (card uuid) once readied, undefined if it never was

**Parameters**

| Name | Type | Description |
|---|---|---|
| `activity` | `Activity` | the activity to ready |
| `options?` | `DeferredOptions & { midiOptions?: Record<string, unknown>, usage?: Record<string, unknown>, dialog?: Record<string, unknown>, message?: Rec…` | the DeferredOptions kept with the use (`lapse` defaults to turnStart); `midiOptions`, `usage`, `dialog`, `message`: passed to completeActivityUse. Default `{}` |

**Returns** `Promise<string | undefined>`

Defined in `module/lib/deferred.ts:109`

### release

```ts
release(id: string, options?: { targets?: string[], reaction?: boolean }): Promise<string | undefined>
```

Release a readied use with its targets (token document uuids): run where the use runs

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` | the readied use's id (its card's uuid) |
| `options?` | `{ targets?: string[], reaction?: boolean }` | `targets`: token document uuids replacing the use's targets; `reaction`: false releases without needing or spending the reaction. Default `{}` |

**Returns** `Promise<string | undefined>`

Defined in `module/lib/deferred.ts:134`

## Variables

### watchesTriggers

```ts
watchesTriggers: boolean
```

A provider watches readied uses' triggers (the deferredTriggers service: midi's by default)

Defined in `midi-qol.ts:604`
