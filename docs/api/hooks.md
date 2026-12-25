# Hooks

[midi-qol API](README.md) / Hooks

midi's `midi-qol.*` hooks that are not deprecated. Arguments are given for those typed in globals.ts.

| Hook | Arguments | Description | Defined in |
|---|---|---|---|
| `midi-qol.addUndoEntry` | `(data: UndoData) => void` | *no comment* | globals.ts:202 |
| `midi-qol.claimClick` | `(data: { target: TokenDocument.Implementation, attacker: Actor.Implementation \| null \| undefined, activity: unknown, event: unknown }) => b…` | Click to attack: return false to take the click (midi then does nothing) | globals.ts:86 |
| `midi-qol.conditionData` | `(conditionData: Record<string, unknown>, data: { workflow?: unknown, actor?: unknown, item?: unknown, target?: unknown }) => void` | Condition data being built (createConditionData): add fields an item's conditions can refer to. | globals.ts:96 |
| `midi-qol.ConfigSettingsChanged` | `() => void` | *no comment* | globals.ts:177 |
| `midi-qol.cue` | `(cue: import("./module/lib/cues.js").Cue) => void` | A use's cue, as it is raised (lib/cues.ts) | globals.ts:190 |
| `midi-qol.cueReceived` | `(cue: import("./module/lib/cues.js").Cue) => void` | *no comment* | globals.ts:191 |
| `midi-qol.deferredDropped` | `(id: string) => void` | *no comment* | globals.ts:93 |
| `midi-qol.deferredReady` | `(workflow: import("./module/Workflow.js").Workflow) => void` | *no comment* | globals.ts:91 |
| `midi-qol.deferredReleased` | `(workflow: import("./module/Workflow.js").Workflow) => void` | *no comment* | globals.ts:92 |
| `midi-qol.dependentsRegistryChanged` | `(event: RegistryChangeEvent) => void` | *no comment* | globals.ts:207 |
| `midi-qol.dnd5eCalculateDamage` | `(actor: Actor.Implementation, damages: DamageDescription[], options: DamageApplicationOptions) => void` | *no comment* | globals.ts:183 |
| `midi-qol.dnd5ePreCalculateDamage` | `(actor: Actor.Implementation, damages: DamageDescription[], options: DamageApplicationOptions) => boolean \| void` | *no comment* | globals.ts:182 |
| `midi-qol.economyChanged` | `(event: { actor: Actor.Implementation, kind: string, effect: ActiveEffect.Implementation, change: "created" \| "updated" \| "deleted" }) => v…` | A budget kind's window effect created, changed or deleted (economy ledger; read the state with MidiQOL.economy.budget) | globals.ts:119 |
| `midi-qol.entryChecked` | `(check: import("./module/lib/entries/engine.js").EntryCheck) => void` | A rule's event came up on this client: whether it ran (its actions, the choices made) or why not | globals.ts:77 |
| `midi-qol.forcedMovement` | `(request: import("./module/services/forcedMovement/service.js").ForcedMoveRequest, result: import("./module/services/forcedMovement/service…` | *no comment* | globals.ts:83 |
| `midi-qol.genericAction` | `(data: { id: string, subject: TokenDocument.Implementation, target?: TokenDocument.Implementation \| WallDocument.Implementation \| TileDocum…` | *no comment* | globals.ts:79 |
| `midi-qol.genericActionTargetChanged` | `(user: User.Implementation) => void` | An genericActionTarget provider calls this when a user's non-token target changes | globals.ts:81 |
| `midi-qol.handsChanged` | `(actor: Actor.Implementation, hands: import("./module/services/hands.js").Hands) => void` | *no comment* | globals.ts:78 |
| `midi-qol.held` | `(workflow: import("./module/Workflow.js").Workflow, point: string) => void` | A creature's Multiattack opened for the turn, on the client that used it (the run sheet opens) | globals.ts:88 |
| `midi-qol.hitsChecked` |  | *not typed* |  |
| `midi-qol.holdOpened` | `(card: string) => void` | *no comment* | globals.ts:90 |
| `midi-qol.holdReleased` | `(workflow: import("./module/Workflow.js").Workflow, point: string) => void` | *no comment* | globals.ts:89 |
| `midi-qol.incomingRequestsChanged` | `() => void` | What this client is being asked changed (lib/requests.ts incomingRequests) | globals.ts:113 |
| `midi-qol.itemUseActivitySelect` |  | *not typed* |  |
| `midi-qol.midiReady` | `() => void` | *no comment* | globals.ts:203 |
| `midi-qol.multiattackOpened` | `(actor: Actor.Implementation, run: import("./module/services/multiattack/run.js").MultiattackRun) => void` | *no comment* | globals.ts:94 |
| `midi-qol.playerWaitEnded` | `(info: playerWaits.WaitInfo, result: { choice?: string, claimed?: boolean }) => void` | *no comment* | globals.ts:109 |
| `midi-qol.playerWaitsChanged` | `(waits: playerWaits.WaitInfo[]) => void` | *no comment* | globals.ts:115 |
| `midi-qol.playerWaitStarted` | `(info: playerWaits.WaitInfo) => void` | *no comment* | globals.ts:108 |
| `midi-qol.postActiveEffects` |  | *not typed* |  |
| `midi-qol.postCheckSaves` |  | *not typed* |  |
| `midi-qol.postTeleport` |  | *not typed* |  |
| `midi-qol.preAttackRoll` | `(workflow: Workflow) => Promise<void \| boolean>` | *no comment* | globals.ts:185 |
| `midi-qol.preAttackRollConfig` | `(workflow: Workflow) => Promise<void \| boolean>` | *no comment* | globals.ts:186 |
| `midi-qol.preCheckHits` |  | *not typed* |  |
| `midi-qol.preCheckSaves` |  | *not typed* |  |
| `midi-qol.preDamageRoll` |  | *not typed* |  |
| `midi-qol.preForcedMovement` | `(request: import("./module/services/forcedMovement/service.js").ForcedMoveRequest) => boolean \| void` | *no comment* | globals.ts:82 |
| `midi-qol.preFormulaRoll` |  | *not typed* |  |
| `midi-qol.preItemRoll` | `(workflow: Workflow) => Promise<void \| boolean>` | *no comment* | globals.ts:184 |
| `midi-qol.preItemRollV2` |  | *not typed* |  |
| `midi-qol.premades.checkHitTarget` | `(hitCheck: { workflow: unknown, target: Token.Implementation \| TokenDocument.Implementation, attackTotal: number, targetAC: number, isHit: …` | *no comment* | globals.ts:107 |
| `midi-qol.preOpportunityAttack` | `(mover: TokenDocument.Implementation, reactor: TokenDocument.Implementation, data: { movementAction: string, forced?: boolean }) => boolean…` | *no comment* | globals.ts:84 |
| `midi-qol.preSetBonusActionUsed` | `(actor: Actor.Implementation, effect: ActiveEffect.Implementation) => boolean \| void` | *no comment* | globals.ts:200 |
| `midi-qol.preSetReactionUsed` | `(actor: Actor.Implementation, effect: ActiveEffect.Implementation) => boolean \| void` | *no comment* | globals.ts:198 |
| `midi-qol.preTargetDamageApplication` |  | *not typed* |  |
| `midi-qol.preTargeting` |  | *not typed* |  |
| `midi-qol.preTargetingV2` |  | *not typed* |  |
| `midi-qol.preTargetSave` |  | *not typed* |  |
| `midi-qol.preTeleport` |  | *not typed* |  |
| `midi-qol.ReactionFilter` |  | *not typed* |  |
| `midi-qol.ready` | `() => void` | *no comment* | globals.ts:204 |
| `midi-qol.registerServices` | `(services: typeof import("./module/api/services.js").servicesApi) => void` | midi's init: register service providers | globals.ts:121 |
| `midi-qol.removeUndoEntry` | `(data?: UndoData) => void` | *no comment* | globals.ts:205 |
| `midi-qol.requestSettled` | `(request: requestCore.RequestView, how: requestCore.SettledHow) => void` | *no comment* | globals.ts:114 |
| `midi-qol.requestStarted` | `(request: requestCore.RequestView) => void` | lib/requests.ts: a request this client holds was sent, or settled (how) | globals.ts:111 |
| `midi-qol.servicesChanged` | `(serviceId: string) => void` | A service's providers or wrappers changed (api/services.ts) | globals.ts:117 |
| `midi-qol.setBonusActionUsed` | `(actor: Actor.Implementation, effect: ActiveEffect.Implementation) => void` | *no comment* | globals.ts:201 |
| `midi-qol.setReactionUsed` | `(actor: Actor.Implementation, effect: ActiveEffect.Implementation) => void` | *no comment* | globals.ts:199 |
| `midi-qol.setup` | `(data: typeof globalThis.MidiQOL) => void` | *no comment* | globals.ts:206 |
| `midi-qol.targetingComplete` |  | *not typed* |  |
| `midi-qol.turnModelChanged` | `(actorUuid: string) => void` | A creature's turn model changed (its actor's uuid): read it again with MidiQOL.turnModel.get | globals.ts:75 |
| `midi-qol.workflowRebuilt` | `(workflow: Workflow, card: ChatMessage.Implementation, options: { readOnly: boolean }) => void` | *no comment* | globals.ts:180 |
