import { Separator as SeparatorPrimitive } from "@base-ui/react/separator"
import { cn } from "@/lib/utils"
import type { SeparatorProps } from "./separator.types"

export function Separator({
  className,
  orientation = "horizontal",
  decorative = true,
  ref,
  ...props
}: SeparatorProps) {
  return (
    <SeparatorPrimitive
      ref={ref}
      data-slot="separator"
      orientation={orientation}
      className={cn(
        "shrink-0 bg-border",
        orientation === "vertical" ? "h-full w-px self-stretch" : "h-px w-full",
        className,
      )}
      {...props}
      {...(decorative
        ? { role: "none" as const, "aria-orientation": undefined }
        : {})}
    />
  )
}
