import { useState } from "react";
import { useForm, type FieldPath } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import toast from "react-hot-toast";
import { useNavigate } from "react-router";
import { paths } from "@/app/constants";
import { getErrorMessage, readAxiosError } from "@/lib/api-error";
import { Button, Spinner } from "@/shared/components";
import { applyAuthFieldErrors } from "./auth-form-validation";
import { useResetPassword } from "../hooks";
import { resetPasswordSchema, type ResetPasswordFormValues } from "../schemas";
import { AuthPasswordField } from "./auth-password-field";

const resetPasswordFields = [
  "password",
  "confirmPassword",
] as const satisfies readonly FieldPath<ResetPasswordFormValues>[];

const successMessage = "Password updated, sign in with your new password";

type ResetPasswordFormProps = {
  token: string;
};

export function ResetPasswordForm({ token }: ResetPasswordFormProps) {
  const navigate = useNavigate();
  const resetPasswordMutation = useResetPassword();
  const [serverMessage, setServerMessage] = useState<string | null>(null);
  const {
    control,
    clearErrors,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      password: "",
      confirmPassword: "",
    },
    mode: "onTouched",
    reValidateMode: "onChange",
  });
  const isBusy = isSubmitting || resetPasswordMutation.isPending;

  async function onSubmit(values: ResetPasswordFormValues) {
    if (isBusy) {
      return;
    }

    clearErrors();
    setServerMessage(null);

    try {
      await resetPasswordMutation.mutateAsync({
        token,
        password: values.password,
        confirmPassword: values.confirmPassword,
      });
      toast.success(successMessage);
      navigate(paths.login, { replace: true });
    } catch (error) {
      const failure = readAxiosError(error);
      if (failure.type === "response" && failure.status === 400) {
        setServerMessage(getErrorMessage(error));
        return;
      }
      if (failure.type === "response" && failure.status === 429) {
        setServerMessage(getErrorMessage(error));
        return;
      }

      const message = applyAuthFieldErrors(
        error,
        setError,
        resetPasswordFields,
      );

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
      <AuthPasswordField
        control={control}
        name="password"
        label="New password"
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
        {isBusy ? "Updating password…" : "Reset password"}
      </Button>
    </form>
  );
}
