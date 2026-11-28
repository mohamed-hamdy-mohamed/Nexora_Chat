import type { ButtonProps as ButtonPrimitiveProps } from "@base-ui/react/button"

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "destructive"
  | "link"

export type ButtonSize = "sm" | "md" | "lg" | "icon-sm" | "icon" | "icon-lg"

export type ButtonProps = Omit<ButtonPrimitiveProps, "className"> & {
  className?: string
  variant?: ButtonVariant
  size?: ButtonSize
}
