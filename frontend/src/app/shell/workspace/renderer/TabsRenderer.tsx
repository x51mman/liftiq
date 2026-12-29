import type { PointerEvent as ReactPointerEvent } from "react";

import type { TabsNode, PanelId } from "../model";

import { useCallback, useEffect, useRef, useState } from "react";

import { panelDefinitions } from "../registry/panel.definitions";

import { useWorkspaceStore } from "../store";

import { TabsSurface } from "./TabsSurface";

import { TabHeaderItem } from "./TabHeaderItem";

import { calculateTabInsertionIndex } from "../engine";

import { getTabHeaderElement } from "./tab-header-dom-registry";

import { TabReorderMarker } from "./TabReorderMarker";

type TabDragState = {
    pointerId: number;
    sourcePanelId: PanelId;
    startX: number;
    startY: number;
    isDragging: boolean;
    insertionIndex: number | null;
};

const TAB_DRAG_THRESHOLD = 5;

type Props = {
    node: TabsNode;
};

export function TabsRenderer({
    node,
}: Props) {

    const [insertionIndex, setInsertionIndex] = useState<number | null>(null);

    const tabDragRef = useRef<TabDragState | null>(null);

    const pointerCaptureElementRef = useRef<HTMLElement | null>(null);

    const activeTab = useWorkspaceStore(
        state => state.activeTab,
    );

    const undockPanel = useWorkspaceStore(
        state => state.undockPanel,
    );

    const closePanel = useWorkspaceStore(
        state => state.closePanel,
    );

    const focusPanel = useWorkspaceStore(
        state => state.focusPanel,
    );

    const reorderTab = useWorkspaceStore(
        (state) => state.reorderTab,
    );

    const activePanelId =
        useWorkspaceStore(
            state =>
                state.activePanelId,
        );

    const isFocused =
        activePanelId ===
        node.activePanelId;

    const definition =
        panelDefinitions[
        node.activePanelId
        ];

    const suppressNextClickRef = useRef(false);

    const finishTabDrag = useCallback((
        pointerId: number,
        shouldReorder: boolean,
    ) => {
        const drag = tabDragRef.current;

        if (!drag || drag.pointerId !== pointerId) {
            return;
        }

        tabDragRef.current = null;

        setInsertionIndex(null);

        if (
            shouldReorder &&
            drag.isDragging &&
            drag.insertionIndex !== null
        ) {
            reorderTab(
                node.id,
                drag.sourcePanelId,
                drag.insertionIndex,
            );

            suppressNextClickRef.current = true;
        }

        const captureElement = pointerCaptureElementRef.current;

        if (captureElement?.hasPointerCapture(pointerId)) {
            captureElement.releasePointerCapture(pointerId);
        }

        pointerCaptureElementRef.current = null;
    }, [node.id, reorderTab]);

    const handleTabPointerDown = useCallback((
        event: ReactPointerEvent<HTMLButtonElement>,
        panelId: PanelId,
    ) => {

        if (
            event.button !== 0 ||
            !event.isPrimary
        ) {
            return;
        }

        tabDragRef.current = {
            pointerId: event.pointerId,
            sourcePanelId: panelId,
            startX: event.clientX,
            startY: event.clientY,
            isDragging: false,
            insertionIndex: null,
        };

        event.currentTarget.setPointerCapture(
            event.pointerId,
        );

        pointerCaptureElementRef.current =
            event.currentTarget;

    }, []);

    const handleTabPointerMove = useCallback((
        event: ReactPointerEvent<HTMLButtonElement>,
    ) => {
        const drag = tabDragRef.current;

        if (!drag || drag.pointerId !== event.pointerId) {
            return;
        }

        if (
            event.pointerType === "mouse" &&
            (event.buttons & 1) === 0
        ) {
            finishTabDrag(event.pointerId, false);
            return;
        }

        const deltaX = event.clientX - drag.startX;
        const deltaY = event.clientY - drag.startY;

        const distance = Math.hypot(deltaX, deltaY);

        if (
            !drag.isDragging &&
            distance >= TAB_DRAG_THRESHOLD
        ) {
            drag.isDragging = true;
        }

        if (!drag.isDragging) {
            return;
        }

        const remainingPanelIds = node.panelIds.filter(
            (panelId) => panelId !== drag.sourcePanelId,
        );

        const tabElements = remainingPanelIds.map(
            (panelId) => getTabHeaderElement(panelId),
        );

        if (tabElements.some((element) => element === null)) {
            drag.insertionIndex = null;
            return;
        }

        const nextInsertionIndex = calculateTabInsertionIndex(
            event.clientX,
            tabElements as HTMLElement[],
        );

        drag.insertionIndex = nextInsertionIndex;
        setInsertionIndex(nextInsertionIndex);

    }, [finishTabDrag, node.panelIds]);

    const handleTabPointerUp = useCallback((
        event: ReactPointerEvent<HTMLButtonElement>,
    ) => {
        finishTabDrag(event.pointerId, true);
    }, [finishTabDrag]);

    const handleTabPointerCancel = useCallback((
        event: ReactPointerEvent<HTMLButtonElement>,
    ) => {
        finishTabDrag(event.pointerId, false);
    }, [finishTabDrag]);

    useEffect(() => {

        return () => {

            const drag = tabDragRef.current;

            if (!drag) {
                return;
            }

            const captureElement =
                pointerCaptureElementRef.current;

            if (
                captureElement?.hasPointerCapture(
                    drag.pointerId,
                )
            ) {
                captureElement.releasePointerCapture(
                    drag.pointerId,
                );
            }

            tabDragRef.current = null;
            pointerCaptureElementRef.current = null;

        };

    }, []);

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
            <div
                className="
                    flex
                    h-10
                    shrink-0
                    border-b
                    border-cyan-500/20
                "
            >

                {node.panelIds.map(
                    panelId => {

                        const definition = panelDefinitions[panelId];

                        const Icon = definition.icon;

                        return (

                            <TabHeaderItem
                                key={panelId}
                                panelId={panelId}
                            >

                                <button
                                    onPointerDown={(event) => handleTabPointerDown(event, panelId)}
                                    onPointerMove={handleTabPointerMove}
                                    onPointerUp={handleTabPointerUp}
                                    onPointerCancel={handleTabPointerCancel}
                                    onClick={() => {
                                        if (suppressNextClickRef.current) {
                                            suppressNextClickRef.current = false;
                                            return;
                                        }

                                        activeTab(node.id, panelId);
                                        focusPanel(panelId);
                                    }}
                                    className={`
                                        flex
                                        items-center
                                        gap-2
                                        px-4
                                        text-sm

                                        ${panelId ===
                                            node.activePanelId
                                            ? "bg-cyan-500/20"
                                            : ""
                                        }
                                        ${tabDragRef.current?.sourcePanelId === panelId &&
                                            tabDragRef.current?.isDragging
                                            ? "opacity-40 scale-95"
                                            : ""
                                        }
                                    `}
                                >

                                    <Icon
                                        size={16}
                                    />

                                    {
                                        definition.title
                                    }

                                </button>

                                <button
                                    onPointerDown={
                                        event =>
                                            event.stopPropagation()
                                    }
                                    onClick={() =>
                                        undockPanel(
                                            panelId,
                                        )
                                    }
                                    className="
                                        px-2
                                        text-xs
                                        opacity-60
                                        hover:opacity-100
                                    "
                                    title="Undock"
                                    aria-label="Undock panel"
                                >
                                    ↗
                                </button>

                                <button
                                    onPointerDown={
                                        event =>
                                            event.stopPropagation()
                                    }
                                    onClick={() =>
                                        closePanel(
                                            panelId,
                                        )
                                    }
                                    className="
                                        px-2
                                        text-xs
                                        opacity-60
                                        hover:opacity-100
                                    "
                                    title="Close"
                                    aria-label="Close panel"
                                >
                                    ×
                                </button>

                            </TabHeaderItem>

                        );
                    },
                )}

            </div >

            {/* TAB ÁTRENDEZÉSI JELÖLŐ */}
            <TabReorderMarker
                panelIds={node.panelIds.filter(
                    panelId =>
                        panelId !== tabDragRef.current?.sourcePanelId,
                )}
                insertionIndex={insertionIndex}
            />

            {/* TARTALOM – AKTÍV PANEL */}
            <div
                className="
                    flex-1
                    min-h-0
                "
                onPointerDown={() =>
                    focusPanel(
                        node.activePanelId,
                    )
                }
            >
                <ActiveComponent />
            </div>

        </TabsSurface >

    );
}