/*
 * The types other modules may build against, gathered for
 * the @midi-qol/types package (npm run types). Type-only: nothing here runs. Names other modules may rely on are listed
 * in docs/surface.json; their shapes are versioned by MIDI_API_VERSION.
 */

export type * from "../services/cover/service.js";
export type * from "../services/damageContributions/service.js";
export type * from "../services/damageModifiers/service.js";
export type * from "../services/distance/service.js";
export type * from "../services/flanking/service.js";
export type * from "../services/perception/service.js";
export type * from "../services/presenters/service.js";
export type * from "../services/range/service.js";
export type * from "../services/responses/service.js";
export type * from "../services/revealPolicy/service.js";
export type * from "../services/rollBonuses/service.js";
export type * from "../services/rollModifiers/service.js";
export type * from "../services/rollRequests/types.js";
export type { RollAnswer } from "../services/rollRequests/service.js";
export type { RollKind, RollKindOptions } from "../services/rollRequests/kinds.js";
export type * from "../services/settingNeeds/service.js";
export type * from "../services/tokenVisuals/service.js";
export type * from "../lib/entries/editorServices.js";
export type * from "../lib/entries/automations.js";
export type * from "../services/targetConfirmation/service.js";
export type * from "../services/tokenNames/service.js";
export type * from "../services/rollBonuses/prompt.js";
export type * from "../services/rollBonuses/rules.js";
export type * from "../steps/steps.js";
export type * from "../steps/flows.js";
export type * from "../lib/entries/types.js";
export type { EntryHomeProvider, EntryDocument } from "../lib/entries/homes.js";
export type { EntriesHost, EntriesView } from "../apps/entriesForm.js";
export type { Recipe } from "../lib/entries/recipes.js";
export type { ActionModel, EventDefinition, ActionHandler } from "../lib/entries/engine.js";
export type { ModelFieldClasses, ModelFieldOptions } from "../lib/entries/modelFields.js";
export type * from "../lib/cues.js";
export type * from "../lib/outcomes.js";
export type { AskSpec, IncomingRequest } from "../lib/requests.js";
export type { WaitSpec, WaitInfo, WaitKind, WaitChoice, PlayerWait } from "../lib/playerWaits.js";
export type { BonusPromptData } from "../services/rollBonuses/promptApp.js";
// Generic actions: the registry, what Search finds, a config part, and the object services a module provides
export type * from "../services/genericActions/registry.js";
export type * from "../services/genericActions/objectSurface.js";
export type { SearchCandidate, SearchablesContributor } from "../services/genericActions/search.js";
export type { ConfigPart, ConfigPartDefinition } from "../services/genericActions/configSection.js";
export type { Workflow, UseHold } from "../Workflow.js";
// A usage card's midi data (`system.midi`): its state, its per-token records, its sections (docs/surface.json `card`)
export type { CardMidi, CardState, CardRecord, CardRecords, RecordSet, RecordFacts } from "../lib/cardState.js";
export type { MidiCardSection } from "../ChatClasses/UsageCardMessage.js";
export { MIDI_API_VERSION } from "./contract.js";
