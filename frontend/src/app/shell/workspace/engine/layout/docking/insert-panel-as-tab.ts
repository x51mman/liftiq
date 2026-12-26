import type {
    LayoutNode,
    PanelId,
} from "@model";

import {
    replaceLayoutNode,
    findPanelContainerLocation,
} from "@tree";

import {
    createTabsNode,
} from "@model";

import {
    addPanelToTabsNode,
} from "../tabs";

export function insertPanelAsTab(
    root: LayoutNode,
    sourcePanelId: PanelId,
    targetPanelId: PanelId,
    insertionIndex: number | null = null,
): LayoutNode {
    if (sourcePanelId === targetPanelId) {
        return root;
    }

    const target = findPanelContainerLocation(
        root,
        targetPanelId,
    );

    if (!target) {
        return root;
    }

    return replaceLayoutNode(
        root,
        target.container.id,
        (node) => {
            switch (node.type) {
                case "panel": {
                    const panelIds =
                        insertionIndex !== null &&
                            insertionIndex <= 0
                            ? [sourcePanelId, node.panelId]
                            : [node.panelId, sourcePanelId];

                    return createTabsNode(
                        panelIds,
                        sourcePanelId,
                    );
                }

                case "tabs":
                    return addPanelToTabsNode(
                        node,
                        sourcePanelId,
                        insertionIndex,
                    );

                default:
                    return node;
            }
        },
    );
}