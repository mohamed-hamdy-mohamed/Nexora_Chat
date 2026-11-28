import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { AuthPasswordField } from "@/features/auth/components/auth-password-field";
import { Button } from "@/shared/components";
import { passwordSchema, type PasswordFormValues } from "./schemas";

const unavailableMessage = "Password changes aren't available yet.";

export function PasswordForm() {
  const [attempted, setAttempted] = useState(false);
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<PasswordFormValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
    mode: "onTouched",
    reValidateMode: "onChange",
  });

  function onSubmit() {
    setAttempted(true);
  }

  return (
    <section
      aria-labelledby="password-settings"
      className="flex flex-col gap-5"
    >
      <div>
        <h2
          id="password-settings"
          className="font-heading text-lg font-semibold text-foreground"
        >
          Password
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{unavailableMessage}</p>
      </div>
      <form
        noValidate
        className="flex flex-col gap-5"
        onSubmit={handleSubmit(onSubmit)}
      >
        <AuthPasswordField
          control={control}
          name="currentPassword"
          label="Current password"
          autoComplete="current-password"
          error={errors.currentPassword?.message}
        />
        <AuthPasswordField
          control={control}
          name="newPassword"
          label="New password"
          autoComplete="new-password"
          maxLength={72}
          helperText="Use 8 to 72 characters."
          error={errors.newPassword?.message}
        />
        <AuthPasswordField
          control={control}
          name="confirmPassword"
          label="Confirm new password"
          autoComplete="new-password"
          maxLength={72}
          error={errors.confirmPassword?.message}
        />
        <Button type="submit" className="self-start">
          Update password
        </Button>
        {attempted ? (
          <p role="status" className="text-sm text-muted-foreground">
            Not saved. {unavailableMessage}
          </p>
        ) : null}
      </form>
    </section>
  );
}
