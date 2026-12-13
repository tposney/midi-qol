import { configSettings, ALL_DAMAGE_KEY, safeGetGameSetting } from "../settings.js";
import { GameSystemConfig, MODULE_ID, i18nFormat } from "../../midi-qol.js";
import { TroubleShooter } from "../apps/TroubleShooter.js";
import { displayTokenName, setupDamageDetails } from "../utils.js";
import { prepareDamageListToJSON, requestReverseDamageCard } from "../GMAction.js";
import { Workflow } from "../Workflow.js";
import { addedIdOfRoll, isBaseDamageRoll } from "../lib/addedActivities.js";
import { cardMidiState, cardSourceActor, cardDamageRolls, cardTargetDetail, storedMidiFlag, cardDamageMatches } from "../lib/cardState.js";
import { CalcDamageOptions, CombinedTargetDescriptor, DamageApplicationOptions, DamageDescription, DamageListEntry, Dnd5eSystem } from "../../globals.js";

/** The two fields change-source cycling mutates, viewed generically. */
type CyclableOptions = { ignore?: Record<string, Set<string> | boolean | undefined>, downgrade?: Set<string> };

const MIDI_CHANGE_ICONS: Record<string, string> = {
  saved: "systems/dnd5e/icons/svg/activity/save.svg",
  superSaver: "systems/dnd5e/icons/svg/checked-shield.svg",
  semiSuperSaver: "systems/dnd5e/icons/svg/checked-shield.svg",
  uncannyDodge: "systems/dnd5e/icons/svg/activity/utility.svg",
  absorption: "systems/dnd5e/icons/svg/damage/healing.svg",
  DR: "systems/dnd5e/icons/svg/damage/threshold.svg",
  spell: "systems/dnd5e/icons/svg/activity/cast.svg",
  magic: "systems/dnd5e/icons/svg/activity/enchant.svg",
  nonmagic: "systems/dnd5e/icons/svg/activity/attack.svg"
};

/** As dnd5e's multiplier buttons show them. */
const MULTIPLIER_LABELS: Record<string, string> = { "0.25": "¼", "0.5": "½" };

export class DamageApplicationElementMidi extends globalThis.dnd5e.applications.components.DamageApplicationElement {
  chatMessage;
  damages: any[] = [];
  damageType: string = "defaultDamage";

  /** dnd5e fills `damages` from every damage roll on the card; this tray applies only its own type's. */
  connectedCallback() {
    this.damageType = this.dataset.damageType ?? "defaultDamage";
    super.connectedCallback();
    const rolls: Roll[] = cardDamageRolls(this.chatMessage, this.damageType);
    // Each added activity's other damage is kept apart: it applies by its own condition and save.
    const damagesOf = (group: Roll[], id: string) => (game.system as Dnd5eSystem).dice
      .aggregateDamageRolls(group, { respectProperties: true }).map(roll => ({
        properties: new Set(roll.options.properties ?? []),
        type: roll.options.type,
        value: Math.max(0, roll.total ?? 0),
        ...(id === "ammunition" ? { midiAmmunition: true } : id !== "own" ? { midiAdded: id } : {})
      }));
    const ids = [...new Set(["own", ...rolls.map(addedIdOfRoll)])];
    // The base damage part apart when an added activity takes its place for some targets
    const replaced = this.damageType === "defaultDamage" && !!cardMidiState(this.chatMessage)?.state?.baseReplaced?.length;
    this.damages = replaced
      ? [...damagesOf(rolls.filter(r => !isBaseDamageRoll(r)), "own"), ...damagesOf(rolls.filter(isBaseDamageRoll), "own").map(damage => ({ ...damage, midiBase: true }))]
      : ids.flatMap(id => damagesOf(rolls.filter(r => addedIdOfRoll(r) === id), id));
    this.targetList?.buildTargetsList();
  }


