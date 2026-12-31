import { Skeleton } from '@/components/ui/Panel'

export default function Loading() {
  return (
    <div className="shell py-12" role="status" aria-label="Loading token">
      <Skeleton className="mb-8 h-20 max-w-md" />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_23.5rem]"><Skeleton className="h-96" /><Skeleton className="h-96" /></div>
    </div>
  )
}
