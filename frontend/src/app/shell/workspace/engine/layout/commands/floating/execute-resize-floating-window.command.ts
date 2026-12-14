import type {
    WorkspaceLayout,
} from "@model";

import {
    updateFloatingWindow,
} from "./update-floating-window";

import {
    getFloatingWindowSizeConstraints,
} from "../../floating/placement/constraints/floating-window-size-constraints";

import {
    clamp,
} from "../../floating/placement/constraints/floating-window-visibility";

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

// A minimumot nem itt érvényesítjük.
// A calculateFloatingWindowResize a láthatóság miatt
// megengedhet a globális minimumnál kisebb méretet is
// (pl. északi resize a felső határon),
// és azt itt nem szabad felülírni.

export function executeResizeFloatingWindowCommand(
    layout: WorkspaceLayout,
    nodeId: string,
    placement: FloatingWindowPlacement,
    viewport: FloatingWindowPlacementContext["viewport"],
): Result {
    const {
        maxWidth,
        maxHeight,
    } = getFloatingWindowSizeConstraints(viewport);

    return {
        layout: updateFloatingWindow(
            layout,
            nodeId,
            window => {
                if (window.isMaximized) {
                    return window;
                }
                const safePlacement: FloatingWindowPlacement = {
                    x: Number.isFinite(placement.x)
                        ? placement.x
                        : window.x,

                    y: Number.isFinite(placement.y)
                        ? placement.y
                        : window.y,

                    width: clamp(
                        Number.isFinite(placement.width)
                            ? placement.width
                            : window.width,
                        0,
                        maxWidth,
                    ),

                    height: clamp(
                        Number.isFinite(placement.height)
                            ? placement.height
                            : window.height,
                        0,
                        maxHeight,
                    ),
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