import { clickToAttackTakes } from "../services/clickToAttack/service.js";
import { stackPickerAt } from "./stackPicker.js";

/*
 * The user's clicks and keys on the canvas, read from the DOM. Core has no click hook, and it calls a token's click
 * handler only for a token the user may control, so a player's click on an enemy never reaches one.
 *  - Click to attack takes a left click on the hovered token before the canvas sees it (window, capture phase).
 *  - A target change while one of the user's pointer or key events is being handled is the user's
 *    (MidiQOL.targets.userInitiated): clicks, the target tool's box, the T key.
 *  - After the canvas has handled a left click, or a right click that targeted: the stack picker (lib/stackPicker.ts).
 */

let userInput = false;
let targetedInEvent = false;
let lastLeftDown: { time: number, x: number, y: number } | undefined;

/** Whether the target change being handled is the user's own */
export const userInitiatedTarget = () => userInput;

const onCanvas = (event: Event) => !!canvas?.ready && event.target === canvas.app?.view;

/**
 * The token a press is on: the hovered one when it is under the pointer, else the topmost visible token there (a touch,
 * or a press before core's hover has caught up with the pointer)
 */
function tokenUnder(event: PointerEvent): Token.Implementation | undefined {
  const point = canvas!.canvasCoordinatesFromClient({ x: event.clientX, y: event.clientY });
  const under = (token: Token.Implementation) => token.visible && token.bounds.contains(point.x, point.y);
  const hover = canvas!.tokens!.hover;
  if (hover && under(hover)) return hover;
  return canvas!.tokens!.placeables.filter(under).sort((a, b) => (b.document.sort ?? 0) - (a.document.sort ?? 0))[0];
}

/** The second press of a double click (core's thresholds): a token's double click is its sheet, not a pick */
function secondPress(event: PointerEvent): boolean {
  const MIM = foundry.canvas.interaction.MouseInteractionManager;
  const last = lastLeftDown;
  lastLeftDown = { time: event.timeStamp, x: event.clientX, y: event.clientY };
  if (!last || event.timeStamp - last.time > MIM.DOUBLE_CLICK_TIME_MS) return false;
  if (Math.hypot(event.clientX - last.x, event.clientY - last.y) > MIM.DOUBLE_CLICK_DISTANCE_PX) return false;
  lastLeftDown = undefined;
  return true;
}

/** After the canvas's own handling of a press on it (the view's bubble listener runs after PIXI's capture listener) */
function afterCanvasPress(event: PointerEvent) {
  const tokens = canvas?.tokens;
  if (!tokens?.active || canvas?.controls?.ruler?.active || tokens.placeables.some(t => t.isDragged)) return;
  const point = canvas!.canvasCoordinatesFromClient({ x: event.clientX, y: event.clientY });
  const client = { x: event.clientX, y: event.clientY };
  if (event.button === 0 && !secondPress(event)) stackPickerAt(point, client, event.shiftKey);
  else if (event.button === 2 && targetedInEvent) stackPickerAt(point, client, event.shiftKey, "target");
}

export function setupCanvasInput() {
  window.addEventListener("pointerdown", event => {
    if (event.button !== 0 || !onCanvas(event) || !canvas?.tokens?.active) return;
    const token = tokenUnder(event);
    if (!token || !clickToAttackTakes(token, event)) return;
    event.stopImmediatePropagation();
    event.preventDefault();
  }, { capture: true });
  // Cleared once the event's handlers (and the promises they settle at once) are done
  const mark = () => {
    userInput = true;
    targetedInEvent = false;
    setTimeout(() => { userInput = false; });
  };
  for (const type of ["pointerdown", "pointerup", "keydown"]) window.addEventListener(type, mark, { capture: true });
  Hooks.on("targetToken", user => { if (user === game.user && userInput) targetedInEvent = true; });
  Hooks.once("canvasReady", () => canvas?.app?.view.addEventListener("pointerdown", afterCanvasPress as EventListener));
}
