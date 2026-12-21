/*
 * The user a card is drawn for: the current user, or the user View as a player draws a copy of the message as
 * (apps/PlayerView.ts). The card's masking takes this viewer instead of reading game.user, so a copy drawn as a player
 * shows what that player sees. Only a copy is ever drawn for another user: the log's messages are left alone.
 */
const viewers = new WeakMap<object, User.Implementation>();
const pendingSettings = new WeakMap<object, Record<string, unknown>>();

/**
 * Draw `message` (a copy) as `user`, with `settings` (what players see, unsaved: the settings panel's form) over the
 * saved ones
 */
export function drawAs(message: object, user: User.Implementation, settings?: Record<string, unknown>) {
  viewers.set(message, user);
  if (settings) pendingSettings.set(message, settings);
}

/** The unsaved What players see values a copy is drawn with */
export function settingsOf(message: object | null | undefined): Record<string, unknown> | undefined {
  return message ? pendingSettings.get(message) : undefined;
}

export function viewerOf(message: object | null | undefined): User.Implementation {
  return (message ? viewers.get(message) : undefined) ?? game.user!;
}

export function isAuthorFor(message: ChatMessage.Implementation, viewer: User.Implementation): boolean {
  return message.author?.id === viewer.id;
}

/** Whether `viewer` sees the message at all (core's ChatMessage#visible, for any user) */
export function visibleTo(message: ChatMessage.Implementation, viewer: User.Implementation): boolean {
  if (viewer === game.user) return message.visible;
  if (viewer.isGM) return true;
  const whisper = (message.whisper ?? []) as string[];
  return !whisper.length || whisper.includes(viewer.id ?? "") || isAuthorFor(message, viewer);
}

/** Whether `viewer` sees the message's content (core's ChatMessage#isContentVisible: a blind roll's only for a GM) */
export function contentVisibleTo(message: ChatMessage.Implementation, viewer: User.Implementation): boolean {
  if (viewer === game.user) return message.isContentVisible;
  if (viewer.isGM) return true;
  return visibleTo(message, viewer) && !message.blind;
}
