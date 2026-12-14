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
    FloatingWindowPlacement,
    FloatingWindowPlacementContext,
} from "../../floating/placement";

type CursorPosition = {
    x: number;
    y: number;
};

type Result = {
    layout: WorkspaceLayout;
};

export function executeBeginDragFloatingWindowCommand(
    layout: WorkspaceLayout,
    nodeId: string,
    cursor: CursorPosition,
    viewport: FloatingWindowPlacementContext["viewport"],
): Result {
    if (
        !Number.isFinite(cursor.x) ||
        !Number.isFinite(cursor.y) ||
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

                const ratio = Math.min(
                    1,
                    Math.max(0, cursor.x / viewport.width),
                );

                const headerOffsetY = cursor.y - window.y;

                const placement: FloatingWindowPlacement = {
                    x: cursor.x - ratio * restore.width,
                    y: cursor.y - headerOffsetY,
                    width: restore.width,
                    height: restore.height,
                };

                const resolved = resolveFloatingWindowPlacement(
                    placement,
                    viewport,
                );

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