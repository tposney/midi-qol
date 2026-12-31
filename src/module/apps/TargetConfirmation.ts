import { tokenFor, tokenOf } from "../lib/tokenResolver.js";
import { activityTargetFilter } from "../lib/targetFilter.js";
import { isFlankedMode } from "../../rules/flanking/index.js";
import { markFlanking } from "../../rules/flanking/marking.js";
import { computeFlankingStatus } from "../services/flanking/service.js";
import { Activity } from "../../globals.js";
import { i18n, error, i18nFormat } from "../../midi-qol.js";
import { checkMechanic, configSettings, targetConfirmation } from "../settings.js";
import { TOTAL_COVER, HALF_COVER, THREE_QUARTERS_COVER, activityHasAreaTarget, checkActivityRange, getCoverBonus, isInCombat, isValidTarget, updateUserTargets, getTokenName } from "../utils.js";
import { shouldEnforceSingleTarget } from "../activities/activityHelpers.js";
import { getTokenPlayerName } from "../utils.js";
import { TroubleShooter } from "./TroubleShooter.js";
import { getDistance } from "../services/distance/service.js";
import ApplicationV2 = foundry.applications.api.ApplicationV2
import { WorkflowOptions } from "../Workflow.js";
const { HandlebarsApplicationMixin } = foundry.applications.api;

const OVERLAY_ALPHA = 0.6;
const OVERLAY_NAME = "MidiTargetConfirmationMouseOverOverlay";

/**
 * What the dialog picks among and shows. Plain data (a pick asked of another client is sent as this), but for
 * `selectable` and `details`, which only a use's own confirmation has (activityPick)
 */
export interface TargetPick {
  /** Whose token sides and ranges are from, and whose sheet is put aside */
  actorUuid?: string;
  /** How many may be picked (no `max`: any number) */
  min?: number;
  max?: number;
  /** The only tokens that may be picked, and those that may not (uuids) */
  include?: string[];
  exclude?: string[];
  /** Targeted to start with (uuids); none: the user's targets as they are */
  start?: string[];
  /** Each target's distance is shown from this token (a uuid) */
  from?: string;
  title?: string;
  /** What the pick is for (with an image), what to pick (in place of the count), and why a confirmation was asked for */
  about?: { text: string, img?: string };
  hint?: string;
  reason?: string;
  /** What is picked, in the instructions ("creature", "enemy"); none: targets */
  targetType?: string;
  /** "Roll" on the button that confirms (a use's); else "Confirm" */
  rolls?: boolean;
  selectable?(token: Token.Implementation): boolean;
  /** The lines under a target (range, cover) */
  details?(target: Token.Implementation): string[] | Promise<string[]>;
}

