type Rect = {
    left: number;
    top: number;
    height: number;
};

export function calculateTabInsertionMarker(
    insertionIndex: number,
    tabElements: HTMLElement[],
): Rect | null {
    if (tabElements.length === 0) {
        return null;
    }

    const index = Math.max(
        0,
        Math.min(insertionIndex, tabElements.length),
    );

    const referenceElement =
        index < tabElements.length
            ? tabElements[index]
            : tabElements[tabElements.length - 1];

    const rect =
        referenceElement.getBoundingClientRect();

    const left =
        index < tabElements.length
            ? rect.left
            : rect.right;

    return {
        left,
        top: rect.top,
        height: rect.height,
    };
}