import type { InputFieldProps } from "../input-field"

export type PasswordFieldProps = Omit<
  InputFieldProps,
  "type" | "startAdornment" | "endAdornment"
>
