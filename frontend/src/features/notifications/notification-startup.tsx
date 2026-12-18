import { useEffect, useState, type MouseEventHandler } from "react";
import { useNavigate } from "react-router";
import { useMe } from "@/features/auth";
import {
  acceptCall,
  handleCallIncoming,
  rejectCall,
} from "@/features/calls/call-controller";
import { useConversations } from "@/features/chat/hooks/use-conversations";
import { chatPaths } from "@/features/chat/paths";
import { Button } from "@/shared/components";
import { usePushNotifications } from "./use-push-notifications";

const NOTIFICATION_BANNER_DISMISSED_KEY =
  "nexora-notification-banner-dismissed";
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

function bannerWasDismissedRecently(): boolean {
  try {
    const dismissedAt = Number(
      localStorage.getItem(NOTIFICATION_BANNER_DISMISSED_KEY),
    );
    return (
      Number.isFinite(dismissedAt) && Date.now() - dismissedAt < SEVEN_DAYS_MS
    );
  } catch {
    return false;
  }
}

function dismissNotificationBanner(): void {
  localStorage.setItem(NOTIFICATION_BANNER_DISMISSED_KEY, String(Date.now()));
}

function updateInAppSignals(unreadCount: number): void {
  document.title = unreadCount > 0 ? `(${unreadCount}) Nexora` : "Nexora";

  if ("setAppBadge" in navigator) {
    if (unreadCount > 0) {
      void navigator.setAppBadge(unreadCount);
    } else {
      void navigator.clearAppBadge();
    }
  }
}

export function NotificationStartup() {
  const navigate = useNavigate();
  const { data: me, isSuccess, isError } = useMe();
  const { data: conversations } = useConversations();
  const push = usePushNotifications();
  const [bannerDismissed, setBannerDismissed] = useState(
    bannerWasDismissedRecently,
  );

  useEffect(() => {
    if (isError || (isSuccess && !me?.id)) {
      updateInAppSignals(0);
      return;
    }
    // Keep the current badge while the signed-in user's chats are still loading.
    if (!me?.id || !conversations) return;

    const unreadCount = conversations.reduce(
      (total, conversation) => total + conversation.unreadCount,
      0,
    );
    updateInAppSignals(unreadCount);
  }, [conversations, isError, isSuccess, me?.id]);

  useEffect(() => {
    if (!push.supported) return;

    const handleMessage = (event: MessageEvent) => {
      const data = event.data as
        | {
            type?: unknown;
            conversationId?: unknown;
            action?: unknown;
            call?: unknown;
          }
        | undefined;
      if (
        data?.type === "open-conversation" &&
        typeof data.conversationId === "string"
      ) {
        void navigate(chatPaths.conversation(data.conversationId));
      }
      if (
        data?.type === "call-action" &&
        (data.action === "accept" || data.action === "reject")
      ) {
        handleCallIncoming(data.call);
        if (data.action === "accept") void acceptCall();
        else rejectCall();
      }
    };

    navigator.serviceWorker.addEventListener("message", handleMessage);
    return () =>
      navigator.serviceWorker.removeEventListener("message", handleMessage);
  }, [navigate, push.supported]);

  const dismissBanner: MouseEventHandler<HTMLButtonElement> = () => {
    dismissNotificationBanner();
    setBannerDismissed(true);
  };

  const showBanner =
    push.supported &&
    Boolean(me?.id) &&
    push.permission === "default" &&
    !bannerDismissed;

  return showBanner ? (
    <aside
      role="status"
      className="fixed inset-x-3 bottom-3 z-[var(--z-toast)] flex flex-col gap-3 rounded-xl border border-border bg-surface-elevated p-4 shadow-lg sm:left-auto sm:w-[22rem]"
    >
      <p className="text-sm font-medium">
        Turn on notifications to know when you get a message
      </p>
      <div className="flex gap-2">
        <Button size="sm" onClick={() => void push.enable()}>
          Enable
        </Button>
        <Button size="sm" variant="ghost" onClick={dismissBanner}>
          Not now
        </Button>
      </div>
    </aside>
  ) : null;
}
