import {
    beforeEach,
    describe,
    expect,
    it,
} from "vitest";

import {
    useWorkspaceStore,
} from "./workspace.store";

import type {
    FloatingWindowModel,
    WorkspaceLayout,
    WorkspaceRestorePayload,
} from "../model";

function createWindow(
    overrides: Partial<FloatingWindowModel> = {},
): FloatingWindowModel {
    return {
        id: "window-1",

        root: {
            type: "panel",
            id: "node-1",
            panelId: "dashboard-main",
        },

        x: 1068,
        y: 200,
        width: 600,
        height: 400,
        zIndex: 1,
        isMaximized: false,
        restorePlacement: null,

        ...overrides,
    };
}

function createPayload(
    layout: WorkspaceLayout,
): WorkspaceRestorePayload {
    return {
        activeWorkspaceId: "dashboard",
        activePanelId: "dashboard-main",

        panels: [
            {
                id: "dashboard-main",
                workspaceId: "dashboard",
                title: "Dashboard",
            },
        ],

        layout,
    };
}

describe("workspace store - restoreWorkspace", () => {
    beforeEach(() => {
        useWorkspaceStore.setState(
            useWorkspaceStore.getInitialState(),
            true,
        );
    });

    it("should reconcile restored windows to the current viewport", () => {
        const window = createWindow();

        const layout: WorkspaceLayout = {
            floating: [window],
        };

        const store = useWorkspaceStore.getState();

        // A jelenlegi viewport kisebb, mint amelyiken
        // a layout eredetileg készült.
        store.setViewportSize({
            width: 800,
            height: 800,
        });

        store.restoreWorkspace(
            createPayload(layout),
        );

        const state = useWorkspaceStore.getState();
        const restoredWindow = state.layout.floating[0];

        expect(restoredWindow.x).toBe(668);
        expect(restoredWindow.y).toBe(200);

        expect(restoredWindow.id).toBe(window.id);
        expect(restoredWindow.root).toBe(window.root);
        expect(restoredWindow.width).toBe(window.width);
        expect(restoredWindow.height).toBe(window.height);
        expect(restoredWindow.zIndex).toBe(window.zIndex);

        expect(state.activeWorkspaceId).toBe("dashboard");
        expect(state.activePanelId).toBe("dashboard-main");
    });

    it("should preserve valid window references during restore", () => {
        const window = createWindow({
            x: 300,
            y: 200,
        });

        const layout: WorkspaceLayout = {
            floating: [window],
        };

        const store = useWorkspaceStore.getState();

        store.setViewportSize({
            width: 800,
            height: 800,
        });

        store.restoreWorkspace(
            createPayload(layout),
        );

        const state = useWorkspaceStore.getState();

        expect(state.layout.floating[0]).toBe(window);
    });

    it("should reconcile restored windows after viewport initialization", () => {
        const window = createWindow();

        const layout: WorkspaceLayout = {
            floating: [window],
        };

        const store = useWorkspaceStore.getState();

        // Még nincs inicializálva a viewport.
        store.restoreWorkspace(
            createPayload(layout),
        );

        let state = useWorkspaceStore.getState();

        // A restore nem végez hibás korrekciót.
        expect(state.layout.floating[0]).toBe(window);
        expect(state.layout.floating[0].x).toBe(1068);

        // Később megérkezik a valódi viewportméret.
        state.setViewportSize({
            width: 800,
            height: 800,
        });

        state = useWorkspaceStore.getState();

        expect(state.layout.floating[0].x).toBe(668);
        expect(state.layout.floating[0].y).toBe(200);
    });
});

