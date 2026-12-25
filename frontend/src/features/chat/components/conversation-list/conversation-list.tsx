import { useEffect, useRef, useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { Menu } from "@base-ui/react/menu";
import { useQueryClient } from "@tanstack/react-query";
import { MoreHorizontal, Trash2, X } from "lucide-react";
import toast from "react-hot-toast";
import { useNavigate, useParams } from "react-router";
import { useMe } from "@/features/auth";
import { getErrorMessage } from "@/lib/api-error";
import { queryKeys } from "@/lib/query-keys";
import { Button, Spinner } from "@/shared/components";
import { clearConversation } from "../../api";
import { useConversations } from "../../hooks";
import { invalidateConversations } from "../../lib/conversation-cache";
import { messageQueryKeys } from "../../constants/message-query-keys";
import { chatPaths } from "../../paths";
import type { ConversationListItem as Conversation } from "../../types";
import { ConversationEmptyState } from "./conversation-empty-state";
import { ConversationListItem } from "./conversation-list-item";
import { ConversationListStatus } from "./conversation-list-status";

const selectionHistoryKey = "conversationListSelection";
const deleteConcurrency = 5;

const menuPopupClassName =
  "min-w-40 origin-[var(--transform-origin)] rounded-xl border border-border bg-popover p-1 text-popover-foreground shadow-lg outline-none motion-safe:transition motion-safe:duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0";

const menuItemClassName =
  "flex cursor-pointer rounded-lg px-3 py-2 text-left text-sm outline-none select-none data-highlighted:bg-accent";

async function settleWithConcurrency<T>(
  items: T[],
  limit: number,
  task: (item: T) => Promise<unknown>,
) {
  const results: PromiseSettledResult<unknown>[] = new Array(items.length);
  let nextIndex = 0;

  async function worker() {
    while (nextIndex < items.length) {
      const current = nextIndex;
      nextIndex += 1;
      const item = items[current];
      if (item === undefined) continue;
      try {
        const value = await task(item);
        results[current] = { status: "fulfilled", value };
      } catch (reason) {
        results[current] = { status: "rejected", reason };
      }
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, () => worker()),
  );
  return results;
}

export function ConversationList({
  filter = "all",
}: {
  filter?: "all" | "unread";
}) {
  const conversations = useConversations();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { conversationId: openConversationId } = useParams();
  const { data: me } = useMe();
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const selectionModeRef = useRef(false);
  const confirmOpenRef = useRef(false);
  const pendingRef = useRef(false);

  const items = conversations.data ?? [];
  const visibleItems =
    filter === "unread"
      ? items.filter((conversation) => conversation.unreadCount > 0)
      : items;
  const selectedCount = selectedIds.size;

  selectionModeRef.current = selectionMode;
  confirmOpenRef.current = confirmOpen;
  pendingRef.current = pending;

  function leaveSelectionMode() {
    selectionModeRef.current = false;
    setSelectionMode(false);
    setSelectedIds(new Set());
    setConfirmOpen(false);
  }

  function requestExitSelection() {
    if (pendingRef.current) return;
    if (window.history.state?.[selectionHistoryKey]) {
      window.history.back();
      return;
    }
    leaveSelectionMode();
  }

  function enterSelectionMode(conversationId?: string) {
    if (!selectionModeRef.current) {
      window.history.pushState({ [selectionHistoryKey]: true }, "");
    }
    selectionModeRef.current = true;
    setSelectionMode(true);
    setSelectedIds((current) => {
      if (!conversationId) return current;
      const next = new Set(current);
      next.add(conversationId);
      return next;
    });
  }

  function toggleSelected(conversationId: string) {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (next.has(conversationId)) next.delete(conversationId);
      else next.add(conversationId);
      return next;
    });
  }

  useEffect(() => {
    function onPopState() {
      if (selectionModeRef.current) leaveSelectionMode();
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (!selectionModeRef.current || confirmOpenRef.current) return;
      event.preventDefault();
      requestExitSelection();
    }

    window.addEventListener("popstate", onPopState);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("popstate", onPopState);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  async function confirmDelete() {
    if (pending || selectedCount === 0) return;
    const userId = me?.id;
    if (!userId) return;

    const selectedConversations = items.filter((conversation) =>
      selectedIds.has(conversation.id),
    );

    pendingRef.current = true;
    setPending(true);
    try {
      const results = await settleWithConcurrency(
        selectedConversations,
        deleteConcurrency,
        (conversation) => clearConversation(conversation.id, true),
      );

      const failedIds = new Set<string>();
      const deletedIds: string[] = [];

      results.forEach((result, index) => {
        const conversation = selectedConversations[index];
        if (!conversation) return;
        if (result.status === "fulfilled") {
          deletedIds.push(conversation.id);
        } else {
          failedIds.add(conversation.id);
        }
      });

      if (deletedIds.length > 0) {
        queryClient.setQueryData<Conversation[]>(
          queryKeys.conversations(userId),
          (current) =>
            current?.filter((item) => !deletedIds.includes(item.id)),
        );

        for (const conversationId of deletedIds) {
          const detailKey = queryKeys.conversation(userId, conversationId);
          const messageKey = messageQueryKeys.conversation(
            userId,
            conversationId,
          );
          await queryClient.cancelQueries({ queryKey: detailKey, exact: true });
          await queryClient.cancelQueries({ queryKey: messageKey, exact: true });
          queryClient.removeQueries({ queryKey: detailKey, exact: true });
          queryClient.removeQueries({ queryKey: messageKey, exact: true });
        }
      }

      invalidateConversations(queryClient, userId);

      const failedCount = results.filter(
        (result) => result.status === "rejected",
      ).length;
      if (failedCount > 0) {
        toast.error(`${failedCount} chats could not be deleted`);
      }

      setConfirmOpen(false);
      setSelectedIds(failedIds);

      const deletedOpenChat = Boolean(
        openConversationId && deletedIds.includes(openConversationId),
      );

      pendingRef.current = false;
      setPending(false);

      if (failedIds.size === 0) {
        leaveSelectionMode();
        if (deletedOpenChat) {
          navigate(chatPaths.home, { replace: true });
        } else if (window.history.state?.[selectionHistoryKey]) {
          window.history.back();
        }
      } else if (deletedOpenChat) {
        navigate(chatPaths.home);
      }
    } finally {
      pendingRef.current = false;
      setPending(false);
    }
  }

  const listHeader = selectionMode ? (
    <div className="flex shrink-0 items-center gap-2 px-3 pb-2">
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label="Exit selection"
        disabled={pending}
        onClick={requestExitSelection}
      >
        <X aria-hidden="true" />
      </Button>
      <p className="min-w-0 flex-1 text-sm font-semibold">
        {selectedCount} selected
      </p>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label="Delete selected chats"
        disabled={pending || selectedCount === 0}
        onClick={() => setConfirmOpen(true)}
      >
        <Trash2 aria-hidden="true" />
      </Button>
    </div>
  ) : (
    <div className="hidden shrink-0 items-center justify-end px-3 pb-1 md:flex">
      <Menu.Root>
        <Menu.Trigger
          type="button"
          aria-label="Conversation list options"
          className="inline-flex size-8 cursor-pointer items-center justify-center rounded-full text-foreground outline-none hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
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
                onClick={() => enterSelectionMode()}
              >
                Select
              </Menu.Item>
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
    </div>
  );

  const confirmDialog = (
    <Dialog.Root
      open={confirmOpen}
      onOpenChange={(open) => {
        if (!open && pending) return;
        setConfirmOpen(open);
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-[var(--z-modal)] bg-foreground/35" />
        <Dialog.Popup
          role="alertdialog"
          className="fixed top-1/2 left-1/2 z-[var(--z-modal)] flex w-[min(22rem,calc(100%-2rem))] -translate-x-1/2 -translate-y-1/2 flex-col gap-4 rounded-2xl bg-surface p-5 text-foreground shadow-xl outline-none motion-safe:transition motion-safe:duration-200 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0"
        >
          <Dialog.Title className="font-heading text-base font-semibold">
            Delete {selectedCount} chats?
          </Dialog.Title>
          <Dialog.Description className="text-sm text-muted-foreground">
            This removes them from your list only.
          </Dialog.Description>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              disabled={pending}
              onClick={() => setConfirmOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={pending}
              aria-busy={pending}
              onClick={() => {
                void confirmDelete();
              }}
            >
              {pending ? <Spinner size="sm" label="" /> : null}
              Delete chats
            </Button>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );

  if (conversations.isError) {
    return (
      <ConversationListStatus
        title="Couldn't load conversations"
        message={getErrorMessage(conversations.error)}
        isRetrying={conversations.isFetching}
        onRetry={() => {
          void conversations.refetch();
        }}
      />
    );
  }

  if (
    items.length === 0 &&
    (conversations.isPending || conversations.isFetching)
  ) {
    return (
      <div
        role="status"
        className="flex min-h-0 flex-1 flex-col items-center justify-center px-6 py-8 text-center"
      >
        <span className="mb-4 flex size-12 items-center justify-center rounded-2xl bg-secondary text-primary">
          <Spinner label="" />
        </span>
        <h2 className="font-heading text-base font-semibold text-foreground">
          Loading
        </h2>
        <p className="mt-1.5 max-w-56 text-sm leading-relaxed text-muted-foreground">
          Fetching conversations.
        </p>
      </div>
    );
  }

  if (visibleItems.length === 0) {
    return (
      <ConversationEmptyState
        query=""
        emptyUnread={filter === "unread" && items.length > 0}
      />
    );
  }

  return (
    <>
      {listHeader}
      <ul
        aria-label="Conversation list"
        aria-busy={conversations.isFetching}
        className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto overscroll-contain px-2 pb-2"
      >
        {visibleItems.map((conversation) => (
          <ConversationListItem
            key={conversation.id}
            conversation={conversation}
            selectionMode={selectionMode}
            selected={selectedIds.has(conversation.id)}
            onToggleSelect={toggleSelected}
            onEnterSelection={enterSelectionMode}
          />
        ))}
      </ul>
      {confirmDialog}
    </>
  );
}
