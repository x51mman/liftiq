import type {
    LayoutNode,
} from "../model/panel-layout.types";

import { PanelRenderer }
    from "./PanelRenderer";

import { SplitRenderer }
    from "./SplitRenderer";

import { TabsRenderer }
    from "./TabsRenderer";

type Props = {
    node: LayoutNode;
    canUndock: boolean;
};

function assertNever(value: never): never {
    throw new Error(`Unhandled layout node: ${JSON.stringify(value)}`);
}

export function LayoutRenderer({
    node,
    canUndock,
}: Props) {
    switch (node.type) {
        case "panel":
            return (
                <PanelRenderer
                    node={node}
                    canUndock={canUndock}
                />
            );

        case "split":
            return (
                <SplitRenderer
                    node={node}
                    canUndock={canUndock}
                />
            );

        case "tabs":
            return (
                <TabsRenderer
                    node={node}
                />
            );

        default:
            return assertNever(node);
    }
}