/** A use's own confirmation: what its activity targets, how many, and each target's range, cover and flanking */
export function activityPick(activity: Activity, options: TargetConfirmationOptions = {}): TargetPick {
  let max = activity.target?.affects?.count ? Number(activity.target.affects.count) : undefined;
  const inCombat = activity.item.parent && isInCombat(activity.item.parent);
  const requiresTargets = configSettings.requiresTargets === "always"
    || (configSettings.requiresTargets === "tokens" && (canvas?.scene?.tokens.size ?? 0) > 0)
    || (configSettings.requiresTargets === "combat" && inCombat);
  // @ts-expect-error no dnd5e-types
  if (activity.item.type === "weapon" && requiresTargets && shouldEnforceSingleTarget(activity)) max = 1;
  const token = tokenOf(tokenFor(activity.actor));
  const filter = activityTargetFilter(activity);
  const side = (target: Token.Implementation) => (token?.document?.disposition ?? 1) * target.document.disposition;
  const type = activity.target?.affects?.type;
  return {
    actorUuid: activity.actor?.uuid ?? undefined, max, include: options.onlyTargets ?? options.workflowOptions?.includeTargets, exclude: options.workflowOptions?.excludeTargets,
    start: options.startTargets,
    title: options.title, reason: options.targetConfirmationReason, targetType: type, rolls: true,
    selectable: target => !(type === "enemy" && side(target) >= 0) && !(type === "ally" && side(target) < 0) && (!filter || filter(target)),
    details: async target => {
      const details: string[] = [];
      if (isFlankedMode() && token && await computeFlankingStatus(token, target)) details.push((i18n("midi-qol.Flanked") ?? "Flanked"));
      let attackerToken = token;
      if (token && checkMechanic("checkRange") !== "none" && (["mwak", "msak", "rwak", "rsak", "utility", "check", "save", "damage"].includes(activity.actionType))) {
        const { result, attackingToken } = checkActivityRange(activity, token, new Set([target]), false);
        if (attackingToken?.object) attackerToken = attackingToken.object;
        const range = { normal: "DND5E.RangeNormal", dis: "DND5E.RangeLong", fail: "midi-qol.OutOfRange" }[result as string];
        if (range) details.push(i18n(range));
      }
      // Cover display: always check status-based cover (coverTotal etc.); only show "No Cover" when a cover module is configured
      if (!activityHasAreaTarget(activity)) {
        const hasCoverModule = typeof configSettings.optionalRules.coverCalculation === "string" && configSettings.optionalRules.coverCalculation !== "none";
        const targetCover = attackerToken ? getCoverBonus(attackerToken, target, activity) : 0;
        const named = { [HALF_COVER]: i18n("DND5E.CoverHalf"), [THREE_QUARTERS_COVER]: i18n("DND5E.CoverThreeQuarters"), [TOTAL_COVER]: i18n("DND5E.CoverTotal"), 0: i18n("No") }[targetCover];
        if (targetCover > 0 || hasCoverModule) details.push(named !== undefined ? `${named} ${i18n("DND5E.Cover")}` : `+${targetCover} ${i18n("DND5E.Cover")}`);
      }
      return details;
    }
  };
}

export class TargetConfirmationDialog extends HandlebarsApplicationMixin(ApplicationV2) {
  callback: ((data) => {}) | undefined;
  pick: TargetPick;
  data: { targets: Token.Implementation[], options: any };
  notAllowedTexture: PIXI.Texture | null = null;
  hookId: number | undefined;
  hoverHookId: number | undefined;
  moveHookId: number | undefined;

  /** `(pick, options)`; also as released: `(actor, activity, user, options)`, a use's own confirmation */
  constructor(pick: TargetPick | Actor.Implementation, second?: Activity | TargetConfirmationOptions, _user?: User.Implementation | null, third?: TargetConfirmationOptions) {
    const options = (pick instanceof Actor ? third : second as TargetConfirmationOptions | undefined) ?? {};
    super(options);
    this.pick = pick instanceof Actor ? activityPick(second as Activity, options) : pick;
    this.position.left = TargetConfirmationDialog.xPosition;
    this.position.top = TargetConfirmationDialog.yPosition;
    this.data = { targets: [], options };
    // Carries the alt/ctrl keys pressed when completing the dialog
    this.callback = function (value) {
      foundry.utils.setProperty(options, "workflowOptions.advantage", options.workflowOptions?.advantage);
      foundry.utils.setProperty(options, "workflowOptions.disadvantage", options.workflowOptions?.disadvantage);
      foundry.utils.setProperty(options, "workflowOptions.fastForward", options.workflowOptions?.fastForward);
      return options.callback ? options.callback(value) : value;
    }
    if (this.pick.start) updateUserTargets(this.pick.start.map(uuid => (fromUuidSync(uuid, { strict: false }) as TokenDocument.Implementation | null)?.id ?? null));
    this.validateAndUpdateTargets();
    const token = this.pick.rolls && isFlankedMode() ? this.#origin : undefined;
    if (token) for (const target of game.user?.targets ?? []) markFlanking(token, target);
    return this;
  }

  /** The token sides, ranges and distances are from */
  get #origin() { return tokenOf(tokenFor(this.pick.actorUuid)); }

  get title() {
    return this.pick.title ?? i18n("midi-qol.TargetConfirmation.Name");
  }

  static get xPosition() {
    const left = 100;
    const middle = window.innerWidth / 2 - 155;
    let adjustment = 20;

    const right = window.innerWidth - adjustment - (ui.sidebar?.element.clientWidth ?? 10) - 300;
    switch (targetConfirmation.gridPosition?.x) {
      case -1: return left;
      case 0: return middle;
      default:
      case 1: return right;
    }
  }

