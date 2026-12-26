import type {
    PanelId,
    WorkspaceLayout,
    DockPreviewPosition,
} from "@model";

import {
    dockPanelIntoContainer,
} from "../../docking";

import {
    findPanelContainerLocation,
} from "@tree";

type Result = {
    layout: WorkspaceLayout;
    windowId: string | null;
};

export function executeDockPanelCommand(
    layout: WorkspaceLayout,
    sourcePanelId: PanelId,
    targetPanelId: PanelId,
    position: DockPreviewPosition,
    insertionIndex: number | null = null,
): Result {
    /*
     * 1. A forrásablak megkeresése.
     */
    const sourceWindow = layout.floating.find(
        window =>
            window.root.type === "panel" &&
            window.root.panelId === sourcePanelId,
    );

    if (!sourceWindow) {
        return {
            layout,
            windowId: null,
        };
    }

    /*
     * 2. A célablak megkeresése.
     */
    const targetWindow = layout.floating.find(
        window =>
            findPanelContainerLocation(
                window.root,
                targetPanelId,
            ) !== null,
    );

    if (!targetWindow) {
        return {
            layout,
            windowId: null,
        };
    }

    /*
     * 3. Egy ablakot nem dockolunk saját magába.
     */
    if (sourceWindow.id === targetWindow.id) {
        return {
            layout,
            windowId: null,
        };
    }

    /*
     * 4. Beillesztjük a panelt a célablakba.
     */
    const nextTargetRoot = dockPanelIntoContainer(
        targetWindow.root,
        sourcePanelId,
        targetPanelId,
        position,
        insertionIndex,
    );

    /*
     * 5. Ellenőrizzük a művelet sikerességét.
     */
    const sourceStillPresent =
        findPanelContainerLocation(
            nextTargetRoot,
            sourcePanelId,
        ) !== null;

    const targetStillPresent =
        findPanelContainerLocation(
            nextTargetRoot,
            targetPanelId,
        ) !== null;

    if (!sourceStillPresent || !targetStillPresent) {
        return {
            layout,
            windowId: null,
        };
    }

    /*
     * 6. Sikeres dockolás:
     *    - frissítjük a célablak rootját;
     *    - eltávolítjuk a forrásablakot.
     */
    return {
        layout: {
            ...layout,
            floating: layout.floating
                .filter(
                    window =>
                        window.id !== sourceWindow.id,
                )
                .map(window =>
                    window.id === targetWindow.id
                        ? {
                            ...window,
                            root: nextTargetRoot,
                        }
                        : window,
                ),
        },
        windowId: targetWindow.id,
    };
}