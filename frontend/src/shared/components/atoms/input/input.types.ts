import type { InputProps as InputPrimitiveProps } from "@base-ui/react/input";

export type InputSize = "sm" | "md" | "lg";

/**
 * Visual size. The native input `size` attribute is intentionally omitted
 * so this prop can describe the design-system scale.
 */
export type InputProps = Omit<InputPrimitiveProps, "className" | "size"> & {
  className?: string;
  size?: InputSize;
};