  static get yPosition() {
    const top = 100;
    const middle = window.innerHeight / 2 - 100;
    const bottom = window.innerHeight - 200;
    switch (targetConfirmation.gridPosition?.y) {
      case -1: return top;
      case 0: return middle;
      default:
      case 1: return bottom;
    }
  }

  static override PARTS = {
    main: { template: "modules/midi-qol/templates/apps/TargetConfirmation/targetConfirmation.hbs", scrollable: [".midi-qol-target-confirmation-list"] },
    footer: { template: "templates/generic/form-footer.hbs" }
  };

  static override DEFAULT_OPTIONS: foundry.applications.api.ApplicationV2.DefaultOptions = {
    // Its own id: one closing as the next opens would take the next's element and registration with it
    id: "midi-qol-targetConfirmation-{id}",
    window: {
      title: "midi-qol.TargetConfirmation.Name",
      resizable: true,
      contentClasses: ["standard-form"]
    },
    classes: ["midi-targeting"],
    position: {
      width: 360,
      height: "auto" as "auto",
      left: 100,
      top: 100
    },
    actions: {
      roll: this.#onRoll,
      cancel: this.#onCancel,
      clearTargets: this.#onClearTargets
    }
  };

  validateAndUpdateTargets() {
    const targets = Array.from(game.user?.targets ?? []);
    let validTargets: Array<string | null> = [];
    for (let target of targets) {
      // The user's own targets: an object's stand-in among them stays
      if (!isValidTarget(target, { standIns: true })) continue;

      if (!this.isTargetSelectable(target)) continue;

      validTargets.push(target.id);
    }
    updateUserTargets(validTargets);
  }

  /** Remove a token's overlay sprite; the shared texture is kept. */
  removeNotAllowedOverlay(token: Token.Implementation | undefined) {
    const overlay = token?.mesh?.getChildByName(OVERLAY_NAME);
    if (overlay) {
      token!.mesh?.removeChild(overlay);
      overlay.destroy();
    }
  }

  /** Clear all overlays on close, so the hovered token isn't left with an orphan. */
  removeAllNotAllowedOverlays() {
    for (const token of canvas?.tokens?.placeables ?? []) this.removeNotAllowedOverlay(token);
  }

  hoverToken(token: Token.Implementation, hovered: boolean) {
    if (!hovered) {
      this.removeNotAllowedOverlay(token);
      return;
    }
    if (ui.controls?.control?.name !== "tokens" || ui.controls?.tool?.name !== "target") return;

    // No indication at all for invalid targets
    if (!isValidTarget(token)) return;

    if (this.isTargetSelectable(token)) return;

    if (token.mesh?.getChildByName(OVERLAY_NAME)) return;

    if (!this.notAllowedTexture || !token.mesh) {
      return;
    }
    const sprite = new PIXI.Sprite(this.notAllowedTexture);

    sprite.name = OVERLAY_NAME;
    sprite.alpha = OVERLAY_ALPHA;
    sprite.tint = 0xFF0000;

    sprite.anchor.set(0.5);
    sprite.x = 0;
    sprite.y = 0;

    // In the mesh's space: undo its scale and rotation
    sprite.width = token.w / token.mesh.scale.x;
    sprite.height = token.h / token.mesh.scale.y;

    sprite.rotation = -Math.toRadians(token.mesh.angle);

    token.mesh.addChild(sprite);
  }

  isTargetSelectable(token: Token.Implementation): boolean {
    const { include, exclude, selectable } = this.pick, uuid = token.document.uuid ?? "";
    return !(include && !include.includes(uuid)) && !exclude?.includes(uuid) && (selectable?.(token) ?? true);
  }

