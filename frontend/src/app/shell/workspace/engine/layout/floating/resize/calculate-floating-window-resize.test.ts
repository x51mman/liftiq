import {
    describe,
    expect,
    it,
} from "vitest";

import {
    calculateFloatingWindowResize,
} from "./calculate-floating-window-resize";

import type {
    FloatingWindowResizeDirection,
} from "./floating-window-resize.types";

import type {
    FloatingWindowPlacement,
} from "../placement/floating-window-placement.types";

const viewport = {
    width: 1200,
    height: 800,
};

const start: FloatingWindowPlacement = {
    x: 300,
    y: 200,
    width: 600,
    height: 400,
};

describe("calculateFloatingWindowResize", () => {
    describe("directional resizing", () => {
        const cases: {
            direction: FloatingWindowResizeDirection;
            deltaX: number;
            deltaY: number;
            expected: FloatingWindowPlacement;
        }[] = [
                {
                    direction: "e",
                    deltaX: 50,
                    deltaY: 0,
                    expected: {
                        x: 300,
                        y: 200,
                        width: 650,
                        height: 400,
                    },
                },
                {
                    direction: "w",
                    deltaX: -50,
                    deltaY: 0,
                    expected: {
                        x: 250,
                        y: 200,
                        width: 650,
                        height: 400,
                    },
                },
                {
                    direction: "s",
                    deltaX: 0,
                    deltaY: 60,
                    expected: {
                        x: 300,
                        y: 200,
                        width: 600,
                        height: 460,
                    },
                },
                {
                    direction: "n",
                    deltaX: 0,
                    deltaY: -60,
                    expected: {
                        x: 300,
                        y: 140,
                        width: 600,
                        height: 460,
                    },
                },
                {
                    direction: "ne",
                    deltaX: 50,
                    deltaY: -60,
                    expected: {
                        x: 300,
                        y: 140,
                        width: 650,
                        height: 460,
                    },
                },
                {
                    direction: "nw",
                    deltaX: -50,
                    deltaY: -60,
                    expected: {
                        x: 250,
                        y: 140,
                        width: 650,
                        height: 460,
                    },
                },
                {
                    direction: "se",
                    deltaX: 50,
                    deltaY: 60,
                    expected: {
                        x: 300,
                        y: 200,
                        width: 650,
                        height: 460,
                    },
                },
                {
                    direction: "sw",
                    deltaX: -50,
                    deltaY: 60,
                    expected: {
                        x: 250,
                        y: 200,
                        width: 650,
                        height: 460,
                    },
                },
            ];

        it.each(cases)(
            "$direction direction preserves the opposite edges",
            ({
                direction,
                deltaX,
                deltaY,
                expected,
            }) => {
                const result =
                    calculateFloatingWindowResize(
                        start,
                        direction,
                        deltaX,
                        deltaY,
                        viewport,
                    );

                expect(result).toEqual(expected);
            },
        );
    });

    describe("viewport edge constraints", () => {
        const rightEdgeStart: FloatingWindowPlacement = {
            x: 1068,
            y: 200,
            width: 600,
            height: 400,
        };

        const leftEdgeStart: FloatingWindowPlacement = {
            x: -468,
            y: 200,
            width: 600,
            height: 400,
        };

        it("preserves header visibility when resizing east at the right edge", () => {
            const result = calculateFloatingWindowResize(
                rightEdgeStart,
                "e",
                200,
                0,
                viewport,
            );

            expect(result).toEqual({
                x: 1068,
                y: 200,
                width: 800,
                height: 400,
            });
        });

        it("preserves header visibility when shrinking west at the right edge", () => {
            const result = calculateFloatingWindowResize(
                rightEdgeStart,
                "w",
                1000,
                0,
                viewport,
            );

            expect(result).toEqual({
                x: 1068,
                y: 200,
                width: 600,
                height: 400,
            });
        });

        it("preserves header visibility when shrinking west at the left edge", () => {
            const result = calculateFloatingWindowResize(
                leftEdgeStart,
                "w",
                1000,
                0,
                viewport,
            );

            expect(result).toEqual({
                x: -188,
                y: 200,
                width: 320,
                height: 400,
            });
        });

        it("preserves the bottom edge when resizing north at the top boundary", () => {
            const topEdgeStart: FloatingWindowPlacement = {
                x: 300,
                y: -8,
                width: 600,
                height: 400,
            };

            const result = calculateFloatingWindowResize(
                topEdgeStart,
                "n",
                0,
                1000,
                viewport,
            );

            expect(result).toEqual({
                x: 300,
                y: 192,
                width: 600,
                height: 200,
            });
        });
    });

    describe("minimum dimensions", () => {
        it("does not allow width below the minimum when resizing east", () => {
            const result =
                calculateFloatingWindowResize(
                    start,
                    "e",
                    -1000,
                    0,
                    viewport,
                );

            expect(result.width).toBe(320);
            expect(result.x).toBe(start.x);
        });

        it("does not allow width below the minimum when resizing west", () => {
            const result =
                calculateFloatingWindowResize(
                    start,
                    "w",
                    1000,
                    0,
                    viewport,
                );

            expect(result.width).toBe(320);
            expect(result.x + result.width).toBe(
                start.x + start.width,
            );
        });

        it("does not allow height below the minimum when resizing south", () => {
            const result =
                calculateFloatingWindowResize(
                    start,
                    "s",
                    0,
                    -1000,
                    viewport,
                );

            expect(result.height).toBe(200);
            expect(result.y).toBe(start.y);
        });

        it("does not allow height below the minimum when resizing north", () => {
            const result =
                calculateFloatingWindowResize(
                    start,
                    "n",
                    0,
                    1000,
                    viewport,
                );

            expect(result.height).toBe(200);
            expect(result.y + result.height).toBe(
                start.y + start.height,
            );
        });
    });
});