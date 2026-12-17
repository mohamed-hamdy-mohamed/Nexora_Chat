import { cn } from "@/lib/utils";

type TypingDotsProps = {
  className?: string;
};

export function TypingDots({ className }: TypingDotsProps) {
  return (
    <span
      aria-hidden="true"
      className={cn("inline-flex items-center gap-1", className)}
    >
      <span className="typing-dot size-1 shrink-0 rounded-full bg-current" />
      <span className="typing-dot size-1 shrink-0 rounded-full bg-current" />
      <span className="typing-dot size-1 shrink-0 rounded-full bg-current" />
    </span>
  );
}
