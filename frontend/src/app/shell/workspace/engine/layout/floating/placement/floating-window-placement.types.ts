export interface FloatingWindowPlacement {
    x: number;
    y: number;
    width: number;
    height: number;
}

export interface FloatingWindowPlacementContext {
    viewport: {
        width: number;
        height: number;
    };

    sourceWindow?: FloatingWindowPlacement;
}