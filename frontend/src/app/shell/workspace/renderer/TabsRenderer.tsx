import type { PointerEvent as ReactPointerEvent } from "react";

import type { TabsNode, PanelId } from "../model";

import { useCallback, useEffect, useRef, useState, useContext } from "react";

import { panelDefinitions } from "../registry/panel.definitions";

import { useWorkspaceStore } from "../store";

import { TabsSurface } from "./TabsSurface";

import { TabHeaderItem } from "./TabHeaderItem";

import { TabsHeader } from "./TabsHeader";

import {
    calculateTabInsertionIndexFromMidpoints, calculateTabShiftX,
} from "../engine/layout/tabs";

import { getTabHeaderElement } from "./tab-header-dom-registry";

import { TabReorderMarker } from "./TabReorderMarker";

import { TabDragPreviewOverlay } from "./TabDragPreviewOverlay";

import { TabDragContext } from "./tab-drag-context";

type TabDragState = {
    pointerId: number;
    sourcePanelId: PanelId;
    startX: number;
    startY: number;
    isDragging: boolean;
    insertionIndex: number | null;
    remainingMidpoints: number[] | null;
    sourceIndex: number | null;
    sourceWidth: number | null;
    sourceTop: number | null;
    sourceHeight: number | null;
    pointerOffsetX: number | null;
    pointerOffsetY: number | null;
};

type TabDragPreview = {
    sourcePanelId: PanelId;
    sourceIndex: number;
    sourceWidth: number;
    sourceTop: number;
    sourceHeight: number;
    insertionIndex: number;
    pointerX: number;
    pointerY: number;
    pointerOffsetX: number;
    pointerOffsetY: number;
};

const TAB_DRAG_THRESHOLD = 5;

type Props = {
    node: TabsNode;
};

