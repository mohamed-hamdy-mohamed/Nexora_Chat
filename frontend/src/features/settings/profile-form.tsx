import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { AuthTextField } from "@/features/auth/components/auth-text-field";
import { useMe } from "@/features/auth/hooks/use-me";
import { initials } from "@/lib/initials";
import { AvatarCropDialog } from "@/shared/avatar/avatar-crop-dialog";
import { AvatarEditor } from "@/shared/avatar/avatar-editor";
import { useAvatarUpload } from "@/shared/avatar/use-avatar-upload";
import { Button } from "@/shared/components";
import { profileSchema, type ProfileFormValues } from "./schemas";

const unavailableMessage = "Username changes aren't available yet.";

export function ProfileForm() {
  const { data } = useMe();
  const upload = useAvatarUpload({ kind: "user" });
  const [attempted, setAttempted] = useState(false);
  const name = data?.username ?? "Account";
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
      <AvatarEditor
        name={name}
        avatarUrl={data?.avatarUrl}
        size="xl"
        className="size-20 border-transparent bg-primary text-2xl text-primary-foreground"
        fallback={initials(name) || "?"}
        canEdit={Boolean(data)}
        isSaving={upload.isSaving}
        progress={upload.progress}
        onChooseFile={upload.chooseFile}
        onRemove={() => {
          void upload.remove();
        }}
      />
      <AvatarCropDialog
        file={upload.cropFile}
        name={name}
        isSaving={upload.isSaving}
        progress={upload.progress}
        onCancel={upload.cancelCrop}
        onConfirm={upload.upload}
      />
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