  /**
   * dnd5e marks every multiplier in use on the tray's row but not who has which; when targets differ, each pill shows
   * its own.
   */
  refreshMultiplier() {
    super.refreshMultiplier();
    const list: HTMLElement | undefined = this.targetList;
    const pills = Array.from(list?.querySelectorAll<HTMLElement>("target-pill") ?? []);
    const multipliers = pills.map(pill => {
      const uuid = pill.querySelector("option")?.value;
      return uuid ? this.getMergedOptions(uuid).multiplier as number : undefined;
    });
    const mixed = new Set(multipliers).size > 1;
    pills.forEach((pill, index) => {
      pill.querySelector(".midi-target-multiplier")?.remove();
      const multiplier = multipliers[index];
      if (!mixed || multiplier === undefined) return;
      const marker = document.createElement("span");
      marker.className = "midi-target-multiplier";
      marker.textContent = `×${MULTIPLIER_LABELS[String(multiplier)] ?? multiplier}`;
      pill.querySelector("label")?.after(marker);
    });
  }

  /** A target's figures change with its multiplier, set from its pane; keep the markers in step. */
  refreshListEntry(entry: HTMLElement, damage: { temp: number, tempMax: number, total: number }) {
    super.refreshListEntry(entry, damage);
    if (entry.isConnected && this.targetList?.isConnected) this.refreshMultiplier();
  }

  /**
   * Apply as midi's workflow does: each target's damage, as this tray calculates it, goes through the workflow's
   * damage hooks (CAT/CPR edit the damage item there), then the GM applies it and records a linked undo card.
   * dnd5e's Apply calls `actor.applyDamage`, which skips the hooks and leaves no undo card.
   */
  async _onApplyDamage(event: Event) {
    event.preventDefault();
    const message = this.chatMessage as ChatMessage.Implementation | undefined;
    // The card's workflow runs the damage hooks; another user's card only names the attacker (a read-only copy)
    const workflow = message?.uuid ? Workflow.findWorkflow(message.uuid) : undefined;
    const source = workflow ?? (message?.uuid ? Workflow.cardView(message.uuid) : undefined);
    const damageList: DamageListEntry[] = [];
    for (const option of Array.from<HTMLOptionElement>(this.targetList.querySelectorAll("option"))) {
      const token = fromUuidSync(option.value) as TokenDocument.Stored | null;
      const actor = token?.actor;
      if (!token?.isOwner || !actor?.uuid) continue;
      const calcDamageOptions = this.getMergedOptions(option.value);
      const combinedDamage: DamageDescription[] = foundry.utils.deepClone(actor.calculateDamage(this.damages, calcDamageOptions) || []);
      const midiOptions = (calcDamageOptions.midi ?? {}) as { saved?: boolean, superSaver?: boolean, semiSuperSaver?: boolean };
      const entry = setupDamageDetails({
        actorId: actor.id!,
        actorUuid: actor.uuid,
        options: calcDamageOptions as CalcDamageOptions,
        critical: false,
        calculatedDamages: combinedDamage,
        damages: this.damages,
        isHit: true,
        saved: !!midiOptions.saved,
        sceneId: token.parent?.id ?? "",
        semiSuperSaver: !!midiOptions.semiSuperSaver,
        superSaver: !!midiOptions.superSaver,
        totalDamage: this.damages.reduce((total: number, d: DamageDescription) => total + (d.value ?? 0), 0),
        targetUuid: token.uuid,
      }, actor);
      if (!entry) continue;
      // The GM applying it: the target's handlers run but can't cancel it
      if (workflow) await workflow.callDamageHooksAndMacros(entry, token, { cancellable: false });
      damageList.push(entry);
    }
    if (damageList.length) await requestReverseDamageCard({
      autoApplyDamage: "yesCard",
      actorId: source?.actor?.id,
      actorUuid: source?.actor?.uuid,
      charName: source?.token?.name ?? source?.actor?.name ?? game.user?.name,
      damageList: prepareDamageListToJSON(damageList),
      chatCardUuid: message?.uuid,
      updateOptions: { awaitDamageApplication: true },
      forceApply: true,
    }, workflow);
    if (safeGetGameSetting("dnd5e", "autoCollapseChatTrays") !== "manual") this.open = false;
  }

