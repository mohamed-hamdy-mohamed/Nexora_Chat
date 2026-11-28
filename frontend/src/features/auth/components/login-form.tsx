import { useForm, type FieldPath } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import toast from "react-hot-toast"
import { useLocation, useNavigate } from "react-router"
import { paths } from "@/app/constants"
import { pathAfterLogin } from "@/app/router/protected-route"
import { Button, Spinner } from "@/shared/components"
import { applyAuthFieldErrors } from "./auth-form-validation"
import { useLogin } from "../hooks"
import { loginSchema, type LoginFormValues } from "../schemas"
import { AuthLink } from "./auth-link"
import { AuthPasswordField } from "./auth-password-field"
import { AuthTextField } from "./auth-text-field"

const loginFields = ["email", "password"] as const satisfies readonly FieldPath<LoginFormValues>[]

export function LoginForm() {
  const location = useLocation()
  const navigate = useNavigate()
  const loginMutation = useLogin()
  const {
    control,
    clearErrors,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
    mode: "onTouched",
    reValidateMode: "onChange",
  })
  const isBusy = isSubmitting || loginMutation.isPending

  async function onSubmit(values: LoginFormValues) {
    if (isBusy) {
      return
    }

    clearErrors()

    const destination = pathAfterLogin(location.state)

    try {
      await loginMutation.mutateAsync(values)
      toast.success("Signed in.")
      navigate(destination, { replace: true })
    } catch (error) {
      const message = applyAuthFieldErrors(
        error,
        setError,
        loginFields,
        true,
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
      <div className="flex flex-col gap-2">
        <AuthPasswordField
          control={control}
          name="password"
          label="Password"
          autoComplete="current-password"
          disabled={isBusy}
          error={errors.password?.message}
        />
        <div className="flex justify-end">
          <AuthLink to={paths.forgotPassword}>Forgot password?</AuthLink>
        </div>
      </div>
      <Button
        type="submit"
        className="w-full"
        disabled={isBusy}
        aria-busy={isBusy}
      >
        {isBusy ? <Spinner size="sm" label="" /> : null}
        {isBusy ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  )
}
