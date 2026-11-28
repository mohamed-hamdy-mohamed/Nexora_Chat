import { Input as InputPrimitive } from "@base-ui/react/input"
import { cva } from "class-variance-authority"
import { cn } from "@/lib/utils"
import type { InputProps } from "./input.types"

const inputVariants = cva(
  "w-full min-w-0 rounded-lg border border-input bg-surface text-foreground shadow-xs placeholder:text-muted-foreground motion-safe:transition-colors motion-safe:duration-[var(--motion-fast)] motion-safe:ease-[var(--motion-ease)] disabled:cursor-not-allowed disabled:opacity-50 data-disabled:cursor-not-allowed data-disabled:opacity-50 read-only:bg-muted aria-invalid:border-destructive data-invalid:border-destructive aria-invalid:focus-visible:outline-destructive file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground",
  {
    variants: {
      size: {
        sm: "h-8 px-2.5 text-sm",
        md: "h-10 px-3 text-base",
        lg: "h-11 px-3.5 text-base",
      },
    },
    defaultVariants: {
      size: "md",
    },
  },
)

export function Input({
  className,
  size = "md",
  ref,
  ...props
}: InputProps) {
  return (
    <InputPrimitive
      ref={ref}
      data-slot="input"
      className={cn(inputVariants({ size }), className)}
      {...props}
    />
  )
}
