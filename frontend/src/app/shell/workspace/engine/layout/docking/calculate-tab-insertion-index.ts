export function calculateTabInsertionIndex(
    clientX: number,
    tabElements: HTMLElement[],
): number {
    for (
        let index = 0;
        index < tabElements.length;
        index++
    ) {
        const rect =
            tabElements[index].getBoundingClientRect();

        const midpoint =
            rect.left + rect.width / 2;

        if (clientX < midpoint) {
            return index;
        }
    }

    return tabElements.length;
}