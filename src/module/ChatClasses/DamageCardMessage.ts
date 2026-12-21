/** The damage card as a chat message sub-type, rendered from `message.system`; `flags.midi-qol.undoDamage` stays the undo source. */

import { error } from "../../midi-qol.js";
import { ChatMessageRenderOptions, ContextMenuEntryV14 } from "../../globals.js";
import { buildDamageCardContext, DamageListContextEntry, processUndoDamageCard } from "../GMAction.js";
import { USAGE_MESSAGE_TYPE } from "./UsageCardMessage.js";
import { NOTE_MESSAGE_TYPE } from "./CardNoteMessage.js";
import { messagesFrom } from "../lib/cardState.js";
import { settingsOf, viewerOf } from "../lib/viewer.js";
import { PlayerView } from "../apps/PlayerView.js";
import { midiCardKind } from "../lib/cardKind.js";
import { playersSeeFor } from "../lib/playersSee.js";

/** Registered at setup, once dnd5e's base class is on `game.dnd5e`. */
export let MidiDamageMessageData: any;

/** Matches module.json `documentTypes`; a literal because MODULE_ID is undefined here (import cycle via GMAction). */
export const DAMAGE_MESSAGE_TYPE = "midi-qol.damage";

export function setupDamageCardMessage() {
    const base = globalThis.dnd5e?.dataModels?.abstract?.ChatMessageDataModel;
    if (!base) {
        error("dnd5e does not expose ChatMessageDataModel; damage cards will keep their stored markup");
        return;
    }
    const { BooleanField, ForeignDocumentField, StringField } = foundry.data.fields;

    MidiDamageMessageData = class extends base {
        // Schema fields, declared for the compiler.
        declare playerView: boolean;
        declare doHits: boolean;
        declare autoApplyDamage: string;
        declare forceApply: boolean;
        declare showNPC: boolean;
        declare playerButtons: boolean;
        declare origin: ChatMessage.Implementation | null;
        declare parent: ChatMessage.Implementation;

        /** Decisions taken when damage was applied; figures stay in `flags.midi-qol.undoDamage`. */
        static defineSchema() {
            return {
                playerView: new BooleanField({ initial: false }),
                doHits: new BooleanField({ initial: true }),
                autoApplyDamage: new StringField({ required: true, blank: true }),
                forceApply: new BooleanField({ initial: false }),
                showNPC: new BooleanField({ initial: true }),
                playerButtons: new BooleanField({ initial: false }),
                // The usage card the damage came from, as dnd5e links save messages: deleted with it.
                origin: new ForeignDocumentField(foundry.documents.BaseChatMessage)
            };
        }

        /** Older cards store `player` for `playerView`. Remove with dnd5e 6.2. */
        static migrateData(source: Record<string, unknown>) {
            if (source.player !== undefined && source.playerView === undefined) source.playerView = source.player;
            return super.migrateData(source);
        }

        static metadata = Object.freeze(foundry.utils.mergeObject(base.metadata, {
            template: "modules/midi-qol/templates/damage-results.html"
        }, { inplace: false }));

        /**
         * Shown to players, whose NPCs' damage, with buttons: as stored when the card was made; for a View as a player
         * copy, as the settings panel's unsaved values have it
         */
        get shownToPlayers(): { playerView: boolean, showNPC: boolean, playerButtons: boolean } {
            if (!settingsOf(this.parent)) return { playerView: this.playerView, showNPC: this.showNPC, playerButtons: this.playerButtons };
            const see = playersSeeFor(this.parent);
            return { playerView: see.playerDamageCard !== "none", showNPC: see.playerDamageCard === "npcplayerresults", playerButtons: see.playerDamageButtons };
        }

        /** Players see the card through a narrower template; the GM always sees the full one. */
        get asPlayer(): boolean {
            return this.shownToPlayers.playerView && !viewerOf(this.parent).isGM;
        }

        get template() {
            return this.asPlayer
                ? "modules/midi-qol/templates/damage-results-player.html"
                : "modules/midi-qol/templates/damage-results.html";
        }

        // Keeps `options`: the base passes rendering options such as `summary` through.
        async _prepareContext(_options?: ChatMessageRenderOptions): Promise<{
            damageApplied: string;
            damageWasApplied: boolean;
            damageList: DamageListContextEntry[];
            needsButtonAll: boolean;
            showNPC: boolean;
            playerButtons?: boolean;
        }> {
            return buildDamageCardContext(this.parent, {
                ...this.shownToPlayers, doHits: this.doHits, autoApplyDamage: this.autoApplyDamage, forceApply: this.forceApply
            }, this.asPlayer);
        }

        _getEnrichmentOptions() {
            return { avatar: false };
        }

        /** Buttons are wired here: renderChatMessageHTML fires before the body is filled (it remains for older cards). */
        _onRender(element: HTMLElement) {
            super._onRender?.(element);
            processUndoDamageCard(this.parent, element, {});
            // Next to the card it came from, the speaker and whisper recipients only repeat it.
            if (this.origin) element.querySelectorAll(".message-header :is(.message-sender, .whisper-to)").forEach(e => e.remove());
        }
    };

    CONFIG.ChatMessage.dataModels[DAMAGE_MESSAGE_TYPE] = MidiDamageMessageData;
    Hooks.on("deleteChatMessage", deleteLinkedDamageCards);
}

/**
 * midi's damage and usage cards and card notes go with the card they came from. dnd5e deletes only summarised messages
 * with their origin, and a player deleting their card can't delete the GM's damage cards, so the active GM does it.
 */
function deleteLinkedDamageCards(message: ChatMessage.Implementation, options: object) {
    if (("deleteAll" in options && options.deleteAll) || !game.users?.activeGM?.isSelf) return;
    // A note's own messages (a contested roll's checks) go with it, as the note goes with its card.
    const linked = () => messagesFrom(message.id!)
        .filter(m => [DAMAGE_MESSAGE_TYPE, USAGE_MESSAGE_TYPE, NOTE_MESSAGE_TYPE].includes(m.type) || message.type === NOTE_MESSAGE_TYPE)
        .map(m => m.id!);
    if (!linked().length) return;
    // After the current delete operation, which may already include them.
    setTimeout(() => {
        const ids = linked();
        if (ids.length) ChatMessage.deleteDocuments(ids);
    }, 0);
}

/** GM chat context-menu entry: a midi card or damage card in View as a player */
export function addViewAsPlayerOption(_app: unknown, options: ContextMenuEntryV14[]) {
    const messageOf = (li: HTMLElement) => game.messages?.get(li.dataset.messageId ?? "");
    options.push({
        label: "midi-qol.PlayerView.Menu.Name",
        icon: "fa-solid fa-user-secret",
        visible: li => !!game.user?.isGM && isPreviewed(messageOf(li)),
        onClick: (_event, li) => {
            const id = li.dataset.messageId;
            if (id) void new PlayerView({ messageIds: [id] }).render({ force: true });
        }
    });
}

/** A card View as a player draws: midi's usage cards and its damage cards */
export function isPreviewed(message: ChatMessage.Implementation | undefined): boolean {
    const kind = midiCardKind(message);
    return kind === "usage" || kind === "damage";
}
