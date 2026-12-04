import { defineService, entries, providers, reportServiceProblem } from "../../api/services.js";
import { safeGetGameSetting } from "../../settings.js";

/*
 * tokenVisuals (contributors): what an effect shows on its bearer's token. Effects say what is seen, not how:
 *
 *   flags.midi-qol.visuals: [{ kind: "duplicates", count: "3 - @state.duplicates.destroyed" }, { kind: "glow", color: "#40a0ff" }]
 *
 * Kinds: duplicates, blur, glow, shield, shimmer. `count`: a number or a formula over the effect's entry state
 * (`@state`); 0 or less shows nothing. `color`: a CSS colour (for JB2A, a colour name). `file`: a Sequencer database
 * path or file. The same kind from two effects is shown once, with the larger count.
 *
 * Visuals are recomputed from the actor's applied effects whenever an effect changes, the token is drawn or the
 * provider changes. Providers reconcile to exactly what they are given, so undo, expiry and deletions need nothing more.
 *
 *   MidiQOL.services.register("tokenVisuals", "my-module", {
 *     kinds: ["duplicates"],
 *     show: (token, visuals) => MyFx.reconcile(token, visuals)
 *   }, { priority: 30, available: () => game.modules.get("my-module")?.active });
 *
 * show() is called on every client: a provider that writes documents acts only for the active GM.
 * Each visual goes to the highest priority available provider that draws its kind and isn't switched off (setting
 * TokenVisualsOff); one with a `file` only to a provider that plays files. A provider is shown only its share.
 */

export const TOKEN_VISUAL_KINDS = ["duplicates", "blur", "glow", "shield", "shimmer"] as const;

/** As stored on an effect */
export interface VisualSpec {
  kind: string;
  count?: number | string;
  color?: string;
  file?: string;
}

/** What a token should show, one per kind */
export interface TokenVisual {
  kind: string;
  count?: number;
  color?: string;
  file?: string;
  /** The effect it comes from (the first, when several show the kind) */
  effectUuid: string;
}

export interface TokenVisualsProvider {
  /** The kinds it draws; others are not passed to it */
  kinds: readonly string[];
  /** It plays a visual's `file` (a Sequencer database path or a file) */
  files?: boolean;
  /** Make the token show exactly these (an empty list: nothing of midi's) */
  show(token: TokenDocument.Implementation, visuals: readonly TokenVisual[]): void | Promise<void>;
}

declare module "../../api/services.js" {
  interface MidiServices { tokenVisuals: TokenVisualsProvider }
}

export let tokenVisualsService: ReturnType<typeof defineService<TokenVisualsProvider>>;

export function defineTokenVisualsService() {
  tokenVisualsService = defineService<TokenVisualsProvider>("tokenVisuals", {
    kind: "contributors",
    description: "Draws what effects show on their bearer's token (Mirror Image's duplicates, Blur, a glow); each kind by the best provider that draws it"
  });
}

/** The providers the table has switched off */
function switchedOff(): Set<string> {
  const off = safeGetGameSetting("midi-qol", "TokenVisualsOff") as Iterable<string> | undefined;
  return new Set(off ?? []);
}

/** The providers that may draw, best first: available and not switched off */
export function usableTokenVisualProviders(): { id: string, label: string, provider: TokenVisualsProvider }[] {
  const off = switchedOff();
  const registered = new Map(entries<TokenVisualsProvider>("tokenVisuals").map(e => [e.id, e.provider]));
  return providers("tokenVisuals").filter(p => p.available && !off.has(p.id) && registered.has(p.id))
    .sort((a, b) => b.priority - a.priority).map(p => ({ id: p.id, label: p.label ?? p.id, provider: registered.get(p.id)! }));
}

/** The provider that draws a visual: the best usable one that draws its kind (and plays its file, when it has one) */
export function tokenVisualProviderFor(visual: { kind: string, file?: string }, usable = usableTokenVisualProviders()) {
  return usable.find(p => p.provider.kinds.includes(visual.kind) && (!visual.file || p.provider.files));
}

/** A visual's count: a number, or a formula over the effect's entry state */
export function visualCount(count: number | string, effect: ActiveEffect.Implementation): number | undefined {
  if (typeof count === "number") return Math.floor(count);
  const state = (effect.getFlag("midi-qol", "entryState") ?? {}) as Record<string, unknown>;
  try {
    const value = Roll.safeEval(Roll.replaceFormulaData(count, { state }, { missing: "0" }));
    return Number.isFinite(value) ? Math.floor(value) : undefined;
  } catch (err) {
    console.warn(`midi-qol | tokenVisuals: ${effect.name}'s count "${count}" can't be worked out`, err);
    return undefined;
  }
}

