import type { TabsNode, PanelId } from "../model";

import type {
    PointerEvent as ReactPointerEvent,
} from "react";

import {
    useCallback,
    useEffect,
    useRef,
    useState,
    useContext,
} from "react";

import {
    calculateTabInsertionIndexFromMidpoints, calculateTabShiftX,
} from "../engine/layout/tabs";

import { getTabHeaderElement } from "./tab-header-dom-registry";

import { TabDragPreviewOverlay } from "./TabDragPreviewOverlay";

import { TabDragContext } from "./tab-drag-context";

import { panelDefinitions } from "../registry/panel.definitions";

import { useWorkspaceStore } from "../store";

import { TabHeaderItem } from "./TabHeaderItem";

import { PANEL_HEADER_HEIGHT } from "../constants";

type TabDragState = {
    pointerId: number;
    sourcePanelId: PanelId;
    startX: number;
    startY: number;
    isDragging: boolean;
    insertionIndex: number | null;
    sourceIndex: number | null;
    sourceWidth: number | null;
    sourceTop: number | null;
    sourceHeight: number | null;
    pointerOffsetX: number | null;
};

type TabDragPreview = {
    sourcePanelId: PanelId;
    sourceIndex: number;
    sourceWidth: number;
    sourceTop: number;
    sourceHeight: number;
    insertionIndex: number;
    pointerX: number;
    pointerOffsetX: number;
};

const TAB_DRAG_THRESHOLD = 5;
const TAB_DRAG_VERTICAL_TOLERANCE = 40;

type Props = {
    node: TabsNode;
};

