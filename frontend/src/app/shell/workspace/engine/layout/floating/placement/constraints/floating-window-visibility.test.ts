import {
    describe,
    expect,
    it,
} from "vitest";

import {
    clamp,
    getMaxMinVisibleWidth,
    getFloatingWindowVisibilityBounds,
} from "./floating-window-visibility";

const viewport = {
    width: 1200,
    height: 800,
};

describe("floating-window-visibility", () => {
    describe("clamp", () => {
        it("keeps a value inside the bounds", () => {
            expect(clamp(50, 0, 100)).toBe(50);
        });

        it("clamps a value below the minimum", () => {
            expect(clamp(-50, 0, 100)).toBe(0);
        });

        it("clamps a value above the maximum", () => {
            expect(clamp(150, 0, 100)).toBe(100);
        });

        it("returns the minimum for an invalid interval", () => {
            expect(clamp(50, 100, 0)).toBe(100);
        });
    });

    describe("getMaxMinVisibleWidth", () => {
        it("returns the configured minimum visible width", () => {
            expect(
                getMaxMinVisibleWidth(viewport),
            ).toBe(120);
        });

        it("does not exceed the viewport width", () => {
            expect(
                getMaxMinVisibleWidth({
                    width: 80,
                    height: 800,
                }),
            ).toBe(80);
        });
    });

    describe("getFloatingWindowVisibilityBounds", () => {
        it("calculates the expected bounds for a normal window", () => {
            expect(
                getFloatingWindowVisibilityBounds(
                    600,
                    viewport,
                ),
            ).toEqual({
                minVisibleWidth: 120,
                minX: -468,
                maxX: 1068,
                minY: -8,
                maxY: 748,
            });
        });

        it("limits visibility requirements for a narrow window", () => {
            expect(
                getFloatingWindowVisibilityBounds(
                    100,
                    viewport,
                ),
            ).toEqual({
                minVisibleWidth: 76,
                minX: -12,
                maxX: 1112,
                minY: -8,
                maxY: 748,
            });
        });

        it("does not require more visible width than the viewport provides", () => {
            expect(
                getFloatingWindowVisibilityBounds(
                    600,
                    {
                        width: 80,
                        height: 800,
                    },
                ),
            ).toEqual({
                minVisibleWidth: 80,
                minX: -508,
                maxX: -12,
                minY: -8,
                maxY: 748,
            });
        });
    });
});