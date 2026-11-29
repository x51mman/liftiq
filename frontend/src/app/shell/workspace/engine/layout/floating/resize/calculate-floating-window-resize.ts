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
    } = FLOATING_WINDOW_CONSTRAINTS.resize;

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
        // A fejlécből legalább maxMinVisibleWidth
        // maradjon látható.
        const allowedMinWidth = Math.max(
            minWidth,
            maxMinVisibleWidth +
            headerHorizontalInset -
            start.x,
        );

        width = Math.max(
            allowedMinWidth,
            start.width + deltaX,
        );
    }

    if (resizeWest) {
        // A jobb oldal rögzített.
        const right = start.x + start.width;

        const allowedMinWidth = Math.max(
            minWidth,
            right -
            viewport.width +
            maxMinVisibleWidth +
            headerHorizontalInset,
        );

        width = Math.max(
            allowedMinWidth,
            start.width - deltaX,
        );

        x = right - width;
    }

    // --------------------------------
    // 2. Függőleges méretezés
    // --------------------------------

    if (resizeSouth) {
        // A felső oldal rögzített.
        height = Math.max(
            minHeight,
            start.height + deltaY,
        );
    }

    if (resizeNorth) {
        // Az alsó oldal rögzített.
        const bottom = start.y + start.height;

        const allowedMinHeight = Math.max(
            minHeight,
            bottom - verticalBounds.maxY,
        );

        const allowedMaxHeight =
            bottom - verticalBounds.minY;

        height = clamp(
            start.height - deltaY,
            allowedMinHeight,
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