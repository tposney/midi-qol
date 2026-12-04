import { defineService } from "../../api/services.js";
import type { BonusSelection } from "./service.js";
import type { BonusPromptData } from "./promptApp.js";

/* bonusPrompt (single): the window a roll's optional bonuses are offered in; midi's prompt is the default */

/** What a prompt provider's `ask` is asked: the roll, and the optional bonuses on offer */
export interface BonusAskRequest {
  title: string;
  actor: Actor.Implementation;
  roll: Roll;
  /** The roll as the asking user may see it (HTML; "Hidden Roll" for a hidden roll) */
  rollHTML: string;
  phase: string;
  candidates: readonly { id: string, label: string, description?: string, effect: { kind: string }, img?: string }[];
  /** Seconds before it is answered for the roller (none taken) */
  timeout: number;
}

/**
 * A provider either opens a window over midi's dialog data (`open`: the window drives midi's handlers), or answers a
 * request (`ask`): the ids chosen, or null / [] for none. midi applies a selection in the application order, and asks
 * again with what is left after a reroll or a replacement.
 */
export interface BonusPromptProvider {
  open?(data: BonusPromptData): { render(options?: object): unknown };
  /** An answer may carry the bonus's selection (scaling, inputs, damage type, targets) */
  ask?(request: BonusAskRequest): Promise<readonly (string | { id: string, selection?: BonusSelection })[] | null>;
}

declare module "../../api/services.js" {
  interface MidiServices { bonusPrompt: BonusPromptProvider }
}

export let bonusPromptService: ReturnType<typeof defineService<BonusPromptProvider>>;

export function defineBonusPromptService(selector: () => string | undefined) {
  bonusPromptService = defineService<BonusPromptProvider>("bonusPrompt", { step: "attack",
    kind: "single",
    label: "midi-qol.Services.Name.bonusPrompt", description: "midi-qol.Services.About.bonusPrompt",
    selector
  });
}
