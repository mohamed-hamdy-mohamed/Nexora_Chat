import {
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { LoaderCircle, Pause, Play } from "lucide-react";
import { Button } from "@/shared/components";
import { cn } from "@/lib/utils";

const waveformBars = 32;
const voicePlaybackEvent = "nexora-voice-playback";

type AudioMessagePlayerProps = {
  src: string;
  durationSec: number;
  tone?: "incoming" | "outgoing";
  /** Single-row player used in the composer preview. */
  compact?: boolean;
  className?: string;
};

export function formatAudioDuration(seconds: number) {
  const totalSeconds = Number.isFinite(seconds)
    ? Math.max(0, Math.floor(seconds))
    : 0;
  const minutes = Math.floor(totalSeconds / 60);
  const remainingSeconds = String(totalSeconds % 60).padStart(2, "0");
  return `${minutes}:${remainingSeconds}`;
}

function buildWaveform(seed: string, count = waveformBars) {
  let hash = 2166136261;
  for (let index = 0; index < seed.length; index += 1) {
    hash ^= seed.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }

  return Array.from({ length: count }, (_, index) => {
    hash ^= index + 1;
    hash = Math.imul(hash, 2246822519);
    const unit = ((hash >>> 0) % 1000) / 1000;
    const shaped =
      0.32 + Math.abs(Math.sin(index * 0.62 + unit * Math.PI)) * 0.68;
    return Math.min(1, shaped);
  });
}

function useWaveformBarCount(enabled: boolean) {
  const ref = useRef<HTMLDivElement>(null);
  const [barCount, setBarCount] = useState(waveformBars);

  useLayoutEffect(() => {
    if (!enabled) return;
    const element = ref.current;
    if (!element) return;

    const update = () => {
      const width = element.clientWidth;
      if (width <= 0) return;
      const next = Math.max(1, Math.min(64, Math.floor(width / 4)));
      setBarCount((current) => (current === next ? current : next));
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(element);
    return () => observer.disconnect();
  }, [enabled]);

  return { waveformRef: ref, barCount: enabled ? barCount : waveformBars };
}

export function AudioMessagePlayer({
  src,
  durationSec,
  tone = "incoming",
  compact = false,
  className,
}: AudioMessagePlayerProps) {
  const playerId = useId();
  const audioRef = useRef<HTMLAudioElement>(null);
  const { waveformRef, barCount } = useWaveformBarCount(compact);
  const waveform = useMemo(
    () => buildWaveform(src, barCount),
    [src, barCount],
  );
  const [currentTime, setCurrentTime] = useState(0);
  const [mediaDuration, setMediaDuration] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isBuffering, setIsBuffering] = useState(false);
  const [hasError, setHasError] = useState(false);
  const fallbackDuration =
    Number.isFinite(durationSec) && durationSec > 0 ? durationSec : 0;
  const totalDuration =
    Number.isFinite(mediaDuration) && mediaDuration > 0
      ? mediaDuration
      : fallbackDuration;
  const progress = totalDuration > 0 ? currentTime / totalDuration : 0;
  const shownTime = isPlaying || currentTime > 0 ? currentTime : 0;

  useEffect(() => {
    setCurrentTime(0);
    setMediaDuration(0);
    setIsPlaying(false);
    setIsBuffering(false);
    setHasError(false);
    return () => audioRef.current?.pause();
  }, [src]);

  useEffect(() => {
    function pauseIfAnotherVoiceStarts(event: Event) {
      const activeId = (event as CustomEvent<string>).detail;
      if (activeId !== playerId) audioRef.current?.pause();
    }

    window.addEventListener(voicePlaybackEvent, pauseIfAnotherVoiceStarts);
    return () =>
      window.removeEventListener(voicePlaybackEvent, pauseIfAnotherVoiceStarts);
  }, [playerId]);

  function togglePlayback() {
    const audio = audioRef.current;
    if (!audio || hasError) return;

    if (audio.paused) {
      setIsBuffering(true);
      window.dispatchEvent(
        new CustomEvent(voicePlaybackEvent, { detail: playerId }),
      );
      void audio.play().catch(() => {
        setHasError(true);
        setIsBuffering(false);
        setIsPlaying(false);
      });
    } else {
      audio.pause();
    }
  }

  function seek(value: string) {
    const audio = audioRef.current;
    if (!audio || totalDuration <= 0) return;

    const nextTime = Math.min(totalDuration, Math.max(0, Number(value)));
    if (!Number.isFinite(nextTime)) return;
    audio.currentTime = nextTime;
    setCurrentTime(nextTime);
  }

  return (
    <div
      data-slot="audio-message-player"
      data-tone={tone}
      className={cn(
        "flex min-w-0 items-center",
        compact ? "gap-2" : "gap-2.5",
        className,
      )}
      aria-busy={isBuffering}
    >
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        className="sr-only"
        aria-hidden="true"
        onLoadedMetadata={(event) => {
          const duration = event.currentTarget.duration;
          if (Number.isFinite(duration)) setMediaDuration(duration);
        }}
        onDurationChange={(event) => {
          const duration = event.currentTarget.duration;
          if (Number.isFinite(duration) && duration > 0) {
            setMediaDuration(duration);
          }
        }}
        onTimeUpdate={(event) =>
          setCurrentTime(event.currentTarget.currentTime)
        }
        onPlay={() => setIsPlaying(true)}
        onPlaying={() => {
          setIsPlaying(true);
          setIsBuffering(false);
        }}
        onPause={() => setIsPlaying(false)}
        onWaiting={() => {
          if (!audioRef.current?.paused) setIsBuffering(true);
        }}
        onCanPlay={() => setIsBuffering(false)}
        onEnded={(event) => {
          setCurrentTime(event.currentTarget.duration || totalDuration);
          setIsPlaying(false);
          setIsBuffering(false);
        }}
        onError={() => {
          setHasError(true);
          setIsBuffering(false);
          setIsPlaying(false);
        }}
      />
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        className={cn(
          "shrink-0 rounded-full",
          compact
            ? "size-8 bg-muted text-foreground hover:bg-accent hover:text-foreground"
            : tone === "outgoing"
              ? "size-9 bg-white/20 text-white hover:bg-white/30 hover:text-white"
              : "size-9 bg-foreground/10 text-foreground hover:bg-foreground/15 hover:text-foreground",
        )}
        aria-label={isPlaying ? "Pause voice message" : "Play voice message"}
        disabled={hasError}
        onClick={togglePlayback}
      >
        {isBuffering ? (
          <LoaderCircle aria-hidden="true" className="animate-spin" />
        ) : isPlaying ? (
          <Pause
            aria-hidden="true"
            className={compact ? "size-[18px] fill-current" : undefined}
          />
        ) : (
          <Play
            aria-hidden="true"
            className={cn(
              "translate-x-px",
              compact && "size-[18px] fill-current",
            )}
          />
        )}
      </Button>
      {hasError ? (
        <span role="alert" className="min-w-0 text-xs leading-4">
          Audio unavailable
        </span>
      ) : (
        <div
          className={cn(
            "min-w-0 flex-1",
            compact && "flex items-center gap-2",
          )}
        >
          {compact ? (
            <span className="w-10 shrink-0 text-left text-sm leading-none font-medium tabular-nums text-foreground">
              {formatAudioDuration(
                isPlaying || shownTime > 0 ? shownTime : totalDuration,
              )}
            </span>
          ) : null}
          <div
            ref={compact ? waveformRef : undefined}
            className={cn(
              "relative rounded-sm focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring",
              compact ? "h-8 min-w-0 flex-1" : "h-9",
            )}
          >
            <input
              type="range"
              min={0}
              max={totalDuration > 0 ? totalDuration : 1}
              step={0.1}
              value={Math.min(shownTime, totalDuration || 0)}
              aria-label="Seek voice message"
              aria-valuemin={0}
              aria-valuemax={Math.round(totalDuration)}
              aria-valuenow={Math.round(Math.min(shownTime, totalDuration || 0))}
              aria-valuetext={`${formatAudioDuration(shownTime)} of ${formatAudioDuration(totalDuration)}`}
              disabled={totalDuration <= 0}
              onChange={(event) => seek(event.currentTarget.value)}
              className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0 disabled:cursor-default"
            />
            <div
              aria-hidden="true"
              className={cn(
                "flex h-full items-center justify-between",
                compact ? "overflow-hidden" : "gap-[2px]",
              )}
            >
              {waveform.map((height, index) => {
                const played = (index + 0.5) / waveform.length <= progress;
                return (
                  <span
                    key={index}
                    className={cn(
                      "rounded-full",
                      compact
                        ? played
                          ? "w-0.5 shrink-0 bg-waveform"
                          : "w-0.5 shrink-0 bg-waveform/35"
                        : played
                          ? "min-w-[2px] flex-1 bg-current opacity-95"
                          : "min-w-[2px] flex-1 bg-current opacity-30",
                    )}
                    style={{
                      height: compact
                        ? `${Math.round(24 + height * 68)}%`
                        : `${Math.max(18, height * 100)}%`,
                    }}
                  />
                );
              })}
            </div>
          </div>
          {compact ? null : (
            <div className="mt-1 flex items-center justify-between text-[0.6875rem] leading-none tabular-nums opacity-75">
              <span>{formatAudioDuration(shownTime)}</span>
              <span>{formatAudioDuration(totalDuration)}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