export function TabsRenderer({
    node,
}: Props) {

    const [dragPreview, setDragPreview] = useState<TabDragPreview | null>(null);

    const tabDragRef = useRef<TabDragState | null>(null);

    const pointerCaptureElementRef = useRef<HTMLElement | null>(null);

    const setHeaderSuppressed = useContext(TabDragContext);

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

        setHeaderSuppressed(false);

        setDragPreview(null);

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
    }, [node.id, reorderTab, setHeaderSuppressed]);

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

        suppressNextClickRef.current = false;

        tabDragRef.current = {
            pointerId: event.pointerId,
            sourcePanelId: panelId,
            startX: event.clientX,
            startY: event.clientY,
            isDragging: false,
            insertionIndex: null,
            remainingMidpoints: null,
            sourceIndex: null,
            sourceWidth: null,
            sourceTop: null,
            sourceHeight: null,
            pointerOffsetX: null,
            pointerOffsetY: null,
        };

        setHeaderSuppressed(true);

        event.currentTarget.setPointerCapture(
            event.pointerId,
        );

        pointerCaptureElementRef.current =
            event.currentTarget;

    }, [setHeaderSuppressed]);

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
            const remainingPanelIds = node.panelIds.filter(
                panelId => panelId !== drag.sourcePanelId,
            );

            const midpoints: number[] = [];

            for (const panelId of remainingPanelIds) {
                const element = getTabHeaderElement(panelId);

                if (!element) {
                    return;
                }

                const rect = element.getBoundingClientRect();

                midpoints.push(rect.left + rect.width / 2);
            }

            const sourceElement = getTabHeaderElement(
                drag.sourcePanelId,
            );

            if (!sourceElement) {
                return;
            }

            const sourceIndex = node.panelIds.indexOf(
                drag.sourcePanelId,
            );

            if (sourceIndex === -1) {
                return;
            }

            const sourceRect = sourceElement.getBoundingClientRect();

            drag.remainingMidpoints = midpoints;
            drag.sourceIndex = sourceIndex;
            drag.sourceWidth = sourceRect.width;
            drag.sourceTop = sourceRect.top;
            drag.sourceHeight = sourceRect.height;
            drag.pointerOffsetX = drag.startX - sourceRect.left;
            drag.pointerOffsetY = drag.startY - sourceRect.top;

            drag.isDragging = true;
        }

        if (!drag.isDragging) {
            return;
        }

        if (!drag.remainingMidpoints) {
            drag.insertionIndex = null;
            return;
        }

        const nextInsertionIndex = calculateTabInsertionIndexFromMidpoints(
            event.clientX,
            drag.remainingMidpoints,
        );

        drag.insertionIndex = nextInsertionIndex;

        if (
            drag.sourceIndex === null ||
            drag.sourceWidth === null ||
            drag.sourceTop === null ||
            drag.sourceHeight === null ||
            drag.pointerOffsetX === null ||
            drag.pointerOffsetY === null
        ) {
            return;
        }

        setDragPreview({
            sourcePanelId: drag.sourcePanelId,
            sourceIndex: drag.sourceIndex,
            sourceWidth: drag.sourceWidth,
            sourceTop: drag.sourceTop,
            sourceHeight: drag.sourceHeight,
            insertionIndex: nextInsertionIndex,
            pointerX: event.clientX,
            pointerY: event.clientY,
            pointerOffsetX: drag.pointerOffsetX,
            pointerOffsetY: drag.pointerOffsetY,
        });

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
            setHeaderSuppressed(false);

        };

    }, []);

    if (!definition) {
        return null;
    }

    const ActiveComponent = definition.component;

    const tabShifts = new Map<PanelId, number>();

    if (
        dragPreview &&
        dragPreview.insertionIndex !== null
    ) {
        const remainingPanelIds = node.panelIds.filter(
            panelId => panelId !== dragPreview.sourcePanelId,
        );

        remainingPanelIds.forEach((panelId, index) => {

            const shiftX = calculateTabShiftX(
                index,
                dragPreview.sourceIndex,
                dragPreview.insertionIndex,
                dragPreview.sourceWidth,
            );

            tabShifts.set(panelId, shiftX);

        });
    }

    return (

        <TabsSurface
            panelId={node.activePanelId}
            isFocused={isFocused}
        >
            {/* FEJLÉC – TABOK */}
            <TabsHeader>
                {node.panelIds.map(
                    panelId => {

                        const definition = panelDefinitions[panelId];

                        const Icon = definition.icon;

                        return (

                            <TabHeaderItem
                                key={panelId}
                                panelId={panelId}
                                shiftX={tabShifts.get(panelId) ?? 0}
                            >
                                <div
                                    className={`
                                    flex
                                    h-full
                                    shrink-0
                                    items-center

                                    ${dragPreview?.sourcePanelId === panelId
                                            ? "opacity-0 pointer-events-none"
                                            : ""
                                        }
        `}
                                >
                                    {/* Fő tabgomb */}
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

                                            ${panelId === node.activePanelId
                                                ? "bg-cyan-500/20"
                                                : ""
                                            }
            `}
                                    >
                                        <Icon size={16} />
                                        {definition.title}
                                    </button>

                                    {/* Undock */}
                                    <button
                                        onPointerDown={event => event.stopPropagation()}
                                        onClick={() => undockPanel(panelId)}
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

                                    {/* Close */}
                                    <button
                                        onPointerDown={event => event.stopPropagation()}
                                        onClick={() => closePanel(panelId)}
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
                                </div>
                            </TabHeaderItem>

                        );
                    },
                )}

            </TabsHeader>

            {/* TAB ÁTRENDEZÉSI JELÖLŐ */}
            <TabReorderMarker
                panelIds={node.panelIds.filter(
                    panelId =>
                        panelId !== tabDragRef.current?.sourcePanelId,
                )}
                insertionIndex={dragPreview?.insertionIndex ?? null}
            />

            {dragPreview && (
                <TabDragPreviewOverlay
                    panelId={dragPreview.sourcePanelId}
                    isActive={
                        dragPreview.sourcePanelId === node.activePanelId
                    }
                    width={dragPreview.sourceWidth}
                    height={dragPreview.sourceHeight}
                    pointerX={dragPreview.pointerX}
                    pointerY={dragPreview.pointerY}
                    pointerOffsetX={dragPreview.pointerOffsetX}
                    pointerOffsetY={dragPreview.pointerOffsetY}
                />
            )}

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