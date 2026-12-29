import { create } from "zustand";

import type {
    WorkspaceState,
    WorkspaceId,
    PanelId,
    WorkspaceRestorePayload,
    WorkspaceLayout,
    DockPreviewPosition,
    WorkspaceViewportSize,
} from "../model";

import type { ResizeSnapshot } from "../engine/layout/resize/resize-snapshot";

import { defaultLayout, workspaceCatalog } from "../model";
import { createDefaultPanels } from "../model/factories/default-panels";
import { findNodeLocation, findPanelContainerLocation, } from "@tree";

import {
    executeTabPanelCommand, executeActiveTabCommand, executeClosePanelCommand,
    resizeSplitCommand, splitPanelCommand, executeAddPanelCommand,
    executeRestoreWorkspaceCommand, executeMoveFloatingWindowCommand,
    executeResizeFloatingWindowCommand, executeCloseFloatingWindowCommand,
    executeBringFloatingWindowToFrontCommand, executeHideDockPreviewCommand,
    executeShowDockPreviewCommand, executeDockPanelCommand, executeUndockPanelCommand,
    executeOpenPanelCommand, executeFocusPanelCommand, executeReconcileFloatingWindowsCommand,
    executeMaximizeFloatingWindowCommand, executeRestoreFloatingWindowCommand,
    executeBeginDragFloatingWindowCommand, executeReorderTabCommand,
} from "../engine";

import type { FloatingWindowPlacement } from "../engine";

interface WorkspaceStore
    extends WorkspaceState {

    viewportSize: WorkspaceViewportSize;

    setViewportSize(
        size: WorkspaceViewportSize,
    ): void;

    setActiveWorkspace(
        id: WorkspaceId,
    ): void;

    setActivePanel(
        id: PanelId | null,
    ): void;

    openPanel(
        id: PanelId,
    ): void;

    closePanel(
        id: PanelId,
    ): void;

    restoreWorkspace(
        state: WorkspaceRestorePayload,
    ): void;

    setLayout(
        layout: WorkspaceLayout,
    ): void;

    tabPanel(
        source: PanelId,
        target: PanelId,
    ): void;

    moveFloatingWindow(
        nodeId: string,
        x: number,
        y: number,
    ): void;

    resizeFloatingWindow: (
        nodeId: string,
        placement: FloatingWindowPlacement,
    ) => void;

    maximizeFloatingWindow(
        nodeId: string,
    ): void;

    restoreFloatingWindow(
        nodeId: string,
    ): void;

    closeFloatingWindow(
        nodeId: string,
    ): void;

    activateFloatingWindow(
        nodeId: string
    ): void;

    resizeSplit: (
        splitId: string,
        index: number,
        delta: number,
        containerSize: number,
        snapshot: ResizeSnapshot,
    ) => void;

    splitPanel(
        targetPanelId: PanelId,
        newPanelId: PanelId,
        direction: "horizontal" | "vertical",
    ): void;

    addPanel(
        panelId: PanelId,
    ): void;

    dockPanel(
        sourcePanelId: PanelId,
        targetPanelId: PanelId,
        position: DockPreviewPosition,
        insertionIndex: number | null,
    ): void;

    undockPanel(
        panelId: PanelId,
    ): void;

    activeTab(
        tabsId: string,
        panelId: PanelId,
    ): void;

    reorderTab(
        tabsId: string,
        sourcePanelId: PanelId,
        insertionIndex: number,
    ): void;

    showDockPreview(
        targetPanelId: PanelId,
        position: DockPreviewPosition,
        insertionIndex: number | null,
    ): void;

    hideDockPreview(): void;

    focusPanel(
        panelId: PanelId,
    ): void;

    beginDragFloatingWindow(
        nodeId: string,
        cursor: {
            x: number;
            y: number;
        },
    ): void;
}

