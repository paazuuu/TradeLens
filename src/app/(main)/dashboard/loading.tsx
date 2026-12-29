import { Skeleton } from "@/components/ui/skeleton";

export default function Loading() {
  return (
    <div aria-busy="true" className="flex flex-col gap-3">
      <div className="border-primary border-b-2">
        <Skeleton className="h-7 w-36" />
      </div>
      <Skeleton className="h-4 w-full max-w-md" />
      <Skeleton className="h-16" />
      <Skeleton className="h-96" />
    </div>
  );
}
