import type { ComponentProps } from "react"

export type TextareaSize = "sm" | "md" | "lg"

export type TextareaProps = Omit<ComponentProps<"textarea">, "size"> & {
  size?: TextareaSize
}
