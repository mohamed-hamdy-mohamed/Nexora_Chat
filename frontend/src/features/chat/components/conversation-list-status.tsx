import { CircleExclamationPoint } from "lucide-react";
import { Button, Spinner } from "@/shared/components";

type ConversationListStatusProps = {
  title: string;
  message: string;
  onRetry: () => void;
  isRetrying: boolean;
};

export function ConversationListStatus({
  title,
  message,
  onRetry,
  isRetrying,
}: ConversationListStatusProps) {
  return (
    <div
      role="alert"
      className="flex min-h-0 flex-1 flex-col items-center justify-center px-6 py-8 text-center"
    >
      <span className="mb-4 flex size-12 items-center justify-center rounded-2xl bg-secondary text-primary">
        <CircleExclamationPoint aria-hidden="true" className="size-5" />
      </span>
      <h2 className="font-heading text-base font-semibold text-foreground">
        {title}
      </h2>
      <p className="mt-1.5 max-w-56 text-sm leading-relaxed break-words text-muted-foreground">
        {message}
      </p>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        className="mt-4"
        disabled={isRetrying}
        aria-busy={isRetrying}
        onClick={onRetry}
      >
        {isRetrying ? <Spinner size="sm" label="" /> : null}
        Try again
      </Button>
    </div>
  );
}
