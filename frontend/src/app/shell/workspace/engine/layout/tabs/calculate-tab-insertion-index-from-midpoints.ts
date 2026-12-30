export function calculateTabInsertionIndexFromMidpoints(
    clientX: number,
    midpoints: number[],
): number {
    const index = midpoints.findIndex(
        midpoint => clientX < midpoint,
    );

    return index === -1
        ? midpoints.length
        : index;
}