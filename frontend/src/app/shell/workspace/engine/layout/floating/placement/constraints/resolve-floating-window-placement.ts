import type {
    FloatingWindowPlacement,
} from "../floating-window-placement.types";

import {
    FLOATING_WINDOW_CONSTRAINTS,
} from "./floating-window-constraints";

type ViewportSize = {
    width: number;
    height: number;
};

function clamp(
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

export function resolveFloatingWindowPlacement(
    placement: FloatingWindowPlacement,
    viewport: ViewportSize,
): FloatingWindowPlacement {
    const {
        minHeaderVisibleWidth,
        headerHeight,
        headerTopOffset,
        headerHorizontalInset,
    } = FLOATING_WINDOW_CONSTRAINTS.visibility;

    // A fejléc tényleges szélessége.
    const headerWidth = Math.max(
        0,
        placement.width - headerHorizontalInset * 2,
    );

    // A láthatósági követelmény nem lehet
    // nagyobb a fejléc vagy a viewport méreténél.
    const minVisibleWidth = Math.min(
        minHeaderVisibleWidth,
        headerWidth,
        viewport.width,
    );

    // Vízszintes korlátozás.
    const minX =
        minVisibleWidth -
        placement.width +
        headerHorizontalInset;

    const maxX =
        viewport.width -
        minVisibleWidth -
        headerHorizontalInset;

    const x = clamp(
        placement.x,
        minX,
        maxX,
    );

    // Függőleges korlátozás.
    // A fejléc a window tetejétől headerTopOffset
    // távolságra kezdődik.
    const minY = -headerTopOffset;

    const maxY =
        viewport.height -
        headerTopOffset -
        headerHeight;

    // Ha a viewport kisebb a fejlécnél,
    // a fejléc felső szélét a viewport tetejéhez igazítjuk.
    const y = clamp(
        placement.y,
        minY,
        maxY,
    );

    return {
        ...placement,
        x,
        y,
    };
}