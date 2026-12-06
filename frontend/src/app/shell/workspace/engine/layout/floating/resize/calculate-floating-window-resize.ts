import type {
    FloatingWindowPlacement,
    FloatingWindowPlacementContext,
} from "../placement/floating-window-placement.types";

import {
    FLOATING_WINDOW_CONSTRAINTS,
} from "../placement/constraints/floating-window-constraints";

import {
    clamp,
    getMaxMinVisibleWidth,
    getFloatingWindowVisibilityBounds,
} from "../placement/constraints/floating-window-visibility";

import type {
    FloatingWindowResizeDirection,
} from "./floating-window-resize.types";

import {
    getFloatingWindowSizeConstraints,
} from "../placement/constraints/floating-window-size-constraints";

export function calculateFloatingWindowResize(
    start: FloatingWindowPlacement,
    direction: FloatingWindowResizeDirection,
    deltaX: number,
    deltaY: number,
    viewport: FloatingWindowPlacementContext["viewport"],
): FloatingWindowPlacement {
    const {
        minWidth,
        minHeight,
        maxWidth,
        maxHeight,
    } = getFloatingWindowSizeConstraints(viewport);

    const {
        headerHorizontalInset,
    } = FLOATING_WINDOW_CONSTRAINTS.visibility;

    const resizeWest = direction.includes("w");
    const resizeEast = direction.includes("e");
    const resizeNorth = direction.includes("n");
    const resizeSouth = direction.includes("s");

    const maxMinVisibleWidth = getMaxMinVisibleWidth(viewport);

    const verticalBounds = getFloatingWindowVisibilityBounds(
        start.width,
        viewport,
    );

    let {
        x,
        y,
        width,
        height,
    } = start;

    // --------------------------------
    // 1. Vízszintes méretezés
    // --------------------------------

    if (resizeEast) {
        // A bal oldal rögzített.
        const allowedMinWidth = Math.min(
            Math.max(
                minWidth,
                maxMinVisibleWidth +
                headerHorizontalInset -
                start.x,
            ),
            maxWidth,
        );

        width = clamp(
            start.width + deltaX,
            allowedMinWidth,
            maxWidth,
        );
    }

    if (resizeWest) {
        // A jobb oldal rögzített.
        const right = start.x + start.width;

        const allowedMinWidth = Math.min(
            Math.max(
                minWidth,
                right -
                viewport.width +
                maxMinVisibleWidth +
                headerHorizontalInset,
            ),
            maxWidth,
        );

        width = clamp(
            start.width - deltaX,
            allowedMinWidth,
            maxWidth,
        );

        x = right - width;
    }

    // --------------------------------
    // 2. Függőleges méretezés
    // --------------------------------

    if (resizeSouth) {
        // A felső oldal rögzített.
        height = clamp(
            start.height + deltaY,
            minHeight,
            maxHeight,
        );
    }

    if (resizeNorth) {
        // Az alsó oldal rögzített.
        const bottom = start.y + start.height;

        const allowedMinHeight = Math.max(
            minHeight,
            bottom - verticalBounds.maxY,
        );

        const allowedMaxHeight = Math.min(
            bottom - verticalBounds.minY,
            maxHeight,
        );

        height = clamp(
            start.height - deltaY,
            Math.min(allowedMinHeight, allowedMaxHeight),
            allowedMaxHeight,
        );

        y = bottom - height;
    }

    return {
        x,
        y,
        width,
        height,
    };
}