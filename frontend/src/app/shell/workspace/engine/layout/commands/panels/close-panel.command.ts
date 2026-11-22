import type {
    PanelId,
    WorkspaceState,
} from "@model";

import {
    removePanelFromContainer,
} from "../../docking";

import {
    findFocusCandidate,
} from "../../../focus";

import {
    findPanelContainerLocation,
} from "@tree";

type Result = Pick<
    WorkspaceState,
    "activePanelId" |
    "activeWindowId" |
    "layout"
>;

export function executeClosePanelCommand(
    state: WorkspaceState,
    panelId: PanelId,
): Result {
    /*
     * Megkeressük azt a floating ablakot,
     * amelynek layoutfájában a panel található.
     */
    const sourceWindow = state.layout.floating.find(
        window =>
            findPanelContainerLocation(
                window.root,
                panelId,
            ) !== null,
    );

    /*
     * Ha a panel nincs a layoutban,
     * nincs mit bezárni.
     */
    if (!sourceWindow) {
        return {
            activePanelId: state.activePanelId,
            activeWindowId: state.activeWindowId,
            layout: state.layout,
        };
    }

    /*
     * Eltávolítjuk a panelt az ablak layoutfájából.
     *
     * Ha az eredmény null, az ablak üres lett,
     * ezért magát az ablakot is eltávolítjuk.
     */
    const nextRoot = removePanelFromContainer(
        sourceWindow.root,
        panelId,
    );

    const floating =
        nextRoot === null
            ? state.layout.floating.filter(
                window => window.id !== sourceWindow.id,
            )
            : state.layout.floating.map(
                window =>
                    window.id === sourceWindow.id
                        ? {
                            ...window,
                            root: nextRoot,
                        }
                        : window,
            );

    /*
     * Ha az aktív panelt zártuk be,
     * megkeressük a következő fókuszjelöltet.
     *
     * Egyébként az aktív panel változatlan marad.
     */
    const activePanelId =
        state.activePanelId === panelId
            ? findFocusCandidate(
                state.layout,
                panelId,
            )
            : state.activePanelId;

    /*
     * Ha nem az aktív ablakból zártunk be,
     * vagy az aktív ablakban még maradt panel,
     * az aktív ablak változatlan marad.
     */
    let activeWindowId = state.activeWindowId;

    /*
     * Ha az aktív ablak utolsó paneljét zártuk be,
     * kiválasztjuk a legmagasabb zIndex-ű megmaradt ablakot.
     */
    if (
        state.activeWindowId === sourceWindow.id &&
        nextRoot === null
    ) {
        const nextActiveWindow = floating.reduce<
            (typeof floating)[number] | null
        >(
            (highest, window) => {
                if (
                    !highest ||
                    window.zIndex > highest.zIndex
                ) {
                    return window;
                }

                return highest;
            },
            null,
        );

        activeWindowId = nextActiveWindow?.id ?? null;
    }

    return {
        activePanelId,
        activeWindowId,
        layout: {
            ...state.layout,
            floating,
        },
    };
}