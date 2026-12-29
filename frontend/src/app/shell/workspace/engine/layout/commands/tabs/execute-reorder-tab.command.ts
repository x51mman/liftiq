import type {
    PanelId,
    WorkspaceLayout,
} from "@model";

import {
    updateTabsNode,
} from "@tree";

import { reorderTabPanelIds } from "../../tabs/reorder-tab-panel-ids";

type Result = {
    layout: WorkspaceLayout;
};

export function executeReorderTabCommand(
    layout: WorkspaceLayout,
    tabsId: string,
    sourcePanelId: PanelId,
    insertionIndex: number,
): Result {

    let orderChanged = false;

    const floating = layout.floating.map(window => {

        const nextRoot = updateTabsNode(
            window.root,
            tabsId,
            node => {

                if (!node.panelIds.includes(sourcePanelId)) {
                    return node;
                }

                const panelIds = reorderTabPanelIds(
                    node.panelIds,
                    sourcePanelId,
                    insertionIndex,
                );

                if (panelIds === node.panelIds) {
                    return node;
                }

                orderChanged = true;

                return {
                    ...node,
                    panelIds,
                };
            },
        );

        return nextRoot === window.root
            ? window
            : {
                ...window,
                root: nextRoot,
            };
    });

    if (!orderChanged) {
        return { layout };
    }

    return {
        layout: {
            ...layout,
            floating,
        },
    };
}