export function calculateTabShiftX(
    remainingIndex: number,
    sourceIndex: number,
    insertionIndex: number,
    sourceWidth: number,
): number {

    // A húzott tabot jobbra helyezzük.
    if (insertionIndex > sourceIndex) {

        const shouldShiftLeft =
            remainingIndex >= sourceIndex &&
            remainingIndex < insertionIndex;

        return shouldShiftLeft ? -sourceWidth : 0;
    }

    // A húzott tabot balra helyezzük.
    const shouldShiftRight =
        remainingIndex >= insertionIndex &&
        remainingIndex < sourceIndex;

    return shouldShiftRight ? sourceWidth : 0;
}