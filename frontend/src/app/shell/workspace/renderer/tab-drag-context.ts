import { createContext } from "react";

export const TabDragContext = createContext<
    (isDragging: boolean) => void
>(() => { });