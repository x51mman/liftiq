import {
    describe,
    expect,
    it,
} from "vitest";

import type {
    FloatingWindowModel,
    PanelId,
    WorkspaceLayout,
} from "@model";

import {
    executeReconcileFloatingWindowsCommand,
} from "./execute-reconcile-floating-windows.command";

const viewport = {
    width: 1200,
    height: 800,
};

function createWindow(
    overrides: Partial<FloatingWindowModel> = {},
): FloatingWindowModel {
    return {
        id: "window-1",

        root: {
            type: "panel",
            id: "node-1",
            panelId: "panel-1" as PanelId,
        },

        x: 300,
        y: 200,
        width: 600,
        height: 400,
        zIndex: 1,
        isMaximized: false,
        restorePlacement: null,

        ...overrides,
    };
}

function createLayout(
    ...windows: FloatingWindowModel[]
): WorkspaceLayout {
    return {
        floating: windows,
    };
}

describe("executeReconcileFloatingWindowsCommand", () => {
    it("should return the original layout when viewport width is zero", () => {
        const layout = createLayout(
            createWindow({
                x: 1500,
            }),
        );

        const result = executeReconcileFloatingWindowsCommand(
            layout,
            {
                width: 0,
                height: 800,
            },
        );

        expect(result.layout).toBe(layout);
    });

    it("should return the original layout when viewport height is zero", () => {
        const layout = createLayout(
            createWindow({
                y: 1000,
            }),
        );

        const result = executeReconcileFloatingWindowsCommand(
            layout,
            {
                width: 1200,
                height: 0,
            },
        );

        expect(result.layout).toBe(layout);
    });

    it("should return the original layout when there are no floating windows", () => {
        const layout = createLayout();

        const result = executeReconcileFloatingWindowsCommand(
            layout,
            viewport,
        );

        expect(result.layout).toBe(layout);
    });

    it("should return the original layout when all windows are already visible", () => {
        const window = createWindow({
            x: 300,
            y: 200,
        });

        const layout = createLayout(window);

        const result = executeReconcileFloatingWindowsCommand(
            layout,
            viewport,
        );

        expect(result.layout).toBe(layout);
        expect(result.layout.floating[0]).toBe(window);
    });

    it("should correct an invalid window position without changing other properties", () => {
        const window = createWindow({
            x: 1500,
            y: 900,
        });

        const layout = createLayout(window);

        const result = executeReconcileFloatingWindowsCommand(
            layout,
            viewport,
        );

        const reconciledWindow = result.layout.floating[0];

        expect(result.layout).not.toBe(layout);
        expect(result.layout.floating).not.toBe(layout.floating);
        expect(reconciledWindow).not.toBe(window);

        expect(reconciledWindow.x).toBe(1068);
        expect(reconciledWindow.y).toBe(748);

        expect(reconciledWindow.id).toBe(window.id);
        expect(reconciledWindow.root).toBe(window.root);
        expect(reconciledWindow.width).toBe(window.width);
        expect(reconciledWindow.height).toBe(window.height);
        expect(reconciledWindow.zIndex).toBe(window.zIndex);
    });

    it("should preserve the references of windows that do not need correction", () => {
        const validWindow = createWindow({
            id: "window-valid",
            x: 300,
            y: 200,
        });

        const invalidWindow = createWindow({
            id: "window-invalid",
            x: 1500,
            y: 900,
        });

        const layout = createLayout(
            validWindow,
            invalidWindow,
        );

        const result = executeReconcileFloatingWindowsCommand(
            layout,
            viewport,
        );

        expect(result.layout).not.toBe(layout);

        expect(result.layout.floating[0]).toBe(validWindow);
        expect(result.layout.floating[1]).not.toBe(invalidWindow);
    });

    it("should correct multiple invalid windows independently", () => {
        const firstWindow = createWindow({
            id: "window-1",
            x: 1500,
            y: 200,
        });

        const secondWindow = createWindow({
            id: "window-2",
            x: 300,
            y: 900,
        });

        const thirdWindow = createWindow({
            id: "window-3",
            x: 300,
            y: 200,
        });

        const layout = createLayout(
            firstWindow,
            secondWindow,
            thirdWindow,
        );

        const result = executeReconcileFloatingWindowsCommand(
            layout,
            viewport,
        );

        expect(result.layout.floating[0].x).toBe(1068);
        expect(result.layout.floating[0].y).toBe(200);

        expect(result.layout.floating[1].x).toBe(300);
        expect(result.layout.floating[1].y).toBe(748);

        expect(result.layout.floating[2]).toBe(thirdWindow);
    });

    it("should be idempotent when called repeatedly with the same viewport", () => {
        const layout = createLayout(
            createWindow({
                x: 1500,
                y: 900,
            }),
        );

        const firstResult = executeReconcileFloatingWindowsCommand(
            layout,
            viewport,
        );

        const secondResult = executeReconcileFloatingWindowsCommand(
            firstResult.layout,
            viewport,
        );

        expect(secondResult.layout).toBe(firstResult.layout);
    });
});