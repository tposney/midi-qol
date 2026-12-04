# MidiQOL.cards

[midi-qol API](../README.md) / Namespaces / cards

A usage card's midi data: MidiQOL.cards.data(message), .records, .tokens(message, "hit"), .rolls

Defined in `module/lib/cardState.ts:310`

## Index

| Name | Summary |
|---|---|
| [data](#data) | The card's `system.midi` (empty for a message that isn't a midi usage card) |
| [records](#records) | Every token's record on the card |
| [rolls](#rolls) | The card's rolls of a type (`options.midi-qol.rollType`: attack, defaultDamage, bonusDamage, otherDamage, utility, save) |
| [tokens](#tokens) | The uuids of the tokens in one of the card's sets: targets, hit, hitEC, saved, failedSave, superSaver... |

## Functions

### data

```ts
data(message: ChatMessage.Implementation | null | undefined): CardMidi
```

The card's `system.midi` (empty for a message that isn't a midi usage card)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `message` | `ChatMessage.Implementation \| null \| undefined` | the chat message to read |

**Returns** `CardMidi`

Defined in `module/lib/cardState.ts:301`

### records

```ts
records(message: ChatMessage.Implementation | null | undefined): CardRecord[]
```

Every token's record on the card

**Parameters**

| Name | Type | Description |
|---|---|---|
| `message` | `ChatMessage.Implementation \| null \| undefined` | the usage card's message |

**Returns** `CardRecord[]`

Defined in `module/lib/cardState.ts:317`

### rolls

```ts
rolls(message: ChatMessage.Implementation | null | undefined, types: string | readonly string[]): Roll[]
```

The card's rolls of a type (`options.midi-qol.rollType`: attack, defaultDamage, bonusDamage, otherDamage, utility, save)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `message` | `ChatMessage.Implementation \| null \| undefined` | the usage card's message |
| `types` | `string \| readonly string[]` | the roll type, or several |

**Returns** `Roll[]`

Defined in `module/lib/cardState.ts:330`

### tokens

```ts
tokens(message: ChatMessage.Implementation | null | undefined, set: RecordSet): string[]
```

The uuids of the tokens in one of the card's sets: targets, hit, hitEC, saved, failedSave, superSaver...

**Parameters**

| Name | Type | Description |
|---|---|---|
| `message` | `ChatMessage.Implementation \| null \| undefined` | the usage card's message |
| `set` | `RecordSet` | the set's name |

**Returns** `string[]`

Defined in `module/lib/cardState.ts:323`
