import type {
    FloatingWindowPlacement,
    FloatingWindowPlacementContext,
} from "./floating-window-placement.types";

import {
    clamp,
    getFloatingWindowVisibilityBounds,
} from "./constraints/floating-window-visibility";

export function resolveFloatingWindowPlacement(
    placement: FloatingWindowPlacement,
    viewport: FloatingWindowPlacementContext["viewport"],
): FloatingWindowPlacement {
    const bounds = getFloatingWindowVisibilityBounds(
        placement.width,
        viewport,
    );

    return {
        ...placement,
        x: clamp(
            placement.x,
            bounds.minX,
            bounds.maxX,
        ),
        y: clamp(
            placement.y,
            bounds.minY,
            bounds.maxY,
        ),
    };
}