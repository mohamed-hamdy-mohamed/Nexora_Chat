import {
  useLayoutEffect,
  type KeyboardEventHandler,
  type RefObject,
} from "react";
import {
  Check,
  ImagePlus,
  LoaderCircle,
  Mic,
  Pause,
  Send,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button, Textarea } from "@/shared/components";
import {
  AudioMessagePlayer,
  formatAudioDuration,
} from "../audio-message-player";
import type { VoiceRecordingState } from "../../hooks/use-voice-recording";

const sendActionClassName =
  "rounded-full bg-message-outgoing text-white shadow-sm ";

type MessageComposerInputProps = {
  conversationName: string;
  inputId: string;
  draft: string;
  isPreparingRecording: boolean;
  isSending: boolean;
  isCommandSending?: boolean;
  isSendingImage: boolean;
  isEditing?: boolean;
  canSaveEdit?: boolean;
  isSavingEdit?: boolean;
  onDraftChange: (value: string) => void;
  onKeyDown: KeyboardEventHandler<HTMLTextAreaElement>;
  onAttachImage: () => void;
  onStartRecording: () => void;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
};

export function MessageComposerInput({
  conversationName,
  inputId,
  draft,
  isPreparingRecording,
  isSending,
  isCommandSending = false,
  isSendingImage,
  isEditing = false,
  canSaveEdit = false,
  isSavingEdit = false,
  onDraftChange,
  onKeyDown,
  onAttachImage,
  onStartRecording,
  textareaRef,
}: MessageComposerInputProps) {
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
  }, [draft, textareaRef]);

  return (
    <>
      <label htmlFor={inputId} className="sr-only">
        Message {conversationName}...
      </label>
      {isEditing ? null : (
        <div className="flex shrink-0 items-end">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Attach image"
            className="mb-0.5 size-9 rounded-xl text-foreground hover:bg-accent"
            disabled={isSending || isSendingImage}
            onClick={onAttachImage}
          >
            <ImagePlus aria-hidden="true" />
          </Button>
        </div>
      )}
      <div className="flex min-w-0 flex-1 items-end">
        <Textarea
          dir="auto"
          ref={textareaRef}
          id={inputId}
          value={draft}
          onChange={(event) => onDraftChange(event.currentTarget.value)}
          onKeyDown={onKeyDown}
          placeholder="Message..."
          autoComplete="off"
          enterKeyHint={isEditing ? "done" : "send"}
          maxLength={isEditing ? 2000 : undefined}
          disabled={isSavingEdit}
          rows={1}
          className="min-h-10 max-h-32 min-w-0 flex-1 resize-none rounded-xl border-0 bg-transparent px-3 py-2 text-foreground shadow-none placeholder:text-muted-foreground focus-visible:outline-none"
        />
      </div>
      <div className="flex shrink-0 items-end">
        {isEditing ? (
          <Button
            type="submit"
            size="icon"
            aria-label="Save"
            disabled={!canSaveEdit || isSavingEdit}
            aria-busy={isSavingEdit}
            className={cn(sendActionClassName, "mb-0.5 mr-0.5 size-9 shrink-0")}
          >
            {isSavingEdit ? (
              <LoaderCircle aria-hidden="true" className="animate-spin" />
            ) : (
              <Check aria-hidden="true" />
            )}
          </Button>
        ) : draft.trim().length > 0 && !isPreparingRecording ? (
          <Button
            type="submit"
            size="icon"
            aria-label="Send message"
            disabled={isSending || isCommandSending || isSendingImage}
            className={cn(sendActionClassName, "mb-0.5 mr-0.5 size-9 shrink-0")}
          >
            <Send aria-hidden="true" className="fill-current " />
          </Button>
        ) : (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={
              isPreparingRecording
                ? "Requesting microphone"
                : "Record voice message"
            }
            className="mb-0.5 mr-0.5 size-9 rounded-full text-foreground hover:bg-accent "
            disabled={isPreparingRecording || isSending || isSendingImage}
            aria-busy={isPreparingRecording}
            onClick={onStartRecording}
          >
            {isPreparingRecording ? (
              <LoaderCircle aria-hidden="true" className="animate-spin" />
            ) : (
              <Mic aria-hidden="true" />
            )}
          </Button>
        )}
      </div>
    </>
  );
}

