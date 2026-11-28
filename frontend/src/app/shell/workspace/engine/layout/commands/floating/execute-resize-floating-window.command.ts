import type {
    WorkspaceLayout,
} from "@model";

import {
    updateFloatingWindow,
} from "./update-floating-window";

type Result = {
    layout: WorkspaceLayout;
};

export function executeResizeFloatingWindowCommand(
    layout: WorkspaceLayout,
    nodeId: string,
    width: number,
    height: number,
): Result {

    return {

        layout:

            updateFloatingWindow(
                layout,
                nodeId,
                node => ({

                    ...node,

                    width,
                    height,
                }),
            ),
    };
}