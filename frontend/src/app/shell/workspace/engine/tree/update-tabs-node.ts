import type {
    LayoutNode,
    TabsNode,
} from "../../model";

export function updateTabsNode(
    root: LayoutNode,
    tabsId: string,
    updater: (
        node: TabsNode,
    ) => TabsNode,
): LayoutNode {

    switch (root.type) {

        case "panel":
            return root;

        case "tabs":
            return root.id === tabsId
                ? updater(root)
                : root;

        case "split": {
            let hasChanged = false;

            const children = root.children.map(child => {
                const nextChild = updateTabsNode(
                    child,
                    tabsId,
                    updater,
                );

                if (nextChild !== child) {
                    hasChanged = true;
                }

                return nextChild;
            });

            if (!hasChanged) {
                return root;
            }

            return {
                ...root,
                children,
            };
        }

        default:
            return root;
    }
}