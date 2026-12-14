import {
    describe,
    expect,
    it,
} from "vitest";

import {
    executeMaximizeFloatingWindowCommand,
} from "./execute-maximize-floating-window.command";

import type {
    FloatingWindowModel,
    WorkspaceLayout,
} from "@model";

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
            id: "panel-node-1",
            panelId: "users-main",
        },
        x: 100,
        y: 120,
        width: 600,
        height: 400,
        zIndex: 1,
        isMaximized: false,
        restorePlacement: null,
        ...overrides,
    };
}

function createLayout(
    window = createWindow(),
): WorkspaceLayout {
    return {
        floating: [window],
    };
}

describe("executeMaximizeFloatingWindowCommand", () => {
    it("maximalizálja az ablakot és elmenti az eredeti placementet", () => {
        const layout = createLayout();

        const result = executeMaximizeFloatingWindowCommand(
            layout,
            "window-1",
            viewport,
        );

        const window = result.layout.floating[0];

        expect(window).toMatchObject({
            x: 0,
            y: 0,
            width: 1200,
            height: 800,
            isMaximized: true,
            restorePlacement: {
                x: 100,
                y: 120,
                width: 600,
                height: 400,
            },
        });
    });

    it("nem írja felül az eredeti restorePlacement értéket, ha az ablak már maximalizált", () => {
        const restorePlacement = {
            x: 100,
            y: 120,
            width: 600,
            height: 400,
        };

        const window = createWindow({
            isMaximized: true,
            restorePlacement,
            x: 0,
            y: 0,
            width: 1200,
            height: 800,
        });

        const result = executeMaximizeFloatingWindowCommand(
            createLayout(window),
            "window-1",
            {
                width: 1600,
                height: 900,
            },
        );

        expect(result.layout.floating[0]).toBe(window);
        expect(result.layout.floating[0].restorePlacement).toBe(
            restorePlacement,
        );
    });

    it("nem módosítja a layoutot, ha az ablak nem létezik", () => {
        const layout = createLayout();

        const result = executeMaximizeFloatingWindowCommand(
            layout,
            "unknown-window",
            viewport,
        );

        expect(result.layout).toBe(layout);
    });

    it.each([
        { width: 0, height: 800 },
        { width: 1200, height: 0 },
        { width: -1, height: 800 },
        { width: 1200, height: -1 },
        { width: Number.NaN, height: 800 },
        { width: 1200, height: Number.NaN },
        { width: Number.POSITIVE_INFINITY, height: 800 },
        { width: 1200, height: Number.POSITIVE_INFINITY },
    ])("nem maximalizál érvénytelen viewport esetén: $width × $height", invalidViewport => {
        const layout = createLayout();

        const result = executeMaximizeFloatingWindowCommand(
            layout,
            "window-1",
            invalidViewport,
        );

        expect(result.layout).toBe(layout);
    });

    it("nem maximalizál érvénytelen eredeti placement esetén", () => {
        const window = createWindow({
            width: Number.NaN,
        });

        const layout = createLayout(window);

        const result = executeMaximizeFloatingWindowCommand(
            layout,
            "window-1",
            viewport,
        );

        expect(result.layout.floating[0]).toBe(window);
    });

    it("megőrzi az ablak zIndex és root értékét", () => {
        const window = createWindow({
            zIndex: 15,
        });

        const result = executeMaximizeFloatingWindowCommand(
            createLayout(window),
            "window-1",
            viewport,
        );

        expect(result.layout.floating[0].zIndex).toBe(15);
        expect(result.layout.floating[0].root).toBe(window.root);
    });
});