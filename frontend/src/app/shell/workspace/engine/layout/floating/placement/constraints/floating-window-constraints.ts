export type FloatingWindowSizeLimit =
    | "viewport"
    | number;

type FloatingWindowResizeConstraints = {
    minWidth: number;
    minHeight: number;
    maxWidth: FloatingWindowSizeLimit;
    maxHeight: FloatingWindowSizeLimit;
    edgeSize: number;
    cornerSize: number;
};

export const FLOATING_WINDOW_CONSTRAINTS = {
    cascadeOffset: 40,

    visibility: {
        minHeaderVisibleWidth: 120,
        headerHeight: 44,
        headerTopOffset: 8,
        headerHorizontalInset: 12,
    },

    resize: {
        minWidth: 320,
        minHeight: 200,

        // Csak ez a két mező van kinyitva unióra.
        // A többi mező literál típusa megmarad.
        maxWidth: "viewport" as FloatingWindowSizeLimit,
        maxHeight: "viewport" as FloatingWindowSizeLimit,

        edgeSize: 8,
        cornerSize: 14,
    } satisfies FloatingWindowResizeConstraints,
} as const;