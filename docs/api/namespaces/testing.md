# MidiQOL.testing

[midi-qol API](../README.md) / Namespaces / testing

The test harness: fixed dice for code outside a use (a use takes workflowOptions.fixedDice); the author test kit: run(activity, { targets, dice }) is a use with those dice and its outcome per target

Defined in `midi-qol.ts:434`

## Index

| Name | Summary |
|---|---|
| [fixedDice](#fixeddice) | Run `fn` with every die fixed (nothing fixed when `value` is undefined) |
| [run](#run) | *no comment* |

## Functions

### fixedDice

```ts
fixedDice(value: FixedDice | undefined, fn: () => Promise<T>): Promise<T>
```

Run `fn` with every die fixed (nothing fixed when `value` is undefined)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `value` | `FixedDice \| undefined` | "min", "average", "max" or a position 0-1 for every die, or a script of faces per die size |
| `fn` | `() => Promise<T>` | what to run; dice rolled until it settles are fixed |

**Returns** `Promise<T>`

Defined in `module/lib/fixedDice.ts:73`

### run

```ts
run(activity: Activity | string, options?: TestRunOptions): Promise<TestRunResult>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `activity` | `Activity \| string` |  |
| `options?` | `TestRunOptions` | Default `{}` |

**Returns** `Promise<TestRunResult>`

Defined in `module/lib/testKit.ts:41`
