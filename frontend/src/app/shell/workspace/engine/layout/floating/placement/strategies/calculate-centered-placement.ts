import type {
    FloatingWindowPlacement,
    FloatingWindowPlacementContext,
} from "../floating-window-placement.types";

export function calculateCenteredPlacement(
    context: FloatingWindowPlacementContext,
): FloatingWindowPlacement {
    const width = Math.round(
        context.viewport.width * 0.8,
    );

    const height = Math.round(
        context.viewport.height * 0.83,
    );

    return {
        width,
        height,

        x: Math.round(
            (context.viewport.width - width) / 2,
        ),

        y: Math.round(
            (context.viewport.height - height) / 2,
        ),
    };
}