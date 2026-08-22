export function SkeletonLine({ width = 'w-80' }: { width?: 'w-40' | 'w-60' | 'w-80' }) {
  return <div className={`skeleton skeleton-line ${width}`} />;
}

export function SkeletonRow() {
  return (
    <div className="skeleton-row">
      <div className="skeleton skeleton-thumb" />
      <div className="sk-main">
        <SkeletonLine width="w-40" />
        <SkeletonLine width="w-80" />
        <SkeletonLine width="w-60" />
      </div>
    </div>
  );
}
