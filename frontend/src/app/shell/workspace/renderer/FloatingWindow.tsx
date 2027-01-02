import {
    useRef,
    useEffect,
    useCallback,
    useState,
    memo,
} from "react";

import type { PointerEvent as ReactPointerEvent } from "react";
import type { FloatingWindowModel, DockPreviewPosition, PanelId } from "@model";
import type { FloatingWindowPlacement, FloatingWindowResizeDirection, } from "../engine";

import { useWorkspaceStore } from "../store";
import { LayoutRenderer } from "./LayoutRenderer";
import { FloatingWindowHeader } from "./FloatingWindowHeader";

import { findPanelUnderPointer } from "./find-panel-under-pointer";
import { getPanelElement } from "./panel-dom-registry";
import { calculateDockPosition } from "./calculate-dock-position";
import { PANEL_HEADER_HEIGHT } from "../constants";

import { getPanelHeaderElement } from "./panel-header-dom-registry";
import { getTabHeaderElement } from "./tab-header-dom-registry";
import { findPanelContainerLocation, calculateFloatingWindowResize } from "../engine";
import { calculateTabInsertionIndexFromMidpoints } from "../engine/layout/tabs";
import { TabDragContext } from "./tab-drag-context";

type Props = {
    node: FloatingWindowModel;
};

type DragState = {
    startPointerX: number;
    startPointerY: number;
    startX: number;
    startY: number;
    isDragging: boolean;
    pointerId: number | null;
};

type PendingDragState = {
    startPointerX: number;
    startPointerY: number;
    pointerId: number;
} | null;

type ResizeState = {
    direction: FloatingWindowResizeDirection | null;
    startPointerX: number;
    startPointerY: number;
    startPlacement: FloatingWindowPlacement | null;
    pointerId: number | null;
};

type DockPreviewKey = {
    targetPanelId: PanelId;
    position: DockPreviewPosition;
    insertionIndex: number | null;
};

const HEADER_EDGE_THRESHOLD = 12;
const DRAG_THRESHOLD = 5;
const DOCK_PREVIEW_DELAY = 800;

const RESIZE_HANDLES: {
    direction: FloatingWindowResizeDirection;
    className: string;
}[] = [
        {
            direction: "n",
            className: "top-0 left-[14px] right-[14px] h-2 cursor-n-resize",
        },
        {
            direction: "s",
            className: "bottom-0 left-[14px] right-[14px] h-2 cursor-s-resize",
        },
        {
            direction: "e",
            className: "right-0 top-[14px] bottom-[14px] w-2 cursor-e-resize",
        },
        {
            direction: "w",
            className: "left-0 top-[14px] bottom-[14px] w-2 cursor-w-resize",
        },
        {
            direction: "ne",
            className: "right-0 top-0 h-[14px] w-[14px] cursor-ne-resize",
        },
        {
            direction: "nw",
            className: "left-0 top-0 h-[14px] w-[14px] cursor-nw-resize",
        },
        {
            direction: "se",
            className: "right-0 bottom-0 h-[14px] w-[14px] cursor-se-resize",
        },
        {
            direction: "sw",
            className: "left-0 bottom-0 h-[14px] w-[14px] cursor-sw-resize",
        },
    ];

const INITIAL_DRAG_STATE: DragState = {
    startPointerX: 0,
    startPointerY: 0,
    startX: 0,
    startY: 0,
    isDragging: false,
    pointerId: null,
};

const INITIAL_RESIZE_STATE: ResizeState = {
    direction: null,
    startPointerX: 0,
    startPointerY: 0,
    startPlacement: null,
    pointerId: null,
};

function getTabElements(
    panelIds: PanelId[],
): HTMLElement[] | null {
    const elements = panelIds.map(
        panelId => getTabHeaderElement(panelId),
    );

    if (elements.some(element => element === null)) {
        return null;
    }

    return elements as HTMLElement[];
}

