import {
    useEffect,
    useRef,
} from "react";

import type {
    PanelId,
} from "../model";

import {
    registerTabHeaderElement,
    unregisterTabHeaderElement,
} from "./tab-header-dom-registry";

type Props = {
    panelId: PanelId;
    children: React.ReactNode;
};

export function TabHeaderItem({
    panelId,
    children,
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
            className="
                flex
                shrink-0
                items-center
                whitespace-nowrap
            "
        >
            {children}
        </div>
    );
}