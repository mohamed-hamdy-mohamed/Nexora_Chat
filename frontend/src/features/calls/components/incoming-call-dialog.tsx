import { useEffect, useRef } from "react";
import { Phone, PhoneOff } from "lucide-react";
import { useMediaQuery } from "@/hooks/use-media-query";
import { initials } from "@/lib/initials";
import { cn } from "@/lib/utils";
import { Avatar } from "@/shared/components";
import { acceptCall, rejectCall } from "../utils/call-controller";
import { useCallStore } from "../utils/call-store";

const roundActionClassName =
  "inline-flex size-16 cursor-pointer items-center justify-center rounded-full text-white outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

function displayName(username: string) {
  const trimmed = username.trim();
  return trimmed || "Someone";
}

export function IncomingCallDialog() {
  const state = useCallStore();
  const isDesktop = useMediaQuery("(min-width: 48rem)");
  const acceptRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    acceptRef.current?.focus();
  }, [isDesktop, state.phase]);

  if (state.phase !== "incoming") return null;

  const name = displayName(state.peer.username);
  const kind = state.video ? "Video call" : "Voice call";

  const decline = (
    <button
      type="button"
      className={cn(
        isDesktop
          ? "inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full bg-red-500 px-3 text-sm font-medium text-white outline-none hover:bg-red-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          : cn(roundActionClassName, "bg-red-500 hover:bg-red-600"),
      )}
      aria-label="Decline call"
      onClick={rejectCall}
    >
      <PhoneOff
        aria-hidden="true"
        className={isDesktop ? "size-4" : "size-7"}
      />
      {isDesktop ? "Decline" : null}
    </button>
  );
  const accept = (
    <button
      ref={acceptRef}
      type="button"
      className={cn(
        isDesktop
          ? "inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-full bg-emerald-500 px-3 text-sm font-medium text-white outline-none hover:bg-emerald-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          : cn(roundActionClassName, "bg-emerald-500 hover:bg-emerald-600"),
      )}
      aria-label="Accept call"
      onClick={() => {
        void acceptCall();
      }}
    >
      <Phone aria-hidden="true" className={isDesktop ? "size-4" : "size-7"} />
      {isDesktop ? "Accept" : null}
    </button>
  );

  if (isDesktop) {
    return (
      <div className="pointer-events-none fixed inset-x-0 top-0 z-[var(--z-modal)] flex justify-center px-4 pt-[max(1rem,env(safe-area-inset-top))]">
        <div
          role="dialog"
          aria-modal="false"
          aria-labelledby="incoming-call-title"
          aria-describedby="incoming-call-kind"
          className="pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-2xl border border-border bg-surface p-3 text-foreground shadow-xl"
        >
          <Avatar
            alt={name}
            avatarUrl={state.peer.avatarUrl}
            fallback={initials(name) || "?"}
            size="lg"
          />
          <div className="min-w-0 flex-1">
            <h2
              id="incoming-call-title"
              className="truncate font-heading text-sm font-semibold"
            >
              {name}
            </h2>
            <p
              id="incoming-call-kind"
              className="text-sm text-muted-foreground"
            >
              {kind}
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {decline}
            {accept}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="incoming-call-title"
      aria-describedby="incoming-call-kind"
      className="fixed inset-0 z-[var(--z-modal)] flex flex-col items-center bg-neutral-950 px-6 pt-[max(2.5rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))] text-white"
    >
      <p className="text-sm text-white/70">Incoming call</p>
      <div className="flex flex-1 flex-col items-center justify-center gap-4">
        <div className="rounded-full shadow-[0_0_0_14px_rgb(255_255_255/0.14)] motion-safe:animate-pulse">
          <Avatar
            alt={name}
            avatarUrl={state.peer.avatarUrl}
            fallback={initials(name) || "?"}
            size="xl"
            className="size-36 border-white/20 bg-white/10 text-4xl text-white"
          />
        </div>
        <h2
          id="incoming-call-title"
          className="max-w-full truncate font-heading text-2xl font-semibold"
        >
          {name}
        </h2>
        <p id="incoming-call-kind" className="text-base text-white/75">
          {kind}
        </p>
      </div>
      <div className="flex w-full max-w-xs items-center justify-between">
        <div className="flex flex-col items-center gap-2">
          {decline}
          <span className="text-sm">Decline</span>
        </div>
        <div className="flex flex-col items-center gap-2">
          {accept}
          <span className="text-sm">Accept</span>
        </div>
      </div>
    </div>
  );
}
