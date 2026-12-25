/**
 * Draw `message` (a copy) as `user`, with `settings` (what players see, unsaved: the settings panel's form) over the
 * saved ones
 */
export declare function drawAs(message: object, user: User.Implementation, settings?: Record<string, unknown>): void;
/** The unsaved What players see values a copy is drawn with */
export declare function settingsOf(message: object | null | undefined): Record<string, unknown> | undefined;
export declare function viewerOf(message: object | null | undefined): User.Implementation;
export declare function isAuthorFor(message: ChatMessage.Implementation, viewer: User.Implementation): boolean;
/** Whether `viewer` sees the message at all (core's ChatMessage#visible, for any user) */
export declare function visibleTo(message: ChatMessage.Implementation, viewer: User.Implementation): boolean;
/** Whether `viewer` sees the message's content (core's ChatMessage#isContentVisible: a blind roll's only for a GM) */
export declare function contentVisibleTo(message: ChatMessage.Implementation, viewer: User.Implementation): boolean;
