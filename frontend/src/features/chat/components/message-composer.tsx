import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import {
  LoaderCircle,
  Mic,
  Paperclip,
  RotateCcw,
  Send,
  Square,
  Trash2,
  X,
} from "lucide-react";
import { Button, Textarea } from "@/shared/components";
import { connectSocket } from "@/shared/socket/socket";
import {
  AudioMessagePlayer,
  formatAudioDuration,
} from "./audio-message-player";

const typingPauseMs = 2000;
const typingHeartbeatMs = 2000;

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
  const [draft, setDraft] = useState<string>("");
  const isTypingRef = useRef(false);
  const lastTypingEmitAtRef = useRef(0);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recordingStartedAtRef = useRef(0);
  const recordingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const previewUrlRef = useRef<string | null>(null);
  const discardRecordingRef = useRef(false);
  const recordingGenerationRef = useRef(0);
  const mountedRef = useRef(true);
  const [isRecording, setIsRecording] = useState(false);
  const [isPreparingRecording, setIsPreparingRecording] = useState(false);
  const [isSendingAudio, setIsSendingAudio] = useState(false);
  const [recordingElapsedSec, setRecordingElapsedSec] = useState(0);
  const [recordedAudio, setRecordedAudio] = useState<{
    blob: Blob;
    url: string;
    durationSec: number;
  } | null>(null);
  const [recordingError, setRecordingError] = useState<string | null>(null);
  const canSend = draft.trim().length > 0;

  function clearRecordingTimer() {
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
  }

  function stopMediaStream(stream = streamRef.current) {
    stream?.getTracks().forEach((track) => track.stop());
    if (streamRef.current === stream) streamRef.current = null;
  }

  function clearRecordedAudio() {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }
    setRecordedAudio(null);
  }

  function recordingErrorMessage(error: unknown) {
    const name = error instanceof Error ? error.name : "";
    if (name === "NotAllowedError" || name === "PermissionDeniedError") {
      return "Microphone permission was denied. Allow microphone access and try again.";
    }
    if (name === "NotFoundError") {
      return "No microphone was found on this device.";
    }
    if (name === "NotReadableError") {
      return "The microphone is unavailable. Check that it isn't being used by another app.";
    }
    return "Could not start audio recording. Please try again.";
  }

  async function startRecording() {
    if (isPreparingRecording || isRecording || isSending || isSendingAudio)
      return;

    setRecordingError(null);
    setRecordingElapsedSec(0);
    setIsPreparingRecording(true);
    discardRecordingRef.current = false;

    try {
      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices?.getUserMedia ||
        typeof MediaRecorder === "undefined"
      ) {
        throw new Error("Media recording is not supported.");
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mountedRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      const generation = ++recordingGenerationRef.current;
      const chunks: Blob[] = [];

      const supportedMimeType = [
        "audio/webm;codecs=opus",
        "audio/ogg;codecs=opus",
        "audio/mp4",
      ].find((mimeType) => MediaRecorder.isTypeSupported(mimeType));
      const recorder = new MediaRecorder(
        stream,
        supportedMimeType ? { mimeType: supportedMimeType } : undefined,
      );
      recorderRef.current = recorder;
      recordingStartedAtRef.current = Date.now();

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.push(event.data);
      };
      recorder.onerror = () => {
        stopMediaStream(stream);
        if (generation !== recordingGenerationRef.current) return;
        discardRecordingRef.current = true;
        clearRecordingTimer();
        recorderRef.current = null;
        if (mountedRef.current) {
          setIsRecording(false);
          setRecordingError("Audio recording failed. Please try again.");
        }
      };
      recorder.onstop = () => {
        stopMediaStream(stream);
        if (recorderRef.current === recorder) recorderRef.current = null;
        if (generation !== recordingGenerationRef.current) return;
        clearRecordingTimer();
        if (!mountedRef.current || discardRecordingRef.current) {
          return;
        }

        const elapsedSec = (Date.now() - recordingStartedAtRef.current) / 1000;
        const durationSec = Math.min(300, Math.round(elapsedSec * 10) / 10);
        const blob = new Blob(chunks, {
          type: recorder.mimeType || chunks[0]?.type || "audio/webm",
        });
        setIsRecording(false);
        setRecordingElapsedSec(durationSec);

        if (elapsedSec < 0.5 || blob.size === 0) {
          setRecordingError(
            elapsedSec < 0.5
              ? "Record for at least half a second before sending."
              : "No audio was recorded. Please try again.",
          );
          return;
        }

        const url = URL.createObjectURL(blob);
        previewUrlRef.current = url;
        setRecordedAudio({ blob, url, durationSec });
      };

      recorder.start(250);
      setIsRecording(true);
      recordingTimerRef.current = setInterval(() => {
        const elapsed = (Date.now() - recordingStartedAtRef.current) / 1000;
        setRecordingElapsedSec(Math.min(300, elapsed));
        if (elapsed >= 300) stopRecording();
      }, 250);
    } catch (error) {
      clearRecordingTimer();
      stopMediaStream();
      recorderRef.current = null;
      if (mountedRef.current) {
        setIsRecording(false);
        setRecordingError(recordingErrorMessage(error));
      }
    } finally {
      if (mountedRef.current) setIsPreparingRecording(false);
    }
  }

  function stopRecording() {
    clearRecordingTimer();
    const recorder = recorderRef.current;
    if (recorder?.state === "recording") {
      recorder.stop();
    } else {
      setIsRecording(false);
      stopMediaStream();
    }
  }

  function discardRecording() {
    recordingGenerationRef.current += 1;
    discardRecordingRef.current = true;
    clearRecordingTimer();
    if (recorderRef.current?.state === "recording") {
      recorderRef.current.stop();
    }
    recorderRef.current = null;
    stopMediaStream();
    clearRecordedAudio();
    setIsRecording(false);
    setRecordingElapsedSec(0);
    setRecordingError(null);
  }

  function handleSendAudio() {
    if (!recordedAudio || isSending || isSendingAudio) return;

    setIsSendingAudio(true);
    setRecordingError(null);
    void Promise.resolve()
      .then(() => onSendAudio(recordedAudio.blob, recordedAudio.durationSec))
      .then(() => {
        if (!mountedRef.current) return;
        clearRecordedAudio();
        setRecordingElapsedSec(0);
      })
      .catch(() => undefined)
      .finally(() => {
        if (mountedRef.current) setIsSendingAudio(false);
      });
  }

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

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      clearRecordingTimer();
      discardRecordingRef.current = true;
      if (recorderRef.current?.state === "recording") {
        recorderRef.current.stop();
      }
      streamRef.current?.getTracks().forEach((track) => track.stop());
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    };
  }, []);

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
        {isRecording ? (
          <>
            <div
              role="status"
              aria-live="polite"
              className="flex min-w-0 flex-1 items-center gap-2 px-2 py-2"
            >
              <span className="relative flex size-3 shrink-0">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-destructive opacity-60" />
                <span className="relative inline-flex size-3 rounded-full bg-destructive" />
              </span>
              <span className="text-sm font-medium">Recording</span>
              <time className="text-sm tabular-nums text-muted-foreground">
                {formatAudioDuration(recordingElapsedSec)}
              </time>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              title="Cancel recording"
              aria-label="Cancel recording"
              className="mb-0.5 rounded-xl text-muted-foreground hover:bg-accent"
              onClick={discardRecording}
            >
              <X aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="icon-sm"
              title="Stop recording"
              aria-label="Stop recording"
              className="mb-0.5 mr-0.5 rounded-xl"
              onClick={stopRecording}
            >
              <Square aria-hidden="true" />
            </Button>
          </>
        ) : recordedAudio ? (
          <div className="flex min-w-0 flex-1 flex-col gap-1 px-2 py-1">
            <AudioMessagePlayer
              key={recordedAudio.url}
              src={recordedAudio.url}
              durationSec={recordedAudio.durationSec}
              className="px-1"
            />
            <div className="flex items-center justify-between gap-2">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                title="Discard recording"
                aria-label="Discard recording"
                className="rounded-xl text-muted-foreground hover:bg-accent"
                disabled={isSendingAudio}
                onClick={discardRecording}
              >
                <Trash2 aria-hidden="true" />
              </Button>
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="outline"
                  size="icon-sm"
                  title="Record again"
                  aria-label="Record again"
                  className="rounded-xl"
                  disabled={isSendingAudio || isSending}
                  onClick={() => {
                    clearRecordedAudio();
                    void startRecording();
                  }}
                >
                  <RotateCcw aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  size="sm"
                  aria-label="Send voice message"
                  className="rounded-xl"
                  disabled={isSendingAudio || isSending}
                  aria-busy={isSendingAudio || isSending}
                  onClick={handleSendAudio}
                >
                  {isSendingAudio || isSending ? (
                    <LoaderCircle aria-hidden="true" className="animate-spin" />
                  ) : (
                    <Send aria-hidden="true" />
                  )}
                  <span>
                    {isSendingAudio || isSending ? "Uploading" : "Send"}
                  </span>
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <>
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
                onChange={(event) =>
                  handleDraftChange(event.currentTarget.value)
                }
                onKeyDown={handleKeyDown}
                placeholder="Message..."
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
                aria-label={
                  isPreparingRecording
                    ? "Requesting microphone"
                    : "Record voice message"
                }
                className="mb-0.5 size-9 rounded-xl text-muted-foreground hover:bg-accent"
                disabled={isPreparingRecording || isSending}
                aria-busy={isPreparingRecording}
                onClick={() => void startRecording()}
              >
                {isPreparingRecording ? (
                  <LoaderCircle aria-hidden="true" className="animate-spin" />
                ) : (
                  <Mic aria-hidden="true" />
                )}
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
          </>
        )}
      </div>
      {recordingError ? (
        <p role="alert" className="mt-2 text-xs text-destructive">
          {recordingError}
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
