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
  Pause,
  Send,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Button, Textarea } from "@/shared/components";
import { connectSocket } from "@/shared/socket/socket";
import {
  AudioMessagePlayer,
  formatAudioDuration,
} from "./audio-message-player";

const typingPauseMs = 2000;
const typingHeartbeatMs = 2000;
const maxRecordingSec = 300;
const recordingMeterBars = 36;
const sendActionClassName =
  "rounded-full bg-[#00a884] text-white shadow-sm hover:bg-[#008f72] dark:bg-[#00a884] dark:text-white dark:hover:bg-[#008f72]";

function emptyRecordingLevels() {
  return Array.from({ length: recordingMeterBars }, (_, index) => ({
    id: index,
    value: 0.16,
  }));
}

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
  const sendOnStopRef = useRef(false);
  const sendLockRef = useRef(false);
  const recordingGenerationRef = useRef(0);
  const mountedRef = useRef(true);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const recordingLevelIdRef = useRef(recordingMeterBars);
  const [isRecording, setIsRecording] = useState(false);
  const [isPreparingRecording, setIsPreparingRecording] = useState(false);
  const [isSendingAudio, setIsSendingAudio] = useState(false);
  const [recordingElapsedSec, setRecordingElapsedSec] = useState(0);
  const [recordingLevels, setRecordingLevels] = useState(emptyRecordingLevels);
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

  function closeRecordingMonitor() {
    analyserRef.current = null;
    const context = audioContextRef.current;
    audioContextRef.current = null;
    if (context && context.state !== "closed") {
      void context.close().catch(() => undefined);
    }
  }

  function stopMediaStream(stream = streamRef.current) {
    stream?.getTracks().forEach((track) => track.stop());
    if (streamRef.current === stream) streamRef.current = null;
    closeRecordingMonitor();
  }

  function resetRecordingLevels() {
    recordingLevelIdRef.current = recordingMeterBars;
    setRecordingLevels(emptyRecordingLevels());
  }

  function startRecordingMonitor(stream: MediaStream) {
    closeRecordingMonitor();
    if (typeof AudioContext === "undefined") return;

    try {
      const context = new AudioContext();
      const source = context.createMediaStreamSource(stream);
      const analyser = context.createAnalyser();
      analyser.fftSize = 256;
      analyser.smoothingTimeConstant = 0.65;
      source.connect(analyser);
      audioContextRef.current = context;
      analyserRef.current = analyser;
      void context.resume().catch(() => undefined);
    } catch {
      closeRecordingMonitor();
    }
  }

  function sampleRecordingLevel() {
    const analyser = analyserRef.current;
    if (!analyser) return;

    const samples = new Uint8Array(analyser.fftSize);
    analyser.getByteTimeDomainData(samples);
    let peak = 0;
    for (let index = 0; index < samples.length; index += 1) {
      peak = Math.max(peak, Math.abs(samples[index] - 128) / 128);
    }
    const value = Math.max(0.16, Math.min(1, peak));
    const id = recordingLevelIdRef.current++;
    setRecordingLevels((current) => [...current.slice(1), { id, value }]);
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
    if (name === "SecurityError") {
      return "Microphone access is blocked. Open Nexora over a secure connection and try again.";
    }
    if (error instanceof Error && error.name === "Error" && error.message.trim()) {
      return error.message.trim();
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
    sendOnStopRef.current = false;
    resetRecordingLevels();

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
      startRecordingMonitor(stream);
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
        sendOnStopRef.current = false;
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
        const shouldSend = sendOnStopRef.current;
        sendOnStopRef.current = false;
        stopMediaStream(stream);
        if (recorderRef.current === recorder) recorderRef.current = null;
        if (generation !== recordingGenerationRef.current) return;
        clearRecordingTimer();
        if (!mountedRef.current || discardRecordingRef.current) {
          return;
        }

        const elapsedSec = (Date.now() - recordingStartedAtRef.current) / 1000;
        const durationSec = Math.min(
          maxRecordingSec,
          Math.round(elapsedSec * 10) / 10,
        );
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
        if (shouldSend) sendRecordedBlob(blob, durationSec);
      };

      recorder.start(250);
      setIsRecording(true);
      recordingTimerRef.current = setInterval(() => {
        const elapsed = (Date.now() - recordingStartedAtRef.current) / 1000;
        setRecordingElapsedSec(Math.min(maxRecordingSec, elapsed));
        sampleRecordingLevel();
        if (elapsed >= maxRecordingSec) stopRecording();
      }, 100);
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

  function stopRecording(options?: { send?: boolean }) {
    sendOnStopRef.current = Boolean(options?.send);
    clearRecordingTimer();
    const recorder = recorderRef.current;
    if (recorder?.state === "recording") {
      recorder.stop();
    } else {
      sendOnStopRef.current = false;
      setIsRecording(false);
      stopMediaStream();
    }
  }

  function discardRecording() {
    recordingGenerationRef.current += 1;
    discardRecordingRef.current = true;
    sendOnStopRef.current = false;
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

  function sendRecordedBlob(blob: Blob, durationSec: number) {
    if (sendLockRef.current || isSending || isSendingAudio) return;

    sendLockRef.current = true;
    setIsSendingAudio(true);
    setRecordingError(null);
    void Promise.resolve()
      .then(() => onSendAudio(blob, durationSec))
      .then(() => {
        if (!mountedRef.current) return;
        clearRecordedAudio();
        setRecordingElapsedSec(0);
      })
      .catch(() => undefined)
      .finally(() => {
        sendLockRef.current = false;
        if (mountedRef.current) setIsSendingAudio(false);
      });
  }

  function handleSendAudio() {
    if (!recordedAudio || isSending || isSendingAudio) return;
    sendRecordedBlob(recordedAudio.blob, recordedAudio.durationSec);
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
      closeRecordingMonitor();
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
    if (isRecording || recordedAudio || isSendingAudio) return;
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
      aria-busy={isPreparingRecording || isSendingAudio}
      onSubmit={handleSubmit}
    >
      <div
        className={cn(
          "relative flex w-full gap-1 rounded-xl bg-composer p-1 text-composer-foreground shadow-xl focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring",
          isRecording || recordedAudio ? "items-center" : "items-end",
        )}
      >
        {isRecording ? (
          <div className="flex min-h-10 w-full items-center gap-1 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-1 motion-safe:duration-200">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              title="Delete recording"
              aria-label="Delete recording"
              className="size-9 shrink-0 rounded-full text-destructive hover:bg-destructive/10 hover:text-destructive"
              onClick={discardRecording}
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
                  recordingElapsedSec >= 270
                    ? "text-recording"
                    : "text-foreground",
                )}
              >
                {formatAudioDuration(recordingElapsedSec)}
              </time>
              <span className="sr-only">Recording voice message</span>
              <span
                aria-hidden="true"
                className="flex h-8 min-w-0 flex-1 items-center justify-end gap-[2px] overflow-hidden"
              >
                {recordingLevels.map((level) => (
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
              onClick={() => stopRecording()}
            >
              <Pause aria-hidden="true" />
            </Button>
            <Button
              type="button"
              size="icon"
              title="Send voice message"
              aria-label="Send voice message"
              className={cn(
                sendActionClassName,
                "mr-0.5 size-10 shrink-0",
              )}
              disabled={recordingElapsedSec < 0.5 || isSendingAudio}
              onClick={() => stopRecording({ send: true })}
            >
              <Send aria-hidden="true" className="size-5 fill-current" />
            </Button>
          </div>
        ) : recordedAudio ? (
          <div className="flex min-h-10 w-full items-center gap-1 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-1 motion-safe:duration-200 sm:gap-1.5">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              title="Delete recording"
              aria-label="Delete recording"
              className="size-9 shrink-0 rounded-full text-destructive hover:bg-destructive/10 hover:text-destructive"
              disabled={isSendingAudio || isSending}
              onClick={discardRecording}
            >
              <Trash2 aria-hidden="true" />
            </Button>
            <AudioMessagePlayer
              key={recordedAudio.url}
              src={recordedAudio.url}
              durationSec={recordedAudio.durationSec}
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
              disabled={isSendingAudio || isSending}
              onClick={() => {
                clearRecordedAudio();
                void startRecording();
              }}
            >
              <Mic aria-hidden="true" />
            </Button>
            <Button
              type="button"
              size="icon"
              aria-label={
                isSendingAudio ? "Uploading voice message" : "Send voice message"
              }
              title={isSendingAudio ? "Uploading" : "Send voice message"}
              className={cn(sendActionClassName, "mr-0.5 size-10 shrink-0")}
              disabled={isSendingAudio || isSending}
              aria-busy={isSendingAudio}
              onClick={handleSendAudio}
            >
              {isSendingAudio ? (
                <LoaderCircle aria-hidden="true" className="size-5 animate-spin" />
              ) : (
                <Send aria-hidden="true" className="size-5 fill-current" />
              )}
            </Button>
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
            <div className="flex shrink-0 items-end">
              {canSend && !isPreparingRecording ? (
                <Button
                  type="submit"
                  size="icon"
                  aria-label="Send message"
                  disabled={isSending}
                  className={cn(
                    sendActionClassName,
                    "mb-0.5 mr-0.5 size-9 shrink-0",
                  )}
                >
                  <Send aria-hidden="true" className="fill-current" />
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
                  className="mb-0.5 mr-0.5 size-9 rounded-full text-muted-foreground hover:bg-accent"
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
              )}
            </div>
          </>
        )}
        {isSendingAudio ? (
          <div
            role="progressbar"
            aria-label="Uploading voice message"
            className="pointer-events-none absolute inset-x-3 bottom-0.5 h-0.5 overflow-hidden rounded-full bg-upload-progress/20"
          >
            <div className="h-full w-full animate-pulse rounded-full bg-upload-progress" />
          </div>
        ) : null}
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
