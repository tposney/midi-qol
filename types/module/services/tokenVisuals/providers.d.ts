import { type TokenVisual } from "./service.js";
interface SequencerApi {
    EffectManager: {
        getEffects(filter: {
            object?: Token.Implementation;
            name?: string;
        }): {
            data?: {
                name?: string;
            };
        }[];
        endEffects(filter: {
            object?: Token.Implementation;
            name?: string;
        }): Promise<unknown>;
    };
    Database: {
        entryExists(path: string): boolean;
    };
}
/** The file a visual plays: its own, else JB2A's in its colour (blue when that colour isn't there), when Sequencer has it */
export declare function sequencerFile(visual: TokenVisual, database: SequencerApi["Database"]): string | undefined;
export declare function registerTokenVisualProviders(): void;
export {};
