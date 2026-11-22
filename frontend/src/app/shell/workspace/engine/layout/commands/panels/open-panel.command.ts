import type {
    PanelId,
    WorkspaceLayout,
} from "@model";

import {
    createFloatingWindow,
    getNextFloatingZIndex,
} from "../../floating";

import {
    findPanelContainerLocation,
    replaceLayoutNode,
} from "@tree";

type Result = {
    layout: WorkspaceLayout;
    windowId: string | null;
};

export function executeOpenPanelCommand(
    layout: WorkspaceLayout,
    panelId: PanelId,
): Result {
    /*
     * Megkeressük, hogy a panel már szerepel-e
     * valamelyik floating window layoutfájában.
     */
    const existingWindow = layout.floating
        .map((window) => ({
            window,
            location: findPanelContainerLocation(
                window.root,
                panelId,
            ),
        }))
        .find(
            (entry) => entry.location !== null,
        );

    if (existingWindow?.location) {
        const window = existingWindow.window;
        const location = existingWindow.location;

        /*
         * Ha a panel egy tabkonténer része,
         * aktiváljuk a hozzá tartozó tabot.
         */
        if (
            location.container.type === "tabs" &&
            location.container.activePanelId !== panelId
        ) {
            const nextRoot = replaceLayoutNode(
                window.root,
                location.container.id,
                (node) => {
                    if (node.type !== "tabs") {
                        return node;
                    }

                    return {
                        ...node,
                        activePanelId: panelId,
                    };
                },
            );

            return {
                layout: {
                    ...layout,
                    floating: layout.floating.map(
                        (floatingWindow) =>
                            floatingWindow.id === window.id
                                ? {
                                    ...floatingWindow,
                                    root: nextRoot,
                                }
                                : floatingWindow,
                    ),
                },
                windowId: window.id,
            };
        }

        /*
         * A panel már aktív tab, vagy önálló panel.
         * A layouton nem kell változtatni.
         */
        return {
            layout,
            windowId: window.id,
        };
    }

    /*
     * A panel még nincs megnyitva.
     * Létrehozzuk az új floating ablakot.
     */
    const nextZIndex = getNextFloatingZIndex(
        layout.floating,
    );

    const floatingWindow = createFloatingWindow(
        panelId,
        nextZIndex,
    );

    return {
        layout: {
            ...layout,
            floating: [
                ...layout.floating,
                floatingWindow,
            ],
        },
        windowId: floatingWindow.id,
    };
}