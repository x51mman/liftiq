type Props = {
    children: React.ReactNode;
};

export function TabsHeader({
    children,
}: Props) {
    return (
        <div
            className="
                flex
                h-10
                shrink-0
                border-b
                border-cyan-500/20
            "
        >
            {children}
        </div>
    );
}