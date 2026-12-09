# MidiQOL.rollRequests

[midi-qol API](../README.md) / Namespaces / rollRequests

Roll requests (saves, checks, a module's kinds): a whole request, its parts, the kinds, midi's own adapters

Defined in `midi-qol.ts:1525`

## Index

| Name | Summary |
|---|---|
| [adapters](#adapters) | midi's roll adapters, by id (no imports: settings read them at load) |
| [kind](#kind) | *no comment* |
| [kinds](#kinds) | *no comment* |
| [midiAdapter](#midiadapter) | *no comment* |
| [moduleRequest](#modulerequest) | A target's entry in a module's batch: its token and actor (Monk's TokenBar and Flash Rolls name the token, Epic Rolls the actor) and midi's advantage decision |
| [modules](#modules) | The roll modules midi's adapters ask (each one's dispatch, listeners and answer), a target's entry in their batches, a use's description for them |
| [moduleUse](#moduleuse) | A use's description for the roll modules |
| [PendingSaves](#pendingsaves) | *no comment* |
| [registerKind](#registerkind) | Register (or replace) a kind of roll |
| [request](#request) | A whole request: asked, waited for, decided. |
| [route](#route) | *no comment* |
| [send](#send) | Ask for every target's roll: each adapter once with its targets, the rest rolled automatically. |
| [settle](#settle) | Every target's result once its answer is in, its success decided by midi (saveOutcome) when the request has a DC. |
| [supports](#supports) | Whether an adapter can say a request: its kind, a choice of several, a tool, a hidden DC |
| [workflowAutoRoll](#workflowautoroll) | midi rolls it: on the owner's or a GM's client (auto, autoDialog), or here; the workflow's automatic roll |

## Functions

### kind

```ts
kind(id: string): RollKind | undefined
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` |  |

**Returns** `RollKind | undefined`

Defined in `module/services/rollRequests/kinds.ts:48`

### kinds

```ts
kinds(): string[]
```

*No comment in the source.*

**Returns** `string[]`

Defined in `module/services/rollRequests/kinds.ts:52`

### midiAdapter

```ts
midiAdapter(id: string): RollAdapter
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` |  |

**Returns** `RollAdapter`

Defined in `midi-qol.ts:1528`

### moduleRequest

```ts
moduleRequest(target: TokenOrDocument, saveDetails: AnyMutableObject): RollModuleRequest
```

A target's entry in a module's batch: its token and actor (Monk's TokenBar and Flash Rolls name the token, Epic Rolls the actor) and midi's advantage decision

**Parameters**

| Name | Type | Description |
|---|---|---|
| `target` | `TokenOrDocument` | the target that saves |
| `saveDetails` | `AnyMutableObject` | the target's save details; its advantage and disadvantage are sent |

**Returns** `RollModuleRequest`

Defined in `module/services/rollRequests/modules.ts:79`

### moduleUse

```ts
moduleUse(workflow: Workflow): RollModuleUse
```

A use's description for the roll modules

**Parameters**

| Name | Type | Description |
|---|---|---|
| `workflow` | `Workflow` |  |

**Returns** `RollModuleUse`

Defined in `module/services/rollRequests/modules.ts:36`

### registerKind

```ts
registerKind(id: string, kind: RollKind): () => void
```

Register (or replace) a kind of roll

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` |  |
| `kind` | `RollKind` |  |

**Returns** `() => void`

Defined in `module/services/rollRequests/kinds.ts:43`

### request

```ts
request(request: RollRequest, context?: Partial<RollRequestContext>): Promise<RollResult[]>
```

A whole request: asked, waited for, decided. For callers with no workflow (a rule's save, an action save).

**Parameters**

| Name | Type | Description |
|---|---|---|
| `request` | `RollRequest` | the request |
| `context?` | `Partial<RollRequestContext>` | as requestRolls'; `listen` defaults to hooks removed when every answer is in. Default `{}` |

**Returns** `Promise<RollResult[]>`

Defined in `module/services/rollRequests/service.ts:113`

### route

```ts
route(request: RollRequest, adapters: ReadonlyMap<string, RollAdapter>, claimed: (id: string, adapter: RollAdapter, target: RollTarget) => boolean): Routed
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `request` | `RollRequest` | the request |
| `adapters` | `ReadonlyMap<string, RollAdapter>` | the available adapters, by id (claims are asked in this order) |
| `claimed` | `(id: string, adapter: RollAdapter, target: RollTarget) => boolean` | whether an adapter claims a target (a failing claim is the caller's to report: false here) |

**Returns** `Routed`

Defined in `module/services/rollRequests/route.ts:33`

### send

```ts
send(request: RollRequest, context: RollRequestContext): RollAnswer[]
```

Ask for every target's roll: each adapter once with its targets, the rest rolled automatically. Answers come back in the request's target order.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `request` | `RollRequest` | the request, one per use |
| `context` | `RollRequestContext` | `listen` for hooks heard until every answer is in; `autoRoll` the caller's own automatic roll |

**Returns** `RollAnswer[]`

Defined in `module/services/rollRequests/service.ts:63`

### settle

```ts
settle(request: RollRequest, answers: RollAnswer[]): Promise<RollResult[]>
```

Every target's result once its answer is in, its success decided by midi (saveOutcome) when the request has a DC. A target's request card goes as soon as its own answer is in.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `request` | `RollRequest` |  |
| `answers` | `RollAnswer[]` |  |

**Returns** `Promise<RollResult[]>`

Defined in `module/services/rollRequests/service.ts:89`

### supports

```ts
supports(support: AdapterSupport, request: RollRequest): boolean
```

Whether an adapter can say a request: its kind, a choice of several, a tool, a hidden DC

**Parameters**

| Name | Type | Description |
|---|---|---|
| `support` | `AdapterSupport` |  |
| `request` | `RollRequest` |  |

**Returns** `boolean`

Defined in `module/services/rollRequests/route.ts:10`

### workflowAutoRoll

```ts
workflowAutoRoll(workflow: Workflow): (target: RollTarget) => Promise<AdapterAnswer>
```

midi rolls it: on the owner's or a GM's client (auto, autoDialog), or here; the workflow's automatic roll

**Parameters**

| Name | Type | Description |
|---|---|---|
| `workflow` | `Workflow` |  |

**Returns** `(target: RollTarget) => Promise<AdapterAnswer>`

Defined in `module/services/rollRequests/adapters.ts:232`

## Variables

### adapters

```ts
adapters: { readonly player: "midi-qol.player"; readonly chat: "midi-qol.chat"; readonly monks: "midi-qol.monks-tokenbar"; readonly flash: "midi-qol.…
```

midi's roll adapters, by id (no imports: settings read them at load)

Defined in `module/services/rollRequests/ids.ts:2`

### modules

```ts
modules: { monks: RollModule & { answer(waits: PendingSaves, message: ChatMessage<"base" | ModuleSubType | "midi-qol.damage" | "midi-qol.note">, upd…
```

The roll modules midi's adapters ask (each one's dispatch, listeners and answer), a target's entry in their batches, a use's description for them

Defined in `midi-qol.ts:1530`

### PendingSaves

```ts
PendingSaves: class PendingSaves
```

*No comment in the source.*

Defined in `module/services/rollRequests/pending.ts:37`
