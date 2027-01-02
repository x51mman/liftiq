import {
    useEffect,
    useRef,
} from "react";

import type { PanelId } from "../model";

import { panelDefinitions } from "../registry";

import {
    registerPanelHeaderElement, unregisterPanelHeaderElement,
} from "./panel-header-dom-registry";

import { PANEL_HEADER_HEIGHT } from "../constants";

type Props = {
    panelId: PanelId;
    isFocused?: boolean;
    onUndock?: () => void;
    onClose?: () => void;
};

export function PanelHeader({
    panelId,
    isFocused = false,
    onUndock,
    onClose,
}: Props) {
    const headerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const element = headerRef.current;

        if (!element) {
            return;
        }

        registerPanelHeaderElement(panelId, element);

        return () => {
            unregisterPanelHeaderElement(panelId, element);
        };
    }, [panelId]);

    const definition = panelDefinitions[panelId];

    if (!definition) {
        return null;
    }

    const Icon = definition.icon;

    return (
        <div
            ref={headerRef}
            data-dock-target="tab"
            style={{ height: PANEL_HEADER_HEIGHT }}
            className={`
            flex
            shrink-0
            items-center
            justify-between
            border-b
            px-3
            select-none
            transition-[border-color,background-color,box-shadow]
            duration-150
            ${isFocused
                    ? `
                        border-cyan-400/60
                        bg-cyan-500/10
                        shadow-[inset_0_-1px_0_rgba(34,211,238,0.35)]
                    `
                    : `
                        border-cyan-500/20
                        bg-background
                    `
                }
        `}
        >
            <div
                className="
                flex
                min-w-0
                flex-1
                items-center
                gap-2
            "
            >
                <Icon size={16} className="shrink-0" />

                <span
                    className="
                    min-w-0
                    truncate
                    text-sm
                "
                >
                    {definition.title}
                </span>
            </div>

            <div
                data-dock-ignore
                className="
                flex
                shrink-0
                items-center
                gap-2
            "
            >
                {onUndock && (
                    <button
                        type="button"
                        onPointerDown={(event) =>
                            event.stopPropagation()
                        }
                        onClick={onUndock}
                        className="
                        shrink-0
                        rounded
                        px-2
                        text-sm
                        opacity-70
                        transition-opacity
                        hover:opacity-100
                    "
                        title="Undock"
                        aria-label="Undock"
                    >
                        ↗
                    </button>
                )}

                {onClose && (
                    <button
                        type="button"
                        onPointerDown={(event) =>
                            event.stopPropagation()
                        }
                        onClick={onClose}
                        className="
                        shrink-0
                        rounded
                        px-2
                        text-sm
                        opacity-70
                        transition-opacity
                        hover:opacity-100
                    "
                        title="Close"
                        aria-label="Close"
                    >
                        ×
                    </button>
                )}
            </div>
        </div>
    );

}