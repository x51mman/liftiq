import type {
    FloatingWindowModel,
    WorkspaceLayout,
} from "@model";

export function updateFloatingWindow(
    layout: WorkspaceLayout,
    windowId: string,
    updater: (
        window: FloatingWindowModel,
    ) => FloatingWindowModel,
): WorkspaceLayout {
    const index = layout.floating.findIndex(
        window => window.id === windowId,
    );

    if (index === -1) {
        return layout;
    }

    const currentWindow = layout.floating[index];
    const updatedWindow = updater(currentWindow);

    if (updatedWindow === currentWindow) {
        return layout;
    }

    const floating = [...layout.floating];

    floating[index] = updatedWindow;

    return {
        ...layout,
        floating,
    };
}