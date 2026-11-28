import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { Mic, Paperclip, Send } from "lucide-react";
import { Button, Textarea } from "@/shared/components";
import { connectSocket } from "@/shared/socket/socket";

const typingPauseMs = 2000;
const typingHeartbeatMs = 2000;

type MessageComposerProps = {
  conversationName: string;
  conversationId: string;
  onSend: (text: string) => Promise<unknown>;
  isSending?: boolean;
  errorMessage?: string;
};

export function MessageComposer({
  conversationName,
  conversationId,
  onSend,
  isSending = false,
  errorMessage,
}: MessageComposerProps) {
  const inputId = useId();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [draft, setDraft] = useState<string>("");
  const isTypingRef = useRef(false);
  const lastTypingEmitAtRef = useRef(0);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const canSend = draft.trim().length > 0;

  function stopTyping() {
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
      typingTimeoutRef.current = null;
    }
    if (!isTypingRef.current) return;

    isTypingRef.current = false;
    lastTypingEmitAtRef.current = 0;
    connectSocket().volatile.emit("typing", {
      conversationId,
      isTyping: false,
    });
  }

  function handleDraftChange(value: string) {
    setDraft(value);
    if (value.length === 0) {
      stopTyping();
      return;
    }

    const now = Date.now();
    if (!isTypingRef.current) {
      isTypingRef.current = true;
      lastTypingEmitAtRef.current = now;
      connectSocket().volatile.emit("typing", {
        conversationId,
        isTyping: true,
      });
    } else if (now - lastTypingEmitAtRef.current >= typingHeartbeatMs) {
      lastTypingEmitAtRef.current = now;
      connectSocket().volatile.emit("typing", {
        conversationId,
        isTyping: true,
      });
    }

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    typingTimeoutRef.current = setTimeout(() => {
      typingTimeoutRef.current = null;
      stopTyping();
    }, typingPauseMs);
  }

  useEffect(
    () => () => {
      stopTyping();
    },
    [conversationId],
  );

  useLayoutEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    textarea.style.height = "auto";
    const maxHeight = Number.parseFloat(
      window.getComputedStyle(textarea).maxHeight,
    );
    const scrollHeight = textarea.scrollHeight;
    const nextHeight = Number.isFinite(maxHeight)
      ? Math.min(scrollHeight, maxHeight)
      : scrollHeight;
    textarea.style.height = `${nextHeight}px`;
    textarea.style.overflowY =
      Number.isFinite(maxHeight) && scrollHeight > maxHeight
        ? "auto"
        : "hidden";
  }, [draft]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = draft.trim();
    if (!text || isSending) return;

    stopTyping();
    void onSend(text)
      .then(() => setDraft(""))
      .catch(() => undefined);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  }

  return (
    <form
      data-slot="message-composer"
      data-conversation-id={conversationId}
      className="chat-wallpaper shrink-0 px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6"
      onSubmit={handleSubmit}
    >
      <div className="relative flex w-full items-end gap-1 rounded-xl bg-surface p-1 shadow-xl focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring">
        <label htmlFor={inputId} className="sr-only">
          Message {conversationName}...
        </label>
        <div className="flex shrink-0 items-end">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Attach file"
            className="mb-0.5 size-9 rounded-xl text-muted-foreground hover:bg-accent"
          >
            <Paperclip aria-hidden="true" />
          </Button>
        </div>
        <div className="flex min-w-0 flex-1 items-end">
          <Textarea
            ref={textareaRef}
            id={inputId}
            value={draft}
            onChange={(event) => handleDraftChange(event.currentTarget.value)}
            onKeyDown={handleKeyDown}
            placeholder={`Message...`}
            autoComplete="off"
            enterKeyHint="send"
            rows={1}
            className="min-h-10 max-h-32 min-w-0 flex-1 resize-none rounded-xl border-0 bg-transparent px-3 py-2 text-foreground shadow-none placeholder:text-muted-foreground focus-visible:outline-none"
          />
        </div>
        <div className="flex shrink-0 items-end gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Record voice message"
            className="mb-0.5 size-9 rounded-xl text-muted-foreground hover:bg-accent"
          >
            <Mic aria-hidden="true" />
          </Button>
          <Button
            type="submit"
            size="icon"
            aria-label="Send message"
            disabled={!canSend || isSending}
            className="mb-0.5 mr-0.5 size-9 shrink-0 rounded-xl"
          >
            <Send aria-hidden="true" />
          </Button>
        </div>
      </div>
      {errorMessage ? (
        <p role="alert" className="mt-2 text-xs text-destructive">
          {errorMessage}
        </p>
      ) : null}
    </form>
  );
}
