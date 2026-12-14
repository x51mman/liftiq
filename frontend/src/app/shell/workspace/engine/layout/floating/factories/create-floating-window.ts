import type {
    FloatingWindowModel,
    PanelId,
} from "@model";

import {
    createLayoutNodeId,
} from "../../id";

import {
    createPanelNode,
} from "@model";

import type {
    FloatingWindowPlacement,
} from "../placement/floating-window-placement.types";

export function createFloatingWindow(
    panelId: PanelId,
    zIndex: number,
    placement: FloatingWindowPlacement,
): FloatingWindowModel {
    return {
        id: createLayoutNodeId(),

        root: createPanelNode(panelId),

        x: placement.x,
        y: placement.y,

        width: placement.width,
        height: placement.height,

        zIndex,

        isMaximized: false,
        restorePlacement: null,
    };
}