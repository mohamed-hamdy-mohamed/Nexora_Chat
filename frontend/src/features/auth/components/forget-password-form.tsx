import { useForm, type FieldPath } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import toast from "react-hot-toast"
import { Button, Spinner } from "@/shared/components"
import { applyAuthFieldErrors } from "./auth-form-validation"
import { useForgetPassword } from "../hooks"
import {
  forgetPasswordSchema,
  type ForgetPasswordFormValues,
} from "../schemas"
import { AuthTextField } from "./auth-text-field"

const forgetPasswordFields = [
  "email",
] as const satisfies readonly FieldPath<ForgetPasswordFormValues>[]

export function ForgetPasswordForm() {
  const forgetPasswordMutation = useForgetPassword()
  const {
    control,
    clearErrors,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ForgetPasswordFormValues>({
    resolver: zodResolver(forgetPasswordSchema),
    defaultValues: {
      email: "",
    },
    mode: "onTouched",
    reValidateMode: "onChange",
  })
  const isBusy = isSubmitting || forgetPasswordMutation.isPending

  async function onSubmit(values: ForgetPasswordFormValues) {
    if (isBusy) {
      return
    }

    clearErrors()

    try {
      await forgetPasswordMutation.mutateAsync(values)
      toast.success("Reset request sent.")
    } catch (error) {
      const message = applyAuthFieldErrors(
        error,
        setError,
        forgetPasswordFields,
      )

      if (message) {
        toast.error(message)
      }
    }
  }

  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      aria-busy={isBusy}
      onSubmit={handleSubmit(onSubmit)}
    >
      <AuthTextField
        control={control}
        name="email"
        label="Email"
        type="email"
        inputMode="email"
        autoComplete="email"
        disabled={isBusy}
        error={errors.email?.message}
      />
      <Button
        type="submit"
        className="w-full"
        disabled={isBusy}
        aria-busy={isBusy}
      >
        {isBusy ? <Spinner size="sm" label="" /> : null}
        {isBusy ? "Sending request…" : "Send reset request"}
      </Button>
    </form>
  )
}
