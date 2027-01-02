import type { TabsNode } from "../model";

import { panelDefinitions } from "../registry/panel.definitions";

import { useWorkspaceStore } from "../store";

import { TabsSurface } from "./TabsSurface";

import { TabsHeader } from "./TabsHeader";

type Props = {
    node: TabsNode;
};

export function TabsRenderer({
    node,
}: Props) {

    const focusPanel = useWorkspaceStore(state => state.focusPanel);

    const activePanelId = useWorkspaceStore(state => state.activePanelId);

    const isFocused = activePanelId === node.activePanelId;

    const definition = panelDefinitions[node.activePanelId];

    if (!definition) {
        return null;
    }

    const ActiveComponent = definition.component;

    return (

        <TabsSurface
            panelId={node.activePanelId}
            isFocused={isFocused}
        >
            {/* FEJLÉC – TABOK */}
            <TabsHeader node={node} />

            {/* TARTALOM – AKTÍV PANEL */}
            <div
                className="
                    flex-1
                    min-h-0
                    overflow-auto
                "
                onPointerDown={() =>
                    focusPanel(node.activePanelId)
                }
            >
                <ActiveComponent />
            </div>

        </TabsSurface >

    );
}