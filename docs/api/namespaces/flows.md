# MidiQOL.flows

[midi-qol API](../README.md) / Namespaces / flows

Flows: the order each kind of use meets the steps, and the coarse steps a module inserts around

Defined in `midi-qol.ts:468`

## Index

| Name | Summary |
|---|---|
| [coarseStepOf](#coarsestepof) | The coarse step a fine step belongs to. |
| [get](#get) | *no comment* |
| [list](#list) | *no comment* |
| [preview](#preview) | What a use of `activity` would run (steps/api.ts previewFlow); `flow` defaults to the one the settings pick. |

## Functions

### coarseStepOf

```ts
coarseStepOf(stepId: string): string | undefined
```

The coarse step a fine step belongs to.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `stepId` | `string` | the fine step's id (`midi-qol.<name>`) |

**Returns** `string | undefined`

Defined in `module/steps/flows.ts:50`

### get

```ts
get(id: string): Flow | undefined
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` |  |

**Returns** `Flow | undefined`

Defined in `module/steps/flows.ts:79`

### list

```ts
list(): Flow[]
```

*No comment in the source.*

**Returns** `Flow[]`

Defined in `module/steps/flows.ts:83`

### preview

```ts
preview(activity: Activity, options?: { flow?: string, steps?: unknown[] }): FlowPreview
```

What a use of `activity` would run (steps/api.ts previewFlow); `flow` defaults to the one the settings pick.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `activity` | `Activity` | the activity whose use is previewed |
| `options?` | `{ flow?: string, steps?: unknown[] }` | `flow`: the id of the flow to preview; `steps`: step changes for the use, as its `workflowOptions.steps`. Default `{}` |

**Returns** `FlowPreview`

Defined in `midi-qol.ts:475`
