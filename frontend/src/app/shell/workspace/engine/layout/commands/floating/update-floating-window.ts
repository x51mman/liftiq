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
    return {
        ...layout,
        floating: layout.floating.map(
            window =>
                window.id === windowId
                    ? updater(window)
                    : window,
        ),
    };
}