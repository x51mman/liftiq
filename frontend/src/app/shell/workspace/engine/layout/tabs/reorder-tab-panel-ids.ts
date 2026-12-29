import type {
    PanelId,
} from "@model";

export function reorderTabPanelIds(
    panelIds: PanelId[],
    sourcePanelId: PanelId,
    insertionIndex: number,
): PanelId[] {

    if (!Number.isFinite(insertionIndex)) {
        return panelIds;
    }

    const sourceIndex = panelIds.indexOf(sourcePanelId);

    if (sourceIndex === -1) {
        return panelIds;
    }

    const remainingPanelIds = [...panelIds];

    remainingPanelIds.splice(sourceIndex, 1);

    const index = Math.max(
        0,
        Math.min(
            Math.trunc(insertionIndex),
            remainingPanelIds.length,
        ),
    );

    remainingPanelIds.splice(
        index,
        0,
        sourcePanelId,
    );

    const hasSameOrder = panelIds.every(
        (panelId, currentIndex) =>
            panelId === remainingPanelIds[currentIndex],
    );

    return hasSameOrder
        ? panelIds
        : remainingPanelIds;
}