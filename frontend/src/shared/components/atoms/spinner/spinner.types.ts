import type { ComponentProps } from "react"

export type SpinnerSize = "sm" | "md" | "lg"

export type SpinnerProps = Omit<ComponentProps<"span">, "children"> & {
  size?: SpinnerSize
  /**
   * Accessible name announced to assistive tech.
   * Pass an empty string when the spinner is decorative.
   */
  label?: string
}
