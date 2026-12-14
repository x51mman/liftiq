import {
    useEffect,
    useRef,
    type ReactNode,
} from "react";

import {
    useWorkspaceStore,
} from "../store";

type Props = {
    children: ReactNode;
};

export function WorkspaceViewport({
    children,
}: Props) {
    const viewportRef = useRef<HTMLDivElement>(null);

    const setViewportSize = useWorkspaceStore(
        state => state.setViewportSize,
    );

    useEffect(() => {
        const element = viewportRef.current;

        if (!element) {
            return;
        }

        const updateSize = () => {
            setViewportSize({
                width: element.clientWidth,
                height: element.clientHeight,
            });
        };

        // Kezdeti méret azonnali beállítása
        updateSize();

        // Méretváltozások figyelése
        const observer = new ResizeObserver(() => {
            updateSize();
        });

        observer.observe(element);

        return () => {
            observer.disconnect();
        };
    }, [setViewportSize]);

    return (
        <div
            ref={viewportRef}
            data-workspace-viewport
            className="
                relative
                h-full
                w-full
                min-h-0
                min-w-0
                overflow-hidden
            "
        >
            {children}
        </div>
    );
}