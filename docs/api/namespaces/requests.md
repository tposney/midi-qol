# MidiQOL.requests

[midi-qol API](../README.md) / Namespaces / requests

*No comment in the source.*

Defined in `midi-qol.ts:497`

## Index

| Name | Summary |
|---|---|
| [answerForm](#answerform) | On the asked client: the hub's inline choice when offered, else the dialog with the request's countdown, closed when the request is answered for them; the answer, or null (closed, answered elsewhere). |
| [ask](#ask) | Ask `user` and hold the request. |
| [askOwner](#askowner) | The answer of the actor's owner (or `ask.user`): the reader's value (or an inline choice's), null when the dialog was closed, the fallback on a time-out or with no one to ask, a GM's choice from the player list |
| [for](#for) | *no comment* |
| [held](#held) | *no comment* |
| [incoming](#incoming) | What this client is being asked now, oldest first (the hub's inbox) |
| [pause](#pause) | Pause or resume a request this client holds (the requester's own pause), telling the asked client. |
| [registerForm](#registerform) | *no comment* |
| [registerHandler](#registerhandler) | What the asked client runs for a request of `type`: its return value answers the request. |
| [settle](#settle) | Settle a request this client holds (a GM's answer from a module's own UI). |
| [unregisterHandler](#unregisterhandler) | *no comment* |

## Functions

### answerForm

```ts
answerForm(spec: FormSpec, request?: IncomingRequest): Promise<unknown>
```

On the asked client: the hub's inline choice when offered, else the dialog with the request's countdown, closed when the request is answered for them; the answer, or null (closed, answered elsewhere). Without a request: just the dialog.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `spec` | `FormSpec` | the form |
| `request?` | `IncomingRequest` | the incoming request it answers |

**Returns** `Promise<unknown>`

Defined in `module/lib/askOwner.ts:86`

### ask

```ts
ask(user: User.Implementation, spec: AskSpec<T>): MidiRequest<T>
```

Ask `user` and hold the request. Settles with the user's answer, a GM's choice from the player list, the fallback when the deadline passes, or the fallback when the user leaves (kept for the GM instead, with choices and the *GM answers for players* setting on).

**Parameters**

| Name | Type | Description |
|---|---|---|
| `user` | `User.Implementation` | the user asked |
| `spec` | `AskSpec<T>` | the request: its handler type and data, deadline, fallback, and what a GM can answer with |

**Returns** `MidiRequest<T>`

Defined in `module/lib/requests.ts:87`

### askOwner

```ts
askOwner(actor: Actor.Implementation | null | undefined, ask: OwnerAsk<T>): Promise<T | null>
```

The answer of the actor's owner (or `ask.user`): the reader's value (or an inline choice's), null when the dialog was closed, the fallback on a time-out or with no one to ask, a GM's choice from the player list

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actor` | `Actor.Implementation \| null \| undefined` | the creature asked about (its player answers, else the preferred GM) |
| `ask` | `OwnerAsk<T>` | the form, and the request's deadline, fallback and GM choices |

**Returns** `Promise<T | null>`

Defined in `module/lib/askOwner.ts:65`

### for

```ts
for(actorUuid: string): MidiRequest<unknown>[]
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `actorUuid` | `string` |  |

**Returns** `MidiRequest<unknown>[]`

Defined in `module/lib/requests.ts:148`

### held

```ts
held(): MidiRequest<unknown>[]
```

*No comment in the source.*

**Returns** `MidiRequest<unknown>[]`

Defined in `module/lib/requests.ts:144`

### incoming

```ts
incoming(): IncomingRequest[]
```

What this client is being asked now, oldest first (the hub's inbox)

**Returns** `IncomingRequest[]`

Defined in `module/lib/requests.ts:323`

### pause

```ts
pause(id: string, paused: boolean): boolean
```

Pause or resume a request this client holds (the requester's own pause), telling the asked client.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` | the held request's id |
| `paused` | `boolean` | true pauses its deadline, false resumes it |

**Returns** `boolean`

Defined in `module/lib/requests.ts:349`

### registerForm

```ts
registerForm(id: string, reader: OwnerFormReader): void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` |  |
| `reader` | `OwnerFormReader` |  |

**Returns** `void`

Defined in `module/lib/askOwner.ts:22`

### registerHandler

```ts
registerHandler(type: string, handler: RequestHandler): void
```

What the asked client runs for a request of `type`: its return value answers the request.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `type` | `string` | the request type it answers (an AskSpec's `type`); registering again replaces the handler |
| `handler` | `RequestHandler` | given the request's data and the incoming request (its countdown, claim) |

**Returns** `void`

Defined in `module/lib/requests.ts:39`

### settle

```ts
settle(id: string, value: unknown, how?: SettledHow): boolean
```

Settle a request this client holds (a GM's answer from a module's own UI).

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` | the held request's id |
| `value` | `unknown` | the answer it settles with |
| `how?` | `SettledHow` | who or what answered, as reported with the settled request; "gm" when not given. Default `"gm"` |

**Returns** `boolean`

Defined in `module/lib/requests.ts:140`

### unregisterHandler

```ts
unregisterHandler(type: string): boolean
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `type` | `string` |  |

**Returns** `boolean`

Defined in `module/lib/requests.ts:43`
