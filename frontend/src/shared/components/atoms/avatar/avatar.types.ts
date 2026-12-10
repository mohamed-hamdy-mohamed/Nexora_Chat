import type { ReactNode } from "react";
import type { AvatarRootProps } from "@base-ui/react/avatar";

export type AvatarSize = "sm" | "md" | "lg" | "xl";

export type AvatarProps = Omit<AvatarRootProps, "className" | "children"> & {
  className?: string;
  size?: AvatarSize;
  src?: string;
  /** Stored Cloudinary URL. The avatar delivers it through `cloudinaryUrl`. */
  avatarUrl?: string | null;
  alt?: string;
  fallback?: ReactNode;
  imageSize?: number;
};
