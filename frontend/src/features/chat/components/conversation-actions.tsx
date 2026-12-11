import { useRef, useState, type ReactNode } from "react";
import { ContextMenu } from "@base-ui/react/context-menu";
import { Dialog } from "@base-ui/react/dialog";
import { Menu } from "@base-ui/react/menu";
import { useQueryClient } from "@tanstack/react-query";
import { MoreHorizontal } from "lucide-react";
import toast from "react-hot-toast";
import { useNavigate, useParams } from "react-router";
import { useMe } from "@/features/auth";
import { getErrorMessage } from "@/lib/api-error";
import { queryKeys } from "@/lib/query-keys";
import { Button, Spinner } from "@/shared/components";
import { clearConversation } from "../api";
import { messageQueryKeys } from "../constants/message-query-keys";
import { clearMessagesInCache } from "../lib/message-cache";
import {
  clearUnread,
  invalidateConversations,
} from "../lib/conversation-cache";
import { chatPaths } from "../paths";
import type { ConversationListItem } from "../types";

const menuPopupClassName =
  "min-w-40 origin-[var(--transform-origin)] rounded-xl border border-border bg-popover p-1 text-popover-foreground shadow-lg outline-none motion-safe:transition motion-safe:duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0";

const menuItemClassName =
  "flex cursor-pointer rounded-lg px-3 py-2 text-left text-sm outline-none select-none data-highlighted:bg-accent";

const menuDangerClassName =
  "flex cursor-pointer rounded-lg px-3 py-2 text-left text-sm text-destructive outline-none select-none data-highlighted:bg-destructive/10";

type ChatAction = "clear" | "delete";

export function isFormerGroupMember(conversation: {
  type: ConversationListItem["type"];
  membershipStatus?: ConversationListItem["membershipStatus"];
}) {
  return (
    conversation.type === "group" &&
    (conversation.membershipStatus === "left" ||
      conversation.membershipStatus === "removed")
  );
}

function useConversationMaintenance(conversationId: string) {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { conversationId: openConversationId } = useParams();
  const { data: me } = useMe();
  const [action, setAction] = useState<ChatAction | null>(null);
  const [pending, setPending] = useState(false);

  async function confirm() {
    if (!action || pending) return;
    const userId = me?.id;
    if (!userId) return;

    const selected = action;
    setPending(true);
    try {
      await clearConversation(conversationId, selected === "delete");
      const messageKey = messageQueryKeys.conversation(userId, conversationId);

      if (selected === "clear") {
        await queryClient.cancelQueries({ queryKey: messageKey });
        clearMessagesInCache(queryClient, userId, conversationId);
        void queryClient.invalidateQueries({ queryKey: messageKey });
        invalidateConversations(queryClient, userId);
        clearUnread(queryClient, conversationId);
      } else {
        const detailKey = queryKeys.conversation(userId, conversationId);
        queryClient.setQueryData<ConversationListItem[]>(
          queryKeys.conversations(userId),
          (conversations) =>
            conversations?.filter((item) => item.id !== conversationId),
        );
        await queryClient.cancelQueries({ queryKey: detailKey, exact: true });
        await queryClient.cancelQueries({ queryKey: messageKey, exact: true });
        queryClient.removeQueries({ queryKey: detailKey, exact: true });
        queryClient.removeQueries({ queryKey: messageKey, exact: true });
        invalidateConversations(queryClient, userId);
      }

      setAction(null);
      if (selected === "delete" && openConversationId === conversationId) {
        navigate(chatPaths.home, { replace: true });
      }
    } catch (error: unknown) {
      toast.error(getErrorMessage(error));
    } finally {
      setPending(false);
    }
  }

  return { action, setAction, pending, confirm };
}