export const FloatingWindow = memo(function FloatingWindow({ node }: Props) {
    const resizeFloatingWindow = useWorkspaceStore(
        (state) => state.resizeFloatingWindow,
    );

    const viewportSize = useWorkspaceStore(
        (state) => state.viewportSize,
    );

    const viewportSizeRef = useRef(viewportSize);

    const isHeaderSuppressedRef = useRef(false);

    const showDockPreview = useWorkspaceStore(
        (state) => state.showDockPreview,
    );

    const hideDockPreview = useWorkspaceStore(
        (state) => state.hideDockPreview,
    );

    const moveFloatingWindow = useWorkspaceStore(
        (state) => state.moveFloatingWindow,
    );

    const beginDragFloatingWindow = useWorkspaceStore(
        (state) => state.beginDragFloatingWindow,
    );

    const maximizeFloatingWindow = useWorkspaceStore(
        (state) => state.maximizeFloatingWindow,
    );

    const restoreFloatingWindow = useWorkspaceStore(
        (state) => state.restoreFloatingWindow,
    );

    const closeFloatingWindow = useWorkspaceStore(
        (state) => state.closeFloatingWindow,
    );

    const activateFloatingWindow = useWorkspaceStore(
        (state) => state.activateFloatingWindow,
    );

    const dockPanel = useWorkspaceStore(
        (state) => state.dockPanel,
    );

    const activeWindowId = useWorkspaceStore(
        (state) => state.activeWindowId,
    );

    const isActive = activeWindowId === node.id;

    const isMaximized = node.isMaximized;

    const handleToggleMaximize = useCallback(() => {
        if (nodeRef.current.isMaximized) {
            restoreFloatingWindow(nodeRef.current.id);
        } else {
            maximizeFloatingWindow(nodeRef.current.id);
        }
    }, [
        maximizeFloatingWindow,
        restoreFloatingWindow,
    ]);

    /*
     * Csak a közvetlenül egyetlen PanelNode-ból álló
     * lebegő ablak dockolható egész ablakos mozgatással.
     *
     * SplitNode és TabsNode esetén nincs célpanel-keresés,
     * dockolási pozíciószámítás vagy előnézet.
     */
    const simplePanelId =
        node.root.type === "panel"
            ? node.root.panelId
            : null;

    const isSimpleWindow = simplePanelId !== null;

    const canUndock = !isSimpleWindow;

    const [isHeaderVisible, setIsHeaderVisible] = useState(false);

    const [hoveredResizeDirection, setHoveredResizeDirection] =
        useState<FloatingWindowResizeDirection | null>(null);

    const headerHideTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
        null,
    );

    const cancelHeaderHideTimeout = useCallback(() => {
        if (headerHideTimeoutRef.current !== null) {
            clearTimeout(headerHideTimeoutRef.current);
            headerHideTimeoutRef.current = null;
        }
    }, []);

    const handleTabDragChange = useCallback((isDragging: boolean) => {
        isHeaderSuppressedRef.current = isDragging;

        if (isDragging) {
            cancelHeaderHideTimeout();
            setIsHeaderVisible(false);
        }
    }, [cancelHeaderHideTimeout]);

    const showWindowHeader = useCallback(() => {
        if (isHeaderSuppressedRef.current) {
            return;
        }

        cancelHeaderHideTimeout();
        setIsHeaderVisible(true);
    }, [cancelHeaderHideTimeout]);

    const scheduleHeaderHide = useCallback(() => {
        cancelHeaderHideTimeout();

        headerHideTimeoutRef.current = setTimeout(() => {
            headerHideTimeoutRef.current = null;

            if (
                !dragRef.current.isDragging &&
                resizeRef.current.direction === null
            ) {
                setIsHeaderVisible(false);
            }
        }, 400);
    }, [cancelHeaderHideTimeout]);

    const resizeRef = useRef<ResizeState>(INITIAL_RESIZE_STATE);

    const nodeRef = useRef(node);

    const dragRef = useRef<DragState>(INITIAL_DRAG_STATE);

    const pendingDragRef = useRef<PendingDragState>(null);

    const windowRef = useRef<HTMLDivElement>(null);

    const rafRef = useRef<number | null>(null);

    const nextPositionRef = useRef<{
        x: number;
        y: number;
    } | null>(null);

    const resizeRafRef = useRef<number | null>(null);

    const nextResizePlacementRef =
        useRef<FloatingWindowPlacement | null>(null);

    const lastPreviewRef = useRef<DockPreviewKey | null>(null);

    const isPreviewVisibleRef = useRef(false);

    const dockPreviewTimeoutRef =
        useRef<ReturnType<typeof setTimeout> | null>(null);

    const pointerCaptureElementRef = useRef<HTMLElement | null>(null);

    const releasePointerCapture = useCallback(
        (pointerId: number) => {
            const element = pointerCaptureElementRef.current;

            if (element?.hasPointerCapture(pointerId)) {
                element.releasePointerCapture(pointerId);
            }

            pointerCaptureElementRef.current = null;
        },
        [],
    );

    useEffect(() => {
        nodeRef.current = node;
        viewportSizeRef.current = viewportSize;
    }, [node, viewportSize]);

    /*
     * A drag közben érkező pozícióváltozásokat egyetlen
     * pozíciófrissítésbe vonjuk össze frame-enként.
     */
    const flushPosition = useCallback(() => {
        const nextPosition = nextPositionRef.current;

        if (!nextPosition) {
            rafRef.current = null;
            return;
        }

        moveFloatingWindow(
            nodeRef.current.id,
            nextPosition.x,
            nextPosition.y,
        );

        nextPositionRef.current = null;
        rafRef.current = null;
    }, [moveFloatingWindow]);

    const getResizePlacement = useCallback(
        (
            pointerX: number,
            pointerY: number,
        ): FloatingWindowPlacement | null => {
            const resize = resizeRef.current;

            if (
                resize.direction === null ||
                resize.startPlacement === null
            ) {
                return null;
            }

            return calculateFloatingWindowResize(
                resize.startPlacement,
                resize.direction,
                pointerX - resize.startPointerX,
                pointerY - resize.startPointerY,
                viewportSizeRef.current,
            );
        },
        [],
    );

    const flushResize = useCallback(() => {
        const nextPlacement = nextResizePlacementRef.current;

        if (!nextPlacement) {
            resizeRafRef.current = null;
            return;
        }

        resizeFloatingWindow(
            nodeRef.current.id,
            nextPlacement,
        );

        nextResizePlacementRef.current = null;
        resizeRafRef.current = null;
    }, [resizeFloatingWindow]);

    const handleResizePointerMove = useCallback(
        (event: PointerEvent) => {
            const hasActiveResize =
                resizeRef.current.direction !== null;

            if (
                hasActiveResize &&
                event.pointerType === "mouse" &&
                (event.buttons & 1) === 0
            ) {
                handleResizePointerUpRef.current?.(event);
                return;
            }

            const resize = resizeRef.current;

            if (
                resize.direction === null ||
                resize.pointerId !== event.pointerId
            ) {
                return;
            }

            const placement = getResizePlacement(
                event.clientX,
                event.clientY,
            );

            if (!placement) {
                return;
            }

            nextResizePlacementRef.current = placement;

            if (resizeRafRef.current === null) {
                resizeRafRef.current =
                    requestAnimationFrame(flushResize);
            }
        },
        [flushResize, getResizePlacement],
    );

    const handleResizePointerUp = useCallback(
        (event: PointerEvent) => {
            const resize = resizeRef.current;

            if (
                resize.direction === null ||
                resize.pointerId !== event.pointerId
            ) {
                return;
            }

            const finalPlacement =
                event.type === "pointerup"
                    ? getResizePlacement(event.clientX, event.clientY)
                    : null;

            window.removeEventListener(
                "pointermove",
                handleResizePointerMove,
            );

            window.removeEventListener(
                "pointerup",
                handleResizePointerUp,
            );

            window.removeEventListener(
                "pointercancel",
                handleResizePointerUp,
            );

            if (resizeRafRef.current !== null) {
                cancelAnimationFrame(resizeRafRef.current);
                resizeRafRef.current = null;
            }

            nextResizePlacementRef.current = null;

            if (finalPlacement) {
                resizeFloatingWindow(
                    nodeRef.current.id,
                    finalPlacement,
                );
            }

            const capturedElement = windowRef.current;

            if (
                capturedElement?.hasPointerCapture(event.pointerId)
            ) {
                capturedElement.releasePointerCapture(event.pointerId);
            }

            resizeRef.current = INITIAL_RESIZE_STATE;
            setHoveredResizeDirection(null);
        },
        [
            getResizePlacement,
            handleResizePointerMove,
            resizeFloatingWindow,
        ],
    );

    const clearDockPreview = useCallback(() => {
        if (dockPreviewTimeoutRef.current !== null) {
            clearTimeout(dockPreviewTimeoutRef.current);
            dockPreviewTimeoutRef.current = null;
        }

        lastPreviewRef.current = null;
        isPreviewVisibleRef.current = false;

        hideDockPreview();
    }, [hideDockPreview]);

    const clearDockPreviewRef = useRef(clearDockPreview);

    /*
     * A függvény stabil referenciájú eseménykezelő.
     *
     * Összetett ablaknál a pozíciófrissítés előkészítése
     * után azonnal visszatérünk: a dockolási logika
     * egyáltalán nem fut le.
     */

    const handlePointerEndRef =
        useRef<((event: PointerEvent) => void) | null>(null);

    const handlePointerMove = useCallback(
        (event: PointerEvent) => {
            /*
            * Ha a bal gomb már nincs lenyomva, a pointerup
            * esemény elveszett (pl. böngészőmenü nyelte el).
            * Ilyenkor megszakítjuk a drag-et, dockolás nélkül.
            */
            const hasActiveDrag =
                dragRef.current.isDragging ||
                pendingDragRef.current !== null;

            if (
                hasActiveDrag &&
                event.pointerType === "mouse" &&
                (event.buttons & 1) === 0
            ) {
                handlePointerEndRef.current?.(event);
                return;
            }
            /*
             * Maximalizált ablaknál először csak azt figyeljük,
             * hogy a kurzor elmozdult-e a drag küszöbön túl.
             */
            const pendingDrag = pendingDragRef.current;

            if (
                pendingDrag &&
                pendingDrag.pointerId === event.pointerId
            ) {
                const deltaX =
                    event.clientX - pendingDrag.startPointerX;

                const deltaY =
                    event.clientY - pendingDrag.startPointerY;

                if (Math.hypot(deltaX, deltaY) < DRAG_THRESHOLD) {
                    return;
                }

                /*
                 * A kurzor koordinátáit a WorkspaceViewport
                 * koordinátarendszerére alakítjuk.
                 */
                const viewportElement =
                    windowRef.current?.closest(
                        "[data-workspace-viewport]",
                    );

                const viewportRect =
                    viewportElement?.getBoundingClientRect();

                if (!viewportRect) {
                    return;
                }

                const cursor = {
                    x: event.clientX - viewportRect.left,
                    y: event.clientY - viewportRect.top,
                };

                /*
                 * Először aktiváljuk, majd visszaállítjuk
                 * az ablakot a kurzorhoz igazítva.
                 */
                activateFloatingWindow(nodeRef.current.id);

                beginDragFloatingWindow(
                    nodeRef.current.id,
                    cursor,
                );

                /*
                 * A Store-ból kiolvassuk a ténylegesen
                 * visszaállított ablakpozíciót.
                 */
                const restoredWindow =
                    useWorkspaceStore
                        .getState()
                        .layout.floating.find(
                            window => window.id === nodeRef.current.id,
                        );

                pendingDragRef.current = null;

                if (!restoredWindow || restoredWindow.isMaximized) {
                    window.removeEventListener(
                        "pointermove",
                        handlePointerMove,
                    );

                    const handlePointerEnd = handlePointerEndRef.current;

                    if (handlePointerEnd) {
                        window.removeEventListener(
                            "pointerup",
                            handlePointerEnd,
                        );

                        window.removeEventListener(
                            "pointercancel",
                            handlePointerEnd,
                        );
                    }
                    releasePointerCapture(event.pointerId);
                    return;
                }

                nodeRef.current = restoredWindow;

                /*
                 * A küszöböt átlépő pozíció lesz az új
                 * drag kezdőpontja. A BeginDrag már
                 * ehhez a kurzorpozícióhoz igazította az ablakot.
                 */
                dragRef.current = {
                    startPointerX: event.clientX,
                    startPointerY: event.clientY,
                    startX: restoredWindow.x,
                    startY: restoredWindow.y,
                    isDragging: true,
                    pointerId: event.pointerId,
                };

                showWindowHeader();

                if (!isSimpleWindow && lastPreviewRef.current !== null) {
                    clearDockPreview();
                }

                return;
            }

            const drag = dragRef.current;

            if (
                !drag.isDragging ||
                drag.pointerId !== event.pointerId
            ) {
                return;
            }

            const deltaX = event.clientX - drag.startPointerX;
            const deltaY = event.clientY - drag.startPointerY;

            nextPositionRef.current = {
                x: drag.startX + deltaX,
                y: drag.startY + deltaY,
            };

            if (rafRef.current === null) {
                rafRef.current = requestAnimationFrame(flushPosition);
            }

            // Összetett ablak: kizárólag mozgatás.
            if (!isSimpleWindow || simplePanelId === null) {
                return;
            }

            // Az egyszerű ablak saját paneljét kizárjuk a célok közül.
            const targetPanelId = findPanelUnderPointer(
                event.clientX,
                event.clientY,
                simplePanelId,
            );

            if (!targetPanelId) {
                if (lastPreviewRef.current !== null) {
                    clearDockPreview();
                }

                return;
            }

            const targetElement = getPanelElement(targetPanelId);

            if (!targetElement) {
                if (lastPreviewRef.current !== null) {
                    clearDockPreview();
                }

                return;
            }

            const layout =
                useWorkspaceStore.getState().layout;

            let location: ReturnType<
                typeof findPanelContainerLocation
            > = null;

            for (const window of layout.floating) {
                location = findPanelContainerLocation(
                    window.root,
                    targetPanelId,
                );

                if (location) {
                    break;
                }
            }

            if (!location) {
                if (lastPreviewRef.current !== null) {
                    clearDockPreview();
                }

                return;
            }

            let insertionIndex: number | null = null;
            let isTabTarget = false;

            if (location.container.type === "panel") {
                const headerElement =
                    getPanelHeaderElement(targetPanelId);

                if (headerElement) {
                    const headerRect =
                        headerElement.getBoundingClientRect();

                    if (
                        event.clientY >= headerRect.top &&
                        event.clientY <= headerRect.bottom &&
                        event.clientX >= headerRect.left &&
                        event.clientX <= headerRect.right
                    ) {
                        isTabTarget = true;

                        insertionIndex =
                            event.clientX <
                                headerRect.left + headerRect.width / 2
                                ? 0
                                : 1;
                    }
                }
            } else {
                const tabElements =
                    getTabElements(location.container.panelIds);

                if (tabElements && tabElements.length > 0) {
                    const firstRect =
                        tabElements[0].getBoundingClientRect();

                    const surfaceRect =
                        targetElement.getBoundingClientRect();

                    if (
                        event.clientY >= firstRect.top &&
                        event.clientY <= firstRect.bottom &&
                        event.clientX >= surfaceRect.left &&
                        event.clientX <= surfaceRect.right
                    ) {
                        isTabTarget = true;

                        const midpoints = tabElements.map(element => {
                            const rect = element.getBoundingClientRect();

                            return rect.left + rect.width / 2;
                        });

                        insertionIndex = calculateTabInsertionIndexFromMidpoints(
                            event.clientX,
                            midpoints,
                        );
                    }
                }
            }

            const rect = targetElement.getBoundingClientRect();

            const bodyRect = new DOMRect(
                rect.left,
                rect.top + PANEL_HEADER_HEIGHT,
                rect.width,
                rect.height - PANEL_HEADER_HEIGHT,
            );

            const position: DockPreviewPosition | null = isTabTarget
                ? "tab"
                : calculateDockPosition(
                    bodyRect,
                    event.clientX,
                    event.clientY,
                );

            if (position === null) {
                if (lastPreviewRef.current !== null) {
                    clearDockPreview();
                }

                return;
            }

            const previewKey: DockPreviewKey = {
                targetPanelId,
                position,
                insertionIndex: isTabTarget ? insertionIndex : null,
            };

            const previousPreview = lastPreviewRef.current;

            if (
                previousPreview?.targetPanelId === previewKey.targetPanelId &&
                previousPreview.position === previewKey.position &&
                previousPreview.insertionIndex === previewKey.insertionIndex
            ) {
                return;
            }

            // Ha a preview már látható, az új pozíció azonnal megjelenik.
            if (isPreviewVisibleRef.current) {
                lastPreviewRef.current = previewKey;

                showDockPreview(
                    previewKey.targetPanelId,
                    previewKey.position,
                    previewKey.insertionIndex,
                );

                return;
            }

            // Ha még nem látható, indul a késleltetés.
            clearDockPreview();

            lastPreviewRef.current = previewKey;

            dockPreviewTimeoutRef.current = setTimeout(() => {
                const currentPreview = lastPreviewRef.current;

                if (
                    currentPreview?.targetPanelId !== previewKey.targetPanelId ||
                    currentPreview.position !== previewKey.position ||
                    currentPreview.insertionIndex !== previewKey.insertionIndex
                ) {
                    return;
                }

                dockPreviewTimeoutRef.current = null;
                isPreviewVisibleRef.current = true;

                showDockPreview(
                    previewKey.targetPanelId,
                    previewKey.position,
                    previewKey.insertionIndex,
                );
            }, DOCK_PREVIEW_DELAY);
        },
        [
            activateFloatingWindow,
            beginDragFloatingWindow,
            clearDockPreview,
            flushPosition,
            isSimpleWindow,
            showDockPreview,
            showWindowHeader,
            simplePanelId,
            releasePointerCapture,
        ],
    );

    const handlePointerMoveRef = useRef(handlePointerMove);
    const handleResizePointerMoveRef = useRef(handleResizePointerMove);
    const handleResizePointerUpRef = useRef(handleResizePointerUp);
    const cancelHeaderHideTimeoutRef = useRef(cancelHeaderHideTimeout);

    /*
     * A drag befejezésekor feldolgozzuk az utolsó pozíciót,
     * majd egyszerű ablak esetén végrehajtjuk a dockolást,
     * ha van érvényes előnézet.
     */
    const handlePointerEnd = useCallback(
        (event: PointerEvent) => {

            const drag = dragRef.current;
            const pendingDrag = pendingDragRef.current;

            const isMatchingDrag =
                drag.isDragging &&
                drag.pointerId === event.pointerId;

            const isMatchingPendingDrag =
                pendingDrag?.pointerId === event.pointerId;

            if (!isMatchingDrag && !isMatchingPendingDrag) {
                return;
            }

            releasePointerCapture(event.pointerId);

            if (
                pendingDrag &&
                pendingDrag.pointerId === event.pointerId
            ) {
                pendingDragRef.current = null;

                window.removeEventListener(
                    "pointermove",
                    handlePointerMove,
                );

                window.removeEventListener(
                    "pointerup",
                    handlePointerEnd,
                );

                window.removeEventListener(
                    "pointercancel",
                    handlePointerEnd,
                );

                return;
            }

            if (
                !drag.isDragging ||
                drag.pointerId !== event.pointerId
            ) {
                return;
            }

            dragRef.current = INITIAL_DRAG_STATE;

            window.removeEventListener(
                "pointermove",
                handlePointerMove,
            );

            window.removeEventListener(
                "pointerup",
                handlePointerEnd,
            );

            window.removeEventListener(
                "pointercancel",
                handlePointerEnd,
            );

            if (rafRef.current !== null) {
                cancelAnimationFrame(rafRef.current);
                rafRef.current = null;
            }

            // A legutolsó egérpozíció sem veszhet el.
            if (nextPositionRef.current) {
                const nextPosition = nextPositionRef.current;

                moveFloatingWindow(
                    nodeRef.current.id,
                    nextPosition.x,
                    nextPosition.y,
                );

                nextPositionRef.current = null;
            }

            if (
                event.type === "pointerup" &&
                isSimpleWindow &&
                simplePanelId !== null
            ) {
                const preview =
                    useWorkspaceStore.getState().dockPreview;

                if (preview) {
                    dockPanel(
                        simplePanelId,
                        preview.targetPanelId,
                        preview.position,
                        preview.insertionIndex,
                    );
                }
            }

            if (lastPreviewRef.current !== null) {
                clearDockPreview();
            }
        },
        [
            clearDockPreview,
            dockPanel,
            handlePointerMove,
            isSimpleWindow,
            moveFloatingWindow,
            simplePanelId,
            releasePointerCapture,
        ],
    );

    useEffect(() => {
        handlePointerMoveRef.current = handlePointerMove;
        handlePointerEndRef.current = handlePointerEnd;

        handleResizePointerMoveRef.current = handleResizePointerMove;
        handleResizePointerUpRef.current = handleResizePointerUp;

        cancelHeaderHideTimeoutRef.current = cancelHeaderHideTimeout;
        clearDockPreviewRef.current = clearDockPreview;
    }, [
        handlePointerMove,
        handlePointerEnd,
        handleResizePointerMove,
        handleResizePointerUp,
        cancelHeaderHideTimeout,
        clearDockPreview,
    ]);

    /*
     * Ha a komponens megszűnik drag közben, a globális
     * eseménykezelőket és a függőben lévő frame-et is
     * eltávolítjuk.
     */
    useEffect(() => {
        const windowElement = windowRef.current;
        return () => {
            window.removeEventListener(
                "pointermove",
                handlePointerMoveRef.current,
            );

            const handlePointerEnd = handlePointerEndRef.current;

            if (handlePointerEnd) {
                window.removeEventListener("pointerup", handlePointerEnd);
                window.removeEventListener("pointercancel", handlePointerEnd);
            }

            window.removeEventListener(
                "pointermove",
                handleResizePointerMoveRef.current,
            );

            const handleResizePointerUp =
                handleResizePointerUpRef.current;

            window.removeEventListener(
                "pointerup",
                handleResizePointerUp,
            );

            window.removeEventListener(
                "pointercancel",
                handleResizePointerUp,
            );

            // Fejléc húzásakor létrejött pointer capture felszabadítása.
            const dragPointerId =
                dragRef.current.pointerId ??
                pendingDragRef.current?.pointerId ??
                null;

            if (dragPointerId !== null) {
                releasePointerCapture(dragPointerId);
            }

            // Átméretezéskor létrejött pointer capture felszabadítása.
            const resizePointerId = resizeRef.current.pointerId;

            if (
                resizePointerId !== null &&
                windowElement?.hasPointerCapture(resizePointerId)
            ) {
                windowElement.releasePointerCapture(resizePointerId);
            }

            if (rafRef.current !== null) {
                cancelAnimationFrame(rafRef.current);
                rafRef.current = null;
            }

            if (resizeRafRef.current !== null) {
                cancelAnimationFrame(resizeRafRef.current);
                resizeRafRef.current = null;
            }
            if (
                dockPreviewTimeoutRef.current !== null ||
                isPreviewVisibleRef.current
            ) {
                clearDockPreviewRef.current();
            }
            lastPreviewRef.current = null;
            resizeRef.current = INITIAL_RESIZE_STATE;
            nextResizePlacementRef.current = null;
            dragRef.current = INITIAL_DRAG_STATE;
            pendingDragRef.current = null;
            nextPositionRef.current = null;
            cancelHeaderHideTimeoutRef.current?.();
        };
    },
        [releasePointerCapture]
    );

    const isResizeHandleHighlighted = (
        direction: FloatingWindowResizeDirection,
    ): boolean => {
        const activeDirection =
            resizeRef.current.direction ?? hoveredResizeDirection;

        if (!activeDirection) {
            return false;
        }

        return (
            direction === activeDirection ||
            (
                direction.length === 1 &&
                activeDirection.includes(direction)
            )
        );
    };

    const handleResizePointerDown = useCallback(
        (
            event: ReactPointerEvent<HTMLDivElement>,
            direction: FloatingWindowResizeDirection,
        ) => {
            // Maximalizált ablakot nem lehet
            if (nodeRef.current.isMaximized) {
                return;
            }
            if (event.button !== 0) {
                return;
            }

            event.preventDefault();
            event.stopPropagation();

            // Nem indítható egyszerre mozgatás és átméretezés.
            if (dragRef.current.isDragging) {
                return;
            }

            // Korábbi resize állapot kizárása.
            if (resizeRef.current.direction !== null) {
                return;
            }

            activateFloatingWindow(nodeRef.current.id);

            if (lastPreviewRef.current !== null) {
                clearDockPreview();
            }

            const currentNode = nodeRef.current;

            resizeRef.current = {
                direction,
                startPointerX: event.clientX,
                startPointerY: event.clientY,
                startPlacement: {
                    x: currentNode.x,
                    y: currentNode.y,
                    width: currentNode.width,
                    height: currentNode.height,
                },
                pointerId: event.pointerId,
            };

            windowRef.current?.setPointerCapture(event.pointerId);

            window.addEventListener(
                "pointermove",
                handleResizePointerMove,
            );

            window.addEventListener(
                "pointerup",
                handleResizePointerUp,
            );

            window.addEventListener(
                "pointercancel",
                handleResizePointerUp,
            );
        },
        [
            activateFloatingWindow,
            clearDockPreview,
            handleResizePointerMove,
            handleResizePointerUp,
        ],
    );

    const handleHeaderPointerDown = useCallback(
        (event: ReactPointerEvent<HTMLDivElement>) => {
            // A fejléc gombjai ne indítsanak ablakmozgatást.
            if (
                (event.target as HTMLElement).closest("button")
            ) {
                return;
            }

            if (event.button !== 0) {
                return;
            }

            /*
             * A második kattintás már a dupla kattintás része.
             * Nem indítunk új drag műveletet.
             */
            if (event.detail >= 2) {
                pendingDragRef.current = null;
                return;
            }

            event.preventDefault();
            event.stopPropagation();

            activateFloatingWindow(nodeRef.current.id);

            showWindowHeader();

            if (!isSimpleWindow && lastPreviewRef.current !== null) {
                clearDockPreview();
            }

            const currentNode = nodeRef.current;

            /*
             * Maximalizált ablak:
             * egyelőre csak függőben lévő drag állapotot rögzítünk.
             */
            if (currentNode.isMaximized) {
                pendingDragRef.current = {
                    startPointerX: event.clientX,
                    startPointerY: event.clientY,
                    pointerId: event.pointerId,
                };
            } else {
                /*
                 * Normál ablak:
                 * a jelenlegi drag működés változatlan.
                 */
                dragRef.current = {
                    startPointerX: event.clientX,
                    startPointerY: event.clientY,
                    startX: currentNode.x,
                    startY: currentNode.y,
                    isDragging: true,
                    pointerId: event.pointerId,
                };
            }

            event.currentTarget.setPointerCapture(event.pointerId);

            pointerCaptureElementRef.current = event.currentTarget;

            window.addEventListener(
                "pointermove",
                handlePointerMove,
            );

            window.addEventListener(
                "pointerup",
                handlePointerEnd,
            );

            window.addEventListener(
                "pointercancel",
                handlePointerEnd,
            );
        },
        [
            activateFloatingWindow,
            clearDockPreview,
            handlePointerMove,
            handlePointerEnd,
            isSimpleWindow,
            showWindowHeader,
        ],
    );

    /*
     * A fejléc megjelenik a felső szél közelében.
     * Ha a kurzor már a fejlécen van, nem rejtjük el,
     * amikor kissé lejjebb mozdul.
     */
    const handleWindowPointerMove = useCallback(
        (event: ReactPointerEvent<HTMLDivElement>) => {

            if (isHeaderSuppressedRef.current) {
                return;
            }

            if (dragRef.current.isDragging) {
                showWindowHeader();
                return;
            }

            const rect = event.currentTarget.getBoundingClientRect();
            const distanceFromTop = event.clientY - rect.top;

            if (distanceFromTop <= HEADER_EDGE_THRESHOLD) {
                showWindowHeader();
            }
        },
        [showWindowHeader],

    );

    const handleWindowPointerLeave = useCallback(() => {
        if (
            dragRef.current.isDragging ||
            resizeRef.current.direction !== null
        ) {
            return;
        }

        scheduleHeaderHide();
    }, [scheduleHeaderHide]);


    return (
        <div
            ref={windowRef}
            className={[
                "absolute overflow-hidden rounded-md border",
                "transition-[border-color,box-shadow] duration-150",
                isActive
                    ? "border-green-400/70 shadow-[0_0_12px_rgba(34,211,238,0.16)]"
                    : "border-slate-700/70 shadow-lg",
            ].join(" ")}
            style={{
                left: node.x,
                top: node.y,
                width: node.width,
                height: node.height,
                zIndex: node.zIndex,
            }}
            onPointerDown={() => {
                activateFloatingWindow(node.id);
            }}
            onPointerMove={handleWindowPointerMove}
            onPointerLeave={handleWindowPointerLeave}
        >

            <TabDragContext.Provider value={handleTabDragChange}>
                <div className="h-full w-full p-2">
                    <LayoutRenderer
                        node={node.root}
                        canUndock={canUndock}
                    />
                </div>
            </TabDragContext.Provider>

            {!node.isMaximized && RESIZE_HANDLES.map(({ direction, className }) => {
                const isHighlighted =
                    isResizeHandleHighlighted(direction);

                return (
                    <div
                        key={direction}
                        className={[
                            "absolute z-30",
                            className,
                            "transition-colors duration-100",
                            isHighlighted
                                ? "bg-cyan-400/80 shadow-[0_0_8px_rgba(34,211,238,0.7)]"
                                : "bg-transparent hover:bg-cyan-400/40",
                        ].join(" ")}
                        onPointerEnter={() => {
                            if (resizeRef.current.direction === null) {
                                setHoveredResizeDirection(direction);
                            }
                        }}
                        onPointerLeave={() => {
                            if (resizeRef.current.direction === null) {
                                setHoveredResizeDirection(null);
                            }
                        }}
                        onPointerDown={(event) => {
                            handleResizePointerDown(event, direction);
                            setHoveredResizeDirection(direction);
                        }}
                    />
                );
            })}

            {/*
         * A fejléc abszolút pozicionált, ezért nem vesz el
         * helyet a paneltartalomtól.
         */}
            <FloatingWindowHeader
                isSimpleWindow={isSimpleWindow}
                isVisible={isHeaderVisible}
                isMaximized={isMaximized}
                onShow={showWindowHeader}
                onHide={scheduleHeaderHide}
                onPointerDown={handleHeaderPointerDown}
                onClose={() => closeFloatingWindow(node.id)}
                onToggleMaximize={handleToggleMaximize}
            />
        </div>
    );

});
