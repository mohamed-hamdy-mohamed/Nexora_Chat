import { useEffect, useState } from "react"
import { Controller, useForm, type FieldPath } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import toast from "react-hot-toast"
import { useLocation, useNavigate } from "react-router"
import { paths } from "@/app/constants"
import { pathAfterLogin } from "@/app/router/protected-route"
import { getErrorMessage, isRecord, readAxiosError } from "@/lib/api-error"
import { Button, Spinner } from "@/shared/components"
import { applyAuthFieldErrors } from "./auth-form-validation"
import { resendVerification } from "../api"
import { useLogin } from "../hooks"
import { loginSchema, type LoginFormValues } from "../schemas"
import { AuthLink } from "./auth-link"
import { AuthPasswordField } from "./auth-password-field"
import { AuthTextField } from "./auth-text-field"

const loginFields = ["email", "password"] as const satisfies readonly FieldPath<LoginFormValues>[]
const resendDelayMs = 60_000
const resendSentMessage = "If the account exists, a new link was sent"

function isUnverifiedEmail(error: unknown) {
  const failure = readAxiosError(error)
  return failure.type === "response" && failure.status === 403 && isRecord(failure.data) && failure.data.code === "EMAIL_NOT_VERIFIED"
}

export function LoginForm() {
  const location = useLocation()
  const navigate = useNavigate()
  const loginMutation = useLogin()
  const [verificationMessage, setVerificationMessage] = useState<string | null>(null)
  const [resendNotice, setResendNotice] = useState<string | null>(null)
  const [resendLocked, setResendLocked] = useState(false)
  const [resending, setResending] = useState(false)
  const {
    control,
    clearErrors,
    getValues,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
      rememberMe: true,
    },
    mode: "onTouched",
    reValidateMode: "onChange",
  })
  const isBusy = isSubmitting || loginMutation.isPending

  useEffect(() => {
    if (!resendLocked) return
    const timer = window.setTimeout(() => setResendLocked(false), resendDelayMs)
    return () => window.clearTimeout(timer)
  }, [resendLocked])

  async function onResend() {
    const email = getValues("email").trim()
    if (!email || resendLocked || resending) return
    setResending(true)
    try {
      await resendVerification({ email })
      setResendNotice(resendSentMessage)
      setResendLocked(true)
    } catch (error) {
      toast.error(getErrorMessage(error))
    } finally {
      setResending(false)
    }
  }

  async function onSubmit(values: LoginFormValues) {
    if (isBusy) return
    clearErrors()
    setVerificationMessage(null)
    const destination = pathAfterLogin(location.state)
    try {
      await loginMutation.mutateAsync(values)
      toast.success("Signed in.")
      navigate(destination, { replace: true })
    } catch (error) {
      if (isUnverifiedEmail(error)) {
        setVerificationMessage(getErrorMessage(error))
        return
      }
      const message = applyAuthFieldErrors(error, setError, loginFields, true)
      if (message) toast.error(message)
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
        autoComplete="username"
        disabled={isBusy}
        error={errors.email?.message}
      />
      <div className="flex flex-col gap-2">
        <AuthPasswordField
          control={control}
          name="password"
          label="Password"
          autoComplete="current-password"
          disabled={isBusy}
          error={errors.password?.message}
        />
        <Controller
          control={control}
          name="rememberMe"
          render={({ field }) => (
            <label className="flex cursor-pointer items-center gap-2 text-sm text-foreground">
              <input
                type="checkbox"
                className="size-4 shrink-0 accent-primary"
                checked={field.value}
                disabled={isBusy}
                onChange={(event) => field.onChange(event.target.checked)}
                onBlur={field.onBlur}
                ref={field.ref}
                name={field.name}
              />
              Remember me
            </label>
          )}
        />
        <div className="flex justify-end">
          <AuthLink to={paths.forgotPassword}>Forgot password?</AuthLink>
        </div>
      </div>
      {verificationMessage ? <p role="alert" className="text-sm text-destructive">{verificationMessage}</p> : null}
      {resendNotice ? <p role="status" className="text-sm text-foreground">{resendNotice}</p> : null}
      <Button
        type="submit"
        className="w-full"
        disabled={isBusy}
        aria-busy={isBusy}
      >
        {isBusy ? <Spinner size="sm" label="" /> : null}
        {isBusy ? "Signing in…" : "Sign in"}
      </Button>
      {verificationMessage ? (
        <Button
          type="button"
          className="w-full"
          disabled={resendLocked || resending || isBusy}
          aria-busy={resending}
          onClick={() => void onResend()}
        >
          {resending ? <Spinner size="sm" label="" /> : null}
          Resend verification email
        </Button>
      ) : null}
    </form>
  )
}
