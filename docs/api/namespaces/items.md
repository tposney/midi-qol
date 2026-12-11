# MidiQOL.items

[midi-qol API](../README.md) / Namespaces / items

Items let go of: `drop` (the itemDrop service), `letGo` (unequipped, out of hand)

Defined in `module/services/itemDrop.ts:81`

## Index

| Name | Summary |
|---|---|
| [drop](#drop) | The items dropped by the active provider (midi's: let go of), then out of the creature's hands whichever dropped them |
| [letGo](#letgo) | midi's own drop: unequipped (the creature keeps them) |

## Functions

### drop

```ts
drop(items: Item.Implementation[], holder: ItemDropHolder): Promise<boolean>
```

The items dropped by the active provider (midi's: let go of), then out of the creature's hands whichever dropped them

**Parameters**

| Name | Type | Description |
|---|---|---|
| `items` | `Item.Implementation[]` |  |
| `holder` | `ItemDropHolder` |  |

**Returns** `Promise<boolean>`

Defined in `module/services/itemDrop.ts:52`

### letGo

```ts
letGo(items: Item.Implementation[], options: ItemDropHolder): Promise<boolean>
```

midi's own drop: unequipped (the creature keeps them)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `items` | `Item.Implementation[]` |  |
| `options` | `ItemDropHolder` |  |

**Returns** `Promise<boolean>`

Defined in `module/services/itemDrop.ts:44`
