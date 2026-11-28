import { cn } from "@/lib/utils"
import type { SkeletonProps } from "./skeleton.types"

export function Skeleton({ className, ref, ...props }: SkeletonProps) {
  return (
    <div
      ref={ref}
      {...props}
      data-slot="skeleton"
      aria-hidden="true"
      className={cn(
        "rounded-md bg-foreground/10 motion-safe:animate-pulse",
        className,
      )}
    />
  )
}
