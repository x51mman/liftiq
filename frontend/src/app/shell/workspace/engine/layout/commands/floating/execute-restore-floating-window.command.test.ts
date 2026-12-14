import {
    describe,
    expect,
    it,
} from "vitest";

import {
    executeRestoreFloatingWindowCommand,
} from "./execute-restore-floating-window.command";

import type {
    FloatingWindowModel,
    WorkspaceLayout,
} from "@model";

const viewport = {
    width: 1200,
    height: 800,
};

const restorePlacement = {
    x: 100,
    y: 120,
    width: 600,
    height: 400,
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
        x: 0,
        y: 0,
        width: 1200,
        height: 800,
        zIndex: 1,
        isMaximized: true,
        restorePlacement,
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

describe("executeRestoreFloatingWindowCommand", () => {
    it("visszaállítja az eredeti placementet", () => {
        const window = createWindow();

        const result = executeRestoreFloatingWindowCommand(
            createLayout(window),
            "window-1",
            viewport,
        );

        expect(result.layout.floating[0]).toMatchObject({
            ...restorePlacement,
            isMaximized: false,
            restorePlacement: null,
        });
    });

    it("nem módosítja az ablakot, ha restorePlacement null", () => {
        const window = createWindow({
            restorePlacement: null,
        });

        const result = executeRestoreFloatingWindowCommand(
            createLayout(window),
            "window-1",
            viewport,
        );

        expect(result.layout.floating[0]).toBe(window);
    });

    it("nem módosítja a nem maximalizált ablakot", () => {
        const window = createWindow({
            isMaximized: false,
        });

        const result = executeRestoreFloatingWindowCommand(
            createLayout(window),
            "window-1",
            viewport,
        );

        expect(result.layout.floating[0]).toBe(window);
    });

    it("nem módosítja a layoutot, ha az ablak nem létezik", () => {
        const layout = createLayout();

        const result = executeRestoreFloatingWindowCommand(
            layout,
            "unknown-window",
            viewport,
        );

        expect(result.layout).toBe(layout);
    });

    it.each([
        { ...restorePlacement, x: Number.NaN },
        { ...restorePlacement, y: Number.NaN },
        { ...restorePlacement, width: Number.NaN },
        { ...restorePlacement, height: Number.NaN },
        { ...restorePlacement, width: 0 },
        { ...restorePlacement, height: 0 },
        { ...restorePlacement, width: -100 },
        { ...restorePlacement, height: -100 },
        { ...restorePlacement, x: Number.POSITIVE_INFINITY },
    ])("nem állít vissza érvénytelen placementet", invalidPlacement => {
        const window = createWindow({
            restorePlacement: invalidPlacement,
        });

        const result = executeRestoreFloatingWindowCommand(
            createLayout(window),
            "window-1",
            viewport,
        );

        expect(result.layout.floating[0]).toBe(window);
    });

    it("megőrzi az eredeti placementet, ha a viewport érvénytelen", () => {
        const window = createWindow();

        const result = executeRestoreFloatingWindowCommand(
            createLayout(window),
            "window-1",
            {
                width: Number.NaN,
                height: 800,
            },
        );

        expect(result.layout.floating[0]).toMatchObject({
            ...restorePlacement,
            isMaximized: false,
            restorePlacement: null,
        });
    });

    it("megőrzi az ablak zIndex és root értékét", () => {
        const window = createWindow({
            zIndex: 15,
        });

        const result = executeRestoreFloatingWindowCommand(
            createLayout(window),
            "window-1",
            viewport,
        );

        expect(result.layout.floating[0].zIndex).toBe(15);
        expect(result.layout.floating[0].root).toBe(window.root);
    });

    it("a viewport változása után is a képernyőre igazítja a visszaállított ablakot", () => {
        const window = createWindow({
            restorePlacement: {
                x: 1000,
                y: 500,
                width: 800,
                height: 600,
            },
        });

        const result = executeRestoreFloatingWindowCommand(
            createLayout(window),
            "window-1",
            {
                width: 800,
                height: 600,
            },
        );

        const restored = result.layout.floating[0];

        expect(restored.isMaximized).toBe(false);
        expect(restored.restorePlacement).toBeNull();

        // A resolve visszahúzta az x-et a maxX-re:
        // 800 - 120 - 12 = 668
        expect(restored.x).toBe(668);
        expect(restored.y).toBe(500);

        // A méret nem változott — csak a pozíció igazodott.
        expect(restored.width).toBe(800);
        expect(restored.height).toBe(600);

        // Legalább a fejléc látható marad:
        // 800 - 668 = 132 = 120 + 12
        expect(800 - restored.x).toBeGreaterThanOrEqual(120);
    });

});