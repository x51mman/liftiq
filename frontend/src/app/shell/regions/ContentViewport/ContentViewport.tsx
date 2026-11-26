import type { ReactNode } from "react";

type Props = {
    children: ReactNode;
};

export function ContentViewport({
    children,
}: Props) {
    return (
        <main
            className="
                relative
                flex-1
                min-w-0
                min-h-0
                overflow-hidden
            "
        >
            {children}
        </main>
    );
}