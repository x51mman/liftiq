import {
    describe,
    expect,
    it,
} from "vitest";

import {
    executeResizeFloatingWindowCommand,
} from "./execute-resize-floating-window.command";

import type {
    WorkspaceLayout,
} from "@model";

const viewport = {
    width: 1200,
    height: 800,
};

function createLayout(
    x = 1100,
    y = 100,
    width = 100,
    height = 300,
): WorkspaceLayout {
    return {
        floating: [
            {
                id: "window-1",
                root: {
                    type: "panel",
                    id: "node-1",
                    panelId: "dashboard-main",
                },
                x,
                y,
                width,
                height,
                zIndex: 1,
                isMaximized: false,
                restorePlacement: null,
            },
        ],
    };
}

describe("executeResizeFloatingWindowCommand", () => {
    it("corrects X when widening a narrow window at the right edge", () => {
        const layout = createLayout(
            1100,
            100,
            100,
            300,
        );

        const result = executeResizeFloatingWindowCommand(
            layout,
            "window-1", {
            x: 1100,
            y: 100,
            width: 600,
            height: 300,
        },
            viewport,
        );

        const window = result.layout.floating[0];

        expect(window.width).toBe(600);
        expect(window.x).toBe(1068);
    });

    it("keeps X unchanged when narrowing a window without violating visibility", () => {
        const layout = createLayout(
            1000,
            100,
            400,
            300,
        );

        const result = executeResizeFloatingWindowCommand(
            layout,
            "window-1",
            {
                x: 1000,
                y: 100,
                width: 340,
                height: 300,
            },
            viewport,
        );

        const window = result.layout.floating[0];

        expect(window.width).toBe(340);
        expect(window.x).toBe(1000);
    });

    it("does not reapply minimum width after calculation", () => {
        const layout = createLayout();

        const result = executeResizeFloatingWindowCommand(
            layout,
            "window-1",
            {
                x: 1100,
                y: 100,
                width: 100,
                height: 300,
            },
            viewport,
        );

        expect(result.layout.floating[0].width).toBe(100);
    });

    it("does not reapply minimum height after calculation", () => {
        const layout = createLayout();

        const result = executeResizeFloatingWindowCommand(
            layout,
            "window-1",
            {
                x: 1100,
                y: 100,
                width: 600,
                height: 100,
            },
            viewport,
        );

        expect(result.layout.floating[0].height).toBe(100);
    });

    it("changes only the size when the viewport is invalid", () => {
        const layout = createLayout(
            1100,
            100,
            100,
            300,
        );

        const result = executeResizeFloatingWindowCommand(
            layout,
            "window-1",
            {
                x: 1100,
                y: 100,
                width: 600,
                height: 300,
            },
            {
                width: 0,
                height: 0,
            },
        );

        const window = result.layout.floating[0];

        expect(window.x).toBe(1100);
        expect(window.y).toBe(100);
        expect(window.width).toBe(600);
        expect(window.height).toBe(300);
    });

    it("keeps the layout unchanged when the window does not exist", () => {
        const layout = createLayout();

        const result = executeResizeFloatingWindowCommand(
            layout,
            "missing-window",
            {
                x: 1100,
                y: 100,
                width: 600,
                height: 300,
            },
            viewport,
        );

        expect(result.layout).toBe(layout);
    });

    it("should preserve original dimensions for non-finite values", () => {
        const layout = createLayout(
            1000,
            100,
            400,
            300,
        );

        const result = executeResizeFloatingWindowCommand(
            layout,
            "window-1",
            {
                x: NaN,
                y: Infinity,
                width: NaN,
                height: Infinity,
            },
            viewport,
        );

        const window = result.layout.floating[0];

        expect(window.width).toBe(400);
        expect(window.height).toBe(300);

        expect(window.x).toBe(1000);
        expect(window.y).toBe(100);
    });

    it("preserves the new X and Y when resizing from the west and north", () => {
        const layout = createLayout(
            300,
            200,
            600,
            400,
        );

        const result = executeResizeFloatingWindowCommand(
            layout,
            "window-1",
            {
                x: 250,
                y: 140,
                width: 650,
                height: 460,
            },
            viewport,
        );

        const window = result.layout.floating[0];

        expect(window.x).toBe(250);
        expect(window.y).toBe(140);
        expect(window.width).toBe(650);
        expect(window.height).toBe(460);
    });

    it("enforces maximum width", () => {
        const layout = createLayout(
            100,
            100,
            400,
            300,
        );

        const result = executeResizeFloatingWindowCommand(
            layout,
            "window-1",
            {
                x: 100,
                y: 100,
                width: 1500,
                height: 300,
            },
            viewport,
        );

        expect(result.layout.floating[0].width).toBe(1200);
    });

    it("enforces maximum height", () => {
        const layout = createLayout(
            100,
            100,
            400,
            300,
        );

        const result = executeResizeFloatingWindowCommand(
            layout,
            "window-1",
            {
                x: 100,
                y: 100,
                width: 400,
                height: 1000,
            },
            viewport,
        );

        expect(result.layout.floating[0].height).toBe(800);
    });

});