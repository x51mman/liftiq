import type {
    FloatingWindowPlacement,
    FloatingWindowPlacementContext,
} from "../placement/floating-window-placement.types";

import {
    FLOATING_WINDOW_CONSTRAINTS,
} from "../placement/constraints/floating-window-constraints";

import type {
    FloatingWindowResizeDirection,
} from "./floating-window-resize.types";

function clamp(
    value: number,
    min: number,
    max: number,
): number {
    return Math.min(
        Math.max(value, min),
        max,
    );
}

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
        minHeaderVisibleWidth,
        headerHeight,
        headerTopOffset,
        headerHorizontalInset,
    } = FLOATING_WINDOW_CONSTRAINTS.visibility;

    const minVisibleWidth = Math.min(
        minHeaderVisibleWidth,
        minWidth - headerHorizontalInset * 2,
        viewport.width,
    );

    const minY = -headerTopOffset;

    const maxY =
        viewport.height -
        headerTopOffset -
        headerHeight;

    let {
        x,
        y,
        width,
        height,
    } = start;

    const resizeWest = direction.includes("w");
    const resizeEast = direction.includes("e");
    const resizeNorth = direction.includes("n");
    const resizeSouth = direction.includes("s");

    // --------------------------------
    // Vízszintes méretezés
    // --------------------------------

    if (resizeWest) {
        const right = start.x + start.width;

        const maxX =
            viewport.width -
            minVisibleWidth -
            headerHorizontalInset;

        const allowedMinWidth = Math.max(
            minWidth,
            right - maxX,
        );

        width = Math.max(
            allowedMinWidth,
            start.width - deltaX,
        );

        x = right - width;
    }

    if (resizeEast) {
        const allowedMinWidth = Math.max(
            minWidth,
            minVisibleWidth +
            headerHorizontalInset -
            start.x,
        );

        width = Math.max(
            allowedMinWidth,
            start.width + deltaX,
        );
    }

    // --------------------------------
    // Függőleges méretezés
    // --------------------------------

    if (resizeNorth) {
        const bottom = start.y + start.height;

        const allowedMinHeight = Math.max(
            minHeight,
            bottom - maxY,
        );

        const allowedMaxHeight =
            bottom - minY;

        height = clamp(
            start.height - deltaY,
            allowedMinHeight,
            allowedMaxHeight,
        );

        y = bottom - height;
    }

    if (resizeSouth) {
        height = Math.max(
            minHeight,
            start.height + deltaY,
        );
    }

    return {
        x,
        y,
        width,
        height,
    };
}