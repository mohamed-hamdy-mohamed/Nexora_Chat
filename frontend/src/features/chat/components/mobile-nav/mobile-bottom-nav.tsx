import { MessageSquare, type LucideIcon } from "lucide-react";
import { NavLink, useMatch } from "react-router";
import { paths } from "@/app/constants";
import { useMe } from "@/features/auth";
import { useCallStore } from "@/features/calls/utils/call-store";
import { initials } from "@/lib/initials";
import { cn } from "@/lib/utils";
import { Avatar } from "@/shared/components";
import { useConversations } from "../../hooks";
import { chatPaths } from "../../paths";

const tabs: {
  id: string;
  label: string;
  to: string;
  end: boolean;
  icon: LucideIcon | "avatar";
}[] = [
  {
    id: "chats",
    label: "Chats",
    to: paths.home,
    end: true,
    icon: MessageSquare,
  },
  { id: "you", label: "You", to: paths.settings, end: true, icon: "avatar" },
];

export function MobileBottomNav() {
  const conversationOpen = Boolean(
    useMatch(chatPaths.conversationPattern)?.params.conversationId,
  );
  const inCall = useCallStore((state) => state.phase !== "idle");
  const { data: conversations } = useConversations();
  const { data: me } = useMe();
  const unread = (conversations ?? []).reduce(
    (total, conversation) => total + conversation.unreadCount,
    0,
  );

  if (conversationOpen || inCall) return null;

  return (
    <nav
      aria-label="Primary navigation"
      className="fixed inset-x-3 bottom-0 z-10 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden"
    >
      <div className="flex rounded-full border border-border/60 bg-surface/65 p-1 shadow-lg backdrop-blur-xl">
        {tabs.map((tab) => (
          <NavLink
            key={tab.id}
            to={tab.to}
            end={tab.end}
            className={({ isActive }) =>
              cn(
                "flex h-14 min-h-11 min-w-11 flex-1 flex-col items-center justify-center gap-0.5 rounded-full border text-[11px] font-medium leading-none outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                isActive
                  ? "border-foreground/20 bg-foreground/10 text-foreground"
                  : "border-transparent text-muted-foreground",
              )
            }
          >
            <>
              <span className="relative size-7">
                {tab.icon === "avatar" ? (
                  <Avatar
                    aria-hidden="true"
                    alt=""
                    avatarUrl={me?.avatarUrl}
                    fallback={initials(me?.username ?? "") || "?"}
                    size="sm"
                    className="size-7 border-transparent bg-primary text-[0.5625rem] text-primary-foreground"
                  />
                ) : (
                  <tab.icon aria-hidden="true" className="size-6" />
                )}
                {tab.id === "chats" && unread > 0 ? (
                  <span
                    aria-label={`${unread} unread`}
                    className="absolute -top-1.5 -right-2.5 inline-flex min-h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[0.625rem] font-semibold leading-none text-primary-foreground"
                  >
                    {unread > 99 ? "99+" : unread}
                  </span>
                ) : null}
              </span>
              {tab.label}
            </>
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
