import { cva } from "class-variance-authority"
import { cn } from "@/lib/utils"
import type { SpinnerProps } from "./spinner.types"

const spinnerVariants = cva("inline-flex shrink-0", {
  variants: {
    size: {
      sm: "size-4",
      md: "size-5",
      lg: "size-6",
    },
  },
  defaultVariants: {
    size: "md",
  },
})

export function Spinner({
  className,
  size = "md",
  label = "Loading",
  ref,
  ...props
}: SpinnerProps) {
  const hasLabel = label.length > 0

  return (
    <span
      ref={ref}
      {...props}
      data-slot="spinner"
      role={hasLabel ? "status" : undefined}
      className={cn(spinnerVariants({ size }), className)}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className="size-full motion-safe:animate-spin"
      >
        <circle
          cx="12"
          cy="12"
          r="9"
          stroke="currentColor"
          strokeWidth="2.5"
          className="opacity-25"
        />
        <path
          d="M21 12a9 9 0 0 1-9 9"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
      {hasLabel ? <span className="sr-only">{label}</span> : null}
    </span>
  )
}
