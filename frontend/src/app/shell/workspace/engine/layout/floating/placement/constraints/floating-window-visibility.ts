import {
    FLOATING_WINDOW_CONSTRAINTS,
} from "./floating-window-constraints";

import type {
    FloatingWindowPlacementContext,
} from "../floating-window-placement.types";

export type FloatingWindowVisibilityBounds = {
    minVisibleWidth: number;
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
};

export function clamp(
    value: number,
    min: number,
    max: number,
): number {
    // Elfajult intervallum esetén a minimumot választjuk.
    if (min > max) {
        return min;
    }

    return Math.min(
        Math.max(value, min),
        max,
    );
}

/**
 * A legszigorúbb láthatósági követelmény,
 * függetlenül az aktuális ablak szélességétől.
 *
 * A resize során használjuk, ahol a minimális
 * ablakméret biztosítja a szükséges fejlécszélességet.
 */
export function getMaxMinVisibleWidth(
    viewport: FloatingWindowPlacementContext["viewport"],
): number {
    return Math.min(
        FLOATING_WINDOW_CONSTRAINTS.visibility.minHeaderVisibleWidth,
        viewport.width,
    );
}

/**
 * Egy adott szélességű ablakhoz tartozó
 * láthatósági korlátok.
 *
 * Ez az egyetlen hely, ahol a fejléc-láthatóság
 * képletei szerepelnek.
 */
export function getFloatingWindowVisibilityBounds(
    width: number,
    viewport: FloatingWindowPlacementContext["viewport"],
): FloatingWindowVisibilityBounds {
    const {
        minHeaderVisibleWidth,
        headerHeight,
        headerTopOffset,
        headerHorizontalInset,
    } = FLOATING_WINDOW_CONSTRAINTS.visibility;

    // A fejléc tényleges szélessége.
    const headerWidth = Math.max(
        0,
        width - headerHorizontalInset * 2,
    );

    // A láthatósági követelmény nem lehet
    // nagyobb a fejléc vagy a viewport méreténél.
    const minVisibleWidth = Math.min(
        minHeaderVisibleWidth,
        headerWidth,
        viewport.width,
    );

    // Vízszintes korlátozás:
    // a fejlécből legalább minVisibleWidth
    // maradjon a viewporton belül.
    const minX =
        minVisibleWidth -
        width +
        headerHorizontalInset;

    const maxX =
        viewport.width -
        minVisibleWidth -
        headerHorizontalInset;

    // Függőleges korlátozás:
    // a fejléc teteje ne menjen a viewport fölé,
    // az alja ne menjen a viewport alá.
    const minY = -headerTopOffset;

    const maxY =
        viewport.height -
        headerTopOffset -
        headerHeight;

    return {
        minVisibleWidth,
        minX,
        maxX,
        minY,
        maxY,
    };
}