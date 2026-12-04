# Class TokenDocumentSet

[midi-qol API](../README.md) / Classes / TokenDocumentSet

A workflow's token set: a Set of TokenDocuments, with a canvas token or not (a deleted token stays a member while the workflow is in memory). Members are added, removed and tested as a Token, a TokenDocument or a uuid. Reading it (iteration, `size`, `first()`) gives the canvas tokens, or in document mode every member's TokenDocument; `documents`, `count`, `tokens` and `uuids` are the same in both modes, and midi itself reads only those. Iteration is over the members as it starts (members added meanwhile aren't visited). Copy one with `new TokenDocumentSet(set)`; set algebra (`difference`, `union`, `isSubsetOf`, `equals`…) is over every member and gives a TokenDocumentSet, but only called on the TokenDocumentSet: a plain Set's `plain.difference(set)` reads this set's mode-dependent `size` and `keys()`. Foundry's `filter`, `map`, `find`, `some`, `every` and `reduce` iterate as reading does; `filter` gives a TokenDocumentSet.

Extends `Set`: only its own members are listed here.

Defined in `module/lib/tokenDocumentSet.ts:126`

## Index

| Name | Summary |
|---|---|
| [add](#add) | Appends a new element with a specified value to the end of the Set. |
| [count](#count) | How many members, with a canvas token or not (size in document mode) |
| [delete](#delete) | Removes a specified value from the Set. |
| [difference](#difference) | *no comment* |
| [documents](#documents) | Every member's TokenDocument, with a canvas token or not |
| [entries](#entries) | Returns an iterable of [v,v] pairs for every value `v` in the set. |
| [forEach](#foreach) | Executes a provided function once per each value in the Set object, in insertion order. |
| [has](#has) | *no comment* |
| [intersection](#intersection) | *no comment* |
| [isDisjointFrom](#isdisjointfrom) | *no comment* |
| [isSubsetOf](#issubsetof) | *no comment* |
| [isSupersetOf](#issupersetof) | *no comment* |
| [keys](#keys) | Despite its name, returns an iterable of the values in the set. |
| [placeableOf](#placeableof) | A member's Token now, if any (tokens) |
| [size](#size) | *no comment* |
| [symmetricDifference](#symmetricdifference) | *no comment* |
| [tokens](#tokens) | The members' Tokens now: canvas tokens, or midi's own for an actor with no token on the scene |
| [union](#union) | *no comment* |
| [uuids](#uuids) | Every member's uuid (a token never created has none) |
| [values](#values) | Returns an iterable of values in the set. |

## Properties and accessors

### count

```ts
count: number
```

How many members, with a canvas token or not (size in document mode)

Defined in `module/lib/tokenDocumentSet.ts:133`

### documents

```ts
documents: TokenDocument.Implementation[]
```

Every member's TokenDocument, with a canvas token or not

Defined in `module/lib/tokenDocumentSet.ts:138`

### size

```ts
size: number
```

*No comment in the source.*

Defined in `module/lib/tokenDocumentSet.ts:177`

### tokens

```ts
tokens: Token.Implementation[]
```

The members' Tokens now: canvas tokens, or midi's own for an actor with no token on the scene

Defined in `module/lib/tokenDocumentSet.ts:143`

### uuids

```ts
uuids: string[]
```

Every member's uuid (a token never created has none)

Defined in `module/lib/tokenDocumentSet.ts:148`

## Methods

### add

```ts
add(member: TokenMember): this
```

Appends a new element with a specified value to the end of the Set.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `member` | `TokenMember` |  |

**Returns** `this`

Defined in `module/lib/tokenDocumentSet.ts:161`

### delete

```ts
delete(member: TokenMember): boolean
```

Removes a specified value from the Set.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `member` | `TokenMember` |  |

**Returns** `boolean`: Returns true if an element in the Set existed and has been removed, or false if the element does not exist.

Defined in `module/lib/tokenDocumentSet.ts:167`

### difference

```ts
difference(other: ReadonlySetLike<U>): Set<TokenSetMember>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `other` | `ReadonlySetLike<U>` |  |

**Returns** `Set<TokenSetMember>`: a new Set containing all the elements in this Set which are not also in the argument.

1 more overload in the source.

Defined in `module/lib/tokenDocumentSet.ts:216`

### entries

```ts
entries(): SetIterator<[TokenSetMember, TokenSetMember]>
```

Returns an iterable of [v,v] pairs for every value `v` in the set.

**Returns** `SetIterator<[TokenSetMember, TokenSetMember]>`

Defined in `module/lib/tokenDocumentSet.ts:189`

### forEach

```ts
forEach(callback: (value: TokenSetMember, key: TokenSetMember, set: Set<TokenSetMember>) => void, thisArg?: unknown): void
```

Executes a provided function once per each value in the Set object, in insertion order.

**Parameters**

| Name | Type | Description |
|---|---|---|
| `callback` | `(value: TokenSetMember, key: TokenSetMember, set: Set<TokenSetMember>) => void` |  |
| `thisArg?` | `unknown` |  |

**Returns** `void`

Defined in `module/lib/tokenDocumentSet.ts:197`

### has

```ts
has(member: TokenMember): boolean
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `member` | `TokenMember` |  |

**Returns** `boolean`: a boolean indicating whether an element with the specified value exists in the Set or not.

Defined in `module/lib/tokenDocumentSet.ts:172`

### intersection

```ts
intersection(other: ReadonlySetLike<U>): Set<TokenSetMember & U>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `other` | `ReadonlySetLike<U>` |  |

**Returns** `Set<TokenSetMember & U>`: a new Set containing all the elements which are both in this Set and in the argument.

1 more overload in the source.

Defined in `module/lib/tokenDocumentSet.ts:209`

### isDisjointFrom

```ts
isDisjointFrom(other: ReadonlySetLike<unknown>): boolean
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `other` | `ReadonlySetLike<unknown>` |  |

**Returns** `boolean`: a boolean indicating whether this Set has no elements in common with the argument.

Defined in `module/lib/tokenDocumentSet.ts:240`

### isSubsetOf

```ts
isSubsetOf(other: ReadonlySetLike<unknown>): boolean
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `other` | `ReadonlySetLike<unknown>` |  |

**Returns** `boolean`: a boolean indicating whether all the elements in this Set are also in the argument.

Defined in `module/lib/tokenDocumentSet.ts:231`

### isSupersetOf

```ts
isSupersetOf(other: ReadonlySetLike<unknown>): boolean
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `other` | `ReadonlySetLike<unknown>` |  |

**Returns** `boolean`: a boolean indicating whether all the elements in the argument are also in this Set.

Defined in `module/lib/tokenDocumentSet.ts:236`

### keys

```ts
keys(): SetIterator<TokenSetMember>
```

Despite its name, returns an iterable of the values in the set.

**Returns** `SetIterator<TokenSetMember>`

Defined in `module/lib/tokenDocumentSet.ts:185`

### placeableOf

```ts
placeableOf(member: TokenMember): Token.Implementation | undefined
```

A member's Token now, if any (tokens)

**Parameters**

| Name | Type | Description |
|---|---|---|
| `member` | `TokenMember` | a Token, TokenDocument or uuid; one not in the set gives undefined |

**Returns** `Token.Implementation | undefined`

Defined in `module/lib/tokenDocumentSet.ts:156`

### symmetricDifference

```ts
symmetricDifference(other: ReadonlySetLike<U>): Set<TokenSetMember | U>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `other` | `ReadonlySetLike<U>` |  |

**Returns** `Set<TokenSetMember | U>`: a new Set containing all the elements which are in either this Set or in the argument, but not in both.

1 more overload in the source.

Defined in `module/lib/tokenDocumentSet.ts:223`

### union

```ts
union(other: ReadonlySetLike<U>): Set<TokenSetMember | U>
```

*No comment in the source.*

**Parameters**

| Name | Type | Description |
|---|---|---|
| `other` | `ReadonlySetLike<U>` |  |

**Returns** `Set<TokenSetMember | U>`: a new Set containing all the elements in this Set and also all the elements in the argument.

1 more overload in the source.

Defined in `module/lib/tokenDocumentSet.ts:203`

### values

```ts
values(): SetIterator<TokenSetMember>
```

Returns an iterable of values in the set.

**Returns** `SetIterator<TokenSetMember>`

Defined in `module/lib/tokenDocumentSet.ts:181`
