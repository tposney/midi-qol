# MidiQOL.saveRequests

[midi-qol API](../README.md) / Namespaces / saveRequests

How targets' saves are asked: the provider midi's settings pick for a request, the service call, midi's own providers

Defined in `midi-qol.ts:1480`

## Index

| Name | Summary |
|---|---|
| [midiProvider](#midiprovider) | *no comment* |
| [PendingSaves](#pendingsaves) | *no comment* |
| [providerFor](#providerfor) | The midi provider the settings chose for a request (Workflow#determineTargetRollSettings) |
| [providers](#providers) | midi's providers, by id |
| [request](#request) | Ask for every request's save: each target's provider (a claiming module's, else the settings'), each provider once with its batch. |

## Functions

### midiProvider

```ts
midiProvider(id: string): SaveRequestProvider
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` |  |

**Returns** `SaveRequestProvider`

Defined in `midi-qol.ts:1480`

### providerFor

```ts
providerFor(request: SaveRequest): string
```

The midi provider the settings chose for a request (Workflow#determineTargetRollSettings)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `request` | `SaveRequest` | the request, whose `provider` is read (none: midi's roll) |

**Returns** `string`

Defined in `module/services/saveRequests/service.ts:70`

### request

```ts
request(requests: SaveRequest[], context: SaveRequestContext): SaveRequestEntry[]
```

Ask for every request's save: each target's provider (a claiming module's, else the settings'), each provider once with its batch. Entries come back in the requests' order.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `requests` | `SaveRequest[]` | the saves asked for, one per target |
| `context` | `SaveRequestContext` | the use's workflow, and `listen` for hooks heard until every save is in |

**Returns** `SaveRequestEntry[]`

Defined in `module/services/saveRequests/service.ts:80`

## Variables

### PendingSaves

```ts
PendingSaves: class PendingSaves
```

*No comment in the source.*

Defined in `module/services/saveRequests/pending.ts:21`

### providers

```ts
providers: { readonly roll: "midi-qol.roll"; readonly player: "midi-qol.player"; readonly chat: "midi-qol.chat"; readonly monks: "midi-qol.monks-token…
```

midi's providers, by id

Defined in `module/services/saveRequests/service.ts:56`
