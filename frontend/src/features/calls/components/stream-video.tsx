import { cn } from "@/lib/utils";
import { useMediaStream } from "../hooks/use-media-stream";

type StreamVideoProps = {
  stream: MediaStream | null;
  epoch: number;
  muted: boolean;
  mirrored?: boolean;
  className?: string;
};

export function StreamVideo({
  stream,
  epoch,
  muted,
  mirrored,
  className,
}: StreamVideoProps) {
  const ref = useMediaStream<HTMLVideoElement>(stream, epoch, muted);
  return (
    <video
      ref={ref}
      autoPlay
      playsInline
      muted={muted}
      disablePictureInPicture
      className={cn(
        "bg-black object-cover",
        mirrored && "scale-x-[-1]",
        className,
      )}
    />
  );
}
