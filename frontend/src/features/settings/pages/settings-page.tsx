import { ArrowLeft } from "lucide-react";
import { Link } from "react-router";
import { paths } from "@/app/constants";
import { Button } from "@/shared/components";
import { AppearanceSection } from "../components/appearance-section";
import { NotificationsSection } from "../components/notifications-section";
import { ProfileSection } from "../components/profile-section";
import { SecuritySection } from "../components/security-section";

export function SettingsPage() {
  return (
    <div className="min-h-svh bg-background text-foreground">
      <div className="mx-auto flex w-full max-w-[40rem] flex-col gap-6 px-4 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <header className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            nativeButton={false}
            aria-label="Back to chats"
            className="hidden md:inline-flex"
            render={<Link to={paths.home} />}
          >
            <ArrowLeft aria-hidden="true" />
          </Button>
          <h1 className="font-heading text-lg font-semibold">Settings</h1>
        </header>
        <ProfileSection />
        <AppearanceSection />
        <NotificationsSection />
        <SecuritySection />
      </div>
    </div>
  );
}