export const useWorkspaceStore =
    create<WorkspaceStore>((set, get) => ({

        viewportSize: {
            width: 0,
            height: 0,
        },

        activeWorkspaceId: "dashboard",

        activePanelId: null,

        activeWindowId: null,

        workspaces: workspaceCatalog,

        panels: createDefaultPanels(),

        layout: defaultLayout,

        dockPreview: null,

        draggingPanel: null,

        setViewportSize: (size) =>
            set((state) => {
                // Ha a viewport mérete nem változott,
                // nincs szükség újabb feldolgozásra.
                if (
                    state.viewportSize.width === size.width &&
                    state.viewportSize.height === size.height
                ) {
                    return state;
                }

                // A floating ablakok pozícióinak korrigálása
                // az új viewport méreteihez.
                const result = executeReconcileFloatingWindowsCommand(
                    state.layout,
                    size,
                );

                return {
                    viewportSize: size,
                    layout: result.layout,
                };
            }),

        setActiveWorkspace: (id) =>
            set({
                activeWorkspaceId: id,
            }),

        setActivePanel: (id) =>
            set({
                activePanelId: id,
            }),

        restoreWorkspace: (
            payload,
        ) =>
            set((state) => {
                const restoredState =
                    executeRestoreWorkspaceCommand(
                        payload,
                    );

                const reconciled =
                    executeReconcileFloatingWindowsCommand(
                        restoredState.layout,
                        state.viewportSize,
                    );

                return {
                    ...restoredState,
                    layout: reconciled.layout,
                };
            }),

        openPanel: (panelId) =>
            set((state) => {
                const result = executeOpenPanelCommand(
                    state.layout,
                    panelId,
                    state.viewportSize,
                );

                if (result.windowId === null) {
                    return {
                        layout: result.layout,
                        activePanelId: panelId,
                    };
                }

                const activation = executeBringFloatingWindowToFrontCommand(
                    result.layout,
                    result.windowId,
                );

                return {
                    layout: activation.layout,
                    activePanelId: panelId,
                    activeWindowId: result.windowId,
                };
            }),

        closePanel: (
            panelId,
        ) =>
            set((state) =>
                executeClosePanelCommand(
                    state,
                    panelId,
                ),
            ),

        setLayout: (layout) =>
            set((state) => {
                const result =
                    executeReconcileFloatingWindowsCommand(
                        layout,
                        state.viewportSize,
                    );

                return {
                    layout: result.layout,
                };
            }),

        tabPanel: (
            sourcePanelId,
            targetPanelId,
        ) =>
            set((state) => {
                const result = executeTabPanelCommand(
                    state.layout,
                    sourcePanelId,
                    targetPanelId,
                );

                return {
                    layout: result.layout,
                };
            }),

        moveFloatingWindow: (
            nodeId,
            x,
            y,
        ) =>
            set((state) => {
                const result = executeMoveFloatingWindowCommand(
                    state.layout,
                    nodeId,
                    x,
                    y,
                    state.viewportSize,
                );

                return {
                    layout: result.layout,
                };
            }),

        resizeFloatingWindow: (nodeId, placement) =>
            set((state) => {
                const result = executeResizeFloatingWindowCommand(
                    state.layout,
                    nodeId,
                    placement,
                    state.viewportSize,
                );

                return {
                    layout: result.layout,
                };
            }),

        maximizeFloatingWindow: (nodeId) =>
            set((state) => {
                const result = executeMaximizeFloatingWindowCommand(
                    state.layout,
                    nodeId,
                    state.viewportSize,
                );

                return {
                    layout: result.layout,
                };
            }),

        restoreFloatingWindow: (nodeId) =>
            set((state) => {
                const result = executeRestoreFloatingWindowCommand(
                    state.layout,
                    nodeId,
                    state.viewportSize,
                );

                return {
                    layout: result.layout,
                };
            }),

        closeFloatingWindow: (nodeId) =>
            set((state) => {
                const result = executeCloseFloatingWindowCommand(state.layout, nodeId);

                // Ha nem az aktívat zártuk be, nem kell semmit csinálni
                if (state.activeWindowId !== nodeId) {
                    return { layout: result.layout, activeWindowId: state.activeWindowId };
                }

                // Különben: a megmaradtak közül a legmagasabb zIndex-ű lesz az aktív
                const nextActive = result.layout.floating.reduce<
                    (typeof result.layout.floating)[number] | null
                >((highest, window) => {
                    if (!highest || window.zIndex > highest.zIndex) {
                        return window;
                    }

                    return highest;
                }, null);

                return {
                    layout: result.layout,
                    activeWindowId: nextActive?.id ?? null,
                };
            }),

        activateFloatingWindow: (nodeId) =>
            set((state) => {
                const targetWindow = state.layout.floating.find(
                    (window) => window.id === nodeId,
                );

                if (!targetWindow) {
                    return {};
                }

                const result =
                    executeBringFloatingWindowToFrontCommand(
                        state.layout,
                        nodeId,
                    );

                return {
                    activeWindowId: nodeId,
                    layout: result.layout,
                };
            }),

        resizeSplit: (
            splitId,
            index,
            delta,
            containerSize,
            snapshot,
        ) =>
            set((state) => {
                const targetWindow = state.layout.floating.find(
                    window =>
                        findNodeLocation(
                            window.root,
                            splitId,
                        )?.node.type === "split",
                );

                if (!targetWindow) {
                    return state;
                }

                return {
                    layout: {
                        ...state.layout,
                        floating: state.layout.floating.map(
                            window =>
                                window.id === targetWindow.id
                                    ? {
                                        ...window,
                                        root: resizeSplitCommand(
                                            window.root,
                                            splitId,
                                            index,
                                            delta,
                                            containerSize,
                                            snapshot,
                                        ),
                                    }
                                    : window,
                        ),
                    },
                };
            }),

        splitPanel: (
            targetPanelId,
            newPanelId,
            direction,
        ) =>
            set((state) => {
                const targetWindow = state.layout.floating.find(
                    window =>
                        findPanelContainerLocation(
                            window.root,
                            targetPanelId,
                        ) !== null,
                );

                if (!targetWindow) {
                    return state;
                }

                const result = splitPanelCommand({
                    layout: targetWindow.root,
                    panels: state.panels,
                    targetPanelId,
                    newPanelId,
                    direction,
                });

                return {
                    layout: {
                        ...state.layout,
                        floating: state.layout.floating.map(
                            window =>
                                window.id === targetWindow.id
                                    ? {
                                        ...window,
                                        root: result.layout,
                                    }
                                    : window,
                        ),
                    },
                    panels: result.panels,
                };
            }),

        addPanel: (
            panelId,
        ) =>
            set((state) =>
                executeAddPanelCommand(
                    state,
                    panelId,
                ),
            ),

        dockPanel: (
            sourcePanelId,
            targetPanelId,
            position,
            insertionIndex,
        ) =>
            set((state) => {
                const result = executeDockPanelCommand(
                    state.layout,
                    sourcePanelId,
                    targetPanelId,
                    position,
                    insertionIndex,
                );

                if (result.windowId === null) {
                    return {};
                }

                const activation =
                    executeBringFloatingWindowToFrontCommand(
                        result.layout,
                        result.windowId,
                    );

                return {
                    layout: activation.layout,
                    activeWindowId: result.windowId,
                    activePanelId: sourcePanelId,
                };
            }),

        undockPanel: (panelId) =>
            set((state) => {
                const result = executeUndockPanelCommand(
                    state.layout,
                    panelId,
                    state.viewportSize,
                );

                if (result.windowId === null) {
                    return {
                        layout: result.layout,
                    };
                }

                const activation =
                    executeBringFloatingWindowToFrontCommand(
                        result.layout,
                        result.windowId,
                    );

                return {
                    layout: activation.layout,
                    activeWindowId: result.windowId,
                };
            }),

        activeTab: (
            tabsId,
            panelId,
        ) =>
            set((state) => {

                const result =
                    executeActiveTabCommand(
                        state.layout,
                        tabsId,
                        panelId,
                    );

                return {

                    layout:
                        result.layout,

                    activePanelId:
                        panelId,
                };
            }),

        reorderTab: (
            tabsId,
            sourcePanelId,
            insertionIndex,
        ) =>
            set((state) => {

                const result =
                    executeReorderTabCommand(
                        state.layout,
                        tabsId,
                        sourcePanelId,
                        insertionIndex,
                    );

                if (result.layout === state.layout) {
                    return state;
                }

                return {
                    layout: result.layout,
                };
            }),

        showDockPreview: (targetPanelId, position, insertionIndex) => {
            const current = get().dockPreview;

            if (
                current?.targetPanelId === targetPanelId &&
                current.position === position &&
                current.insertionIndex === insertionIndex
            ) {
                return;
            }

            set(
                executeShowDockPreviewCommand(
                    targetPanelId,
                    position,
                    insertionIndex,
                ),
            );
        },

        hideDockPreview: () => {
            if (get().dockPreview === null) {
                return;
            }

            set(
                executeHideDockPreviewCommand(),
            );
        },

        focusPanel: (
            panelId,
        ) =>
            set((state) =>
                executeFocusPanelCommand(
                    state,
                    panelId,
                ),
            ),

        beginDragFloatingWindow: (nodeId, cursor) =>
            set((state) => {
                const result = executeBeginDragFloatingWindowCommand(
                    state.layout,
                    nodeId,
                    cursor,
                    state.viewportSize,
                );

                return {
                    layout: result.layout,
                };
            }),

    }));
