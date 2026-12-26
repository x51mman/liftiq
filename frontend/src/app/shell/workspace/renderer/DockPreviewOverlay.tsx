import type { DockPreviewState } from "../model/docking-preview.types";

import { getPanelElement } from "./panel-dom-registry";
import { calculateDockPreviewRect } from "./calculate-dock-preview-rect";
import { useWorkspaceStore } from "../store";
import { findPanelContainerLocation } from "../engine";
import { getTabHeaderElement } from "./tab-header-dom-registry";
import { calculateTabInsertionMarker } from "./calculate-tab-insertion-marker";
import { getPanelHeaderElement } from "./panel-header-dom-registry";

type Props = {
    preview: DockPreviewState;
};

export function DockPreviewOverlay({ preview }: Props) {
    const element = getPanelElement(preview.targetPanelId);

    const layout = useWorkspaceStore(
        (state) => state.layout,
    );

    if (!element || !layout) {
        return null;
    }

    const rect = element.getBoundingClientRect();

    const previewRect = calculateDockPreviewRect(
        rect,
        preview.position,
    );

    const targetWindow = layout.floating.find(
        (window) =>
            findPanelContainerLocation(
                window.root,
                preview.targetPanelId,
            ) !== null,
    );

    const location = targetWindow
        ? findPanelContainerLocation(
            targetWindow.root,
            preview.targetPanelId,
        )
        : null;

    const tabElements =
        preview.position === "tab" &&
            location?.container.type === "tabs"
            ? location.container.panelIds.map(
                (panelId) => getTabHeaderElement(panelId),
            )
            : [];

    const marker = (() => {
        if (
            preview.position !== "tab" ||
            preview.insertionIndex === null
        ) {
            return null;
        }

        // Tabos célpont: a jelző a tabok közé kerül.
        if (location?.container.type === "tabs") {
            if (
                tabElements.length === 0 ||
                !tabElements.every(
                    (element): element is HTMLElement =>
                        element !== null,
                )
            ) {
                return null;
            }

            return calculateTabInsertionMarker(
                preview.insertionIndex,
                tabElements,
            );
        }

        // Egyszerű panel: a jelző a fejléc bal vagy jobb szélére kerül.
        if (location?.container.type === "panel") {
            const headerElement =
                getPanelHeaderElement(preview.targetPanelId);

            if (!headerElement) {
                return null;
            }

            const headerRect =
                headerElement.getBoundingClientRect();

            return {
                left: preview.insertionIndex === 0
                    ? headerRect.left + 4
                    : headerRect.right - 4,
                top: headerRect.top,
                height: headerRect.height,
            };
        }

        return null;
    })();

    return (
        <>
            {/* A teljes célpanel preview-ja */}
            <div
                className="
                    fixed
                    pointer-events-none
                    border-2
                    border-cyan-500
                    bg-cyan-500/10
                "
                style={{
                    left: previewRect.left,
                    top: previewRect.top,
                    width: previewRect.width,
                    height: previewRect.height,
                }}
            />

            {/* Tab beszúrási jelző */}
            {marker && (
                <div
                    className="
                        fixed
                        pointer-events-none
                        z-[9999]
                        w-[3px]
                        rounded-full
                        bg-cyan-400
                        shadow-[0_0_8px_rgba(34,211,238,0.9)]
                    "
                    style={{
                        left: marker.left - 1.5,
                        top: marker.top,
                        height: marker.height,
                    }}
                />
            )}
        </>
    );
}