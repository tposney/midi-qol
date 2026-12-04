export type TraceListener = (kind: string, id: string) => void;
export declare function trace(kind: string, id: string): void;
export declare const traceApi: {
    /**
     * Hear each traced point as it is reached; what it returns stops listening
     * @param listener called with the kind and id of each one
     */
    listen(listener: TraceListener): () => void;
};
