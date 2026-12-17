import {
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { LoaderCircle, Send, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button, Textarea } from "@/shared/components";
import { useMessageComposerDraft } from "../../hooks/use-message-composer-draft";
import { useVoiceRecording } from "../../hooks/use-voice-recording";
import {
  clearReplyDraft,
  getReplyDraft,
  replySnippetText,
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
  onSend: (text: string, replyToId?: string) => Promise<unknown>;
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
  const imageInputRef = useRef<HTMLInputElement>(null);
  const imagePreviewUrlRef = useRef<string | null>(null);
  const { draft, setDraft, handleDraftChange, stopTyping } =
    useMessageComposerDraft(conversationId);
  const reply = useReplyDraft(conversationId);
  const recording = useVoiceRecording(async (blob, durationSec) => {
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

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      recording.isRecording ||
      recording.recordedAudio ||
      recording.isSendingAudio ||
      selectedImage ||
      isSendingImage
    ) {
      return;
    }
    const text = draft.trim();
    if (!text || isSending) return;

    stopTyping();
    const replyToId = getReplyDraft(conversationId)?.messageId;
    void onSend(text, replyToId)
      .then(() => {
        setDraft("");
        if (
          replyToId &&
          getReplyDraft(conversationId)?.messageId === replyToId
        ) {
          clearReplyDraft(conversationId);
        }
      })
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

  return (
    <form
      data-slot="message-composer"
      data-conversation-id={conversationId}
      className="chat-wallpaper shrink-0 px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6"
      aria-busy={
        recording.isPreparingRecording ||
        recording.isSendingAudio ||
        isSendingImage
      }
      onSubmit={handleSubmit}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !reply) return;
        event.preventDefault();
        clearReplyDraft(conversationId);
      }}
    >
      {reply ? (
        <div className="mb-1 flex items-center gap-2 rounded-xl bg-composer px-2 py-2 text-composer-foreground shadow-xl">
          <span
            aria-hidden="true"
            className="w-1 self-stretch rounded-full bg-accent"
          />
          <div className="min-w-0 flex-1">
            <p
              dir="auto"
              className="truncate text-xs font-semibold text-accent"
            >
              {reply.senderName}
            </p>
            <p
              dir="auto"
              className="line-clamp-2 text-xs break-words text-muted-foreground"
            >
              {replySnippetText(reply.type, reply.snippet)}
            </p>
          </div>
          {reply.imageUrl ? (
            <img
              src={reply.imageUrl}
              alt=""
              className="size-10 shrink-0 rounded-md object-cover"
            />
          ) : null}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Cancel reply"
            className="size-8 shrink-0 rounded-full text-muted-foreground hover:bg-accent"
            onClick={() => clearReplyDraft(conversationId)}
          >
            <X aria-hidden="true" />
          </Button>
        </div>
      ) : null}
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={handleImageSelection}
      />
      <div
        className={cn(
          "relative flex w-full gap-1 rounded-xl bg-composer p-1 text-composer-foreground shadow-xl focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring",
          recording.isRecording || recording.recordedAudio
            ? "items-center"
            : "items-end",
        )}
      >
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
        ) : recording.isRecording || recording.recordedAudio ? (
          <VoiceMessageControls recording={recording} isSending={isSending} />
        ) : (
          <MessageComposerInput
            conversationName={conversationName}
            inputId={inputId}
            draft={draft}
            isPreparingRecording={recording.isPreparingRecording}
            isSending={isSending}
            isSendingImage={isSendingImage}
            onDraftChange={handleDraftChange}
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
    </form>
  );
}
