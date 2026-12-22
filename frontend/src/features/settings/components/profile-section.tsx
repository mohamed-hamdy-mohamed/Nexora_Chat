import { useMe } from "@/features/auth/hooks/use-me";
import { initials } from "@/lib/initials";
import { AvatarCropDialog } from "@/shared/avatar/avatar-crop-dialog";
import { AvatarEditor } from "@/shared/avatar/avatar-editor";
import { useAvatarUpload } from "@/shared/avatar/use-avatar-upload";

export function ProfileSection() {
  const { data } = useMe();
  const upload = useAvatarUpload({ kind: "user" });
  const name = data?.username ?? "Account";

  return (
    <section
      aria-labelledby="profile-settings"
      className="rounded-2xl border border-border bg-surface p-5"
    >
      <h2
        id="profile-settings"
        className="font-heading text-base font-semibold"
      >
        Profile
      </h2>
      <div className="mt-4 flex items-center gap-4">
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
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">Username</p>
          <p className="truncate text-base font-medium">{name}</p>
          {data?.email ? (
            <>
              <p className="mt-2 text-sm text-muted-foreground">Email</p>
              <p className="truncate text-base font-medium">{data.email}</p>
            </>
          ) : null}
        </div>
      </div>
      <AvatarCropDialog
        file={upload.cropFile}
        name={name}
        isSaving={upload.isSaving}
        progress={upload.progress}
        onCancel={upload.cancelCrop}
        onConfirm={upload.upload}
      />
    </section>
  );
}
