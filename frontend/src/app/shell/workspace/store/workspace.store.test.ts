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
});