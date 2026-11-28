import { Avatar as AvatarPrimitive } from "@base-ui/react/avatar";
import { cva } from "class-variance-authority";
import { User } from "lucide-react";
import { initials } from "@/lib/initials";
import { cn } from "@/lib/utils";
import type { AvatarProps } from "./avatar.types";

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

export function Avatar({
  className,
  size = "md",
  src,
  alt = "",
  fallback,
  ref,
  ...props
}: AvatarProps) {
  const accessibleName = alt.trim();
  const letters = initials(accessibleName);
  const visual = fallback ?? (letters || <User aria-hidden="true" />);
  const imageSrc = src?.trim();

  return (
    <AvatarPrimitive.Root
      ref={ref}
      data-slot="avatar"
      className={cn(avatarVariants({ size }), className)}
      {...props}
    >
      {imageSrc ? (
        <AvatarPrimitive.Image
          src={imageSrc}
          alt={accessibleName}
          className="size-full object-cover"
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
