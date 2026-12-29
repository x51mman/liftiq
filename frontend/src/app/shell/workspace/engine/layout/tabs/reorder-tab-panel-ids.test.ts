import {
    describe,
    expect,
    it,
} from "vitest";

import {
    reorderTabPanelIds,
} from "./reorder-tab-panel-ids";

import type {
    PanelId,
} from "@model";

const panelIds: PanelId[] = [
    "dashboard-main",
    "users-main",
    "elevators-main",
    "audit-main",
];

describe("reorderTabPanelIds", () => {

    it("áthelyezi a tabot egy későbbi pozícióba", () => {
        const result = reorderTabPanelIds(
            panelIds,
            "users-main",
            3,
        );

        expect(result).toEqual([
            "dashboard-main",
            "elevators-main",
            "audit-main",
            "users-main",
        ]);
    });

    it("áthelyezi a tabot egy korábbi pozícióba", () => {
        const result = reorderTabPanelIds(
            panelIds,
            "audit-main",
            1,
        );

        expect(result).toEqual([
            "dashboard-main",
            "audit-main",
            "users-main",
            "elevators-main",
        ]);
    });

    it("a lista elejére helyezi a tabot", () => {
        const result = reorderTabPanelIds(
            panelIds,
            "audit-main",
            0,
        );

        expect(result[0]).toBe("audit-main");
    });

    it("a lista végére helyezi a tabot", () => {
        const result = reorderTabPanelIds(
            panelIds,
            "dashboard-main",
            3,
        );

        expect(result[3]).toBe("dashboard-main");
    });

    it("nem módosítja a tömböt, ha a tab nem található", () => {
        const result = reorderTabPanelIds(
            panelIds,
            "service-main",
            1,
        );

        expect(result).toBe(panelIds);
    });

    it("nem hoz létre új tömböt, ha a sorrend nem változik", () => {
        const result = reorderTabPanelIds(
            panelIds,
            "users-main",
            1,
        );

        expect(result).toBe(panelIds);
    });

    it.each([
        -1,
        -100,
    ])("a negatív indexet a lista elejére korlátozza: %i", index => {
        const result = reorderTabPanelIds(
            panelIds,
            "audit-main",
            index,
        );

        expect(result[0]).toBe("audit-main");
    });

    it("a túl nagy indexet a lista végére korlátozza", () => {
        const result = reorderTabPanelIds(
            panelIds,
            "dashboard-main",
            100,
        );

        expect(result[result.length - 1]).toBe("dashboard-main");
    });

    it("nem módosítja az eredeti tömböt", () => {
        const original = [...panelIds];

        reorderTabPanelIds(
            panelIds,
            "users-main",
            3,
        );

        expect(panelIds).toEqual(original);
    });

});