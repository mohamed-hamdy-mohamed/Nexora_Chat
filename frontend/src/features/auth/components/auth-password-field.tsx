import {
  Controller,
  type Control,
  type FieldPath,
  type FieldValues,
} from "react-hook-form"
import { PasswordField } from "@/shared/components"

type AuthPasswordFieldProps<T extends FieldValues> = {
  control: Control<T>
  name: FieldPath<T>
  label: string
  autoComplete: string
  error?: string
  disabled?: boolean
  helperText?: string
  maxLength?: number
}

export function AuthPasswordField<T extends FieldValues>({
  control,
  name,
  label,
  autoComplete,
  error,
  disabled,
  helperText,
  maxLength,
}: AuthPasswordFieldProps<T>) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field }) => (
        <PasswordField
          ref={field.ref}
          name={field.name}
          value={field.value}
          disabled={disabled}
          required
          label={label}
          autoComplete={autoComplete}
          maxLength={maxLength}
          helperText={helperText}
          error={error}
          onBlur={field.onBlur}
          onChange={field.onChange}
        />
      )}
    />
  )
}
