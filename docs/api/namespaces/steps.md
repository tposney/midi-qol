# MidiQOL.steps

[midi-qol API](../README.md) / Namespaces / steps

Register a module's own steps and change the steps every use's flow runs (insert, replace, wrap, remove).

Defined in `module/steps/api.ts:32`

## Index

| Name | Summary |
|---|---|
| [get](#get) | *no comment* |
| [insert](#insert) | *no comment* |
| [register](#register) | A module's step: `run` returns the step to go to, or nothing to go on with the move it was inserted into. |
| [remove](#remove) | *no comment* |
| [removeChanges](#removechanges) | Remove the changes a source made. |
| [replace](#replace) | *no comment* |
| [unregister](#unregister) | *no comment* |
| [wrap](#wrap) | *no comment* |

## Functions

### get

```ts
get(id: string): Step | undefined
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` |  |

**Returns** `Step | undefined`

Defined in `module/steps/api.ts:64`

### insert

```ts
insert(change: { step: string, before?: string, after?: string } & When): void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `change` | `{ step: string, before?: string, after?: string } & When` |  |

**Returns** `void`

Defined in `module/steps/api.ts:45`

### register

```ts
register(step: { id: string, name?: string, reads?: string[], writes?: string[], actsOn?: ActivityCapability[], run: (ctx: StepContext) => unknown }): void
```

A module's step: `run` returns the step to go to, or nothing to go on with the move it was inserted into.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `step` | `{ id: string, name?: string, reads?: string[], writes?: string[], actsOn?: ActivityCapability[], run: (ctx: StepContext) => unknown }` | `id`: the step's id (not one of midi's); `name`: default the id; `reads`, `writes`: what it reads and writes; `actsOn`: the activity capabilities it acts on; `run`: the step itself |

**Returns** `void`

Defined in `module/steps/api.ts:37`

### remove

```ts
remove(change: { target: string } & When): void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `change` | `{ target: string } & When` |  |

**Returns** `void`

Defined in `module/steps/api.ts:54`

### removeChanges

```ts
removeChanges(source: string): number
```

Remove the changes a source made.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `source` | `string` | the `source` the changes were made with |

**Returns** `number`

Defined in `module/steps/api.ts:61`

### replace

```ts
replace(change: { target: string, step: string } & When): void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `change` | `{ target: string, step: string } & When` |  |

**Returns** `void`

Defined in `module/steps/api.ts:48`

### unregister

```ts
unregister(id: string): boolean
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` |  |

**Returns** `boolean`

Defined in `module/steps/api.ts:41`

### wrap

```ts
wrap(change: { target: string, wrapper: string } & When): void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `change` | `{ target: string, wrapper: string } & When` |  |

**Returns** `void`

Defined in `module/steps/api.ts:51`