  async _prepareContext(options: ApplicationV2.RenderOptions) {
    let context: ApplicationV2.RenderContext & {
      blurb?: string;
      about?: TargetPick["about"];
      reason?: string;
      buttons?: {
        type?: string;
        icon?: string;
        label?: string;
        action?: string;
        default?: boolean;
        hidden?: boolean;
        disabled?: boolean;
      }[]
      targets: (Token.Implementation | {
        name: string;
        img: string;
        displayedDisposition?: string;
        details: string;
        hasDetails: boolean;
        uuid: string | null;
      })[]
    } = { ...await super._prepareContext(options), targets: [] };
    const targets = Array.from(game.user?.targets ?? []);
    context.targets = [];
    const token = this.#origin;
    const from = this.pick.from ? tokenOf(tokenFor(this.pick.from)) : undefined;
    for (let target of targets) {
      // Already validated: before first render and on each targeting change

      let img = target.document.texture.src as string;
      if (foundry.helpers.media.VideoHelper.hasVideoExtension(img)) {
        img = await game.video?.createThumbnail(img as string, { width: 50, height: 50 }) ?? "";
      }

      const details = await this.pick.details?.(target) ?? [];
      const distance = from ? getDistance(from, target, {}) : -1;
      if (distance >= 0) details.push(`${Math.round(distance)} ${canvas?.scene?.grid.units ?? ""}`);

      // A rule's pick (a heal's): the hit points of those the user may see them for
      const hp = (target.actor?.system as { attributes?: { hp?: { value?: number, effectiveMax?: number, max?: number } } } | undefined)?.attributes?.hp;
      if (!this.pick.rolls && hp && game.user && target.actor?.testUserPermission(game.user, "OBSERVER")) details.unshift(`${i18n("DND5E.HP")} ${hp.value ?? 0}/${hp.effectiveMax ?? hp.max ?? 0}`);
      const friendly = target.document.disposition !== CONST.TOKEN_DISPOSITIONS.SECRET
        && (token?.document.disposition ?? 0) * target.document.disposition === CONST.TOKEN_DISPOSITIONS.FRIENDLY;
      context.targets.push({ name: game.user?.isGM ? getTokenName(target) : getTokenPlayerName(target) ?? "", img,
        displayedDisposition: friendly && this.pick.rolls ? i18n("TOKEN.DISPOSITION.FRIENDLY") : undefined, details: details.join(" - "), hasDetails: details.length > 0, uuid: target.document.uuid });
    }
    // No count (unlimited): "any number", not "up to Infinity"
    const { min, max, hint } = this.pick;
    context.about = this.pick.about;
    context.blurb = hint ? `<p>${foundry.utils.escapeHTML(hint)}</p><p class="hint">${i18n("midi-qol.TargetConfirmation.HowTo")}</p>` : max !== undefined && Number.isFinite(max)
      ? i18nFormat("midi-qol.TargetConfirmation.Blurb", { targetCount: min && min < max ? `${min}-${max}` : max, targetType: this.pick.targetType || "targets" })
      : i18n("midi-qol.TargetConfirmation.BlurbAny");
    // Why it was asked for, when the use says (most uses don't)
    context.reason = this.pick.reason || undefined;
    // How many are picked of those allowed, on the button that confirms
    const count = max !== undefined && Number.isFinite(max) ? ` (${targets.length}/${max})` : "";
    context.buttons = [
      { type: "button", icon: this.pick.rolls ? "fa-solid fa-dice-d20" : "fa-solid fa-check", label: `${i18n(this.pick.rolls ? "DND5E.Roll" : "Confirm")}${count}`, action: "roll", default: true, disabled: targets.length < (min ?? 0) },
      { type: "button", icon: "fa-solid fa-stop", label: "Cancel", action: "cancel" },
      { type: "button", icon: "fa-solid fa-check", label: "midi-qol.TargetConfirmation.Clear", action: "clearTargets", hidden: true }
    ];
    return context;
  }

