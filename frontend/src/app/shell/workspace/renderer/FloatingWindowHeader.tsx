import {
    useCallback,
    useEffect,
    useRef,
} from "react";

import type { PointerEvent as ReactPointerEvent } from "react";

type Props = {
    isSimpleWindow: boolean;
    isVisible: boolean;
    onShow: () => void;
    onHide: () => void;
    onPointerDown: (
        event: ReactPointerEvent<HTMLDivElement>,
    ) => void;
    onClose: () => void;
};

const HIDE_DELAY_MS = 400;

export function FloatingWindowHeader({
    isSimpleWindow,
    isVisible,
    onShow,
    onHide,
    onPointerDown,
    onClose,
}: Props) {
    const hideTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
        null,
    );

    const cancelHideTimeout = useCallback(() => {
        if (hideTimeoutRef.current !== null) {
            clearTimeout(hideTimeoutRef.current);
            hideTimeoutRef.current = null;
        }
    }, []);

    const scheduleHide = useCallback(() => {
        cancelHideTimeout();

        hideTimeoutRef.current = setTimeout(() => {
            hideTimeoutRef.current = null;
            onHide();
        }, HIDE_DELAY_MS);
    }, [cancelHideTimeout, onHide]);

    const handlePointerEnter = useCallback(() => {
        cancelHideTimeout();
        onShow();
    }, [cancelHideTimeout, onShow]);

    const handlePointerLeave = useCallback(() => {
        scheduleHide();
    }, [scheduleHide]);

    useEffect(() => {
        return () => {
            cancelHideTimeout();
        };
    }, [cancelHideTimeout]);

    return (
        <div
            className={[
                "absolute",
                "inset-x-3",
                "top-2",
                "z-50",
                "flex",
                "h-11",
                "items-center",
                "justify-between",
                "rounded-xl",
                "border",
                "border-slate-500/40",
                "bg-gradient-to-b",
                "from-slate-700/95",
                "via-slate-900/98",
                "to-slate-950",
                "px-3",
                "backdrop-blur-xl",
                "shadow-[0_12px_30px_rgba(0,0,0,0.65),0_4px_10px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.14),inset_0_-1px_0_rgba(0,0,0,0.8)]",
                "transition-[opacity,transform,border-color,box-shadow]",
                "duration-200",
                "ease-out",
                isVisible
                    ? "translate-y-0 scale-100 opacity-100 border-cyan-400/30 shadow-[0_12px_30px_rgba(0,0,0,0.65),0_0_18px_rgba(34,211,238,0.10),inset_0_1px_0_rgba(255,255,255,0.14)] pointer-events-auto"
                    : "-translate-y-2 scale-[0.98] opacity-0 pointer-events-none",
            ].join(" ")}
            onPointerDown={onPointerDown}
            onPointerEnter={handlePointerEnter}
            onPointerLeave={handlePointerLeave}
        >
            {/* Finom felső fényvisszaverődés */}
            <div
                className="
                    pointer-events-none
                    absolute
                    inset-x-4
                    top-0
                    h-px
                    bg-gradient-to-r
                    from-transparent
                    via-cyan-100/40
                    to-transparent
                "
            />

            {/* Bal oldali azonosító */}
            <div className="flex min-w-0 flex-1 items-center gap-3">
                <div
                    className="
                        relative
                        flex
                        h-6
                        w-6
                        shrink-0
                        items-center
                        justify-center
                        rounded-md
                        border
                        border-cyan-400/30
                        bg-slate-950
                        shadow-[inset_0_1px_3px_rgba(0,0,0,0.9),0_0_8px_rgba(34,211,238,0.12)]
                    "
                >
                    <span
                        className="
                            h-1.5
                            w-1.5
                            rounded-full
                            bg-cyan-400
                            shadow-[0_0_8px_rgba(34,211,238,0.9)]
                        "
                    />
                </div>

                <div className="flex min-w-0 flex-col justify-center">
                    <span
                        className="
                            select-none
                            truncate
                            text-[10px]
                            font-semibold
                            uppercase
                            tracking-[0.2em]
                            text-slate-100/90
                        "
                    >
                        {isSimpleWindow
                            ? "Floating Panel"
                            : "Floating Workspace"}
                    </span>

                    <span
                        className="
                            select-none
                            text-[8px]
                            font-medium
                            uppercase
                            tracking-[0.16em]
                            text-cyan-400/50
                        "
                    >
                        LiftIQ Workspace
                    </span>
                </div>
            </div>

            {/* Jobb oldali vezérlőgombok */}
            <div className="flex items-center gap-1.5">
                <button
                    type="button"
                    aria-label="Close floating window"
                    title="Close window"
                    className="
                        group
                        flex
                        h-8
                        w-8
                        shrink-0
                        items-center
                        justify-center
                        rounded-lg
                        border
                        border-slate-500/40
                        bg-gradient-to-b
                        from-slate-600/80
                        to-slate-900
                        text-slate-300
                        shadow-[0_3px_5px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.12),inset_0_-1px_0_rgba(0,0,0,0.7)]
                        transition-all
                        duration-150
                        hover:border-red-400/50
                        hover:from-red-500/30
                        hover:to-red-950/80
                        hover:text-red-200
                        hover:shadow-[0_0_12px_rgba(239,68,68,0.18),inset_0_1px_0_rgba(255,255,255,0.12)]
                        active:translate-y-px
                        active:shadow-[inset_0_2px_5px_rgba(0,0,0,0.7)]
                    "
                    onPointerDown={(event) => {
                        event.stopPropagation();
                    }}
                    onClick={(event) => {
                        event.stopPropagation();
                        onClose();
                    }}
                >
                    <span className="text-lg leading-none transition-transform duration-150 group-hover:scale-110">
                        ×
                    </span>
                </button>
            </div>
        </div>
    );
}