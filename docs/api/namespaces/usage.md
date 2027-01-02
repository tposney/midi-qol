# MidiQOL.usage

[midi-qol API](../README.md) / Namespaces / usage

What using an activity spends, chosen without dnd5e's dialog: its slot options as dnd5e offers them, dnd5e's usage config for one, spent by dnd5e (lib/usage.ts)

Defined in `midi-qol.ts:453`

## Index

| Name | Summary |
|---|---|
| [choices](#choices) | The slots an activity may be cast with, as dnd5e's usage dialog offers them; an activity that spends no slot: its consumption scaling's values; undefined when it has neither |
| [config](#config) | dnd5e's usage config for a choice: the slot and the scaling it gives |
| [consume](#consume) | Spends a usage through dnd5e; false when dnd5e refused (it says why) |
| [level](#level) | The level a choice casts at |

## Functions

### choices

```ts
choices(activity: UsableActivity | undefined, consume?: boolean): UsageChoices | undefined
```

The slots an activity may be cast with, as dnd5e's usage dialog offers them; an activity that spends no slot: its consumption scaling's values; undefined when it has neither

**Parameters**

| Name | Type | Description |
|---|---|---|
| `activity` | `UsableActivity \| undefined` | the spell's activity |
| `consume?` | `boolean` | whether a slot is spent (false: the empty ones may be chosen too). Default `true` |

**Returns** `UsageChoices | undefined`

Defined in `module/lib/usage.ts:58`

### config

```ts
config(choices: UsageChoices, slot?: string | undefined, consume?: { resources?: boolean }): { scaling: number; consume: { spellSlot: boolean; resources: boolean; action: boolean; }; spell?: { slot: string | undefined; } | undefined; }
```

dnd5e's usage config for a choice: the slot and the scaling it gives

**Parameters**

| Name | Type | Description |
|---|---|---|
| `choices` | `UsageChoices` | the activity's choices |
| `slot?` | `string \| undefined` | the slot chosen (its key); none: the default. Default `choices.selected` |
| `consume?` | `{ resources?: boolean }` | what else dnd5e spends (its consumption targets); the action is midi's to spend. Default `{}` |

**Returns** `{ scaling: number; consume: { spellSlot: boolean; resources: boolean; action: boolean; }; spell?: { slot: string | undefined; } | undefined…`

Defined in `module/lib/usage.ts:100`

### consume

```ts
consume(activity: UsableActivity | undefined, config: object): Promise<boolean>
```

Spends a usage through dnd5e; false when dnd5e refused (it says why)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `activity` | `UsableActivity \| undefined` | the activity used |
| `config` | `object` | dnd5e's usage config (usageConfig) |

**Returns** `Promise<boolean>`

Defined in `module/lib/usage.ts:116`

### level

```ts
level(choices: UsageChoices, slot?: string | undefined): number
```

The level a choice casts at

**Parameters**

| Name | Type | Description |
|---|---|---|
| `choices` | `UsageChoices` |  |
| `slot?` | `string \| undefined` | Default `choices.selected` |

**Returns** `number`

Defined in `module/lib/usage.ts:107`
