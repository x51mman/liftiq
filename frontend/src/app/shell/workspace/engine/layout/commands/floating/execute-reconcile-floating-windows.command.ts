import type {
    WorkspaceLayout,
} from "@model";

import {
    resolveFloatingWindowPlacement,
} from "../../floating/placement";

import type {
    FloatingWindowPlacementContext,
} from "../../floating/placement";

type Result = {
    layout: WorkspaceLayout;
};

export function executeReconcileFloatingWindowsCommand(
    layout: WorkspaceLayout,
    viewport: FloatingWindowPlacementContext["viewport"],
): Result {
    // Érvénytelen vagy még nem inicializált viewport esetén
    // nem végzünk korrekciót.
    if (
        viewport.width <= 0 ||
        viewport.height <= 0
    ) {
        return {
            layout,
        };
    }

    let hasChanges = false;

    const floating = layout.floating.map(window => {
        const placement = resolveFloatingWindowPlacement(
            {
                x: window.x,
                y: window.y,
                width: window.width,
                height: window.height,
            },
            viewport,
        );

        // Ha nincs pozícióváltozás, megtartjuk
        // az eredeti ablakobjektumot.
        if (
            placement.x === window.x &&
            placement.y === window.y
        ) {
            return window;
        }

        hasChanges = true;

        return {
            ...window,
            x: placement.x,
            y: placement.y,
        };
    });

    // Ha egyik ablak sem változott, a teljes layout
    // eredeti referenciáját is megtartjuk.
    if (!hasChanges) {
        return {
            layout,
        };
    }

    return {
        layout: {
            ...layout,
            floating,
        },
    };
}