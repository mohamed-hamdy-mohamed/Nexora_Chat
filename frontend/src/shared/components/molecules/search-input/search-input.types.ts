import type { InputProps } from "../../atoms/input"

export type SearchInputProps = Omit<InputProps, "type"> & {
  clearable?: boolean
  clearLabel?: string
  onClear?: () => void
}
