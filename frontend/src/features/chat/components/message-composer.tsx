import { useId, useRef, type FormEvent, type KeyboardEvent } from "react";
import { cn } from "@/lib/utils";
import { useMessageComposerDraft } from "../hooks/use-message-composer-draft";
import { useVoiceRecording } from "../hooks/use-voice-recording";
import {
  MessageComposerInput,
  VoiceMessageControls,
} from "./message-composer-controls";

type MessageComposerProps = {
  conversationName: string;
  conversationId: string;
  onSend: (text: string) => Promise<unknown>;
  onSendAudio: (blob: Blob, durationSec: number) => Promise<unknown>;
  isSending?: boolean;
  errorMessage?: string;
};

export function MessageComposer({
  conversationName,
  conversationId,
  onSend,
  onSendAudio,
  isSending = false,
  errorMessage,
}: MessageComposerProps) {
  const inputId = useId();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const { draft, setDraft, handleDraftChange, stopTyping } =
    useMessageComposerDraft(conversationId);
  const recording = useVoiceRecording(onSendAudio, isSending);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (
      recording.isRecording ||
      recording.recordedAudio ||
      recording.isSendingAudio
    ) {
      return;
    }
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
      aria-busy={recording.isPreparingRecording || recording.isSendingAudio}
      onSubmit={handleSubmit}
    >
      <div
        className={cn(
          "relative flex w-full gap-1 rounded-xl bg-composer p-1 text-composer-foreground shadow-xl focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring",
          recording.isRecording || recording.recordedAudio
            ? "items-center"
            : "items-end",
        )}
      >
        {recording.isRecording || recording.recordedAudio ? (
          <VoiceMessageControls recording={recording} isSending={isSending} />
        ) : (
          <MessageComposerInput
            conversationName={conversationName}
            inputId={inputId}
            draft={draft}
            isPreparingRecording={recording.isPreparingRecording}
            isSending={isSending}
            onDraftChange={handleDraftChange}
            onKeyDown={handleKeyDown}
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
      {errorMessage ? (
        <p role="alert" className="mt-2 text-xs text-destructive">
          {errorMessage}
        </p>
      ) : null}
    </form>
  );
}
