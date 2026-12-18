export interface EventFields {
    /** Who `source` is */
    source?: string;
    /** Who `target` is */
    target?: string;
    /** Its `event.*` fields and what each is */
    fields?: Readonly<Record<string, string>>;
    /** Part of a use (true), or when ("in a use"): `use`, `targets`, `outcomes`, `rolls`, `tags.use.*` and `tags.result.*` are given then */
    use?: true | string;
}
export declare const MIDI_EVENT_FIELDS: Readonly<Record<string, EventFields>>;
