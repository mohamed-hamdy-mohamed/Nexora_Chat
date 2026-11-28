import type { ReactNode } from "react"
import type { InputProps } from "../../atoms/input"

export type InputFieldProps = Omit<InputProps, "className"> & {
  label: ReactNode
  helperText?: ReactNode
  error?: ReactNode
  className?: string
  inputClassName?: string
  startAdornment?: ReactNode
  endAdornment?: ReactNode
}