/**
 * What `token` should show: its actor's applied effects' visuals
 * @param token the token whose actor's effects are read
 */
export function tokenVisuals(token: TokenDocument.Implementation): TokenVisual[] {
  const byKind = new Map<string, TokenVisual>();
  for (const effect of token.actor?.appliedEffects ?? []) {
    const specs = effect.getFlag("midi-qol", "visuals");
    if (!Array.isArray(specs)) continue;
    for (const spec of specs) {
      if (!spec?.kind) continue;
      const count = spec.count === undefined ? undefined : visualCount(spec.count, effect);
      if (spec.count !== undefined && !(count && count > 0)) continue;
      const known = byKind.get(spec.kind);
      if (known) {
        if (count !== undefined) known.count = Math.max(known.count ?? 0, count);
        continue;
      }
      byKind.set(spec.kind, {
        kind: spec.kind, effectUuid: effect.uuid,
        ...(count !== undefined ? { count } : {}), ...(spec.color ? { color: spec.color } : {}), ...(spec.file ? { file: spec.file } : {})
      });
    }
  }
  return [...byKind.values()];
}

/** What each token was last asked to show: each provider's share */
const shown = new Map<string, { providerIds: string[], key: string }>();
const queues = new Map<string, Promise<unknown>>();

function providerById(id: string | undefined): TokenVisualsProvider | undefined {
  return id ? entries<TokenVisualsProvider>("tokenVisuals").find(e => e.id === id)?.provider : undefined;
}

async function show(providerId: string, provider: TokenVisualsProvider, token: TokenDocument.Implementation, visuals: readonly TokenVisual[]) {
  try { await provider.show(token, visuals); }
  catch (err) { reportServiceProblem("tokenVisuals", providerId, `show() failed for ${token.name}`, err); }
}

/**
 * Bring `token` up to date; `force`: even when nothing seems to have changed (it was redrawn)
 * @param token the token whose visuals are shown
 * @param force show them even when they are what was last shown
 */
export function refreshTokenVisuals(token: TokenDocument.Implementation, force = false): Promise<unknown> {
  const uuid = token.uuid;
  if (!uuid) return Promise.resolve();
  const run = async () => {
    const usable = usableTokenVisualProviders();
    const shares = new Map<string, TokenVisual[]>();
    for (const visual of tokenVisuals(token)) {
      const by = tokenVisualProviderFor(visual, usable);
      if (by) shares.set(by.id, [...(shares.get(by.id) ?? []), visual]);
    }
    const key = JSON.stringify([...shares].map(([id, visuals]) => [id, visuals.map(({ effectUuid, ...visual }) => visual)]));
    const last = shown.get(uuid);
    if (!force && last?.key === key) return;
    // One that drew here before and has no share now clears what it drew
    for (const id of last?.providerIds ?? []) {
      const old = shares.has(id) ? undefined : providerById(id);
      if (old) await show(id, old, token, []);
    }
    shown.set(uuid, { providerIds: [...shares.keys()], key });
    for (const [id, visuals] of shares) {
      const provider = usable.find(p => p.id === id)?.provider;
      if (provider) await show(id, provider, token, visuals);
    }
  };
  const next = (queues.get(uuid) ?? Promise.resolve()).then(run, run);
  queues.set(uuid, next);
  return next;
}

/** Every token on the canvas */
export function refreshAllTokenVisuals(force = false): Promise<unknown> {
  return Promise.all((canvas?.tokens?.placeables ?? []).map(t => refreshTokenVisuals(t.document, force)));
}

function actorOf(effect: ActiveEffect.Implementation): Actor.Implementation | undefined {
  const parent = effect.parent;
  if (parent instanceof Actor) return parent;
  return parent instanceof Item ? parent.actor ?? undefined : undefined;
}

function refreshForEffect(effect: ActiveEffect.Implementation) {
  for (const token of actorOf(effect)?.getActiveTokens(false, true) ?? []) refreshTokenVisuals(token as TokenDocument.Implementation);
}

export function setupTokenVisuals() {
  for (const hook of ["createActiveEffect", "updateActiveEffect", "deleteActiveEffect"] as const)
    Hooks.on(hook, (effect: ActiveEffect.Implementation) => refreshForEffect(effect));
  // A token's drawing is new (scene drawn, token created or redrawn): whatever a client drew on the old one is gone
  Hooks.on("drawToken", (token: Token.Implementation) => { refreshTokenVisuals(token.document, true); });
  Hooks.on("canvasTearDown", () => shown.clear());
  Hooks.on("midi-qol.servicesChanged", (serviceId: string) => { if (serviceId === "tokenVisuals") refreshAllTokenVisuals(); });
}
