import {
    describe,
    expect,
    it,
} from "vitest";

import {
    calculateTabShiftX,
} from "./calculate-tab-shift";

describe("calculateTabShiftX", () => {

    const sourceWidth = 120;

    it("nem tolja el a tabot, ha a beszúrási pozíció nem változtat a sorrenden", () => {
        const result = calculateTabShiftX(
            0,
            1,
            1,
            sourceWidth,
        );

        expect(result).toBe(0);
    });

    it("csak a közvetlenül érintett tabot tolja balra", () => {
        const result = calculateTabShiftX(
            0,
            0,
            1,
            sourceWidth,
        );

        expect(result).toBe(-sourceWidth);
    });

    it("az összes köztes tabot balra tolja", () => {
        const results = [
            calculateTabShiftX(0, 0, 2, sourceWidth),
            calculateTabShiftX(1, 0, 2, sourceWidth),
            calculateTabShiftX(2, 0, 2, sourceWidth),
        ];

        expect(results).toEqual([
            -sourceWidth,
            -sourceWidth,
            0,
        ]);
    });

    it("csak a közvetlenül érintett tabot tolja jobbra", () => {
        const result = calculateTabShiftX(
            0,
            1,
            0,
            sourceWidth,
        );

        expect(result).toBe(sourceWidth);
    });

    it("az összes köztes tabot jobbra tolja", () => {
        const results = [
            calculateTabShiftX(0, 3, 0, sourceWidth),
            calculateTabShiftX(1, 3, 0, sourceWidth),
            calculateTabShiftX(2, 3, 0, sourceWidth),
        ];

        expect(results).toEqual([
            sourceWidth,
            sourceWidth,
            sourceWidth,
        ]);
    });

    it("nem tolja el a forrás előtti tabokat, ha a forrást későbbre húzzuk", () => {
        const result = calculateTabShiftX(
            0,
            1,
            3,
            sourceWidth,
        );

        expect(result).toBe(0);
    });

});