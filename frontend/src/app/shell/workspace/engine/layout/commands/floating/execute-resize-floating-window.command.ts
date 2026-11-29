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
    FloatingWindowPlacementContext,
} from "../../floating/placement";

type Result = {
    layout: WorkspaceLayout;
};

export function executeResizeFloatingWindowCommand(
    layout: WorkspaceLayout,
    nodeId: string,
    width: number,
    height: number,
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
                // 1. Méretkorlátok
                const safeWidth = Number.isFinite(width)
                    ? Math.max(width, minWidth)
                    : window.width;

                const safeHeight = Number.isFinite(height)
                    ? Math.max(height, minHeight)
                    : window.height;

                // 2. Ha a viewport még nem inicializálódott,
                // csak a méretet módosítjuk.
                if (
                    viewport.width <= 0 ||
                    viewport.height <= 0
                ) {
                    return {
                        ...window,
                        width: safeWidth,
                        height: safeHeight,
                    };
                }

                // 3. Az új mérethez tartozó pozíció korrigálása
                const placement = resolveFloatingWindowPlacement(
                    {
                        x: window.x,
                        y: window.y,
                        width: safeWidth,
                        height: safeHeight,
                    },
                    viewport,
                );

                return {
                    ...window,
                    x: placement.x,
                    y: placement.y,
                    width: placement.width,
                    height: placement.height,
                };
            },
        ),
    };
}