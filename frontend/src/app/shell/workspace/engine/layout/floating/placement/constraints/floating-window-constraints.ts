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
        maxWidth: "viewport",
        maxHeight: "viewport",
        // A méretezési felületek vastagsága.
        edgeSize: 8,

        // A sarokfelületek mérete.
        cornerSize: 14,
    },
} as const;