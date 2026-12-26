import type {
    PanelId,
} from "../model";

const tabHeaderElements =
    new Map<PanelId, HTMLElement>();

export function registerTabHeaderElement(
    panelId: PanelId,
    element: HTMLElement,
): void {
    tabHeaderElements.set(
        panelId,
        element,
    );
}

export function unregisterTabHeaderElement(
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
    if (tabHeaderElements.get(panelId) === element) {
        tabHeaderElements.delete(panelId);
    }
}

export function getTabHeaderElement(
    panelId: PanelId,
): HTMLElement | null {
    return (
        tabHeaderElements.get(panelId)
        ?? null
    );
}