import { i18n, debug, debugEnabled } from "../midi-qol.js";
import { configSettings } from "./settings.js";
import { areMidiKeysPressed, isAutoFastForward } from "./utils.js";

const SUPPORTED_SHEETS = [
  "CharacterActorSheet",
  "NPCActorSheet"
];

/** Adds midi's item info and activity buttons to dnd5e's actor sheets. */
export function setupSheetQol() {
  for (const sheetName of SUPPORTED_SHEETS) {
    const hookName = `render${sheetName}`;
    if (debugEnabled > 0) debug("Registering sheetQOL hook:", hookName);
    // @ts-expect-error Dynamic hook names not in HookConfig
    Hooks.on(hookName, injectMidiButtons);
  }
}

function injectMidiButtons(app: any, html: HTMLElement, context?: object, options?: object) {
  if (!configSettings.addSheetButtons) return;

  const element = html instanceof HTMLElement ? html : html[0];
  if (!element) return;

  if (debugEnabled > 0) debug("injectMidiButtons called for", app.constructor.name);

  element.querySelectorAll(".item.collapsible > .item-row").forEach(itemRow => {
    const itemElement = itemRow.closest(".item") as HTMLElement;
    const itemId = itemElement?.dataset.itemId;
    const item = app.document?.items?.get(itemId) ?? app.actor?.items?.get(itemId);
    if (!item) return;

    injectInfoIcon(itemRow as HTMLElement, item);
  });

  element.querySelectorAll(".item.collapsible .item-description .wrapper").forEach(wrapper => {
    const itemElement = wrapper.closest(".item") as HTMLElement;
    const itemId = itemElement?.dataset.itemId;
    const item = app.document?.items?.get(itemId) ?? app.actor?.items?.get(itemId);
    if (!item) return;

    wrapper.querySelectorAll(".activity-row").forEach(activityRow => {
      const activityId = (activityRow as HTMLElement).dataset.activityId;
      const activity = item.system.activities?.get(activityId);
      if (!activity) return;

      injectActivityButtons(activityRow as HTMLElement, item, activity);
    });
  });

  attachMidiButtonHandlers(element, app);
}

/** An info icon between the item's image and its name */
function injectInfoIcon(itemRow: HTMLElement, item: any) {
  if (itemRow.querySelector(".midi-info-icon")) return;

  const itemName = itemRow.querySelector(".item-name");
  if (!itemName) return;

  const infoHtml = `<a class="midi-info-icon" data-midi-action="info" data-item-id="${item.id}" data-tooltip="${i18n("midi-qol.buttons.showChatInfo")}"><i class="fas fa-info-circle"></i></a>`;

  const itemImage = itemName.querySelector(".item-image");
  if (itemImage) {
    itemImage.insertAdjacentHTML("afterend", infoHtml);
  } else {
    itemName.insertAdjacentHTML("afterbegin", infoHtml);
  }
}

function injectActivityButtons(activityRow: HTMLElement, item: any, activity: any) {
  if (activityRow.querySelector(".midi-activity-buttons")) return;

  const buttons: string[] = [];
  const itemId = item.id;
  const activityId = activity.id;

  if (activity.hasAttack) {
    buttons.push(`
      <button type="button" data-midi-action="attack" data-item-id="${itemId}" data-activity-id="${activityId}"
              data-tooltip="${i18n("midi-qol.buttons.attack")}">
        <dnd5e-icon src="systems/dnd5e/icons/svg/activity/attack.svg"></dnd5e-icon>
      </button>
    `);
  }

  if (activity.hasDamage) {
    buttons.push(`
      <button type="button" data-midi-action="damage" data-item-id="${itemId}" data-activity-id="${activityId}"
              data-tooltip="${i18n("midi-qol.buttons.damage")}">
        <dnd5e-icon src="systems/dnd5e/icons/svg/activity/damage.svg"></dnd5e-icon>
      </button>
    `);

    if (item.isVersatile) {
      buttons.push(`
        <button type="button" data-midi-action="versatile" data-item-id="${itemId}" data-activity-id="${activityId}"
                data-tooltip="${i18n("midi-qol.buttons.versatileDamage")}">
          <i class="fas fa-hand-fist"></i>
        </button>
      `);
    }
  }

  if (activity.roll?.formula) {
    buttons.push(`
      <button type="button" data-midi-action="use" data-item-id="${itemId}" data-activity-id="${activityId}"
              data-tooltip="${i18n("midi-qol.buttons.itemUse")}">
        <dnd5e-icon src="systems/dnd5e/icons/svg/activity/utility.svg"></dnd5e-icon>
      </button>
    `);
  }

  if (buttons.length === 0) return;

  const buttonsHtml = `<div class="midi-activity-buttons">${buttons.join("")}</div>`;

  activityRow.insertAdjacentHTML("beforeend", buttonsHtml);
}


function attachMidiButtonHandlers(html: HTMLElement, app: any) {
  html.querySelectorAll("[data-midi-action]:not([data-midi-handled])").forEach(button => {
    button.setAttribute("data-midi-handled", "true");

    button.addEventListener("click", async (event: Event) => {
      event.preventDefault();
      event.stopPropagation();

      const btn = event.currentTarget as HTMLElement;
      const action = btn.dataset.midiAction;
      const itemId = btn.dataset.itemId;
      const activityId = btn.dataset.activityId;

      const actor = app.document ?? app.actor;
      const item = actor?.items?.get(itemId);
      if (!item) return;

      if (debugEnabled > 1) debug("midi sheet button handler", action, item.name, activityId);

      const activity = activityId ? item.system.activities?.get(activityId) : null;

      switch (action) {
        case "info":
          await item.displayCard();
          break;

        case "attack":
          if (activity?.rollAttack) {
            let configure = !isAutoFastForward("attack");
            if (areMidiKeysPressed(event as any, "RollToggle")) configure = !configure;
            await activity.rollAttack({ event }, { configure }, { create: true });
          }
          break;

        case "damage":
          if (activity?.rollDamage) {
            let configure = !isAutoFastForward("damage");
            if (areMidiKeysPressed(event as any, "RollToggle")) configure = !configure;
            await activity.rollDamage({ event, versatile: false }, { configure }, { create: true });
          }
          break;

        case "versatile":
          if (activity?.rollDamage) {
            let configure = !isAutoFastForward("damage");
            if (areMidiKeysPressed(event as any, "RollToggle")) configure = !configure;
            await activity.rollDamage({ event, versatile: true }, { configure }, { create: true });
          }
          break;

        case "use":
          if (activity?.use) {
            await activity.use({ event }, {}, {});
          }
          break;
      }
    });
  });
}
