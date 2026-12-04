# MidiQOL.trace

[midi-qol API](../README.md) / Namespaces / trace

Where midi's own reactions to a use sit, in order as they are reached (api/trace.ts)

Defined in `module/api/trace.ts:21`

## Index

| Name | Summary |
|---|---|
| [listen](#listen) | Hear each traced point as it is reached; what it returns stops listening |

## Functions

### listen

```ts
listen(listener: TraceListener): () => void
```

Hear each traced point as it is reached; what it returns stops listening

**Parameters**

| Name | Type | Description |
|---|---|---|
| `listener` | `TraceListener` | called with the kind and id of each one |

**Returns** `() => void`

Defined in `module/api/trace.ts:26`
