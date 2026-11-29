import { debug, warn, debugEnabled, MODULE_ID } from "../midi-qol.js";
import { nsaFlag, coloredBorders, forceHideRoll } from "./settings.js";
import { playerForActor, doOverTimeEffect, isInCombat, dnd5eRollType, speakerFor } from "./utils.js";
import { TroubleShooter } from "./apps/TroubleShooter.js";
export let colorChatMessageHandler = (message: ChatMessage.Implementation, html: HTMLElement, data: ChatMessage.MessageData | undefined) => {
  if (coloredBorders === "none") return true;
  let userId = message.author?.id ?? "";
  let actor = message.speakerActor;
  let user = game.users?.get(userId) as User.Implementation | undefined;

  if (actor) user = playerForActor(actor);
  if (!user) return true;
  const color = user.color.toString();
  // The colour is a variable on the message element and the styling lives in the stylesheet: dnd5e
  // rebuilds the header (and its .title name) after this hook, so styles set on those elements are lost.
  // Left side only: the bottom border is dnd5e's roll-mode marker (whisper/blind) and keeps its colour.
  html.style.setProperty("--midi-qol-player-color", color);
  html.classList.add("midi-qol-colored-border");
  if (coloredBorders === "borderNamesBackground") html.classList.add("midi-qol-colored-name-background");
  else if (coloredBorders === "borderNamesText") html.classList.add("midi-qol-colored-name");
  return true;
}

export function checkOverTimeSaves(message: ChatMessage.Implementation, data: ChatMessage.CreateData, options: ChatMessage.Database.PreCreateOptions, user: string) {
  // dnd5e 6 files death saves under the "save" sub-type; they must not trigger over-time effects.
  if (!message.rolls?.length || !["skill", "save", "ability", "tool"].includes(dnd5eRollType(message) ?? "")) return true;
  let actor: Actor.Implementation | null = message.speakerActor;
  if (message.speaker.token) {
    actor = game.scenes?.get(message.speaker?.scene ?? "")?.tokens?.get(message.speaker.token)?.actor ?? actor;
  }
  if (!actor) return true;
  const overtimeActorUuid = data.flags?.[MODULE_ID]?.overtimeActorUuid;
  if (actor.uuid !== overtimeActorUuid) {
    if (overtimeActorUuid) {
      const overTimeActor = fromUuidSync(overtimeActorUuid) as Actor.Implementation | undefined;
      ui.notifications?.warn(`Over time actor mismatch ${actor.name} should be ${overTimeActor?.name}`);
    }
    return true;
  }
  let activeCombatants = game.combats?.combats.map(combat => combat.combatant?.token?.id)
  const isTurn = activeCombatants?.includes(speakerFor({ actor })?.token);
  const inCombat = isInCombat(actor);
  if (!isTurn && inCombat) {
    return true;
  }

  try {
    // The shape doOverTimeEffect expects.
    const rollFlags: Record<string, unknown> = {
      type: dnd5eRollType(message),
      ability: foundry.utils.getProperty(message, "system.ability"),
      skillId: foundry.utils.getProperty(message, "system.skill"),
      toolId: foundry.utils.getProperty(message, "system.tool")
    };
    let func = async (actor: Actor, _rollFlags: any, roll: Roll) => {
      // @ts-expect-error fvtt-types v14 ActiveEffect
      for (let effect of actor.effects.filter(ef => ef.system.changes.some(change => change.key.startsWith("flags.midi-qol.OverTime")))) {
        await doOverTimeEffect(actor, effect, true, { saveToUse: roll, rollFlags, isActionSave: true })
      }
    };
    func(actor, rollFlags, message.rolls[message.rolls.length - 1]);
  } catch (err) {
    const message = `checkOverTimeSaves error for ${actor?.name} ${actor.uuid}`;
    console.warn(message, err);
    TroubleShooter.recordError(err, message);
  } finally {
    return true;
  }
}

export let nsaMessageHandler = (message: ChatMessage.Implementation, data: ChatMessage.CreateData, options: ChatMessage.Database.PreCreateOptions, user: string) => {
  if (!nsaFlag || !message.whisper || message.whisper.length === 0) return true;
  let gmIds = ChatMessage.getWhisperRecipients("GM").filter(u => u.active).map(u => u.id);
  let currentIds = message.whisper as string[];
  gmIds = gmIds.filter(id => !currentIds.includes(id));
  if (debugEnabled > 1) debug("nsa handler active GMs ", gmIds, " current ids ", currentIds, "extra gmIds ", gmIds)
  if (gmIds.length > 0) message.updateSource({ "whisper": currentIds.concat(gmIds) });
  return true;
}

export let hideRollRender = (msg: ChatMessage.Implementation, html: HTMLElement, data: ChatMessage.MessageData | undefined) => {
  if (forceHideRoll && (msg.whisper.length > 0 || msg?.blind)) {
    if (!game.user?.isGM && !msg.isAuthor && msg.whisper.indexOf(game.user?.id ?? "") === -1) {
      if (debugEnabled > 0) warn("hideRollRender | hiding message", msg.whisper);
      html.style.display = "none";
      // Deferred: the message may not be in the DOM yet.
      setTimeout(() => { html.remove() }, 10);
    }
  }
  return true;
};



export let hideRollUpdate = (message: ChatMessage.Implementation, data: ChatMessage.UpdateData, options: ChatMessage.Database.OnUpdateOptions, id: string) => {
  return true;
};

export let hideStuffHandler = (message: ChatMessage.Implementation, html: HTMLElement, data: ChatMessage.MessageData | undefined) => {
  if (debugEnabled > 1) debug("hideStuffHandler message: ", message.id, message)
  if (foundry.utils.getProperty(message, "flags.midi-qol.forcedBlind") && !game.user?.isGM) {
    html.style.display = "none";
    return;
  }
  if ((forceHideRoll && message.blind && !game.user?.isGM)
    // gmHide: extra attack/damage messages posted by the old GM attack/damage cards option, still in chat logs
    || (foundry.utils.getProperty(message, "flags.midi-qol.gmHide") && game.user?.isGM)) {
    html.style.display = "none";
    return;
  }
  if (forceHideRoll
    && !(game.user?.isGM && nsaFlag)
    && message.whisper.length > 0 && !message.whisper.includes(game.user?.id ?? "")
    && !message.isAuthor) {
    html.style.display = "none";
    return;
  }
  // Masking inside the card is ChatMessageMidi.maskHiddenRolls: this hook fires before the card body exists.
  return true;
}
