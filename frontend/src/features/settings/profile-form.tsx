import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { AuthTextField } from "@/features/auth/components/auth-text-field";
import { useMe } from "@/features/auth/hooks/use-me";
import { Button } from "@/shared/components";
import { profileSchema, type ProfileFormValues } from "./schemas";

const unavailableMessage = "Username changes aren't available yet.";

export function ProfileForm() {
  const { data } = useMe();
  const [attempted, setAttempted] = useState(false);
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      username: data?.username ?? "",
    },
    mode: "onTouched",
    reValidateMode: "onChange",
  });

  function onSubmit() {
    setAttempted(true);
  }

  return (
    <section aria-labelledby="profile-settings" className="flex flex-col gap-5">
      <div>
        <h2
          id="profile-settings"
          className="font-heading text-lg font-semibold text-foreground"
        >
          Profile
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {unavailableMessage}
        </p>
      </div>
      <div className="flex flex-col gap-1">
        <p className="text-sm font-medium text-foreground">Email</p>
        <p className="truncate text-sm text-muted-foreground">
          {data?.email ?? "No email on this account."}
        </p>
      </div>
      <form
        noValidate
        className="flex flex-col gap-5"
        onSubmit={handleSubmit(onSubmit)}
      >
        <AuthTextField
          control={control}
          name="username"
          label="Username"
          autoComplete="username"
          maxLength={28}
          helperText="Use 5 to 28 characters."
          error={errors.username?.message}
        />
        <Button type="submit" className="self-start">
          Save username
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
