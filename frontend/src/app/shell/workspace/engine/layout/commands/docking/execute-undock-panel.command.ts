import type {
    PanelId,
    WorkspaceLayout,
} from "@model";

import {
    removePanelFromContainer,
} from "../../docking";

import {
    createFloatingWindow,
    getNextFloatingZIndex,
} from "../../floating";

import {
    findPanelContainerLocation,
} from "@tree";

type Result = {
    layout: WorkspaceLayout;
    windowId: string | null;
};

export function executeUndockPanelCommand(
    layout: WorkspaceLayout,
    panelId: PanelId,
): Result {
    /*
     * 1. Megkeressük azt az ablakot,
     *    amelyik a panelt tartalmazza.
     */
    const sourceWindow = layout.floating.find(
        window =>
            findPanelContainerLocation(
                window.root,
                panelId,
            ) !== null,
    );

    if (!sourceWindow) {
        return {
            layout,
            windowId: null,
        };
    }

    /*
     * 2. Csak összetett ablakból lehet
     *    panelt kiemelni.
     */
    if (sourceWindow.root.type === "panel") {
        return {
            layout,
            windowId: null,
        };
    }

    /*
     * 3. Eltávolítjuk a panelt az eredeti
     *    ablak elrendezéséből.
     */
    const nextRoot = removePanelFromContainer(
        sourceWindow.root,
        panelId,
    );

    /*
     * Összetett ablakból történő undockolásnál
     * az eredeti ablaknak meg kell maradnia.
     */
    if (nextRoot === null) {
        return {
            layout,
            windowId: null,
        };
    }

    /*
     * 4. Az új ablak a legmagasabb
     *    z-index fölé kerül.
     */
    const nextZIndex = getNextFloatingZIndex(
        layout.floating,
    );

    const floatingWindow = createFloatingWindow(
        panelId,
        nextZIndex,
    );

    /*
     * 5. Frissítjük az eredeti ablakot.
     *
     * Ha a kiemelés után nem maradt layout,
     * az eredeti ablakot is eltávolítjuk.
     */
    const floating = nextRoot === null
        ? layout.floating.filter(
            window => window.id !== sourceWindow.id,
        )
        : layout.floating.map(
            window =>
                window.id === sourceWindow.id
                    ? {
                        ...window,
                        root: nextRoot,
                    }
                    : window,
        );

    /*
     * 6. Hozzáadjuk az új floating ablakot.
     */
    return {
        layout: {
            ...layout,
            floating: [
                ...floating,
                floatingWindow,
            ],
        },
        windowId: floatingWindow.id,
    };
}