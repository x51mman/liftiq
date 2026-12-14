import {
    FLOATING_WINDOW_CONSTRAINTS,
} from "./floating-window-constraints";

import type {
    FloatingWindowPlacementContext,
} from "../floating-window-placement.types";

export interface FloatingWindowSizeConstraints {
    minWidth: number;
    minHeight: number;
    maxWidth: number;
    maxHeight: number;
}

export function getFloatingWindowSizeConstraints(
    viewport: FloatingWindowPlacementContext["viewport"],
): FloatingWindowSizeConstraints {
    const {
        minWidth,
        minHeight,
        maxWidth,
        maxHeight,
    } = FLOATING_WINDOW_CONSTRAINTS.resize;

    return {
        minWidth: viewport.width > 0
            ? Math.min(minWidth, viewport.width)
            : minWidth,

        minHeight: viewport.height > 0
            ? Math.min(minHeight, viewport.height)
            : minHeight,

        maxWidth: viewport.width > 0
            ? Math.min(
                maxWidth === "viewport"
                    ? viewport.width
                    : maxWidth,
                viewport.width,
            )
            : Infinity,

        maxHeight: viewport.height > 0
            ? Math.min(
                maxHeight === "viewport"
                    ? viewport.height
                    : maxHeight,
                viewport.height,
            )
            : Infinity,
    };
}