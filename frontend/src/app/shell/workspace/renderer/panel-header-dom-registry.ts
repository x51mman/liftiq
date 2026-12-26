import type {
    PanelId,
} from "../model";

const panelHeaderElements =
    new Map<PanelId, HTMLElement>();

export function registerPanelHeaderElement(
    panelId: PanelId,
    element: HTMLElement,
): void {
    panelHeaderElements.set(
        panelId,
        element,
    );
}

export function unregisterPanelHeaderElement(
    panelId: PanelId,
    element: HTMLElement,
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
    if (panelHeaderElements.get(panelId) === element) {
        panelHeaderElements.delete(panelId);
    }
}

export function getPanelHeaderElement(
    panelId: PanelId,
): HTMLElement | null {
    return (
        panelHeaderElements.get(panelId)
        ?? null
    );
}