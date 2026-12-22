import { Outlet, useMatch } from "react-router";
import { useMediaQuery } from "@/hooks/use-media-query";
import { cn } from "@/lib/utils";
import { chatPaths } from "../paths";
import { CallLayer } from "@/features/calls/components/call-layer";
import { ChatSidebar } from "./sidebar";

export function ChatLayout() {
  const match = useMatch(chatPaths.conversationPattern);
  const isDesktop = useMediaQuery("(min-width: 48rem)");
  const showThread = Boolean(match?.params.conversationId);

  return (
    <div
      data-slot="chat-layout"
      className="fixed inset-0 flex overflow-hidden bg-background md:static md:inset-auto md:h-full"
    >
      <ChatSidebar className={showThread && !isDesktop ? "hidden" : "flex"} />
      <div
        className={cn(
          "chat-wallpaper h-full min-h-0 min-w-0 w-full flex-1 flex-col",
          showThread || isDesktop ? "flex" : "hidden",
        )}
      >
        <Outlet />
      </div>
      <CallLayer />
    </div>
  );
}
