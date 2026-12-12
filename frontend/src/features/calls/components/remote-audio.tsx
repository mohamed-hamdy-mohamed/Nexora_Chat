import { useMediaStream } from "../hooks/use-media-stream";

type RemoteAudioProps = {
  stream: MediaStream | null;
};

export function RemoteAudio({ stream }: RemoteAudioProps) {
  const ref = useMediaStream<HTMLAudioElement>(stream, 0, false);
  return (
    <audio
      ref={ref}
      autoPlay
      className="pointer-events-none absolute size-px opacity-0"
    />
  );
}
