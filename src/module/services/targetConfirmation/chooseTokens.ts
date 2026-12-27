import { defineService } from "../../api/services.js";
import { askOwner } from "../../lib/askOwner.js";
import { registerRequestHandler, type IncomingRequest } from "../../lib/requests.js";
import { configSettings } from "../../settings.js";
import type { TargetPick } from "../../apps/TargetConfirmation.js";


/*
 * chooseTokens (single): "pick N of these tokens", for macros and modules (cleave, a summon's command, a reaction's
 * target). midi's default is the Target Confirmation dialog (those ticked to start are targeted; others are added by
 * targeting them), asked of the actor's owner on their own client; a module can provide its own.
 *
 *   const chosen = await MidiQOL.chooseTokens({ tokens: nearby, max: 1, title: "Cleave", from: attackerToken });
 */

export interface ChooseTokensRequest {
  tokens: readonly (Token.Implementation | TokenDocument.Implementation)[];
  /** Fewest to choose (default 1; 0 allows choosing none). */
  min?: number;
  /** Most to choose (default 1). */
  max?: number;
  title?: string;
  /** What the choice is for: a line (and an image beside it) above everything else. */
  about?: { text: string, img?: string };
  /** A line above the list: what to choose. */
  hint?: string;
  /** Show each token's distance from this token. */
  from?: Token.Implementation | TokenDocument.Implementation;
  /** Tokens ticked to start with. */
  preselected?: readonly (Token.Implementation | TokenDocument.Implementation)[];
  /** The creature whose choice it is: asked of its player (else the GM) with the player save countdown; none: this client */
  actor?: Actor.Implementation | null;
}

export interface ChooseTokensProvider {
  /** The chosen tokens' documents, or null when cancelled. */
  choose(request: ChooseTokensRequest): Promise<TokenDocument.Implementation[] | null>;
}

const documentOf = (token: Token.Implementation | TokenDocument.Implementation): TokenDocument.Implementation =>
  token instanceof TokenDocument ? token : token.document;

const PICK_REQUEST = "midi-qol.pickTargets";
type PickTargets = (pick: TargetPick, request?: IncomingRequest) => Promise<string[] | null>;
let pickTargets: PickTargets;

/** midi's picker: the Target Confirmation dialog with the request's tokens to pick among, shown to the actor's owner on their client */
const midiChooser: ChooseTokensProvider = {
  async choose(request) {
    const uuids = (tokens: ChooseTokensRequest["tokens"] = []) => tokens.flatMap(token => documentOf(token).uuid ?? []);
    const include = uuids(request.tokens);
    if (!include.length) return [];
    const min = Math.max(0, request.min ?? 1);
    const pick: TargetPick = { actorUuid: request.actor?.uuid ?? undefined, include, start: uuids(request.preselected), min, max: Math.max(min, request.max ?? 1),
      from: request.from ? documentOf(request.from).uuid ?? undefined : undefined, title: request.title, about: request.about, hint: request.hint };
    // An actor's pick is its owner's, with the player save countdown: not answered in time, those ticked to start with
    const picked = !request.actor ? await pickTargets(pick) : await askOwner<string[]>(request.actor, { title: request.title ?? "", content: "", buttons: [], kind: "targets",
      timeoutMs: (configSettings.playerSaveTimeout ?? 0) * 1000, fallback: () => pick.start ?? [], request: { type: PICK_REQUEST, data: pick } });
    return picked ? picked.flatMap(uuid => { const document = fromUuidSync(uuid, { strict: false }); return document instanceof TokenDocument ? [document] : []; }) : null;
  }
};

declare module "../../api/services.js" {
  interface MidiServices { chooseTokens: ChooseTokensProvider }
}

export let chooseTokensService: ReturnType<typeof defineService<ChooseTokensProvider>>;

/** `pick` is midi's dialog (passed in to keep this module free of an import cycle with activityHelpers) */
export function defineChooseTokensService(pick: PickTargets) {
  pickTargets = pick;
  registerRequestHandler(PICK_REQUEST, (data: TargetPick, request: IncomingRequest) => pick(data, request));
  chooseTokensService = defineService<ChooseTokensProvider>("chooseTokens", { step: "targeting",
    kind: "single",
    label: "midi-qol.Services.Name.chooseTokens", description: "midi-qol.Services.About.chooseTokens"
  });
  chooseTokensService.register("midi-qol", midiChooser, { label: "midi-qol.EntryEditor.Automation.Source.midi" });
}

/**
 * The active provider's choice (midi's dialog by default): the chosen tokens' documents, or null when cancelled.
 * @param request `tokens`: those offered; `min`, `max`: how many may be chosen (default 1); `title`, `hint`: the dialog's text; `from`: the token distances are shown from; `preselected`: those ticked to start with; `actor`: whose choice it is (asked of its player)
 */
export async function chooseTokens(request: ChooseTokensRequest): Promise<TokenDocument.Implementation[] | null> {
  const provider = chooseTokensService?.get() ?? midiChooser;
  return provider.choose(request);
}
