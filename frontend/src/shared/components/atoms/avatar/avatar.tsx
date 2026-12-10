import { useState } from "react";
import { Avatar as AvatarPrimitive } from "@base-ui/react/avatar";
import { cva } from "class-variance-authority";
import { User } from "lucide-react";
import { cloudinaryUrl } from "@/lib/cloudinary-url";
import { initials } from "@/lib/initials";
import { cn } from "@/lib/utils";
import type { AvatarProps, AvatarSize } from "./avatar.types";

const avatarVariants = cva(
  "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-secondary font-medium text-secondary-foreground",
  {
    variants: {
      size: {
        sm: "size-8 text-xs",
        md: "size-10 text-sm",
        lg: "size-12 text-base",
        xl: "size-16 text-lg",
      },
    },
    defaultVariants: {
      size: "md",
    },
  },
);

const avatarPixels = {
  sm: 32,
  md: 40,
  lg: 48,
  xl: 64,
} as const satisfies Record<AvatarSize, number>;

export function Avatar({
  className,
  size = "md",
  src,
  avatarUrl,
  alt = "",
  fallback,
  ref,
  imageSize,
  ...props
}: AvatarProps) {
  const accessibleName = alt.trim();
  const letters = initials(accessibleName);
  const visual = fallback ?? (letters || <User aria-hidden="true" />);
  const pixels = imageSize ?? avatarPixels[size] * 2;
  const delivered = avatarUrl?.trim()
    ? cloudinaryUrl(
        avatarUrl.trim(),
        `w_${pixels},h_${pixels},c_fill,g_face,f_auto,q_auto`,
      )
    : undefined;
  const imageSrc = delivered || src?.trim() || undefined;
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(imageSrc) && failedSrc !== imageSrc;

  function markFailed() {
    if (imageSrc) setFailedSrc(imageSrc);
  }

  return (
    <AvatarPrimitive.Root
      ref={ref}
      data-slot="avatar"
      className={cn(avatarVariants({ size }), className)}
      {...props}
    >
      {showImage ? (
        <AvatarPrimitive.Image
          src={imageSrc}
          alt={accessibleName}
          className="size-full object-cover"
          onError={markFailed}
          onLoadingStatusChange={(status) => {
            if (status === "error") markFailed();
          }}
        />
      ) : null}
      <AvatarPrimitive.Fallback className="flex size-full items-center justify-center">
        <span aria-hidden={accessibleName ? true : undefined}>{visual}</span>
        {accessibleName ? (
          <span className="sr-only">{accessibleName}</span>
        ) : null}
      </AvatarPrimitive.Fallback>
    </AvatarPrimitive.Root>
  );
}
