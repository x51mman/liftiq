import type {
    PanelId,
    TabsNode,
} from "@model";

export function addPanelToTabsNode(
    tabs: TabsNode,
    panelId: PanelId,
    insertionIndex: number | null = null,
): TabsNode {
    if (tabs.panelIds.includes(panelId)) {
        return tabs;
    }

    const index = insertionIndex === null
        ? tabs.panelIds.length
        : Math.max(
            0,
            Math.min(insertionIndex, tabs.panelIds.length),
        );

    const panelIds = [...tabs.panelIds];

    panelIds.splice(index, 0, panelId);

    return {
        ...tabs,
        panelIds,
        activePanelId: panelId,
    };
}