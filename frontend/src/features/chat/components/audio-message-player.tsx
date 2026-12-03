import { useEffect, useRef, useState } from "react";
import { LoaderCircle, Pause, Play } from "lucide-react";
import { Button } from "@/shared/components";
import { cn } from "@/lib/utils";

const waveform = [
  0.3, 0.48, 0.72, 0.42, 0.64, 0.34, 0.82, 0.56, 0.38, 0.68, 0.9, 0.48, 0.32,
  0.58, 0.76, 0.42, 0.62, 0.88, 0.5, 0.34, 0.72, 0.46, 0.84, 0.58, 0.36, 0.66,
  0.92, 0.5, 0.38, 0.7, 0.44, 0.78, 0.56, 0.32, 0.64, 0.86, 0.48, 0.36, 0.74,
  0.52,
];

type AudioMessagePlayerProps = {
  src: string;
  durationSec: number;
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

export function AudioMessagePlayer({
  src,
  durationSec,
  className,
}: AudioMessagePlayerProps) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [mediaDuration, setMediaDuration] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [hasError, setHasError] = useState(false);
  const fallbackDuration =
    Number.isFinite(durationSec) && durationSec > 0 ? durationSec : 0;
  const totalDuration =
    Number.isFinite(mediaDuration) && mediaDuration > 0
      ? mediaDuration
      : fallbackDuration;
  const progress = totalDuration > 0 ? currentTime / totalDuration : 0;

  useEffect(() => {
    setCurrentTime(0);
    setMediaDuration(0);
    setIsPlaying(false);
    setIsLoading(true);
    setHasError(false);
    return () => audioRef.current?.pause();
  }, [src]);

  function togglePlayback() {
    const audio = audioRef.current;
    if (!audio || hasError) return;

    if (audio.paused) {
      setIsLoading(true);
      void audio.play().catch(() => {
        setHasError(true);
        setIsLoading(false);
        setIsPlaying(false);
      });
    } else {
      audio.pause();
    }
  }

  function seek(value: string) {
    const audio = audioRef.current;
    if (!audio) return;

    const nextTime = Number(value);
    audio.currentTime = nextTime;
    setCurrentTime(nextTime);
  }

  return (
    <div
      className={cn("flex min-w-0 items-center gap-2", className)}
      aria-busy={isLoading}
    >
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        className="sr-only"
        aria-hidden="true"
        onLoadedMetadata={(event) => {
          setMediaDuration(event.currentTarget.duration);
          setIsLoading(false);
        }}
        onDurationChange={(event) => {
          if (Number.isFinite(event.currentTarget.duration)) {
            setMediaDuration(event.currentTarget.duration);
          }
        }}
        onTimeUpdate={(event) =>
          setCurrentTime(event.currentTarget.currentTime)
        }
        onPlay={() => {
          setIsPlaying(true);
          setIsLoading(false);
        }}
        onPause={() => setIsPlaying(false)}
        onWaiting={() => setIsLoading(true)}
        onCanPlay={() => setIsLoading(false)}
        onEnded={(event) => {
          setCurrentTime(event.currentTarget.duration || 0);
          setIsPlaying(false);
        }}
        onError={() => {
          setHasError(true);
          setIsLoading(false);
          setIsPlaying(false);
        }}
      />
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        className="rounded-full"
        aria-label={isPlaying ? "Pause voice message" : "Play voice message"}
        disabled={hasError}
        onClick={togglePlayback}
      >
        {isLoading ? (
          <LoaderCircle aria-hidden="true" className="animate-spin" />
        ) : isPlaying ? (
          <Pause aria-hidden="true" />
        ) : (
          <Play aria-hidden="true" />
        )}
      </Button>
      {hasError ? (
        <span role="alert" className="min-w-0 text-xs">
          Audio unavailable
        </span>
      ) : (
        <div className="min-w-0 flex-1">
          <div className="relative rounded-sm focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring">
            <input
              type="range"
              min={0}
              max={totalDuration > 0 ? totalDuration : 1}
              step={0.1}
              value={Math.min(currentTime, totalDuration || 0)}
              aria-label="Seek voice message"
              disabled={totalDuration <= 0}
              onChange={(event) => seek(event.currentTarget.value)}
              className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0 disabled:cursor-default"
            />
            <div
              aria-hidden="true"
              className="flex h-8 items-center justify-between gap-[2px]"
            >
              {waveform.map((height, index) => (
                <span
                  key={index}
                  className={cn(
                    "min-w-[2px] flex-1 rounded-full transition-colors",
                    (index + 0.5) / waveform.length <= progress
                      ? "bg-current opacity-90"
                      : "bg-current opacity-30",
                  )}
                  style={{ height: `${height * 100}%` }}
                />
              ))}
            </div>
          </div>
          <div className="mt-1 flex justify-between text-[0.6875rem] tabular-nums opacity-75">
            <span aria-live="off">{formatAudioDuration(currentTime)}</span>
            <span>{formatAudioDuration(totalDuration)}</span>
          </div>
        </div>
      )}
    </div>
  );
}
