import { initials } from "@/lib/initials";
import { cn } from "@/lib/utils";
import { Avatar } from "@/shared/components";

type CallAvatarProps = {
  name: string;
  avatarUrl: string | null;
  pulse: boolean;
};

export function CallAvatar({ name, avatarUrl, pulse }: CallAvatarProps) {
  return (
    <div
      className={cn(
        "rounded-full",
        pulse &&
          "shadow-[0_0_0_14px_rgb(255_255_255/0.14)] motion-safe:animate-pulse",
      )}
    >
      <Avatar
        alt={name}
        avatarUrl={avatarUrl}
        fallback={initials(name) || "?"}
        size="xl"
        className="size-36 border-white/20 bg-white/10 text-4xl text-white"
      />
    </div>
  );
}
