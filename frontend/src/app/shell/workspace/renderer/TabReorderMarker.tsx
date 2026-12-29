import { useEffect, useState } from "react";

import type { PanelId } from "../model";

import { getTabHeaderElement } from "./tab-header-dom-registry";
import { calculateTabInsertionMarker } from "./calculate-tab-insertion-marker";

type Props = {
    panelIds: PanelId[];
    insertionIndex: number | null;
};

export function TabReorderMarker({
    panelIds,
    insertionIndex,
}: Props) {
    const [marker, setMarker] = useState<{
        left: number;
        top: number;
        height: number;
    } | null>(null);

    useEffect(() => {
        if (insertionIndex === null) {
            setMarker(null);
            return;
        }

        const elements = panelIds.map(
            (panelId) => getTabHeaderElement(panelId),
        );

        if (
            elements.length === 0 ||
            !elements.every(
                (element): element is HTMLElement =>
                    element !== null,
            )
        ) {
            setMarker(null);
            return;
        }

        setMarker(
            calculateTabInsertionMarker(
                insertionIndex,
                elements,
            ),
        );
    }, [panelIds, insertionIndex]);

    if (!marker) {
        return null;
    }

    return (
        <div
            className="
                fixed
                pointer-events-none
                z-[9999]
                w-[5px]
                rounded-full
                bg-cyan-400
                shadow-[0_0_8px_rgba(34,211,238,0.9)]
                transition-[left,top,height]
                duration-100
                ease-out
            "
            style={{
                left: marker.left - 1.5,
                top: marker.top,
                height: marker.height,
            }}
        />
    );
}