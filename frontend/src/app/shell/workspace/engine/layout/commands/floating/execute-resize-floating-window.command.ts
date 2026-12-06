import type {
    WorkspaceLayout,
} from "@model";

import {
    updateFloatingWindow,
} from "./update-floating-window";

import {
    FLOATING_WINDOW_CONSTRAINTS,
} from "../../floating/placement/constraints/floating-window-constraints";

import {
    resolveFloatingWindowPlacement,
} from "../../floating/placement";

import type {
    FloatingWindowPlacement,
    FloatingWindowPlacementContext,
} from "../../floating/placement";

type Result = {
    layout: WorkspaceLayout;
};

export function executeResizeFloatingWindowCommand(
    layout: WorkspaceLayout,
    nodeId: string,
    placement: FloatingWindowPlacement,
    viewport: FloatingWindowPlacementContext["viewport"],
): Result {
    const {
        minWidth,
        minHeight,
    } = FLOATING_WINDOW_CONSTRAINTS.resize;

    return {
        layout: updateFloatingWindow(
            layout,
            nodeId,
            window => {
                const safePlacement: FloatingWindowPlacement = {
                    x: Number.isFinite(placement.x)
                        ? placement.x
                        : window.x,

                    y: Number.isFinite(placement.y)
                        ? placement.y
                        : window.y,

                    width: Number.isFinite(placement.width)
                        ? Math.max(placement.width, minWidth)
                        : window.width,

                    height: Number.isFinite(placement.height)
                        ? Math.max(placement.height, minHeight)
                        : window.height,
                };

                if (
                    viewport.width <= 0 ||
                    viewport.height <= 0
                ) {
                    return {
                        ...window,
                        ...safePlacement,
                    };
                }

                const resolved = resolveFloatingWindowPlacement(
                    safePlacement,
                    viewport,
                );

                return {
                    ...window,
                    ...resolved,
                };
            },
        ),
    };
}