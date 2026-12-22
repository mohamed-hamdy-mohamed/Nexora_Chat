import { useEffect, useState } from "react";
import { Menu } from "@base-ui/react/menu";
import { MessagesSquare } from "lucide-react";
import toast from "react-hot-toast";
import { Link, NavLink, useLocation, useMatch } from "react-router";
import { paths } from "@/app/constants";
import { useLogout, useMe } from "@/features/auth";
import { useConversations } from "@/features/chat/hooks/use-conversations";
import { chatPaths } from "@/features/chat/paths";
import { readAxiosError } from "@/lib/api-error";
import { initials } from "@/lib/initials";
import { cn } from "@/lib/utils";
import { Avatar, Separator } from "@/shared/components";

const menuPopupClassName =
  "min-w-52 origin-[var(--transform-origin)] rounded-xl border border-border bg-popover p-1 text-popover-foreground shadow-lg outline-none motion-safe:transition motion-safe:duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0";
const menuItemClassName =
  "flex w-full cursor-pointer rounded-lg px-3 py-2 text-left text-sm text-popover-foreground outline-none select-none data-highlighted:bg-accent";

const fallbackMessage = "Something went wrong.";
const networkMessage =
  "Unable to reach Nexora. Check your connection and try again.";

export function AppNavRail() {
  const location = useLocation();
  const { data: me } = useMe();
  const { data: conversations } = useConversations();
  const logout = useLogout();
  const [menuOpen, setMenuOpen] = useState(false);
  const onHome = Boolean(useMatch({ path: paths.home, end: true }));
  const onConversation = Boolean(
    useMatch(chatPaths.conversationPattern)?.params.conversationId,
  );
  const chatsActive = onHome || onConversation;
  const unread = (conversations ?? []).reduce(
    (total, conversation) => total + conversation.unreadCount,
    0,
  );
  const name = me?.username ?? "Account";
  const email = me?.email;

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  async function onLogout() {
    try {
      await logout.mutateAsync();
    } catch (error) {
      toast.error(
        readAxiosError(error).type === "network"
          ? networkMessage
          : fallbackMessage,
      );
    }
  }

  return (
    <nav
      aria-label="Primary navigation"
      className="hidden w-16 shrink-0 flex-col items-center border-r border-sidebar-border bg-surface-sidebar px-2 py-3 md:flex"
    >
      <NavLink
        to={paths.home}
        aria-label="Chats"
        aria-current={chatsActive ? "page" : undefined}
        title="Chats"
        className={cn(
          "relative inline-flex size-10 items-center justify-center rounded-xl outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring motion-safe:transition-colors motion-safe:duration-[var(--motion-fast)] motion-safe:ease-[var(--motion-ease)]",
          chatsActive
            ? "bg-primary text-primary-foreground"
            : "text-sidebar-foreground hover:bg-sidebar-accent",
        )}
      >
        <MessagesSquare aria-hidden="true" className="size-5" />
        {unread > 0 ? (
          <span
            aria-label={`${unread} unread`}
            className={cn(
              "absolute -top-1.5 -right-2.5 inline-flex min-h-4 min-w-4 items-center justify-center rounded-full px-1 text-[0.625rem] font-semibold leading-none",
              chatsActive
                ? "bg-primary-foreground text-primary"
                : "bg-primary text-primary-foreground",
            )}
          >
            {unread > 99 ? "99+" : unread}
          </span>
        ) : null}
      </NavLink>
      <div className="mt-auto">
        <Menu.Root open={menuOpen} onOpenChange={setMenuOpen}>
          <Menu.Trigger
            type="button"
            aria-label="Account menu"
            title={name}
            className="inline-flex size-10 items-center justify-center rounded-full outline-none hover:bg-sidebar-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <Avatar
              aria-hidden="true"
              alt=""
              avatarUrl={me?.avatarUrl}
              fallback={initials(name) || "?"}
              size="sm"
              className="border-transparent bg-primary text-primary-foreground"
            />
          </Menu.Trigger>
          <Menu.Portal>
            <Menu.Positioner
              side="right"
              align="end"
              sideOffset={8}
              className="z-[var(--z-dropdown)]"
            >
              <Menu.Popup className={menuPopupClassName}>
                <div className="px-3 py-2">
                  <p className="truncate text-sm font-medium text-popover-foreground">
                    {name}
                  </p>
                  {email ? (
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {email}
                    </p>
                  ) : null}
                </div>
                <Separator className="my-1" />
                <Menu.LinkItem
                  closeOnClick
                  className={menuItemClassName}
                  render={<Link to={paths.settings} />}
                >
                  Settings
                </Menu.LinkItem>
                <Menu.Item
                  className={menuItemClassName}
                  disabled={logout.isPending}
                  onClick={() => {
                    void onLogout();
                  }}
                >
                  {logout.isPending ? "Logging out…" : "Log out"}
                </Menu.Item>
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>
      </div>
    </nav>
  );
}
