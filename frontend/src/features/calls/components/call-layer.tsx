import { createPortal } from "react-dom";
import { useCallStore } from "../utils/call-store";
import { CallScreen } from "./call-screen";
import { IncomingCallDialog } from "./incoming-call-dialog";

export function CallLayer() {
  const phase = useCallStore((state) => state.phase);
  const showScreen =
    phase === "calling" ||
    phase === "connecting" ||
    phase === "connected" ||
    phase === "ended";

  if (phase === "idle") return null;

  return createPortal(
    <div data-slot="call-layer">
      {phase === "incoming" ? <IncomingCallDialog /> : null}
      {showScreen ? <CallScreen /> : null}
    </div>,
    document.body,
  );
}
