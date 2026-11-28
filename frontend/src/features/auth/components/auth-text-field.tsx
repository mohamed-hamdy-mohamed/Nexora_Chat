import {
  Controller,
  type Control,
  type FieldPath,
  type FieldValues,
} from "react-hook-form"
import { InputField } from "@/shared/components"

type AuthTextFieldProps<T extends FieldValues> = {
  control: Control<T>
  name: FieldPath<T>
  label: string
  error?: string
  disabled?: boolean
  autoComplete: string
  type?: "text" | "email"
  helperText?: string
  maxLength?: number
  inputMode?: "text" | "email"
}

export function AuthTextField<T extends FieldValues>({
  control,
  name,
  label,
  error,
  disabled,
  autoComplete,
  type = "text",
  helperText,
  maxLength,
  inputMode = "text",
}: AuthTextFieldProps<T>) {
  return (
    <Controller
      name={name}
      control={control}
      render={({ field }) => (
        <InputField
          ref={field.ref}
          name={field.name}
          value={field.value}
          disabled={disabled}
          required
          label={label}
          type={type}
          autoComplete={autoComplete}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          inputMode={inputMode}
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