function ConversationConfirmDialog({
  title,
  action,
  pending,
  onOpenChange,
  onConfirm,
}: {
  title: string;
  action: ChatAction | null;
  pending: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}) {
  const actionRef = useRef<ChatAction>("clear");
  if (action) actionRef.current = action;
  const isDelete = (action ?? actionRef.current) === "delete";

  return (
    <Dialog.Root
      open={action !== null}
      onOpenChange={(open) => {
        if (!open && pending) return;
        onOpenChange(open);
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-[var(--z-modal)] bg-foreground/35" />
        <Dialog.Popup
          role="alertdialog"
          className="fixed top-1/2 left-1/2 z-[var(--z-modal)] flex w-[min(22rem,calc(100%-2rem))] -translate-x-1/2 -translate-y-1/2 flex-col gap-4 rounded-2xl bg-surface p-5 text-foreground shadow-xl outline-none motion-safe:transition motion-safe:duration-200 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0"
        >
          <Dialog.Title className="font-heading text-base font-semibold">
            {isDelete ? `Delete ${title}?` : `Clear ${title}?`}
          </Dialog.Title>
          <Dialog.Description className="text-sm text-muted-foreground">
            This only affects you.
          </Dialog.Description>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              disabled={pending}
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant={isDelete ? "destructive" : "primary"}
              disabled={pending}
              aria-busy={pending}
              onClick={onConfirm}
            >
              {pending ? <Spinner size="sm" label="" /> : null}
              {isDelete ? "Delete chat" : "Clear chat"}
            </Button>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

export function ConversationMenuButton({
  conversationId,
  title,
}: {
  conversationId: string;
  title: string;
}) {
  const { action, setAction, pending, confirm } =
    useConversationMaintenance(conversationId);

  return (
    <>
      <Menu.Root>
        <Menu.Trigger
          type="button"
          aria-label={`More options for ${title}`}
          className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-header-foreground outline-none hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <MoreHorizontal aria-hidden="true" className="size-4" />
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner
            side="bottom"
            align="end"
            sideOffset={8}
            className="z-[var(--z-dropdown)]"
          >
            <Menu.Popup className={menuPopupClassName}>
              <Menu.Item
                className={menuItemClassName}
                onClick={() => setAction("clear")}
              >
                Clear chat
              </Menu.Item>
              <Menu.Item
                className={menuDangerClassName}
                onClick={() => setAction("delete")}
              >
                Delete chat
              </Menu.Item>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
      <ConversationConfirmDialog
        title={title}
        action={action}
        pending={pending}
        onOpenChange={(open) => {
          if (!open) setAction(null);
        }}
        onConfirm={() => {
          void confirm();
        }}
      />
    </>
  );
}

export function ConversationContextMenu({
  conversation,
  title,
  children,
}: {
  conversation: ConversationListItem;
  title: string;
  children: ReactNode;
}) {
  if (isFormerGroupMember(conversation)) return children;

  return (
    <ConversationContextMenuEnabled
      conversationId={conversation.id}
      title={title}
    >
      {children}
    </ConversationContextMenuEnabled>
  );
}

function ConversationContextMenuEnabled({
  conversationId,
  title,
  children,
}: {
  conversationId: string;
  title: string;
  children: ReactNode;
}) {
  const { action, setAction, pending, confirm } =
    useConversationMaintenance(conversationId);

  return (
    <>
      <ContextMenu.Root>
        <ContextMenu.Trigger className="block w-full">
          {children}
        </ContextMenu.Trigger>
        <ContextMenu.Portal>
          <ContextMenu.Positioner className="z-[var(--z-dropdown)]">
            <ContextMenu.Popup className={menuPopupClassName}>
              <ContextMenu.Item
                className={menuItemClassName}
                onClick={() => setAction("clear")}
              >
                Clear chat
              </ContextMenu.Item>
              <ContextMenu.Item
                className={menuDangerClassName}
                onClick={() => setAction("delete")}
              >
                Delete chat
              </ContextMenu.Item>
            </ContextMenu.Popup>
          </ContextMenu.Positioner>
        </ContextMenu.Portal>
      </ContextMenu.Root>
      <ConversationConfirmDialog
        title={title}
        action={action}
        pending={pending}
        onOpenChange={(open) => {
          if (!open) setAction(null);
        }}
        onConfirm={() => {
          void confirm();
        }}
      />
    </>
  );
}
