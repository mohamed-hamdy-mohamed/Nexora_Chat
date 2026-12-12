import type { ReactNode } from "react";
import { Tooltip } from "@base-ui/react/tooltip";
import { Phone, Video } from "lucide-react";
import { cn } from "@/lib/utils";
import type { CallPeer } from "../types/types";
import { startCall } from "../utils/call-controller";
import { useCallStore } from "../utils/call-store";

const buttonClassName =
  "inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-header-foreground outline-none hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring";

type CallHeaderButtonsProps = {
  conversationId: string;
  peer: CallPeer;
  online: boolean;
  readOnly: boolean;
};

function disabledReason(
  online: boolean,
  readOnly: boolean,
  inCall: boolean,
  peer: CallPeer,
) {
  if (readOnly) return "This chat is read-only";
  if (!online) return `${peer.username} is offline`;
  if (inCall) return "You're already in a call";
  return null;
}

function CallButton({
  label,
  reason,
  onClick,
  children,
}: {
  label: string;
  reason: string | null;
  onClick: () => void;
  children: ReactNode;
}) {
  if (!reason) {
    return (
      <button
        type="button"
        className={buttonClassName}
        aria-label={label}
        onClick={onClick}
      >
        {children}
      </button>
    );
  }

  return (
    <Tooltip.Root>
      <Tooltip.Trigger
        delay={200}
        type="button"
        aria-disabled="true"
        aria-label={`${label}. ${reason}`}
        className={cn(
          buttonClassName,
          "cursor-not-allowed opacity-40 hover:bg-transparent",
        )}
        onClick={(event) => event.preventDefault()}
      >
        {children}
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Positioner
          side="bottom"
          align="center"
          sideOffset={8}
          className="z-[var(--z-dropdown)]"
        >
          <Tooltip.Popup className="rounded-lg bg-popover px-2.5 py-1.5 text-xs font-medium text-popover-foreground shadow-lg outline-none">
            {reason}
          </Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  );
}

export function CallHeaderButtons({
  conversationId,
  peer,
  online,
  readOnly,
}: CallHeaderButtonsProps) {
  const inCall = useCallStore((state) => state.phase !== "idle");
  const reason = disabledReason(online, readOnly, inCall, peer);

  return (
    <Tooltip.Provider delay={300}>
      <div className="flex shrink-0 items-center">
        <CallButton
          label="Voice call"
          reason={reason}
          onClick={() => {
            void startCall({ conversationId, video: false, peer });
          }}
        >
          <Phone aria-hidden="true" className="size-4" />
        </CallButton>
        <CallButton
          label="Video call"
          reason={reason}
          onClick={() => {
            void startCall({ conversationId, video: true, peer });
          }}
        >
          <Video aria-hidden="true" className="size-4" />
        </CallButton>
      </div>
    </Tooltip.Provider>
  );
}
