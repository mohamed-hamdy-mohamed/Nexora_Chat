import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import toast from "react-hot-toast";
import { getErrorMessage, readAxiosError } from "@/lib/api-error";
import { Button, Spinner } from "@/shared/components";
import { useChangePassword } from "../hooks";
import {
  changePasswordSchema,
  type ChangePasswordFormValues,
} from "../schemas";
import { AuthPasswordField } from "./auth-password-field";

const successMessage = "Password updated. Other devices were signed out.";

export function ChangePasswordForm() {
  const changePassword = useChangePassword();
  const [serverMessage, setServerMessage] = useState<string | null>(null);
  const {
    control,
    clearErrors,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
    mode: "onTouched",
    reValidateMode: "onChange",
  });
  const isBusy = isSubmitting || changePassword.isPending;

  async function onSubmit(values: ChangePasswordFormValues) {
    if (isBusy) return;

    clearErrors();
    setServerMessage(null);

    try {
      await changePassword.mutateAsync(values);
      reset();
      toast.success(successMessage);
    } catch (error) {
      const failure = readAxiosError(error);
      if (
        failure.type === "response" &&
        (failure.status === 400 || failure.status === 429)
      ) {
        setServerMessage(getErrorMessage(error));
        return;
      }

      toast.error(getErrorMessage(error));
    }
  }

  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      aria-busy={isBusy}
      onSubmit={handleSubmit(onSubmit)}
    >
      <AuthPasswordField
        control={control}
        name="currentPassword"
        label="Current password"
        autoComplete="current-password"
        disabled={isBusy}
        error={errors.currentPassword?.message}
      />
      <AuthPasswordField
        control={control}
        name="newPassword"
        label="New password"
        autoComplete="new-password"
        maxLength={72}
        helperText="Use 8 to 72 characters."
        disabled={isBusy}
        error={errors.newPassword?.message}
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
      <Button type="submit" disabled={isBusy} aria-busy={isBusy}>
        {isBusy ? <Spinner size="sm" label="" /> : null}
        {isBusy ? "Saving…" : "Save"}
      </Button>
    </form>
  );
}
