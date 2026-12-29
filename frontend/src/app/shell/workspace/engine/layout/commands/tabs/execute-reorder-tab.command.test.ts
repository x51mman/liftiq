import {
    describe,
    expect,
    it,
} from "vitest";

import {
    executeReorderTabCommand,
} from "./execute-reorder-tab.command";

import type {
    FloatingWindowModel,
    LayoutNode,
    PanelId,
    TabsNode,
    WorkspaceLayout,
} from "@model";

type RootNode = FloatingWindowModel["root"];

function createTabs(
    id: string,
    panelIds: PanelId[],
    activePanelId: PanelId = panelIds[0],
): TabsNode {
    return {
        type: "tabs",
        id,
        activePanelId,
        panelIds,
    };
}

function createSplit(
    id: string,
    children: [LayoutNode, LayoutNode],
): RootNode {
    return {
        type: "split",
        id,
        direction: "horizontal",
        sizes: [4],
        children,
    };
}

function createWindow(
    id: string,
    root: RootNode,
): FloatingWindowModel {
    return {
        id,
        root,
        x: 100,
        y: 100,
        width: 800,
        height: 600,
        zIndex: 1,
        isMaximized: false,
        restorePlacement: null,
    };
}

function createLayout(
    windows: FloatingWindowModel[],
): WorkspaceLayout {
    return {
        floating: windows,
    };
}

function createSimpleLayout(): WorkspaceLayout {
    return createLayout([
        createWindow(
            "window-1",
            createTabs(
                "tabs-1",
                [
                    "dashboard-main",
                    "users-main",
                    "elevators-main",
                    "audit-main",
                ],
                "users-main",
            ),
        ),
    ]);
}

function findTabsNode(
    node: LayoutNode,
    tabsId: string,
): TabsNode | null {
    if (node.type === "tabs") {
        return node.id === tabsId ? node : null;
    }

    if (node.type === "split") {
        for (const child of node.children) {
            const found = findTabsNode(child, tabsId);

            if (found) {
                return found;
            }
        }
    }

    return null;
}

function getTabsNode(
    layout: WorkspaceLayout,
    tabsId: string,
): TabsNode {
    for (const window of layout.floating) {
        const found = findTabsNode(window.root, tabsId);

        if (found) {
            return found;
        }
    }

    throw new Error(`TabsNode not found: ${tabsId}`);
}

describe("executeReorderTabCommand", () => {

    it("átrendezi a tabokat a megadott sorrend szerint", () => {
        const layout = createSimpleLayout();

        const result = executeReorderTabCommand(
            layout,
            "tabs-1",
            "users-main",
            3,
        );

        expect(getTabsNode(result.layout, "tabs-1").panelIds).toEqual([
            "dashboard-main",
            "elevators-main",
            "audit-main",
            "users-main",
        ]);
    });

    it("átrendezi a tabokat splitbe ágyazott konténerben is", () => {
        const layout = createLayout([
            createWindow(
                "window-1",
                createSplit("split-1", [
                    createTabs("tabs-other", [
                        "dashboard-main",
                    ]),
                    createTabs(
                        "tabs-1",
                        [
                            "users-main",
                            "elevators-main",
                            "audit-main",
                        ],
                        "elevators-main",
                    ),
                ]),
            ),
        ]);

        const result = executeReorderTabCommand(
            layout,
            "tabs-1",
            "audit-main",
            0,
        );

        expect(getTabsNode(result.layout, "tabs-1").panelIds).toEqual([
            "audit-main",
            "users-main",
            "elevators-main",
        ]);

        expect(getTabsNode(result.layout, "tabs-other").panelIds).toEqual([
            "dashboard-main",
        ]);
    });

    it("megőrzi az aktív tabot akkor is, ha másik tab mozog", () => {
        const layout = createSimpleLayout();

        const result = executeReorderTabCommand(
            layout,
            "tabs-1",
            "audit-main",
            0,
        );

        expect(getTabsNode(result.layout, "tabs-1").activePanelId)
            .toBe("users-main");
    });

    it("nem módosítja a layoutot, ha a sorrend nem változik", () => {
        const layout = createSimpleLayout();

        const result = executeReorderTabCommand(
            layout,
            "tabs-1",
            "users-main",
            1,
        );

        expect(result.layout).toBe(layout);
    });

    it("nem módosítja a layoutot, ha a tabs konténer nem létezik", () => {
        const layout = createSimpleLayout();

        const result = executeReorderTabCommand(
            layout,
            "unknown-tabs",
            "users-main",
            2,
        );

        expect(result.layout).toBe(layout);
    });

    it("nem módosítja a layoutot, ha a forrástab nem tartozik a konténerhez", () => {
        const layout = createSimpleLayout();

        const result = executeReorderTabCommand(
            layout,
            "tabs-1",
            "service-main",
            2,
        );

        expect(result.layout).toBe(layout);
    });

    it("megőrzi az érintetlen ablak referenciáját", () => {
        const untouchedWindow = createWindow(
            "window-2",
            createSplit("split-2", [
                createTabs("tabs-a", ["dashboard-main"]),
                createTabs("tabs-b", ["service-main"]),
            ]),
        );

        const layout = createLayout([
            createWindow(
                "window-1",
                createTabs(
                    "tabs-1",
                    [
                        "dashboard-main",
                        "users-main",
                        "elevators-main",
                    ],
                    "users-main",
                ),
            ),
            untouchedWindow,
        ]);

        const result = executeReorderTabCommand(
            layout,
            "tabs-1",
            "users-main",
            2,
        );

        expect(result.layout).not.toBe(layout);
        expect(result.layout.floating[1]).toBe(untouchedWindow);
    });

    it("megőrzi az ablak egyéb adatait", () => {
        const layout = createSimpleLayout();
        const originalWindow = layout.floating[0];

        const result = executeReorderTabCommand(
            layout,
            "tabs-1",
            "users-main",
            3,
        );

        const updatedWindow = result.layout.floating[0];

        expect(updatedWindow).not.toBe(originalWindow);
        expect(updatedWindow.root).not.toBe(originalWindow.root);

        expect({
            ...updatedWindow,
            root: originalWindow.root,
        }).toEqual(originalWindow);
    });

});