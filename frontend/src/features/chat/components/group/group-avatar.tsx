import { Users } from "lucide-react";
import { Avatar, type AvatarSize } from "@/shared/components";

const iconSize: Record<AvatarSize, string> = {
  sm: "size-3.5",
  md: "size-4",
  lg: "size-5",
  xl: "size-7",
};

type GroupAvatarProps = {
  size?: AvatarSize;
  className?: string;
};

export function GroupAvatar({ size = "md", className }: GroupAvatarProps) {
  return (
    <Avatar
      aria-hidden="true"
      alt=""
      fallback={<Users aria-hidden="true" className={iconSize[size]} />}
      size={size}
      className={className}
    />
  );
}
