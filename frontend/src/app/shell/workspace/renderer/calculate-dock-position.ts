import type {
    DockPreviewPosition,
} from "../model";

export function calculateDockPosition(
    rect: DOMRect,
    x: number,
    y: number,
): DockPreviewPosition | null {
    const localX = x - rect.left;
    const localY = y - rect.top;

    const width = rect.width;
    const height = rect.height;

    if (
        localX < 0 ||
        localX > width ||
        localY < 0 ||
        localY > height
    ) {
        return null;
    }

    const edgeX = Math.min(
        Math.max(width * 0.2, 24),
        80,
        width * 0.4,
    );

    const edgeY = Math.min(
        Math.max(height * 0.2, 24),
        80,
        height * 0.4,
    );

    const inLeft = localX <= edgeX;
    const inRight = localX >= width - edgeX;
    const inTop = localY <= edgeY;
    const inBottom = localY >= height - edgeY;

    if (
        !inLeft &&
        !inRight &&
        !inTop &&
        !inBottom
    ) {
        return null;
    }

    let position: DockPreviewPosition | null = null;
    let closestDistance = Infinity;

    if (inLeft && localX < closestDistance) {
        position = "left";
        closestDistance = localX;
    }

    if (inRight && width - localX < closestDistance) {
        position = "right";
        closestDistance = width - localX;
    }

    if (inTop && localY < closestDistance) {
        position = "top";
        closestDistance = localY;
    }

    if (inBottom && height - localY < closestDistance) {
        position = "bottom";
        closestDistance = height - localY;
    }

    return position;
}