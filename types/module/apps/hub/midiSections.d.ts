import { type IncomingRequest, type InlineChoice } from "../../lib/requests.js";
/** Requests answered inline in the hub (its presenter, setup.ts): the choice, and how to answer */
export declare const inlineAsks: {
    request: IncomingRequest;
    choice: InlineChoice;
    resolve(values: string[] | undefined): void;
}[];
/** Offers the GM is to answer in the hub (legendary and lair): set by the hub's presenter */
export declare const hubOffers: {
    actor: Actor.Implementation;
    title: string;
    reason: string;
    choices: {
        uuid: string;
        label: string;
    }[];
    resolve(uuid: string | undefined): void;
}[];
export declare function registerMidiHubSections(): void;
