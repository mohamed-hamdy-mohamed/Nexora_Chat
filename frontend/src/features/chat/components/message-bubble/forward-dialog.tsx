import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { useMutation } from "@tanstack/react-query";
import { X } from "lucide-react";
import toast from "react-hot-toast";
import { getErrorMessage } from "@/lib/api-error";
import { initials } from "@/lib/initials";
import { Avatar, Button, SearchInput, Spinner } from "@/shared/components";
import { forwardMessage } from "../../api";
import { useConversations } from "../../hooks";
import { conversationTitle } from "../../lib/conversations";
import type { ConversationListItem } from "../../types";
import { GroupAvatar } from "../group";
import type { BubbleMessage } from "./message-content";

const maxTargets = 5;

type ForwardDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  message: BubbleMessage;
  messages?: readonly BubbleMessage[];
};

function canForwardTo(conversation: ConversationListItem) {
  return (
    conversation.membershipStatus !== "left" &&
    conversation.membershipStatus !== "removed"
  );
}

function previewText(message: BubbleMessage) {
  if (message.type === "audio") return "Voice message";
  if (message.type === "image") return message.body.trim() || "Photo";
  return message.body;
}

export function ForwardDialog({
  open,
  onOpenChange,
  message,
  messages,
}: ForwardDialogProps) {
  const titleId = useId();
  const limitHintId = useId();
  const searchRef = useRef<HTMLInputElement>(null);
  const conversationsQuery = useConversations();
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const queue = messages && messages.length > 0 ? messages : [message];
  const preview = queue[0] ?? message;
  const forward = useMutation({
    mutationFn: async (targetConversationIds: string[]) => {
      const combined = new Map<
        string,
        Awaited<ReturnType<typeof forwardMessage>>[number]
      >();
      for (const item of queue) {
        const results = await forwardMessage(
          item.conversationId,
          item.id,
          targetConversationIds,
        );
        for (const result of results) {
          const previous = combined.get(result.conversationId);
          if (!result.message || result.error) {
            combined.set(result.conversationId, result);
            continue;
          }
          if (!previous) combined.set(result.conversationId, result);
        }
      }
      return targetConversationIds.map(
        (conversationId) =>
          combined.get(conversationId) ?? {
            conversationId,
            message: null,
          },
      );
    },
  });

  const wasOpenRef = useRef(open);
  const resetForwardRef = useRef(forward.reset);
  resetForwardRef.current = forward.reset;
  useEffect(() => {
    if (wasOpenRef.current && !open) {
      setSearch("");
      setSelected([]);
      setErrors({});
      resetForwardRef.current();
    }
    wasOpenRef.current = open;
  }, [open]);

  const query = search.trim().toLocaleLowerCase();
  const chats = (conversationsQuery.data ?? []).filter((conversation) => {
    if (!canForwardTo(conversation)) return false;
    if (!query) return true;
    return conversationTitle(conversation).toLocaleLowerCase().includes(query);
  });
  const atLimit = selected.length >= maxTargets;
  const pending = forward.isPending;

  function toggle(conversationId: string) {
    if (pending) return;
    setErrors((current) => {
      if (!current[conversationId]) return current;
      const next = { ...current };
      delete next[conversationId];
      return next;
    });
    setSelected((current) => {
      if (current.includes(conversationId)) {
        return current.filter((id) => id !== conversationId);
      }
      if (current.length >= maxTargets) return current;
      return [...current, conversationId];
    });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || selected.length === 0) return;

    const targetConversationIds = selected;
    setErrors({});
    forward.mutate(targetConversationIds, {
      onSuccess: (results) => {
        const byId = new Map(
          results.map((result) => [result.conversationId, result]),
        );
        const failedIds = targetConversationIds.filter((id) => {
          const result = byId.get(id);
          return !result?.message || Boolean(result.error);
        });
        if (failedIds.length === 0) {
          onOpenChange(false);
          toast.success(`Forwarded to ${targetConversationIds.length} chats`);
          return;
        }
        setSelected(failedIds);
        setErrors(
          Object.fromEntries(
            failedIds.map((id) => [
              id,
              byId.get(id)?.error || "Could not forward the message.",
            ]),
          ),
        );
      },
      onError: (error) => {
        toast.error(getErrorMessage(error));
      },
    });
  }

  return (
    <Dialog.Root
      open={open}
      modal
      onOpenChange={(next) => {
        if (!next && pending) return;
        onOpenChange(next);
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-[var(--z-modal)] bg-foreground/35" />
        <Dialog.Popup
          initialFocus={searchRef}
          className="fixed top-1/2 left-1/2 z-[var(--z-modal)] flex max-h-[min(36rem,calc(100%-2rem))] w-[min(24rem,calc(100%-2rem))] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl bg-surface text-foreground shadow-xl outline-none motion-safe:transition-opacity motion-safe:duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0"
        >
          <form
            className="flex min-h-0 flex-1 flex-col"
            aria-busy={pending}
            onSubmit={handleSubmit}
          >
            <div className="flex items-center justify-between px-3 pt-3">
              <Dialog.Title
                id={titleId}
                className="px-1 font-heading text-base font-semibold"
              >
                Forward to...
              </Dialog.Title>
              <Dialog.Close
                aria-label="Close forward"
                disabled={pending}
                className="inline-flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground disabled:opacity-50"
              >
                <X aria-hidden="true" className="size-4" />
              </Dialog.Close>
            </div>
            <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 py-3">
              <div className="rounded-lg bg-secondary px-3 py-2">
                <div className="flex items-center gap-2">
                  {queue.length === 1 &&
                  preview.type === "image" &&
                  preview.image ? (
                    <img
                      src={preview.image.url}
                      alt=""
                      className="size-10 shrink-0 rounded-md object-cover"
                    />
                  ) : null}
                  <p
                    dir="auto"
                    className="line-clamp-2 min-w-0 flex-1 text-sm break-words"
                  >
                    {queue.length > 1
                      ? `${queue.length} messages`
                      : previewText(preview)}
                  </p>
                </div>
              </div>
              <SearchInput
                ref={searchRef}
                value={search}
                onValueChange={setSearch}
                onClear={() => setSearch("")}
                placeholder="Search chats"
                aria-label="Search chats"
                clearLabel="Clear chat search"
                autoComplete="off"
                spellCheck={false}
                size="sm"
                disabled={pending}
              />
              {atLimit ? (
                <p id={limitHintId} className="text-xs text-muted-foreground">
                  You can forward to 5 chats.
                </p>
              ) : null}
              {conversationsQuery.isPending ? (
                <div className="flex justify-center py-6">
                  <Spinner size="sm" label="Loading chats" />
                </div>
              ) : conversationsQuery.isError ? (
                <p role="alert" className="text-sm text-destructive">
                  {getErrorMessage(conversationsQuery.error)}
                </p>
              ) : chats.length === 0 ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  No chats found
                </p>
              ) : (
                <ul
                  aria-labelledby={titleId}
                  aria-describedby={atLimit ? limitHintId : undefined}
                  className="flex flex-col"
                >
                  {chats.map((conversation) => {
                    const title = conversationTitle(conversation);
                    const checked = selected.includes(conversation.id);
                    const error = errors[conversation.id];
                    return (
                      <li key={conversation.id}>
                        <label className="flex cursor-pointer items-center gap-3 rounded-lg px-1 py-2 hover:bg-accent">
                          <input
                            type="checkbox"
                            className="size-4 shrink-0 accent-primary"
                            checked={checked}
                            disabled={pending || (!checked && atLimit)}
                            onChange={() => toggle(conversation.id)}
                          />
                          {conversation.type === "group" ? (
                            <GroupAvatar
                              size="sm"
                              avatarUrl={conversation.avatarUrl}
                              alt=""
                            />
                          ) : (
                            <Avatar
                              aria-hidden="true"
                              alt=""
                              avatarUrl={conversation.anotherUser?.avatarUrl}
                              fallback={initials(title) || "?"}
                              size="sm"
                            />
                          )}
                          <span
                            dir="auto"
                            className="min-w-0 flex-1 truncate text-sm"
                          >
                            {title}
                          </span>
                        </label>
                        {error ? (
                          <p
                            role="alert"
                            className="px-1 pb-1 text-xs text-destructive"
                          >
                            {error}
                          </p>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
            <Dialog.Description className="sr-only">
              Choose up to 5 chats. Each chat is sent on its own.
            </Dialog.Description>
            <div className="flex justify-end gap-2 border-t border-border px-4 py-3">
              <Button
                type="button"
                variant="secondary"
                disabled={pending}
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={pending || selected.length === 0}
                aria-busy={pending}
                aria-label={`Send to ${selected.length} chats`}
              >
                {pending ? <Spinner size="sm" label="" /> : null}
                {`Send ${selected.length}`}
              </Button>
            </div>
          </form>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
