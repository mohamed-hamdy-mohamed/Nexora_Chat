import { ArrowLeft } from "lucide-react";
import { Link } from "react-router";
import { paths } from "@/app/constants";
import { NotificationsSettingsSection } from "@/features/notifications/notifications-settings";
import { Button, Separator } from "@/shared/components";
import { PasswordForm } from "./password-form";
import { ProfileForm } from "./profile-form";

export function SettingsPage() {
  return (
    <section
      data-slot="settings-page"
      className="flex h-full min-h-0 flex-col bg-background text-foreground"
    >
      <header className="flex shrink-0 items-center gap-2 border-b border-border px-2 pt-[env(safe-area-inset-top)] sm:px-4">
        <div className="flex min-h-14 w-full items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            nativeButton={false}
            className="shrink-0 md:hidden"
            aria-label="Back to conversations"
            render={<Link to={paths.home} />}
          >
            <ArrowLeft aria-hidden="true" />
          </Button>
          <h1 className="font-heading text-lg font-semibold">Settings</h1>
        </div>
      </header>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:px-8">
        <div className="mx-auto flex w-full max-w-lg flex-col gap-8">
          <ProfileForm />
          <Separator />
          <PasswordForm />
          <Separator />
          <NotificationsSettingsSection />
        </div>
      </div>
    </section>
  );
}
