# MidiQOL.tags

[midi-qol API](../README.md) / Namespaces / tags

Tags: named facts about a use and its targets that conditions and entries read; a module registers its own or replaces one

Defined in `midi-qol.ts:440`

## Index

| Name | Summary |
|---|---|
| [definition](#definition) | *no comment* |
| [get](#get) | A tag's value for a use (and target); undefined for an unknown tag or one that needs a target it wasn't given |
| [names](#names) | *no comment* |
| [register](#register) | *no comment* |
| [replaced](#replaced) | Tags a module replaced: midi's or another module's (for the TroubleShooter) |
| [view](#view) | The tags as condition data: `tags.target.size`, `tags.use.properties.has("hvy")`; each worked out when read. |

## Functions

### definition

```ts
definition(name: string): Readonly<RegisteredTag> | undefined
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `name` | `string` |  |

**Returns** `Readonly<RegisteredTag> | undefined`

Defined in `module/lib/tags.ts:62`

### get

```ts
get(workflow: Workflow, name: string, target?: TokenDocument.Implementation, data?: Record<string, unknown>): TagValue
```

A tag's value for a use (and target); undefined for an unknown tag or one that needs a target it wasn't given

**Parameters**

| Name | Type | Description |
|---|---|---|
| `workflow` | `Workflow` | the use |
| `name` | `string` | the tag's registered name (`target.size`) |
| `target?` | `TokenDocument.Implementation` | the target's TokenDocument, for a tag about one |
| `data?` | `Record<string, unknown>` | the condition data the tag is read from, passed to its function |

**Returns** `TagValue`

Defined in `module/lib/tags.ts:88`

### names

```ts
names(): string[]
```

*No comment in the source.*

**Returns** `string[]`

Defined in `module/lib/tags.ts:63`

### register

```ts
register(name: string, definition: TagDefinition, source?: string): void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `name` | `string` |  |
| `definition` | `TagDefinition` |  |
| `source?` | `string` | Default `"midi-qol"` |

**Returns** `void`

Defined in `module/lib/tags.ts:51`

### replaced

```ts
replaced(): readonly { name: string, source: string, by: string }[]
```

Tags a module replaced: midi's or another module's (for the TroubleShooter)

**Returns** `readonly { name: string, source: string, by: string }[]`

Defined in `module/lib/tags.ts:65`

### view

```ts
view(workflow: Workflow, target?: TokenDocument.Implementation, data?: Record<string, unknown>): Record<string, unknown>
```

The tags as condition data: `tags.target.size`, `tags.use.properties.has("hvy")`; each worked out when read. Names are `group.name`; a deeper name (`my-module.marked.by`) nests.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `workflow` | `Workflow` | the use |
| `target?` | `TokenDocument.Implementation` | the target's TokenDocument, for the tags about one |
| `data?` | `Record<string, unknown>` | the condition data the tags are read from, passed to their functions |

**Returns** `Record<string, unknown>`

Defined in `module/lib/tags.ts:108`
