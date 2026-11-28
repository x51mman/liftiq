import type {
    WorkspaceLayout,
} from "@model";

import {
    updateFloatingWindow,
} from "./update-floating-window";

import {
    resolveFloatingWindowPlacement,
} from "../../floating/placement";

import type {
    FloatingWindowPlacementContext,
} from "../../floating/placement";

type Result = {
    layout: WorkspaceLayout;
};

export function executeMoveFloatingWindowCommand(
    layout: WorkspaceLayout,
    windowId: string,
    x: number,
    y: number,
    viewport: FloatingWindowPlacementContext["viewport"],
): Result {
    return {
        layout: updateFloatingWindow(
            layout,
            windowId,
            window => {
                const placement = resolveFloatingWindowPlacement(
                    {
                        x,
                        y,
                        width: window.width,
                        height: window.height,
                    },
                    viewport,
                );

                return {
                    ...window,
                    x: placement.x,
                    y: placement.y,
                };
            },
        ),
    };
}