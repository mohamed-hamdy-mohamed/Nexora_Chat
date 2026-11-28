import { useId, useState } from "react"
import { Eye, EyeOff } from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "../../atoms/button"
import { InputField } from "../input-field"
import type { PasswordFieldProps } from "./password-field.types"

export function PasswordField({
  id,
  disabled,
  inputClassName,
  ...props
}: PasswordFieldProps) {
  const generatedId = useId()
  const fieldId = id ?? generatedId
  const [visible, setVisible] = useState(false)
  const toggleLabel = visible ? "Hide password" : "Show password"
  const Icon = visible ? EyeOff : Eye

  return (
    <InputField
      {...props}
      id={fieldId}
      disabled={disabled}
      type={visible ? "text" : "password"}
      spellCheck={false}
      autoCapitalize="off"
      autoCorrect="off"
      inputClassName={cn("pr-10", inputClassName)}
      endAdornment={
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          disabled={disabled}
          aria-label={toggleLabel}
          aria-pressed={visible}
          aria-controls={fieldId}
          className="text-muted-foreground hover:text-foreground"
          onClick={() => setVisible((current) => !current)}
        >
          <Icon aria-hidden="true" />
        </Button>
      }
    />
  )
}
