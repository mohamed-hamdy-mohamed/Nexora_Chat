import type { ComponentProps } from "react"

export type BadgeVariant =
  | "primary"
  | "secondary"
  | "muted"
  | "outline"
  | "destructive"

export type BadgeProps = ComponentProps<"span"> & {
  variant?: BadgeVariant
}
