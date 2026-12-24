import { useForm, type FieldPath } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import toast from "react-hot-toast";
import { useNavigate } from "react-router";
import { paths } from "@/app/constants";
import { Button, Spinner } from "@/shared/components";
import { applyAuthFieldErrors } from "./auth-form-validation";
import { useSignup } from "../hooks";
import { signupSchema, type SignupFormValues } from "../schemas";
import { AuthPasswordField } from "./auth-password-field";
import { AuthTextField } from "./auth-text-field";

type SignupFormProps = {
  onSuccess: (email: string) => void;
};

const signupFields = [
  "username",
  "email",
  "password",
  "confirmPassword",
] as const satisfies readonly FieldPath<SignupFormValues>[];

export function SignupForm({ onSuccess }: SignupFormProps) {
  const navigate = useNavigate();
  const signupMutation = useSignup();
  const {
    control,
    clearErrors,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      username: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
    mode: "onTouched",
    reValidateMode: "onChange",
  });
  const isBusy = isSubmitting || signupMutation.isPending;

  async function onSubmit(values: SignupFormValues) {
    if (isBusy) {
      return;
    }

    clearErrors();

    try {
      const result = await signupMutation.mutateAsync(values);
      toast.success("Account created.");
      if (result.emailVerificationRequired) {
        onSuccess(values.email);
      } else {
        navigate(`${paths.login}?created=1`, { replace: true });
      }
    } catch (error) {
      const message = applyAuthFieldErrors(error, setError, signupFields);

      if (message) {
        toast.error(message);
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
        name="username"
        label="Username"
        autoComplete="username"
        maxLength={28}
        helperText="Use 5 to 28 characters."
        disabled={isBusy}
        error={errors.username?.message}
      />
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
      <AuthPasswordField
        control={control}
        name="password"
        label="Password"
        autoComplete="new-password"
        maxLength={72}
        helperText="Use 8 to 72 characters."
        disabled={isBusy}
        error={errors.password?.message}
      />
      <AuthPasswordField
        control={control}
        name="confirmPassword"
        label="Confirm password"
        autoComplete="new-password"
        maxLength={72}
        disabled={isBusy}
        error={errors.confirmPassword?.message}
      />
      <Button
        type="submit"
        className="w-full"
        disabled={isBusy}
        aria-busy={isBusy}
      >
        {isBusy ? <Spinner size="sm" label="" /> : null}
        {isBusy ? "Creating account…" : "Create account"}
      </Button>
    </form>
  );
}
