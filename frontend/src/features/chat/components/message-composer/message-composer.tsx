import {
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import { useQuery } from "@tanstack/react-query";
import { EyeOff, LoaderCircle, Pencil, Send, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button, Textarea } from "@/shared/components";
import { useMessageComposerDraft } from "../../hooks/use-message-composer-draft";
import { listCommands } from "../../api";
import { useVoiceRecording } from "../../hooks/use-voice-recording";
import { useEditMessage } from "../message-bubble/hooks/use-message-mutations";
import {
  clearEditDraft,
  clearReplyDraft,
  getReplyDraft,
  replySnippetText,
  useEditDraft,
  useReplyDraft,
} from "../../lib/reply-draft";
import {
  MessageComposerInput,
  VoiceMessageControls,
} from "./message-composer-controls";

const maxImageSize = 10 * 1024 * 1024;
const sendActionClassName =
  "rounded-full bg-[#00a884] text-white shadow-sm hover:bg-[#008f72] dark:bg-[#00a884] dark:text-white dark:hover:bg-[#008f72]";

type MessageComposerProps = {
  conversationName: string;
  conversationId: string;
  onSend: (
    text: string,
    replyToId?: string,
    isCommand?: boolean,
  ) => Promise<unknown>;
  onSendAudio: (
    blob: Blob,
    durationSec: number,
    replyToId?: string,
  ) => Promise<unknown>;
  onSendImage: (
    file: File,
    caption: string,
    replyToId?: string,
  ) => Promise<unknown>;
  isSending?: boolean;
  errorMessage?: string;
};

export function MessageComposer({
  conversationName,
  conversationId,
  onSend,
  onSendAudio,
  onSendImage,
  isSending = false,
  errorMessage,
}: MessageComposerProps) {
  const inputId = useId();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const suggestionAnchorRef = useRef<HTMLDivElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const imagePreviewUrlRef = useRef<string | null>(null);
  const { draft, setDraft, handleDraftChange, stopTyping } =
    useMessageComposerDraft(conversationId);
  const reply = useReplyDraft(conversationId);
  const edit = useEditDraft(conversationId);
  const editMutation = useEditMessage(conversationId, edit?.messageId ?? "");
  const [editText, setEditText] = useState("");
  const recording = useVoiceRecording(async (blob, durationSec) => {
    setEphemeralNotice(null);
    const replyToId = getReplyDraft(conversationId)?.messageId;
    await onSendAudio(blob, durationSec, replyToId);
    if (replyToId && getReplyDraft(conversationId)?.messageId === replyToId) {
      clearReplyDraft(conversationId);
    }
  }, isSending);
  const [selectedImage, setSelectedImage] = useState<{
    file: File;
    url: string;
  } | null>(null);
  const [imageCaption, setImageCaption] = useState("");
  const [imageError, setImageError] = useState<string | null>(null);
  const [isSendingImage, setIsSendingImage] = useState(false);
  const [isCommandSending, setIsCommandSending] = useState(false);
  const [suggestionOpen, setSuggestionOpen] = useState(false);
  const [selectedSuggestion, setSelectedSuggestion] = useState(0);
  const [ephemeralNotice, setEphemeralNotice] = useState<string | null>(null);
  const commandsQuery = useQuery({
    queryKey: ["commands"],
    queryFn: listCommands,
    staleTime: 10 * 60 * 1000,
  });
  const commands = commandsQuery.data ?? [];
  const commandNames = new Set(
    commands.map((command) => command.name.toLowerCase()),
  );
  const isSuggestionDraft = draft.startsWith("/") && !/\s/.test(draft);
  const commandPrefix = draft.slice(1).toLowerCase();
  const commandSuggestions = commands.filter((command) =>
    command.name.toLowerCase().startsWith(commandPrefix),
  );
  const showSuggestions =
    !edit &&
    !selectedImage &&
    !recording.isRecording &&
    !recording.recordedAudio &&
    suggestionOpen &&
    isSuggestionDraft &&
    commandSuggestions.length > 0;
  const ephemeralTarget =
    typeof document === "undefined"
      ? null
      : document.querySelector('[data-slot="message-list"] > div');
  const suggestionPortalTarget =
    typeof document === "undefined" ? null : document.body;
  const suggestionRect = suggestionAnchorRef.current?.getBoundingClientRect();
  const suggestionBottom =
    suggestionRect && typeof window !== "undefined"
      ? window.innerHeight - suggestionRect.top + 4
      : undefined;

  function clearSelectedImage() {
    if (imagePreviewUrlRef.current) {
      URL.revokeObjectURL(imagePreviewUrlRef.current);
      imagePreviewUrlRef.current = null;
    }
    setSelectedImage(null);
    setImageCaption("");
  }

  function handleImageSelection(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setImageError("Choose an image file.");
      return;
    }
    if (file.size > maxImageSize) {
      setImageError("Images must be 10 MB or smaller.");
      return;
    }

    if (imagePreviewUrlRef.current) {
      URL.revokeObjectURL(imagePreviewUrlRef.current);
    }
    const url = URL.createObjectURL(file);
    imagePreviewUrlRef.current = url;
    setSelectedImage({ file, url });
    setImageCaption("");
    setImageError(null);
  }

  function handleSendImage() {
    if (!selectedImage || isSending || isSendingImage) return;

    stopTyping();
    setEphemeralNotice(null);
    setImageError(null);
    setIsSendingImage(true);
    const replyToId = getReplyDraft(conversationId)?.messageId;
    void onSendImage(selectedImage.file, imageCaption.trim(), replyToId)
      .then(() => {
        clearSelectedImage();
        if (
          replyToId &&
          getReplyDraft(conversationId)?.messageId === replyToId
        ) {
          clearReplyDraft(conversationId);
        }
      })
      .catch(() => undefined)
      .finally(() => setIsSendingImage(false));
  }

  function handleComposerDraftChange(value: string) {
    handleDraftChange(value);
    setSuggestionOpen(true);
  }

  function cancelEdit() {
    if (editMutation.isPending) return;
    clearEditDraft(conversationId);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (edit) {
      const text = editText.trim();
      if (
        !text ||
        text === edit.text ||
        text.length > 2000 ||
        editMutation.isPending
      ) {
        return;
      }
      stopTyping();
      editMutation.mutate(text, {
        onSuccess: () => clearEditDraft(conversationId),
      });
      return;
    }
    if (
      recording.isRecording ||
      recording.recordedAudio ||
      recording.isSendingAudio ||
      selectedImage ||
      isSendingImage
    ) {
      return;
    }
    const rawDraft = draft;
    const text = rawDraft.trim();
    if (!text || isSending) return;

    stopTyping();
    setEphemeralNotice(null);
    const replyToId = getReplyDraft(conversationId)?.messageId;
    const firstWord = text.split(/\s+/)[0]?.slice(1).toLowerCase();
    const isCommand =
      text.startsWith("/") && Boolean(firstWord && commandNames.has(firstWord));
    if (isCommand) setIsCommandSending(true);
    void onSend(text, replyToId, isCommand)
      .then((result) => {
        if (
          typeof result === "object" &&
          result !== null &&
          "kind" in result &&
          result.kind === "ephemeral" &&
          "text" in result &&
          typeof result.text === "string"
        ) {
          setEphemeralNotice(result.text);
          return;
        }
        setDraft("");
        if (
          replyToId &&
          getReplyDraft(conversationId)?.messageId === replyToId
        ) {
          clearReplyDraft(conversationId);
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (isCommand) setIsCommandSending(false);
      });
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Escape" && showSuggestions) {
      event.preventDefault();
      setSuggestionOpen(false);
      return;
    }

    if (
      showSuggestions &&
      (event.key === "ArrowDown" || event.key === "ArrowUp")
    ) {
      event.preventDefault();
      const direction = event.key === "ArrowDown" ? 1 : -1;
      setSelectedSuggestion(
        (current) =>
          (current + direction + commandSuggestions.length) %
          commandSuggestions.length,
      );
      return;
    }
    if (
      showSuggestions &&
      (event.key === "Enter" || event.key === "Tab") &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      const command = commandSuggestions[selectedSuggestion];
      if (command) selectCommand(command.name);
      return;
    }
    if (event.key === "Escape" && edit) {
      event.preventDefault();
      event.stopPropagation();
      cancelEdit();
      return;
    }

    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  }

  function selectCommand(name: string) {
    setDraft(`/${name} `);
    setSuggestionOpen(false);
    requestAnimationFrame(() => {
      const node = textareaRef.current;
      node?.focus();
      node?.setSelectionRange(node.value.length, node.value.length);
    });
  }

  useEffect(
    () => () => {
      if (imagePreviewUrlRef.current) {
        URL.revokeObjectURL(imagePreviewUrlRef.current);
      }
    },
    [],
  );

  useEffect(() => {
    if (!reply) return;
    textareaRef.current?.focus();
  }, [reply]);

  useEffect(() => {
    if (!edit) {
      setEditText("");
      return;
    }
    stopTyping();
    if (imagePreviewUrlRef.current) {
      URL.revokeObjectURL(imagePreviewUrlRef.current);
      imagePreviewUrlRef.current = null;
    }
    setSelectedImage(null);
    setImageCaption("");
    setEditText(edit.text);
    const frame = requestAnimationFrame(() => {
      const node = textareaRef.current;
      if (!node) return;
      node.focus();
      const end = node.value.length;
      node.setSelectionRange(end, end);
    });
    return () => cancelAnimationFrame(frame);
  }, [edit]);

  useEffect(() => {
    setSelectedSuggestion(0);
    if (!isSuggestionDraft) setSuggestionOpen(false);
  }, [draft, isSuggestionDraft]);

  useEffect(() => {
    if (!ephemeralNotice) return;
    const frame = requestAnimationFrame(() => {
      const scroller = document.querySelector('[data-slot="message-list"]');
      scroller?.scrollTo({ top: scroller.scrollHeight, behavior: "smooth" });
    });
    return () => cancelAnimationFrame(frame);
  }, [ephemeralNotice]);

  useEffect(
    () => () => {
      clearEditDraft(conversationId);
    },
    [conversationId],
  );

  return (
    <form
      data-slot="message-composer"
      data-conversation-id={conversationId}
      className="chat-wallpaper shrink-0 px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6"
      aria-busy={
        recording.isPreparingRecording ||
        recording.isSendingAudio ||
        isSendingImage ||
        editMutation.isPending
      }
      onSubmit={handleSubmit}
      onKeyDown={(event) => {
        if (event.defaultPrevented || event.key !== "Escape") return;
        if (edit) {
          event.preventDefault();
          cancelEdit();
          return;
        }
        if (!reply) return;
        event.preventDefault();
        clearReplyDraft(conversationId);
      }}
    >
      {edit ? (
        <ComposerPreviewBar
          title="Edit message"
          preview={edit.text}
          previewClassName="truncate"
          leading={
            <Pencil
              aria-hidden="true"
              className="size-4 shrink-0 text-accent"
            />
          }
          cancelLabel="Cancel edit"
          onCancel={cancelEdit}
        />
      ) : reply ? (
        <ComposerPreviewBar
          title={reply.senderName}
          preview={replySnippetText(reply.type, reply.snippet)}
          previewClassName="line-clamp-2"
          trailing={
            reply.imageUrl ? (
              <img
                src={reply.imageUrl}
                alt=""
                className="size-10 shrink-0 rounded-md object-cover"
              />
            ) : null
          }
          cancelLabel="Cancel reply"
          onCancel={() => clearReplyDraft(conversationId)}
        />
      ) : null}
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleImageSelection}
      />
      <div
        ref={suggestionAnchorRef}
        className={cn(
          "relative flex w-full gap-1 rounded-xl bg-composer p-1 text-composer-foreground shadow-xl focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring",
          recording.isRecording || recording.recordedAudio
            ? "items-center"
            : "items-end",
        )}
      >
        {showSuggestions &&
        suggestionPortalTarget &&
        suggestionRect &&
        suggestionBottom !== undefined
          ? createPortal(
              <div
                role="listbox"
                aria-label="Slash commands"
                style={{
                  position: "fixed",
                  left: suggestionRect.left,
                  width: suggestionRect.width,
                  bottom: suggestionBottom,
                  zIndex: 50,
                }}
                className="max-h-52 overflow-y-auto rounded-xl border border-border bg-popover p-1 text-popover-foreground shadow-lg"
              >
                {commandSuggestions.map((command, index) => (
                  <button
                    key={command.name}
                    type="button"
                    role="option"
                    aria-selected={index === selectedSuggestion}
                    className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-left outline-none select-none data-highlighted:bg-accent"
                    data-highlighted={
                      index === selectedSuggestion ? "" : undefined
                    }
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => selectCommand(command.name)}
                  >
                    <span className="shrink-0 text-sm font-medium">
                      {command.usage}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">
                      {command.summary}
                    </span>
                  </button>
                ))}
              </div>,
              suggestionPortalTarget,
            )
          : null}
        {selectedImage ? (
          <div className="flex min-h-16 w-full items-center gap-2 p-1.5">
            <img
              src={selectedImage.url}
              alt={selectedImage.file.name}
              className="size-14 shrink-0 rounded-lg object-cover"
            />
            <Textarea
              value={imageCaption}
              onChange={(event) => setImageCaption(event.currentTarget.value)}
              placeholder="Add a caption..."
              aria-label="Image caption"
              rows={1}
              className="min-h-10 max-h-24 min-w-0 flex-1 resize-none rounded-xl border-0 bg-transparent px-3 py-2 text-foreground shadow-none placeholder:text-muted-foreground focus-visible:outline-none"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Cancel image"
              disabled={isSendingImage}
              className="size-9 shrink-0 rounded-full text-muted-foreground hover:bg-accent"
              onClick={clearSelectedImage}
            >
              <X aria-hidden="true" />
            </Button>
            <Button
              type="button"
              size="icon"
              aria-label={isSendingImage ? "Sending image" : "Send image"}
              disabled={isSendingImage || isSending}
              aria-busy={isSendingImage}
              className={cn(sendActionClassName, "mr-0.5 size-10 shrink-0")}
              onClick={handleSendImage}
            >
              {isSendingImage ? (
                <LoaderCircle aria-hidden="true" className="animate-spin" />
              ) : (
                <Send aria-hidden="true" className="fill-current" />
              )}
            </Button>
          </div>
        ) : !edit && (recording.isRecording || recording.recordedAudio) ? (
          <VoiceMessageControls recording={recording} isSending={isSending} />
        ) : (
          <MessageComposerInput
            conversationName={conversationName}
            inputId={inputId}
            draft={edit ? editText : draft}
            isPreparingRecording={recording.isPreparingRecording}
            isSending={isSending}
            isCommandSending={isCommandSending}
            isSendingImage={isSendingImage}
            isEditing={Boolean(edit)}
            canSaveEdit={
              Boolean(edit) &&
              editText.trim().length >= 1 &&
              editText.trim() !== edit?.text
            }
            isSavingEdit={editMutation.isPending}
            onDraftChange={edit ? setEditText : handleComposerDraftChange}
            onKeyDown={handleKeyDown}
            onAttachImage={() => imageInputRef.current?.click()}
            onStartRecording={() => void recording.startRecording()}
            textareaRef={textareaRef}
          />
        )}
        {recording.isSendingAudio ? (
          <div
            role="progressbar"
            aria-label="Uploading voice message"
            className="pointer-events-none absolute inset-x-3 bottom-0.5 h-0.5 overflow-hidden rounded-full bg-upload-progress/20"
          >
            <div className="h-full w-full animate-pulse rounded-full bg-upload-progress" />
          </div>
        ) : null}
      </div>
      {recording.recordingError ? (
        <p role="alert" className="mt-2 text-xs text-destructive">
          {recording.recordingError}
        </p>
      ) : null}
      {imageError ? (
        <p role="alert" className="mt-2 text-xs text-destructive">
          {imageError}
        </p>
      ) : null}
      {errorMessage ? (
        <p role="alert" className="mt-2 text-xs text-destructive">
          {errorMessage}
        </p>
      ) : null}
      {ephemeralNotice && ephemeralTarget
        ? createPortal(
            <div
              role="status"
              aria-live="polite"
              className="relative mx-auto my-3 w-[calc(100%-2rem)] max-w-[420px] rounded-xl border border-border bg-muted/40 px-4 py-3 text-sm text-foreground"
            >
              <div className="flex items-center gap-2 pr-7">
                <EyeOff
                  aria-hidden="true"
                  className="size-4 shrink-0 text-muted-foreground"
                />
                <p className="font-medium">Only you can see this</p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Dismiss notice"
                className="absolute right-1.5 top-1.5 size-7 rounded-full text-muted-foreground hover:bg-accent"
                onClick={() => setEphemeralNotice(null)}
              >
                <X aria-hidden="true" className="size-3.5" />
              </Button>
              <div className="mt-2 whitespace-pre-wrap text-start">
                {ephemeralNotice.split("\n").map((line, index) => {
                  const separatorIndex = line.indexOf(" - ");
                  if (separatorIndex === -1) {
                    return (
                      <div key={`${index}-${line}`}>{line || "\u00A0"}</div>
                    );
                  }
                  const command = line.slice(0, separatorIndex);
                  const description = line.slice(separatorIndex + 3);
                  return (
                    <div key={`${index}-${line}`}>
                      <span className="font-mono font-semibold text-foreground">
                        {command}
                      </span>
                      <span className="text-muted-foreground">
                        {" - "}
                        {description}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>,
            ephemeralTarget,
          )
        : null}
    </form>
  );
}

function ComposerPreviewBar({
  title,
  preview,
  previewClassName,
  leading,
  trailing,
  cancelLabel,
  onCancel,
}: {
  title: string;
  preview: string;
  previewClassName: string;
  leading?: ReactNode;
  trailing?: ReactNode;
  cancelLabel: string;
  onCancel: () => void;
}) {
  return (
    <div className="mb-1 flex items-center gap-2 rounded-xl border-s-4 border-accent bg-composer px-2 py-2 text-start text-composer-foreground shadow-xl">
      {leading}
      <div className="min-w-0 flex-1">
        <p
          dir="auto"
          className="truncate text-start text-xs font-semibold text-accent"
        >
          {title}
        </p>
        <p
          dir="auto"
          className={cn(
            "text-start text-xs break-words text-muted-foreground",
            previewClassName,
          )}
        >
          {preview}
        </p>
      </div>
      {trailing}
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={cancelLabel}
        className="size-8 shrink-0 rounded-full text-muted-foreground hover:bg-accent"
        onClick={onCancel}
      >
        <X aria-hidden="true" />
      </Button>
    </div>
  );
}
