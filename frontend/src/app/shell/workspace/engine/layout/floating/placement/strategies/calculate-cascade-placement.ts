import type {
    FloatingWindowPlacement,
    FloatingWindowPlacementContext,
} from "../floating-window-placement.types";

import {
    FLOATING_WINDOW_CONSTRAINTS,
} from "../constraints/floating-window-constraints";

export function calculateCascadePlacement(
    context: FloatingWindowPlacementContext,
): FloatingWindowPlacement {
    const sourceWindow = context.sourceWindow;

    if (!sourceWindow) {
        throw new Error(
            "Cascade placement requires a source window.",
        );
    }

    const offset = FLOATING_WINDOW_CONSTRAINTS.cascadeOffset;

    return {
        x: sourceWindow.x + offset,
        y: sourceWindow.y + offset,
        width: sourceWindow.width,
        height: sourceWindow.height,
    };
}