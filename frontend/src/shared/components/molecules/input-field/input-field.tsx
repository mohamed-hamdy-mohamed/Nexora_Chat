import { Field } from "@base-ui/react/field"
import { cn } from "@/lib/utils"
import { Input } from "../../atoms/input"
import type { InputFieldProps } from "./input-field.types"

function isVisibleContent(value: InputFieldProps["error"]) {
  return value != null && value !== false && value !== ""
}

export function InputField({
  ref,
  id,
  label,
  helperText,
  error,
  className,
  inputClassName,
  startAdornment,
  endAdornment,
  disabled,
  name,
  required,
  size = "md",
  ...inputProps
}: InputFieldProps) {
  const hasError = isVisibleContent(error)
  const hasHelper = isVisibleContent(helperText)

  return (
    <Field.Root
      data-slot="input-field"
      className={cn("flex w-full flex-col gap-2", className)}
      disabled={disabled}
      invalid={hasError}
      name={name}
    >
      <Field.Label className="text-sm font-medium text-foreground">
        {label}
        {required ? (
          <span aria-hidden="true" className="ml-0.5 text-destructive">
            *
          </span>
        ) : null}
      </Field.Label>
      <div className="relative">
        <Input
          {...inputProps}
          ref={ref}
          id={id}
          required={required}
          size={size}
          className={cn(
            startAdornment && "pl-10",
            endAdornment && "pr-10",
            inputClassName,
          )}
        />
        {startAdornment ? (
          <div className="pointer-events-none absolute inset-y-0 left-1 z-10 flex items-center">
            <div className="pointer-events-auto">{startAdornment}</div>
          </div>
        ) : null}
        {endAdornment ? (
          <div className="absolute inset-y-0 right-1 z-10 flex items-center">
            {endAdornment}
          </div>
        ) : null}
      </div>
      {hasHelper ? (
        <Field.Description className="text-sm text-muted-foreground">
          {helperText}
        </Field.Description>
      ) : null}
      {hasError ? (
        <Field.Error className="text-sm text-destructive" match role="alert">
          {error}
        </Field.Error>
      ) : null}
    </Field.Root>
  )
}
