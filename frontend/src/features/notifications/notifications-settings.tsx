import { useState } from "react";
import { Button, Separator } from "@/shared/components";
import {
  isNotificationSoundEnabled,
  setNotificationSound,
  usePushNotifications,
} from "./use-push-notifications";

function isIosSafariTab(): boolean {
  const userAgent = navigator.userAgent;
  const isIos =
    /iPad|iPhone|iPod/.test(userAgent) ||
    (/Macintosh/.test(userAgent) && navigator.maxTouchPoints > 1);
  const isSafari =
    /Safari/.test(userAgent) && !/(CriOS|FxiOS|EdgiOS|OPiOS)/.test(userAgent);
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    ("standalone" in navigator &&
      Boolean((navigator as Navigator & { standalone?: boolean }).standalone));

  return isIos && isSafari && !standalone;
}

export function NotificationsSettingsSection() {
  const push = usePushNotifications();
  const [soundEnabled, setSoundEnabled] = useState(isNotificationSoundEnabled);
  const [soundError, setSoundError] = useState<string | null>(null);

  const status = !push.supported
    ? "Not supported"
    : push.permission === "denied"
      ? "Blocked"
      : push.isSubscribed
        ? "On"
        : "Off";

  const toggleNotifications = () => {
    if (push.permission === "denied") return;
    if (push.isSubscribed) {
      void push.disable();
    } else {
      void push.enable();
    }
  };

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    try {
      setNotificationSound(next);
      setSoundError(null);
    } catch {
      setSoundError("Unable to save the sound setting.");
    }
  };

  return (
    <section
      aria-labelledby="notification-settings"
      className="flex flex-col gap-5"
    >
      <div>
        <h2
          id="notification-settings"
          className="font-heading text-base font-semibold"
        >
          Notifications
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Receive a notification when a message arrives and Nexora is hidden.
        </p>
      </div>

      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium">Push notifications</p>
          <p role="status" className="text-sm text-muted-foreground">
            {status}
          </p>
        </div>
        <Button
          role="switch"
          aria-checked={push.isSubscribed}
          aria-label="Push notifications"
          disabled={
            !push.supported || push.permission === "denied" || push.isBusy
          }
          onClick={toggleNotifications}
          variant={push.isSubscribed ? "primary" : "secondary"}
          size="sm"
        >
          {push.isSubscribed ? "On" : "Off"}
        </Button>
      </div>

      {push.permission === "denied" && (
        <p className="text-sm text-muted-foreground">
          Notifications are blocked. Allow notifications for Nexora in your
          browser&apos;s site settings, then reload.
        </p>
      )}

      {isIosSafariTab() && (
        <p className="text-sm text-muted-foreground">
          Add Nexora to your Home Screen to receive notifications.
        </p>
      )}

      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-medium">Notification sound</p>
          <p className="text-sm text-muted-foreground">
            Play a short ping for new messages.
          </p>
        </div>
        <Button
          role="switch"
          aria-checked={soundEnabled}
          aria-label="Notification sound"
          onClick={toggleSound}
          variant={soundEnabled ? "primary" : "secondary"}
          size="sm"
        >
          {soundEnabled ? "On" : "Off"}
        </Button>
      </div>

      <Separator />

      <Button
        variant="outline"
        size="sm"
        disabled={!push.supported}
        onClick={() => void push.sendTestNotification()}
      >
        Send a test notification
      </Button>

      {(push.error || soundError) && (
        <p role="alert" className="text-sm text-destructive">
          {push.error ?? soundError}
        </p>
      )}
    </section>
  );
}