export function VoiceMessageControls({
  recording,
  isSending,
}: {
  recording: VoiceRecordingState;
  isSending: boolean;
}) {
  if (recording.isRecording) {
    return (
      <div className="flex min-h-10 w-full items-center gap-1 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-1 motion-safe:duration-200">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          title="Delete recording"
          aria-label="Delete recording"
          className="size-9 shrink-0 rounded-full text-destructive hover:bg-destructive/10 hover:text-destructive"
          onClick={recording.discardRecording}
        >
          <Trash2 aria-hidden="true" />
        </Button>
        <div className="flex min-w-0 flex-1 items-center gap-2 px-0.5">
          <span className="relative flex size-2.5 shrink-0" aria-hidden="true">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-recording opacity-60" />
            <span className="relative inline-flex size-2.5 rounded-full bg-recording" />
          </span>
          <time
            role="timer"
            className={cn(
              "w-10 shrink-0 text-sm font-medium tabular-nums",
              recording.recordingElapsedSec >= 270
                ? "text-recording"
                : "text-foreground",
            )}
          >
            {formatAudioDuration(recording.recordingElapsedSec)}
          </time>
          <span className="sr-only">Recording voice message</span>
          <span
            aria-hidden="true"
            className="flex h-8 min-w-0 flex-1 items-center justify-end gap-[2px] overflow-hidden"
          >
            {recording.recordingLevels.map((level) => (
              <span
                key={level.id}
                className="w-0.5 shrink-0 rounded-full bg-waveform"
                style={{
                  height: `${Math.round(Math.max(0.18, level.value) * 100)}%`,
                }}
              />
            ))}
          </span>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          title="Stop and preview"
          aria-label="Stop and preview voice message"
          className="size-9 shrink-0 rounded-full text-muted-foreground hover:bg-accent"
          onClick={() => recording.stopRecording()}
        >
          <Pause aria-hidden="true" />
        </Button>
        <Button
          type="button"
          size="icon"
          title="Send voice message"
          aria-label="Send voice message"
          className={cn(sendActionClassName, "mr-0.5 size-10 shrink-0")}
          disabled={
            recording.recordingElapsedSec < 0.5 || recording.isSendingAudio
          }
          onClick={() => recording.stopRecording({ send: true })}
        >
          <Send aria-hidden="true" className="size-5 fill-current" />
        </Button>
      </div>
    );
  }

  if (!recording.recordedAudio) return null;

  return (
    <div className="flex min-h-10 w-full items-center gap-1 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-1 motion-safe:duration-200 sm:gap-1.5">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        title="Delete recording"
        aria-label="Delete recording"
        className="size-9 shrink-0 rounded-full text-destructive hover:bg-destructive/10 hover:text-destructive"
        disabled={recording.isSendingAudio || isSending}
        onClick={recording.discardRecording}
      >
        <Trash2 aria-hidden="true" />
      </Button>
      <AudioMessagePlayer
        key={recording.recordedAudio.url}
        src={recording.recordedAudio.url}
        durationSec={recording.recordedAudio.durationSec}
        tone="incoming"
        compact
        className="min-w-0 flex-1"
      />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        title="Record again"
        aria-label="Record again"
        className="size-9 shrink-0 rounded-full text-muted-foreground hover:bg-accent"
        disabled={recording.isSendingAudio || isSending}
        onClick={() => {
          recording.clearRecordedAudio();
          void recording.startRecording();
        }}
      >
        <Mic aria-hidden="true" />
      </Button>
      <Button
        type="button"
        size="icon"
        aria-label={
          recording.isSendingAudio
            ? "Uploading voice message"
            : "Send voice message"
        }
        title={recording.isSendingAudio ? "Uploading" : "Send voice message"}
        className={cn(sendActionClassName, "mr-0.5 size-10 shrink-0")}
        disabled={recording.isSendingAudio || isSending}
        aria-busy={recording.isSendingAudio}
        onClick={recording.handleSendAudio}
      >
        {recording.isSendingAudio ? (
          <LoaderCircle aria-hidden="true" className="size-5 animate-spin" />
        ) : (
          <Send aria-hidden="true" className="size-5 fill-current" />
        )}
      </Button>
    </div>
  );
}
