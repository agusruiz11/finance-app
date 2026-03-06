export function Skeleton({ className = '' }) {
  return (
    <div className={`animate-pulse bg-neutral-200 dark:bg-neutral-800 rounded-lg ${className}`} />
  )
}

export function SkeletonRow() {
  return (
    <div className="flex items-center gap-3 p-3">
      <Skeleton className="w-16 h-6" />
      <Skeleton className="flex-1 h-4" />
      <Skeleton className="w-12 h-6" />
      <Skeleton className="w-20 h-5" />
    </div>
  )
}

export function SkeletonCard() {
  return (
    <div className="p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 space-y-3">
      <Skeleton className="w-1/3 h-5" />
      <Skeleton className="w-full h-4" />
      <Skeleton className="w-2/3 h-4" />
    </div>
  )
}
