import { useEffect, useState } from "react"
import { useForm, type FieldPath } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import toast from "react-hot-toast"
import { paths } from "@/app/constants"
import { getErrorMessage, readAxiosError } from "@/lib/api-error"
import { Button, Spinner } from "@/shared/components"
import { applyAuthFieldErrors } from "./auth-form-validation"
import { useForgetPassword } from "../hooks"
import {
  forgetPasswordSchema,
  type ForgetPasswordFormValues,
} from "../schemas"
import { AuthLink } from "./auth-link"
import { AuthTextField } from "./auth-text-field"

const forgetPasswordFields = [
  "email",
] as const satisfies readonly FieldPath<ForgetPasswordFormValues>[]

const sentMessage =
  "If an account exists for this email, a reset link is on its way. Check your spam folder too."

const resendDelayMs = 60_000

export function ForgetPasswordForm() {
  const forgetPasswordMutation = useForgetPassword()
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null)
  const [sendAttempt, setSendAttempt] = useState(0)
  const [canResend, setCanResend] = useState(false)
  const [serverMessage, setServerMessage] = useState<string | null>(null)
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

  useEffect(() => {
    if (sendAttempt === 0) {
      return
    }

    const timer = window.setTimeout(() => {
      setCanResend(true)
    }, resendDelayMs)

    return () => {
      window.clearTimeout(timer)
    }
  }, [sendAttempt])

  async function send(email: string) {
    if (isBusy) {
      return
    }

    clearErrors()
    setServerMessage(null)

    try {
      await forgetPasswordMutation.mutateAsync({ email })
      setSubmittedEmail(email)
      setCanResend(false)
      setSendAttempt((attempt) => attempt + 1)
    } catch (error) {
      const failure = readAxiosError(error)
      if (failure.type === "response" && failure.status === 429) {
        setServerMessage(getErrorMessage(error))
        return
      }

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

  async function onSubmit(values: ForgetPasswordFormValues) {
    await send(values.email)
  }

  if (submittedEmail) {
    return (
      <div className="flex flex-col gap-5">
        <p role="status" className="text-sm text-foreground">
          {sentMessage}
        </p>
        {serverMessage ? (
          <p role="alert" className="text-sm text-destructive">
            {serverMessage}
          </p>
        ) : null}
        <AuthLink to={paths.login}>Back to login</AuthLink>
        <Button
          type="button"
          className="w-full"
          disabled={!canResend || isBusy}
          aria-busy={isBusy}
          onClick={() => {
            void send(submittedEmail)
          }}
        >
          {isBusy ? <Spinner size="sm" label="" /> : null}
          {isBusy ? "Sending request…" : "Send again"}
        </Button>
      </div>
    )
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
      {serverMessage ? (
        <p role="alert" className="text-sm text-destructive">
          {serverMessage}
        </p>
      ) : null}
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
