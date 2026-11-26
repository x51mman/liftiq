import { useWorkspaceStore } from "../store";

import {
    FloatingRenderer,
    DockPreviewRenderer,
    WorkspaceViewport,
} from "../renderer";

export function PanelManager() {
    const layout = useWorkspaceStore(
        (state) => state.layout,
    );

    if (!layout) {
        return null;
    }

    return (
        <WorkspaceViewport>
            <DockPreviewRenderer />

            <FloatingRenderer
                nodes={layout.floating}
            />
        </WorkspaceViewport>
    );
}