  /** Labels for the "all" type and midi's change types too */
  getChangeSourceOptions(type: string, change: string, options: DamageApplicationOptions, isActive: boolean):
    { label: string, mode: string, pressed: string, title: string } {
    let mode = "active";
    // The sources listed are what would apply without ignores (`potential`); one that doesn't apply is ignored or downgraded
    if (!isActive) {
      const downgradable = change === "immunity" || change === "resistance";
      if ((options.ignore?.[change] === true) || options.ignore?.[change]?.has?.(type)) mode = "ignore";
      else if (downgradable && ((options.downgrade === true) || (options.downgrade as Set<string>)?.has(type))) mode = "downgrade";
    }

    const changeKey = change.charAt(0).toUpperCase() + change.slice(1);
    const typeLabel = GameSystemConfig.damageTypes[type]?.label ?? GameSystemConfig.healingTypes?.[type]?.label
      ?? GameSystemConfig.damageResistanceTypes?.[type]?.label ?? "";
    // `title` is the plain description; `label` is it wrapped for the ignore/downgrade states.
    const title = i18nFormat(`DND5E.DamageApplication.Change.${changeKey}`, { type: typeLabel });
    let label = title;

    if (mode === "ignore") label = i18nFormat("DND5E.DamageApplication.Ignoring", { source: label });
    if (mode === "downgrade") label = i18nFormat("DND5E.DamageApplication.Downgrading", { source: label });

    // dnd5e's own `#buildChangeSources` reads `mode` (DND5E.DamageApplication.State.<mode>) and `title`
    return { label, mode, title, pressed: mode === "active" ? "false" : mode === "ignore" ? "true" : "mixed" };
  }

  /** Adds midi's change-source buttons to dnd5e's entry. */
  buildTargetListEntry(targetList: HTMLElement, { uuid, name }: { uuid: string, name?: string }): HTMLLIElement | void {
    const li = super.buildTargetListEntry(targetList, { uuid, name: name && displayTokenName(uuid, name) }) as HTMLLIElement | undefined;
    if (!li) return;

    // dnd5e shows no damage detail for tokens the user does not own, and neither does midi.
    const token = fromUuidSync(uuid) as TokenDocument.Implementation | null;
    if (!token?.isOwner || !(token.actor instanceof Actor)) return li;

    const targetOptions = this.getMergedOptions(uuid);
    const { active, potential } = this.calculateDamage(token.actor, targetOptions);
    this.#addInlineChangeSources(li, potential, active, targetOptions);
    return li;
  }

