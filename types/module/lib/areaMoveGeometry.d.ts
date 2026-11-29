/** An offset snapped to whole grid spaces, no longer than `max` pixels as the grid measures (shortened a space at a time) */
export declare function snappedOffset(offset: {
    x: number;
    y: number;
}, max: number, size: number, measure: (o: {
    x: number;
    y: number;
}) => number): {
    x: number;
    y: number;
};
