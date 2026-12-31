import { useEffect, useRef } from "react";

import type { PanelId } from "../model";

import {
    registerTabHeaderElement,
    unregisterTabHeaderElement,
} from "./tab-header-dom-registry";

type Props = {
    panelId: PanelId;
    children: React.ReactNode;
    shiftX?: number;
    isShifting?: boolean;
};

export function TabHeaderItem({
    panelId,
    children,
    shiftX = 0,
    isShifting = false,
}: Props) {

    const ref =
        useRef<HTMLDivElement>(
            null,
        );

    useEffect(() => {

        const element = ref.current;

        if (!element) {
            return;
        }

        registerTabHeaderElement(panelId, element);

        return () => {
            unregisterTabHeaderElement(panelId, element);
        };

    }, [
        panelId,
    ]);

    return (
        <div
            ref={ref}
            style={{
                transform: `translateX(${shiftX}px)`,
            }}
            className={`
                flex
                shrink-0
                items-center
                whitespace-nowrap
                ${isShifting ? "transition-transform duration-150 ease-out" : ""}
            `}
        >
            {children}
        </div >
    );
}