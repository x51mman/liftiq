import type {
    WorkspaceState,
} from "@model";

export function executeHideDockPreviewCommand(
): Partial<WorkspaceState> {

    return {

        dockPreview: null,
    };
}