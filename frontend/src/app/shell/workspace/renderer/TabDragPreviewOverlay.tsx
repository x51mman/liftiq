import type { PanelId } from "../model";

import { panelDefinitions } from "../registry/panel.definitions";

type Props = {
    panelId: PanelId;
    isActive: boolean;

    width: number;
    height: number;

    pointerX: number;
    pointerY: number;

    pointerOffsetX: number;
    pointerOffsetY: number;
};

export function TabDragPreviewOverlay({
    panelId,
    isActive,
    width,
    height,
    pointerX,
    pointerY,
    pointerOffsetX,
    pointerOffsetY,
}: Props) {

    const definition = panelDefinitions[panelId];

    if (!definition) {
        return null;
    }

    const Icon = definition.icon;

    return (
        <div
            className={`
            fixed
            z-[10000]
            pointer-events-none
            flex
            shrink-0
            items-center
            whitespace-nowrap
            border
            border-cyan-400/40
            shadow-xl
            ${isActive
                    ? "bg-cyan-500/30"
                    : "bg-slate-900/95"
                }
        `}
            style={{
                left: pointerX - pointerOffsetX,
                top: pointerY - pointerOffsetY,
                width,
                height,
            }}
        >
            <div
                className={`
                flex
                h-full
                shrink-0
                items-center
                gap-2
                px-4
                text-sm
                ${isActive ? "bg-cyan-500/20" : ""}
            `}
            >
                <Icon size={16} />

                {definition.title}
            </div>

            <div className="
            flex
            h-full
            items-center
            px-2
            text-xs
            opacity-60
        ">
                ↗
            </div>

            <div className="
            flex
            h-full
            items-center
            px-2
            text-xs
            opacity-60
        ">
                ×
            </div>
        </div>
    );
}