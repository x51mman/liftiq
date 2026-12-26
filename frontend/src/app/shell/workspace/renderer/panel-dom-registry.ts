import type {
    PanelId,
} from "../model";

const panelElements =
    new Map<
        PanelId,
        HTMLDivElement
    >();

export function registerPanelElement(
    panelId: PanelId,
    element: HTMLDivElement,
): void {
    panelElements.set(
        panelId,
        element,
    );
}

export function unregisterPanelElement(
    panelId: PanelId,
    element: HTMLDivElement,
): void {
    /*
     * Csak akkor törlünk, ha még mindig ez az elem
     * van regisztrálva ehhez a panelhez.
     *
     * Áthelyezéskor az új elem már regisztrálhatott,
     * miközben a régi komponens még nem iratkozott le.
     * Ilyenkor a régi leiratkozása nem törölheti
     * az új regisztrációt.
     */
    if (panelElements.get(panelId) === element) {
        panelElements.delete(panelId);
    }
}

export function getPanelElement(
    panelId: PanelId,
): HTMLDivElement | null {
    return (
        panelElements.get(panelId)
        ?? null
    );
}

export function getRegisteredPanels(): ReadonlyMap<
    PanelId,
    HTMLDivElement
> {
    return panelElements;
}