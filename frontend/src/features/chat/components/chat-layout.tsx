import { Outlet, useMatch } from "react-router";
import { paths } from "@/app/constants";
import { useMediaQuery } from "@/hooks/use-media-query";
import { cn } from "@/lib/utils";
import { chatPaths } from "../paths";
import { CallLayer } from "@/features/calls/components/call-layer";
import { ChatSidebar } from "./chat-sidebar";

export function ChatLayout() {
  const match = useMatch(chatPaths.conversationPattern);
  const settingsMatch = useMatch(paths.settings);
  const isDesktop = useMediaQuery("(min-width: 48rem)");
  const showThread = Boolean(match?.params.conversationId);
  const showMain = showThread || Boolean(settingsMatch);

  return (
    <div
      data-slot="chat-layout"
      className="fixed inset-0 flex overflow-hidden bg-background"
    >
      <ChatSidebar className={showMain && !isDesktop ? "hidden" : "flex"} />
      <div
        className={cn(
          "chat-wallpaper h-full min-h-0 min-w-0 w-full flex-1 flex-col",
          showMain || isDesktop ? "flex" : "hidden",
        )}
      >
        <Outlet />
      </div>
      <CallLayer />
    </div>
  );
}
