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

export function executeRestoreFloatingWindowCommand(
    layout: WorkspaceLayout,
    nodeId: string,
    viewport: FloatingWindowPlacementContext["viewport"],
): Result {
    return {
        layout: updateFloatingWindow(
            layout,
            nodeId,
            window => {
                if (
                    !window.isMaximized ||
                    window.restorePlacement === null
                ) {
                    return window;
                }

                const restore = window.restorePlacement;

                if (
                    !Number.isFinite(restore.x) ||
                    !Number.isFinite(restore.y) ||
                    !Number.isFinite(restore.width) ||
                    !Number.isFinite(restore.height) ||
                    restore.width <= 0 ||
                    restore.height <= 0
                ) {
                    return window;
                }

                // Ha a viewport közben megváltozott,
                // a visszaállított ablakot újra a képernyőre kell igazítani.
                const resolved =
                    Number.isFinite(viewport.width) &&
                        Number.isFinite(viewport.height) &&
                        viewport.width > 0 &&
                        viewport.height > 0
                        ? resolveFloatingWindowPlacement(restore, viewport)
                        : restore;

                return {
                    ...window,
                    ...resolved,

                    isMaximized: false,
                    restorePlacement: null,
                };
            },
        ),
    };
}