export function TabsHeader({
    node,
}: Props) {

    const activeTab = useWorkspaceStore(state => state.activeTab);

    const undockPanel = useWorkspaceStore(state => state.undockPanel);

    const closePanel = useWorkspaceStore(state => state.closePanel);

    const focusPanel = useWorkspaceStore(state => state.focusPanel);

    const reorderTab = useWorkspaceStore(state => state.reorderTab);

    const [dragPreview, setDragPreview] = useState<TabDragPreview | null>(null);

    const [canScrollLeft, setCanScrollLeft] = useState(false);
    const [canScrollRight, setCanScrollRight] = useState(false);

    const scrollContainerRef = useRef<HTMLDivElement>(null);
    const scrollContentRef = useRef<HTMLDivElement>(null);

    const tabDragRef = useRef<TabDragState | null>(null);

    const pointerCaptureElementRef = useRef<HTMLElement | null>(null);

    const suppressNextClickRef = useRef(false);

    const setHeaderSuppressed = useContext(TabDragContext);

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

        if (drag.isDragging) {
            suppressNextClickRef.current = true;
        }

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
        }

        const captureElement = pointerCaptureElementRef.current;

        if (captureElement?.hasPointerCapture(pointerId)) {
            captureElement.releasePointerCapture(pointerId);
        }

        pointerCaptureElementRef.current = null;
    }, [node.id, reorderTab, setHeaderSuppressed]);

    const updateScrollState = useCallback(() => {
        const element = scrollContainerRef.current;

        if (!element) {
            return;
        }

        const hasOverflow =
            element.scrollWidth > element.clientWidth + 1;

        setCanScrollLeft(
            hasOverflow && element.scrollLeft > 1,
        );

        setCanScrollRight(
            hasOverflow &&
            element.scrollLeft + element.clientWidth <
            element.scrollWidth - 1,
        );
    }, []);

    const scrollTabs = useCallback((direction: -1 | 1) => {
        const container = scrollContainerRef.current;

        if (!container) {
            return;
        }

        const containerRect = container.getBoundingClientRect();

        const tabElements = node.panelIds
            .map(panelId => getTabHeaderElement(panelId))
            .filter((element): element is HTMLElement => element !== null);

        if (direction === 1) {
            // Jobb szélső látható tab megkeresése.
            const rightmostTabIndex = tabElements.findLastIndex(tab => {
                const rect = tab.getBoundingClientRect();

                return rect.left < containerRect.right - 1;
            });

            if (rightmostTabIndex === -1) {
                return;
            }

            const rightmostTab = tabElements[rightmostTabIndex];
            const rightmostRect = rightmostTab.getBoundingClientRect();

            // Ha a tab már teljesen látható,
            // a következő tabot választjuk.
            const targetTab =
                rightmostRect.right <= containerRect.right + 1
                    ? tabElements[rightmostTabIndex + 1]
                    : rightmostTab;

            if (!targetTab) {
                return;
            }

            const targetRect = targetTab.getBoundingClientRect();

            container.scrollTo({
                left:
                    container.scrollLeft +
                    targetRect.right -
                    containerRect.right,
                behavior: "smooth",
            });

            return;
        }

        // Bal szélső látható tab megkeresése.
        const leftmostTabIndex = tabElements.findIndex(tab => {
            const rect = tab.getBoundingClientRect();

            return rect.right > containerRect.left + 1;
        });

        if (leftmostTabIndex === -1) {
            return;
        }

        const leftmostTab = tabElements[leftmostTabIndex];
        const leftmostRect = leftmostTab.getBoundingClientRect();

        // Ha a tab már teljesen látható,
        // az előző tabot választjuk.
        const targetTab =
            leftmostRect.left >= containerRect.left - 1
                ? tabElements[leftmostTabIndex - 1]
                : leftmostTab;

        if (!targetTab) {
            return;
        }

        const targetRect = targetTab.getBoundingClientRect();

        container.scrollTo({
            left:
                container.scrollLeft +
                targetRect.left -
                containerRect.left,
            behavior: "smooth",
        });
    }, [node.panelIds]);

    useEffect(() => {
        const element = scrollContainerRef.current;

        if (!element) {
            return;
        }

        const handleWheel = (event: WheelEvent) => {
            if (element.scrollWidth <= element.clientWidth + 1) {
                return;
            }

            if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
                event.preventDefault();
                element.scrollLeft += event.deltaY;
                updateScrollState();
            }
        };

        element.addEventListener("wheel", handleWheel, {
            passive: false,
        });

        return () => {
            element.removeEventListener("wheel", handleWheel);
        };
    }, [updateScrollState]);

    useEffect(() => {
        const container = scrollContainerRef.current;
        const content = scrollContentRef.current;

        if (!container || !content) {
            return;
        }

        const observer = new ResizeObserver(updateScrollState);

        observer.observe(container);
        observer.observe(content);

        updateScrollState();

        return () => observer.disconnect();
    }, [updateScrollState, node.panelIds]);

    useEffect(() => {
        if (tabDragRef.current?.isDragging) {
            return;
        }

        const container = scrollContainerRef.current;
        const activeElement = getTabHeaderElement(
            node.activePanelId,
        );

        if (!container || !activeElement) {
            return;
        }

        const containerRect = container.getBoundingClientRect();
        const tabRect = activeElement.getBoundingClientRect();

        if (tabRect.left < containerRect.left) {
            container.scrollTo({
                left: container.scrollLeft -
                    (containerRect.left - tabRect.left),
                behavior: "smooth",
            });
        } else if (tabRect.right > containerRect.right) {
            container.scrollTo({
                left: container.scrollLeft +
                    (tabRect.right - containerRect.right),
                behavior: "smooth",
            });
        }
    }, [node.activePanelId]);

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

        if (tabDragRef.current !== null) {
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
            sourceIndex: null,
            sourceWidth: null,
            sourceTop: null,
            sourceHeight: null,
            pointerOffsetX: null,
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

            drag.sourceIndex = sourceIndex;
            drag.sourceWidth = sourceRect.width;
            drag.sourceTop = sourceRect.top;
            drag.sourceHeight = sourceRect.height;
            drag.pointerOffsetX = drag.startX - sourceRect.left;
            drag.isDragging = true;
        }

        if (!drag.isDragging) {
            return;
        }

        if (Math.abs(deltaY) > TAB_DRAG_VERTICAL_TOLERANCE) {
            drag.insertionIndex = null;
            setDragPreview(null);
            return;
        }

        const remainingPanelIds = node.panelIds.filter(
            panelId => panelId !== drag.sourcePanelId,
        );

        const midpoints: number[] = [];

        for (const panelId of remainingPanelIds) {
            const element = getTabHeaderElement(panelId);

            if (!element) {
                drag.insertionIndex = null;
                setDragPreview(null);
                return;
            }

            const rect = element.getBoundingClientRect();

            midpoints.push(rect.left + rect.width / 2);
        }

        const nextInsertionIndex = calculateTabInsertionIndexFromMidpoints(
            event.clientX,
            midpoints,
        );

        drag.insertionIndex = nextInsertionIndex;

        if (
            drag.sourceIndex === null ||
            drag.sourceWidth === null ||
            drag.sourceTop === null ||
            drag.sourceHeight === null ||
            drag.pointerOffsetX === null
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
            pointerOffsetX: drag.pointerOffsetX,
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

    const handleLostPointerCapture = useCallback((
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

    }, [setHeaderSuppressed]);

    const tabShifts = new Map<PanelId, number>();

    if (dragPreview) {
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
        <div
            className="
            relative
            flex
            min-w-0
            shrink-0
            border-b
            border-cyan-500/20
        "
            style={{
                height: `${PANEL_HEADER_HEIGHT}px`,
            }}
        >

            {/* Bal oldali navigáció */}
            <button
                type="button"
                onClick={() => scrollTabs(-1)}
                disabled={!canScrollLeft}
                className={`
                flex
                h-full
                w-7
                shrink-0
                items-center
                justify-center
                border-r
                border-cyan-400/20
                bg-slate-950/90
                transition-all
                duration-500
                ${canScrollLeft
                        ? "text-cyan-300 opacity-100 shadow-[inset_-4px_0_12px_rgba(34,211,238,0.12)] hover:bg-cyan-500/20 hover:text-cyan-100"
                        : "text-slate-600 opacity-40 cursor-not-allowed"
                    }
                `}
                aria-label="Scroll tabs left"
                title="Previous tabs"
            >
                ‹
            </button>

            {/* Görgethető tabsor */}
            <div
                ref={scrollContainerRef}
                onScroll={updateScrollState}
                className="
                min-w-0
                flex-1
                overflow-x-auto
                overflow-y-hidden
                [scrollbar-width:none]
                [&::-webkit-scrollbar]:hidden
            "
            >
                <div
                    ref={scrollContentRef}
                    className="
                    flex
                    w-max
                    min-w-full
                    h-full
                "
                >
                    {node.panelIds.map(panelId => {
                        const definition = panelDefinitions[panelId];
                        const Icon = definition?.icon;

                        return (
                            <TabHeaderItem
                                key={panelId}
                                panelId={panelId}
                                shiftX={tabShifts.get(panelId) ?? 0}
                                isShifting={dragPreview !== null}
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
                                    <button
                                        onPointerDown={event =>
                                            handleTabPointerDown(event, panelId)
                                        }
                                        onPointerMove={handleTabPointerMove}
                                        onPointerUp={handleTabPointerUp}
                                        onPointerCancel={handleTabPointerCancel}
                                        onLostPointerCapture={handleLostPointerCapture}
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
                                touch-none
                                select-none
                                ${panelId === node.activePanelId
                                                ? "bg-cyan-500/20"
                                                : ""
                                            }
                            `}
                                    >
                                        {Icon ? (
                                            <Icon size={16} />
                                        ) : (
                                            <span
                                                className="text-red-400"
                                                title="Missing panel definition"
                                            >
                                                !
                                            </span>
                                        )}

                                        {definition?.title ?? panelId}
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
                    })}
                </div>
            </div>

            {/* Jobb oldali navigáció */}
            <button
                type="button"
                onClick={() => scrollTabs(1)}
                disabled={!canScrollRight}
                className={`
                flex
                h-full
                w-7
                shrink-0
                items-center
                justify-center
                border-l
                border-cyan-400/20
                bg-slate-950/90
                transition-all
                duration-500
                ${canScrollRight
                        ? "text-cyan-300 opacity-100 shadow-[inset_4px_0_12px_rgba(34,211,238,0.12)] hover:bg-cyan-500/20 hover:text-cyan-100"
                        : "text-slate-600 opacity-40 cursor-not-allowed"
                    }
               `}
                aria-label="Scroll tabs right"
                title="Next tabs"
            >
                ›
            </button>

            {/* Drag előnézet – a görgethető konténeren kívül */}
            {dragPreview && (
                <TabDragPreviewOverlay
                    panelId={dragPreview.sourcePanelId}
                    isActive={
                        dragPreview.sourcePanelId === node.activePanelId
                    }
                    width={dragPreview.sourceWidth}
                    height={dragPreview.sourceHeight}
                    pointerX={dragPreview.pointerX}
                    pointerOffsetX={dragPreview.pointerOffsetX}
                    sourceTop={dragPreview.sourceTop}
                />
            )}
        </div>
    )
};