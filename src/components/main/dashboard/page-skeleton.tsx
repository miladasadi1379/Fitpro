export function PageSkeleton() {
    return (
        <div className="space-y-6" aria-hidden>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[0, 1, 2].map((item) => (
                    <div
                        key={item}
                        className="dash-card h-24 rounded-2xl animate-pulse"
                    />
                ))}
            </div>
            <div className="dash-card h-56 rounded-2xl animate-pulse" />
            <div className="dash-card h-40 rounded-2xl animate-pulse" />
        </div>
    );
}
