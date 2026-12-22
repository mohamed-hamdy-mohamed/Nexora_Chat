import { ChangePasswordForm } from "@/features/auth/components/change-password-form";

export function EditInformationSection() {
  return (
    <section
      aria-labelledby="edit-information-settings"
      className="rounded-2xl border border-border bg-surface p-5"
    >
      <h2
        id="edit-information-settings"
        className="font-heading text-base font-semibold"
      >
        Edit information
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Other devices will be signed out. This device stays signed in.
      </p>
      <div className="mt-4">
        <ChangePasswordForm />
      </div>
    </section>
  );
}