describe("workspace store - setLayout", () => {
    beforeEach(() => {
        useWorkspaceStore.setState(
            useWorkspaceStore.getInitialState(),
            true,
        );
    });

    it("should reconcile windows to the current viewport", () => {
        const window = createWindow({
            x: 1068,
            y: 200,
        });

        const layout: WorkspaceLayout = {
            floating: [window],
        };

        const store = useWorkspaceStore.getState();

        store.setViewportSize({
            width: 800,
            height: 800,
        });

        store.setLayout(layout);

        const state = useWorkspaceStore.getState();
        const updatedWindow = state.layout.floating[0];

        expect(updatedWindow.x).toBe(668);
        expect(updatedWindow.y).toBe(200);

        expect(updatedWindow.width).toBe(600);
        expect(updatedWindow.height).toBe(400);
        expect(updatedWindow.id).toBe(window.id);

        expect(updatedWindow).not.toBe(window);
        expect(state.layout).not.toBe(layout);
    });

    it("should preserve valid layout and window references", () => {
        const window = createWindow({
            x: 300,
            y: 200,
        });

        const layout: WorkspaceLayout = {
            floating: [window],
        };

        const store = useWorkspaceStore.getState();

        store.setViewportSize({
            width: 800,
            height: 800,
        });

        store.setLayout(layout);

        const state = useWorkspaceStore.getState();

        expect(state.layout).toBe(layout);
        expect(state.layout.floating[0]).toBe(window);
    });

    describe("workspace store - maximizeFloatingWindow", () => {
        beforeEach(() => {
            useWorkspaceStore.setState(
                useWorkspaceStore.getInitialState(),
                true,
            );
        });

        it("should maximize a window and preserve its original placement", () => {
            const window = createWindow({
                x: 100,
                y: 120,
                width: 600,
                height: 400,
            });

            const layout: WorkspaceLayout = {
                floating: [window],
            };

            const store = useWorkspaceStore.getState();

            store.setViewportSize({
                width: 1200,
                height: 800,
            });

            store.setLayout(layout);

            useWorkspaceStore.getState().maximizeFloatingWindow(
                "window-1",
            );

            const state = useWorkspaceStore.getState();
            const maximizedWindow = state.layout.floating[0];

            expect(maximizedWindow.x).toBe(0);
            expect(maximizedWindow.y).toBe(0);
            expect(maximizedWindow.width).toBe(1200);
            expect(maximizedWindow.height).toBe(800);

            expect(maximizedWindow.isMaximized).toBe(true);

            expect(maximizedWindow.restorePlacement).toEqual({
                x: 100,
                y: 120,
                width: 600,
                height: 400,
            });

            expect(maximizedWindow.id).toBe(window.id);
            expect(maximizedWindow.root).toBe(window.root);
            expect(maximizedWindow.zIndex).toBe(window.zIndex);
        });

        it("should not overwrite the original restore placement when maximizing an already maximized window", () => {
            const restorePlacement = {
                x: 100,
                y: 120,
                width: 600,
                height: 400,
            };

            const window = createWindow({
                x: 0,
                y: 0,
                width: 1200,
                height: 800,
                isMaximized: true,
                restorePlacement,
            });

            useWorkspaceStore.setState({
                layout: {
                    floating: [window],
                },
                viewportSize: {
                    width: 1200,
                    height: 800,
                },
            });

            useWorkspaceStore.getState().maximizeFloatingWindow(
                "window-1",
            );

            const state = useWorkspaceStore.getState();
            const maximizedWindow = state.layout.floating[0];

            expect(maximizedWindow).toBe(window);
            expect(maximizedWindow.restorePlacement).toBe(
                restorePlacement,
            );
        });
    });

    describe("workspace store - restoreFloatingWindow", () => {
        beforeEach(() => {
            useWorkspaceStore.setState(
                useWorkspaceStore.getInitialState(),
                true,
            );
        });

        it("should restore a maximized window to its original placement", () => {
            const window = createWindow({
                x: 100,
                y: 120,
                width: 600,
                height: 400,
            });

            const store = useWorkspaceStore.getState();

            store.setViewportSize({
                width: 1200,
                height: 800,
            });

            store.setLayout({
                floating: [window],
            });

            useWorkspaceStore.getState().maximizeFloatingWindow(
                "window-1",
            );

            useWorkspaceStore.getState().restoreFloatingWindow(
                "window-1",
            );

            const state = useWorkspaceStore.getState();
            const restoredWindow = state.layout.floating[0];

            expect(restoredWindow.x).toBe(100);
            expect(restoredWindow.y).toBe(120);
            expect(restoredWindow.width).toBe(600);
            expect(restoredWindow.height).toBe(400);

            expect(restoredWindow.isMaximized).toBe(false);
            expect(restoredWindow.restorePlacement).toBeNull();

            expect(restoredWindow.id).toBe(window.id);
            expect(restoredWindow.root).toBe(window.root);
            expect(restoredWindow.zIndex).toBe(window.zIndex);
        });

        it("should restore a window after the viewport has changed", () => {
            const window = createWindow({
                x: 1000,
                y: 500,
                width: 800,
                height: 600,
            });

            const store = useWorkspaceStore.getState();

            store.setViewportSize({
                width: 1200,
                height: 800,
            });

            store.setLayout({
                floating: [window],
            });

            useWorkspaceStore.getState().maximizeFloatingWindow(
                "window-1",
            );

            // A viewport időközben kisebb lett.
            useWorkspaceStore.getState().setViewportSize({
                width: 800,
                height: 600,
            });

            useWorkspaceStore.getState().restoreFloatingWindow(
                "window-1",
            );

            const state = useWorkspaceStore.getState();
            const restoredWindow = state.layout.floating[0];

            expect(restoredWindow.isMaximized).toBe(false);
            expect(restoredWindow.restorePlacement).toBeNull();

            expect(restoredWindow.x).toBeLessThanOrEqual(800 - 120);

            expect(restoredWindow.y).toBeLessThanOrEqual(600 - 44);

            expect(restoredWindow.x).toBeGreaterThanOrEqual(
                -restoredWindow.width + 120,
            );
        });

        it("should not modify the layout when restoring a non-maximized window", () => {
            const window = createWindow();

            const layout: WorkspaceLayout = {
                floating: [window],
            };

            useWorkspaceStore.setState({
                layout,
                viewportSize: {
                    width: 1200,
                    height: 800,
                },
            });

            useWorkspaceStore.getState().restoreFloatingWindow(
                "window-1",
            );

            const state = useWorkspaceStore.getState();

            expect(state.layout).toBe(layout);
            expect(state.layout.floating[0]).toBe(window);
        });
    });

});