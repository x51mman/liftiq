import type { LayoutNode } from "./panel-layout.types";

import type { FloatingWindowPlacement } from "../engine";

export interface FloatingWindowModel {
    id: string;

    /**
     * Az ablakon belüli teljes panelstruktúra.
     *
     * Egyetlen panel esetén PanelNode.
     * Több panel esetén SplitNode vagy TabsNode,
     * illetve ezek tetszőleges kombinációja.
     */
    root: LayoutNode;

    x: number;
    y: number;

    width: number;
    height: number;

    zIndex: number;

    /**
     * Jelzi, hogy az ablak maximalizált állapotban van-e.
     */
    isMaximized: boolean;

    /**
     * A maximalizálás előtti ablakméret és pozíció.
     * Restore esetén ebből állítjuk vissza az ablakot.
     */
    restorePlacement: FloatingWindowPlacement | null;
}

export interface WorkspaceLayout {
    floating: FloatingWindowModel[];
}