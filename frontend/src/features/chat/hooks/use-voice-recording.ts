import { useEffect, useRef, useState } from "react";

const maxRecordingSec = 300;
const recordingMeterBars = 36;

function emptyRecordingLevels() {
  return Array.from({ length: recordingMeterBars }, (_, index) => ({
    id: index,
    value: 0.16,
  }));
}

export type RecordedAudio = {
  blob: Blob;
  url: string;
  durationSec: number;
};

export type VoiceRecordingState = {
  isRecording: boolean;
  isPreparingRecording: boolean;
  isSendingAudio: boolean;
  recordingElapsedSec: number;
  recordingLevels: { id: number; value: number }[];
  recordedAudio: RecordedAudio | null;
  recordingError: string | null;
  startRecording: () => Promise<void>;
  stopRecording: (options?: { send?: boolean }) => void;
  discardRecording: () => void;
  clearRecordedAudio: () => void;
  handleSendAudio: () => void;
};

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
  if (
    error instanceof Error &&
    error.name === "Error" &&
    error.message.trim()
  ) {
    return error.message.trim();
  }
  return "Could not start audio recording. Please try again.";
}

export function useVoiceRecording(
  onSendAudio: (blob: Blob, durationSec: number) => Promise<unknown>,
  isSending: boolean,
): VoiceRecordingState {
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
  const [recordedAudio, setRecordedAudio] = useState<RecordedAudio | null>(
    null,
  );
  const [recordingError, setRecordingError] = useState<string | null>(null);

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

  return {
    isRecording,
    isPreparingRecording,
    isSendingAudio,
    recordingElapsedSec,
    recordingLevels,
    recordedAudio,
    recordingError,
    startRecording,
    stopRecording,
    discardRecording,
    clearRecordedAudio,
    handleSendAudio,
  };
}