  /** More targeted than may be picked: the user is told */
  #tooMany(): boolean {
    const max = this.pick.max, many = !!max && (game.user?.targets?.size ?? 0) > max;
    if (many) ui.notifications?.warn(i18nFormat("midi-qol.wrongNumberTargets", { allowedTargets: max }));
    return many;
  }

  static #onRoll(this: TargetConfirmationDialog) {
    if (this.#tooMany()) return;
    this.doCallback(true);
    this.close();
  }

  static #onCancel(this: TargetConfirmationDialog) {
    this.doCallback(false);
    this.close();
  }

  static #onClearTargets(this: TargetConfirmationDialog) {
    updateUserTargets([]);
    this.data.targets = [];
    this.render();
  }

  async _onRender(context, options) {
    await super._onRender(context, options);

    // Load once - _onRender runs on every re-render.
    if (!this.notAllowedTexture) {
      const NOT_ALLOWED_TEXTURE_PATH = "icons/svg/cancel.svg";
      const texture = await foundry.canvas.loadTexture(NOT_ALLOWED_TEXTURE_PATH);
      if (texture instanceof PIXI.Texture) this.notAllowedTexture = texture;
      else error(`TargetConfirmation | Failed to load texture from ${NOT_ALLOWED_TEXTURE_PATH}`);
    }

    if (canvas) {
      for (const img of Array.from(this.element.getElementsByTagName("img"))) {
        img.style.border = "none";
        const box = img.closest(".midi-qol-box"), token = () => tokenOf(tokenFor(img.id));
        const hover = (hovered: boolean) => () => { const t = token(); if (t) { t.hover = hovered; t.refresh(); } };
        box?.addEventListener("contextmenu", () => { const t = token(); if (t) { t.setTarget(false, { releaseOthers: false }); this.render(); } });
        box?.addEventListener("click", () => { const t = token(); if (t) void canvas.ping(t.center); });
        box?.addEventListener("mouseover", hover(true));
        box?.addEventListener("mouseout", hover(false));
      }
    }
    this.#keepOnScreen();
  }

  /** The dialog grows with its targets: keep its bottom edge on screen (it opens near the bottom by default). */
  #keepOnScreen() {
    const height = this.element?.offsetHeight ?? 0;
    const top = this.position.top ?? 0;
    const maxTop = Math.max(0, window.innerHeight - height - 10);
    if (height && top > maxTop) this.setPosition({ top: maxTop });
  }

  /** Hooks are added once shown and removed on any close, so a dialog that never renders leaves none behind. */
  async _onFirstRender(context, options) {
    await super._onFirstRender(context, options);
    this.hookId = Hooks.on("targetToken", (user, token, targeted) => {
      // Answered and closing: the targets are no longer its to check
      if (user !== game.user || this.#callbackFired) return;
      if (game.user.targets) {
        this.validateAndUpdateTargets();
      }
      // Validate max number of targets after target validation, so that invalid targets can be removed without triggering a warning
      this.#tooMany();

      const newTargets = Array.from(game.user.targets ?? []);
      // Do not re-render if the targets have not changed
      if (!newTargets.equals(this.data.targets ?? [])) {
        this.data.targets = newTargets;
        this.render();
      }
    });

    this.hoverHookId = Hooks.on("hoverToken", (token, hovered) => {
        this.hoverToken(token, hovered);
    });
    // The cover and range shown depend on where the attacker and targets are.
    const refresh = foundry.utils.debounce(() => { if (this.rendered) this.render(); }, 100);
    this.moveHookId = Hooks.on("updateToken", (tokenDocument, changed) => {
      if (!("x" in changed || "y" in changed || "elevation" in changed)) return;
      const attacker = this.#origin;
      if (tokenDocument.id === attacker?.id || [...(game.user?.targets ?? [])].some(t => t.id === tokenDocument.id)) refresh();
    });
  }

  async _onClose(options) {
    if (this.hookId !== undefined) Hooks.off("targetToken", this.hookId);
    if (this.hoverHookId !== undefined) Hooks.off("hoverToken", this.hoverHookId);
    if (this.moveHookId !== undefined) Hooks.off("updateToken", this.moveHookId);
    this.removeAllNotAllowedOverlays();
    return super._onClose(options);
  }

  close(options = {}) {
    this.doCallback(false);
    return super.close(options);
  }

  #callbackFired = false;
  doCallback(value = false) {
    // close() always calls doCallback(false) - only the first call (e.g. roll) may win
    if (this.#callbackFired) return;
    this.#callbackFired = true;
    try {
      if (this.callback) this.callback(value);
    } catch (err) {
      const message = `TargetConfirmation | calling callback failed`;
      TroubleShooter.recordError(err, message);
      error(message, err);
    }
  }
}

export type TargetConfirmationOptions = Partial<ApplicationV2.Configuration> & {
  callback?: (value: unknown) => void;
  workflowOptions?: WorkflowOptions;
  title?: string;
  /** Why the confirmation was asked for, shown above the instructions (most confirmations have none) */
  targetConfirmationReason?: string;
  /** Targeted to start with (uuids): an area's creatures; none: the user's targets */
  startTargets?: string[];
  /** The only tokens that may be picked (uuids): an area's creatures, for one that chooses among them */
  onlyTargets?: string[];
}
