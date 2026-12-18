# MidiQOL.rules.aliases

[midi-qol API](../README.md) / Namespaces / rules.aliases

Other identifiers of the same items: `register(source, { <other identifier>: <identifier> })`, `of(identifier)`, `registered()` by source

Defined in `module/lib/entries/rules.ts:354`

## Index

| Name | Summary |
|---|---|
| [of](#of) | The identifier an identifier is an alias of, if any |
| [register](#register) | Registers a source's aliases, in place of those it registered before |
| [registered](#registered) | *no comment* |

## Functions

### of

```ts
of(identifier: string | undefined): string | undefined
```

The identifier an identifier is an alias of, if any

**Parameters**

| Name | Type | Description |
|---|---|---|
| `identifier` | `string \| undefined` |  |

**Returns** `string | undefined`

Defined in `module/lib/entries/rules.ts:88`

### register

```ts
register(source: string, table: Record<string, string>): () => void
```

Registers a source's aliases, in place of those it registered before

**Parameters**

| Name | Type | Description |
|---|---|---|
| `source` | `string` | who provides them: a module's id, or "world" |
| `table` | `Record<string, string>` | other identifier -> the identifier its rules are filed under |

**Returns** `() => void`: a function that takes them away

Defined in `module/lib/entries/rules.ts:74`

### registered

```ts
registered(): { [k: string]: { [x: string]: string; }; }
```

*No comment in the source.*

**Returns** `{ [k: string]: { [x: string]: string; }; }`

Defined in `module/lib/entries/rules.ts:354`
