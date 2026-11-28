import type {
    FloatingWindowModel,
    WorkspaceLayout,
} from "@model";

export function findFloatingWindow(
    layout: WorkspaceLayout,
    windowId: string,
): FloatingWindowModel | undefined {
    return layout.floating.find(
        window => window.id === windowId,
    );
}