import type { SeparatorProps as SeparatorPrimitiveProps } from "@base-ui/react/separator"

export type SeparatorProps = Omit<SeparatorPrimitiveProps, "className"> & {
  className?: string
  decorative?: boolean
}