  /**
   * The change sources inline on the target row, icon only with the state on hover: dnd5e 6 shows them only in a
   * popover opened by right-clicking the pill. dnd5e's `#onPaneInteract` can't handle these clicks: it cycles
   * `#paneState.targets`, filled only when the pane opens.
   */
  #addInlineChangeSources(
    li: HTMLLIElement,
    sources: Record<string, Set<string> | boolean>,
    active: Record<string, Set<string> | boolean>,
    options: DamageApplicationOptions
  ): void {
    const pill = li.querySelector("target-pill");
    if (!pill) return;
    pill.querySelector(".midi-inline-changes")?.remove();
    // dnd5e's structure (`.target-pane > menu.menu-change-sources > li`), so its button styling applies; midi's CSS
    // undoes only the popover chrome.
    const row = document.createElement("div");
    row.classList.add("target-pane", "midi-inline-changes");
    const menu = document.createElement("menu");
    menu.classList.add("menu-change-sources", "unlist");
    row.append(menu);
    for (const [change, values] of Object.entries(sources)) {
      const types: string[] = change === "threshold"
        ? (values ? ["threshold"] : [])
        : Array.from((values ?? []) as Set<string>);
      for (const type of types) {
        // midi's changes take midi's icon, dnd5e's the damage type's. Uncanny dodge shows the image of what granted
        // it, recorded when the damage was calculated.
        const midiIcon = change === "uncannyDodge"
          ? (foundry.utils.getProperty(options, "midi.uncannyDodgeIcon") as string | undefined) ?? MIDI_CHANGE_ICONS[change]
          : MIDI_CHANGE_ICONS[change];
        // As dnd5e's own change sources: "ALL" is the All Damage trait, not a damage type.
        const icon = midiIcon
          ?? (type === ALL_DAMAGE_KEY ? "systems/dnd5e/icons/svg/damage/all.svg"
            : type === "threshold" ? "systems/dnd5e/icons/svg/damage/threshold.svg"
            : GameSystemConfig.damageTypes[type]?.icon ?? GameSystemConfig.healingTypes?.[type]?.icon
              ?? GameSystemConfig.damageResistanceTypes?.[type]?.icon);
        if (!icon) continue;
        const applies = change === "threshold" ? !!active.threshold : !!(active[change] as Set<string> | undefined)?.has?.(type);
        const { label, pressed } = this.getChangeSourceOptions(type, change, options, applies);
        const graphic = this.#changeSourceGraphic(icon);
        menu.insertAdjacentHTML("beforeend", `
          <li class="menu-change-source">
          <button type="button" class="change-source unbutton" data-midi-change-source
                  data-type="${type}" data-change="${change}"
                  aria-pressed="${pressed}" aria-label="${label}"
                  data-tooltip="${foundry.utils.escapeHTML(label)}" data-tooltip-direction="UP">
            <span class="icon${graphic.wrapperClass}">
              ${graphic.html}
              <i class="fa-solid fa-slash" inert></i>
              <i class="fa-solid fa-arrow-turn-down" inert></i>
            </span>
          </button>
          </li>`);
      }
    }
    if (!menu.children.length) return;
    row.addEventListener("click", event => this.#onInlineChangeSource(event, li));
    pill.append(row);
  }

  /** `dnd5e-icon` parses its src as SVG (to tint it), so a raster item image is a plain `<img>`. */
  #changeSourceGraphic(icon: string): { html: string, wrapperClass: string } {
    if (icon.toLowerCase().endsWith(".svg")) {
      return { html: `<dnd5e-icon src="${icon}" inert></dnd5e-icon>`, wrapperClass: "" };
    }
    // Marker class rather than `:has()` on the wrapper — midi keeps those out of chat-card layout.
    return { html: `<img class="midi-change-source-img" src="${icon}" alt="" inert>`, wrapperClass: " midi-icon-image" };
  }

  /**
   * Cycle a change source from the inline row, mirroring dnd5e's own state machine, for every token
   * in the pill: dnd5e groups tokens that share their options, and Apply applies each one's own.
   */
  #onInlineChangeSource(event: MouseEvent, li: HTMLLIElement): void {
    const button = (event.target as HTMLElement)?.closest<HTMLElement>("[data-midi-change-source]");
    if (!button) return;
    event.preventDefault();
    event.stopPropagation();   // the row is inside the pill's list; do not also toggle the target
    const { type, change } = button.dataset as { type: string, change: string };
    // As dnd5e's tray: the attacker's rules are the card's defaults, not the GM's to switch off
    const card = this.chatMessage?.system as { hasDamageApplicationOption?: (option: string, type: string) => boolean } | undefined;
    if (card?.hasDamageApplicationOption?.(change, type) || (change === "resistance" && card?.hasDamageApplicationOption?.("downgrade", type))) return;
    const uuids = Array.from(li.querySelectorAll<HTMLOptionElement>("target-pill option"), o => o.value);
    for (const uuid of uuids) {
      // The declared shape of `ignore` is a fixed set of keys; cycling treats it generically.
      const options = this.getTargetOptions(uuid) as unknown as CyclableOptions;
      const ignored = () => (options.ignore ??= {});
      const setFor = (key: string): Set<string> => {
        const current = ignored()[key];
        if (current instanceof Set) return current;
        const created = new Set<string>();
        ignored()[key] = created;
        return created;
      };
      if (change === "immunity") {
        const immunity = ignored().immunity;
        if (immunity instanceof Set && immunity.has(type)) {
          immunity.delete(type);
          if (!card?.hasDamageApplicationOption?.("downgrade", type)) (options.downgrade ??= new Set()).add(type);
        } else if (options.downgrade?.has(type)) options.downgrade.delete(type);
        else setFor(change).add(type);
      } else if (change === "threshold") {
        ignored().threshold = !ignored().threshold;
      } else {
        const current = ignored()[change];
        if (current instanceof Set && current.has(type)) current.delete(type);
        else setFor(change).add(type);
      }
    }
    const actor = (fromUuidSync(uuids[0] ?? "") as TokenDocument.Implementation | null)?.actor;
    if (!actor) return;
    const options = this.getMergedOptions(uuids[0]);
    const damage = this.calculateDamage(actor, options);
    this.refreshListEntry(li, damage);
    this.#addInlineChangeSources(li, damage.potential, damage.active, options);
  }

  /**
   * dnd5e's per-target options with midi's save/resistance detail. Built on `super`, which keeps dnd5e's multiplier
   * and `originatingMessage`: a `multiplier` set here would override the ×½/×2 buttons.
   */
  getTargetOptions(uuid: string): DamageApplicationOptions {
    const options = super.getTargetOptions(uuid) as DamageApplicationOptions;
    const sourceActorUuid = cardSourceActor(this.chatMessage)?.uuid;
    try {
        // dnd5e passes a token uuid; an actor uuid covers targets recorded without a token.
        const targets = (foundry.utils.getProperty(this.chatMessage, "system.targets") ?? []) as Array<CombinedTargetDescriptor>;
        const descriptor = targets.find(target => target.token === uuid || target.actor === uuid);
        if (!descriptor) return options;
        // A copy: the detail may be the card's own descriptor
        const targetDetails = foundry.utils.duplicate(cardTargetDetail(this.chatMessage, descriptor.token ?? uuid, descriptor)) as CombinedTargetDescriptor;
        options.midi = targetDetails;
        // What a successful save does to this tray's damage; the calculation adds Super Saver per damage entry.
        const saveMultiplier = targetDetails.saveMults?.[this.damageType as "defaultDamage" | "otherDamage" | "bonusDamage"];
        if (saveMultiplier !== undefined || targetDetails.saved)
          foundry.utils.setProperty(options, "midi.saveMultiplier", saveMultiplier ?? configSettings.defaultSaveMult);
        if (this.damageType === "defaultDamage" && cardMidiState(this.chatMessage)?.state?.baseReplaced?.includes(targetDetails.token ?? uuid))
          foundry.utils.setProperty(options, "midi.baseReplaced", true);
        if (this.damageType === "otherDamage") {
          // Null until worked out: the damage then applies to every target
          const midi = cardMidiState(this.chatMessage);
          const otherMatches: string[] | undefined = midi ? cardDamageMatches(midi, "otherDamage") : storedMidiFlag(this.chatMessage, "otherDamageMatchUuids");
          const ammunitionMatches: string[] | undefined = midi ? cardDamageMatches(midi, "ammunitionDamage") : storedMidiFlag(this.chatMessage, "ammunitionDamageMatchUuids");
          const token = targetDetails.token ?? uuid;
          if (otherMatches) foundry.utils.setProperty(options, "midi.otherApplies", otherMatches.includes(token));
          if (ammunitionMatches) foundry.utils.setProperty(options, "midi.ammunitionApplies", ammunitionMatches.includes(token));
          // Those added as the use ran, by id
          const added = Object.fromEntries((midi?.state?.addedActivities ?? []).filter(a => a.matches).map(a => [a.id, a.matches!.includes(token)]));
          if (Object.keys(added).length) foundry.utils.setProperty(options, "midi.addedApplies", added);
          if (targetDetails.saveMults?.ammunition !== undefined)
            foundry.utils.setProperty(options, "midi.ammunitionSaveMultiplier", targetDetails.saveMults.ammunition);
        }
        if (targetDetails.uncannyDodge) {
          foundry.utils.setProperty(options, "midi.uncannyDodge", true);
        }
    } catch (err) {
      const message = `midi-qol | damage tray: could not get the target options`;
      console.warn(message, err);
      TroubleShooter.recordError(err, message);
    }
    foundry.utils.setProperty(options, "midi.sourceActorUuid", sourceActorUuid);
    return options;
  }
  // Flag categories for active damage modifiers
  static SET_FLAGS = ["modification", "resistance", "vulnerability", "immunity",
    "absorption", "spell", "magic", "nonmagic", "DR", "uncannyDodge"];
  static SAVE_FLAGS = ["saved", "superSaver", "semiSuperSaver"]; // shown as one "all" icon
  static BOOL_FLAGS = ["threshold"];

  calculateDamage(actor: Actor.Implementation, options: DamageApplicationOptions) {
    const damages: DamageDescription[] = actor.calculateDamage(this.damages, options) || [];
    // @ts-expect-error amount, temp, tempMax are on the damages array
    const { amount: total, temp: rawTemp, tempMax: rawTempMax } = damages;
    const temp = Math.floor(Math.max(0, rawTemp ?? 0));
    const tempMax = rawTempMax ?? 0;

    const active: Record<string, Set<string> | boolean> = {};
    for (const flag of [...DamageApplicationElementMidi.SET_FLAGS, ...DamageApplicationElementMidi.SAVE_FLAGS]) {
      active[flag] = new Set();
    }
    for (const flag of DamageApplicationElementMidi.BOOL_FLAGS) {
      active[flag] = false;
    }

    try {
      for (const damage of damages) {
        const isDRType = ["none", "midi-none"].includes(damage.type);

        for (const flag of DamageApplicationElementMidi.SET_FLAGS) {
          if (damage.active?.type?.[flag]) (active[flag] as Set<string>).add(damage.type);
          if (damage.active?.all?.[flag]) (active[flag] as Set<string>).add("ALL");
          // Resistances matched by a filter (falling), keyed by CONFIG.DND5E.damageResistanceTypes
          for (const [special, value] of Object.entries(damage.active?.special ?? {})) {
            if ((value as Record<string, unknown>)?.[flag]) (active[flag] as Set<string>).add(special);
          }
        }
        // One "all" icon for saves; not for DR types
        if (!isDRType) {
          for (const flag of DamageApplicationElementMidi.SAVE_FLAGS) {
            if (damage.active?.type?.[flag] || damage.active?.all?.[flag]) (active[flag] as Set<string>).add("all");
          }
        }
        for (const flag of DamageApplicationElementMidi.BOOL_FLAGS) {
          if (damage.active?.[flag]) active[flag] = true;
        }
      }

      // The change sources are what would apply without the ignores (`potential`)
      return { temp, tempMax, total, active, potential: DamageApplicationElementMidi.#potential(damages, active, options) };
    } catch (err) {
      const message = `midi-qol | calculateDamage failed to calculate damage`;
      console.warn(message, err);
      TroubleShooter.recordError(err, message);
    }
    return { temp, tempMax, total, active, potential: active };
  }

  /**
   * dnd5e's change sources, as its `#flattenChanges` builds them from `potential`, with midi's own from `active` and
   * those the options ignore (an ignored one is not active, and its button must stay to switch it back)
   */
  static #potential(damages: DamageDescription[], active: Record<string, Set<string> | boolean>, options: DamageApplicationOptions): Record<string, Set<string> | boolean> {
    const categories = ["modification", "resistance", "vulnerability", "immunity"];
    const ignored: Record<string, unknown> = options.ignore && options.ignore !== true ? options.ignore : {};
    const potential: Record<string, Set<string> | boolean> = Object.fromEntries(Object.entries(active).map(([flag, value]) => {
      if (categories.includes(flag)) return [flag, new Set<string>()];
      if (!(value instanceof Set)) return [flag, value];
      const ignoredTypes = ignored[flag];
      return [flag, new Set([...value, ...(ignoredTypes instanceof Set ? ignoredTypes as Set<string> : [])])];
    }));
    potential.threshold = false;
    for (const damage of damages) {
      const d = damage.potential;
      if (!d) continue;
      if (d.threshold) potential.threshold = true;
      for (const category of categories) {
        const set = potential[category] as Set<string>;
        if (d.all?.[category]) set.add("ALL");
        if (d.type?.[category]) set.add(damage.type);
        for (const [special, value] of Object.entries(d.special ?? {})) if ((value as Record<string, unknown>)?.[category]) set.add(special);
      }
    }
    return potential;
  }
}
