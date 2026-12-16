import { useWorkspaceStore } from "../store";

import {
    FloatingRenderer,
    DockPreviewRenderer,
    WorkspaceViewport,
} from "../renderer";

import type {
    FloatingWindowModel,
} from "../model";

const EMPTY_FLOATING: FloatingWindowModel[] = [];

export function PanelManager() {
    const floating = useWorkspaceStore(
        (state) => state.layout?.floating ?? EMPTY_FLOATING,
    );

    return (
        <WorkspaceViewport>
            <DockPreviewRenderer />

            <FloatingRenderer
                nodes={floating}
            />
        </WorkspaceViewport>
    );
}