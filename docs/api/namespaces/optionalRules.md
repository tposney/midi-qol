# MidiQOL.optionalRules

[midi-qol API](../README.md) / Namespaces / optionalRules

midi's optional rules as registered providers and contributors: listed with their settings, set, unregistered; `conditions`: the rules applied to a condition

Defined in `midi-qol.ts:573`

## Namespaces

| Name | Summary |
|---|---|
| [conditions](optionalRules-conditions.md) | MidiQOL.optionalRules.conditions: the rules applied to a condition (by status id) when Apply condition rules is on |

## Index

| Name | Summary |
|---|---|
| [active](#active) | A rule's provider is registered and available (a module may have replaced or removed it) |
| [declare](#declare) | A module's rule: its provider registered by the module; declared here for the list and the panel |
| [list](#list) | The rules with their state and their settings' current values (for a configuration panel) |
| [on](#on) | The rule is on: its value set ("none", "off", 0, false: off) |
| [set](#set) | Sets a rule setting (the GM's: midi's are world settings): its own setter, else midi's stored optional rules |
| [undeclare](#undeclare) | *no comment* |

## Functions

### active

```ts
active(id: string): boolean
```

A rule's provider is registered and available (a module may have replaced or removed it)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` | the rule's id as declared (midi's: `midi-qol.rule.<setting>`); false for one not declared |

**Returns** `boolean`

Defined in `rules/registry.ts:122`

### declare

```ts
declare(info: RuleInfo): RuleInfo
```

A module's rule: its provider registered by the module; declared here for the list and the panel

**Parameters**

| Name | Type | Description |
|---|---|---|
| `info` | `RuleInfo` | the rule's id, setting name, service, label and settings; replaces a rule declared with the same id |

**Returns** `RuleInfo`

Defined in `rules/registry.ts:192`

### list

```ts
list(): { on: boolean; registered: boolean; available: boolean; settings: { value: unknown; key: string; type: "string" | "number" | "boolean"; label: string; hint?: string | undefined; choices?: Record<string, unknown> | undefined; default?: unknown; field?: Any | undefined; get?(): unknown; set?(value: unknown): Promise<....
```

The rules with their state and their settings' current values (for a configuration panel)

**Returns** `{ on: boolean; registered: boolean; available: boolean; settings: { value: unknown; key: string; type: "string" | "number" | "boolean"; lab…`

Defined in `rules/registry.ts:185`

### on

```ts
on(setting: RuleSetting): boolean
```

The rule is on: its value set ("none", "off", 0, false: off)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `setting` | `RuleSetting` | the rule's key in midi's Optional rules settings |

**Returns** `boolean`

Defined in `rules/registry.ts:99`

### set

```ts
set(ruleIdOrSetting: string, key: string, value: unknown): Promise<void>
```

Sets a rule setting (the GM's: midi's are world settings): its own setter, else midi's stored optional rules

**Parameters**

| Name | Type | Description |
|---|---|---|
| `ruleIdOrSetting` | `string` | the rule's id, or its `setting` name |
| `key` | `string` | the key of one of the rule's declared settings; throws for any other |
| `value` | `unknown` | the setting's new value |

**Returns** `Promise<void>`

Defined in `rules/registry.ts:143`

### undeclare

```ts
undeclare(id: string): void
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `id` | `string` |  |

**Returns** `void`

Defined in `rules/registry.ts:193`
