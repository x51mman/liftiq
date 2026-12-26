import type {
    PanelId,
    WorkspaceState,
    DockPreviewPosition,
} from "@model";

export function executeShowDockPreviewCommand(
    targetPanelId: PanelId,
    position: DockPreviewPosition,
    insertionIndex: number | null,
): Partial<WorkspaceState> {
    return {
        dockPreview: {
            targetPanelId,
            position,
            insertionIndex,
        },
    };
}