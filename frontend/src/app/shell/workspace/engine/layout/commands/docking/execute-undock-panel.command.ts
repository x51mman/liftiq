import type {
    PanelId,
    WorkspaceLayout,
} from "@model";

import type {
    FloatingWindowPlacementContext,
} from "../../floating/placement";

import {
    calculateCascadePlacement,
    resolveFloatingWindowPlacement,
} from "../../floating/placement";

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
    viewport: FloatingWindowPlacementContext["viewport"],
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

    // Az eredeti ablakhoz képest +40 px eltolás.
    const proposedPlacement = calculateCascadePlacement({
        viewport,
        sourceWindow: {
            x: sourceWindow.x,
            y: sourceWindow.y,
            width: sourceWindow.width,
            height: sourceWindow.height,
        },
    });

    // A fejléc láthatóságának biztosítása.
    const placement = resolveFloatingWindowPlacement(
        proposedPlacement,
        viewport,
    );

    // Az új floating ablak létrehozása.
    const floatingWindow = createFloatingWindow(
        panelId,
        nextZIndex,
        placement,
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