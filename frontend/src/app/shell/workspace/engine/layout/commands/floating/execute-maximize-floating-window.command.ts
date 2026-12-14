import type {
    WorkspaceLayout,
} from "@model";

import {
    updateFloatingWindow,
} from "./update-floating-window";

import type {
    FloatingWindowPlacement,
    FloatingWindowPlacementContext,
} from "../../floating/placement";

type Result = {
    layout: WorkspaceLayout;
};

export function executeMaximizeFloatingWindowCommand(
    layout: WorkspaceLayout,
    nodeId: string,
    viewport: FloatingWindowPlacementContext["viewport"],
): Result {
    if (
        !Number.isFinite(viewport.width) ||
        !Number.isFinite(viewport.height) ||
        viewport.width <= 0 ||
        viewport.height <= 0
    ) {
        return { layout };
    }

    return {
        layout: updateFloatingWindow(
            layout,
            nodeId,
            window => {
                if (window.isMaximized) {
                    return window;
                }

                if (
                    !Number.isFinite(window.x) ||
                    !Number.isFinite(window.y) ||
                    !Number.isFinite(window.width) ||
                    !Number.isFinite(window.height) ||
                    window.width <= 0 ||
                    window.height <= 0
                ) {
                    return window;
                }

                const restorePlacement: FloatingWindowPlacement = {
                    x: window.x,
                    y: window.y,
                    width: window.width,
                    height: window.height,
                };

                return {
                    ...window,

                    x: 0,
                    y: 0,
                    width: viewport.width,
                    height: viewport.height,

                    isMaximized: true,
                    restorePlacement,
                };
            },
        ),
    };
}