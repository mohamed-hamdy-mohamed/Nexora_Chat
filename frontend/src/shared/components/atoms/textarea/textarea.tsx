import { cva } from "class-variance-authority"
import { cn } from "@/lib/utils"
import type { TextareaProps } from "./textarea.types"

const textareaVariants = cva(
  "w-full min-w-0 resize-y rounded-lg border border-input bg-surface leading-6 text-foreground shadow-xs placeholder:text-muted-foreground motion-safe:transition-colors motion-safe:duration-[var(--motion-fast)] motion-safe:ease-[var(--motion-ease)] disabled:cursor-not-allowed disabled:opacity-50 read-only:bg-muted aria-invalid:border-destructive aria-invalid:focus-visible:outline-destructive",
  {
    variants: {
      size: {
        sm: "min-h-20 px-2.5 py-1.5 text-sm",
        md: "min-h-24 px-3 py-2 text-base",
        lg: "min-h-32 px-3.5 py-2.5 text-base",
      },
    },
    defaultVariants: {
      size: "md",
    },
  },
)

export function Textarea({
  className,
  size = "md",
  ref,
  ...props
}: TextareaProps) {
  return (
    <textarea
      ref={ref}
      data-slot="textarea"
      className={cn(textareaVariants({ size }), className)}
      {...props}
    />
  )
}
