import { useEffect, useState } from "react";
import { Button, Spinner } from "@/shared/components";

type AuthStatusProps = {
  label?: string;
  pending?: boolean;
  onRetry?: () => void;
};

export function AuthStatus({
  label,
  pending = false,
  onRetry,
}: AuthStatusProps) {
  const [showWaking, setShowWaking] = useState(false);

  useEffect(() => {
    if (!pending) {
      setShowWaking(false);
      return;
    }

    const timer = setTimeout(() => {
      setShowWaking(true);
    }, 4_000);

    return () => {
      clearTimeout(timer);
    };
  }, [pending]);

  if (pending) {
    return (
      <div className="flex min-h-svh flex-col items-center justify-center gap-3 px-6 text-muted-foreground">
        <Spinner />
        {showWaking ? (
          <p role="status" className="text-center text-sm">
            Waking up the server, this can take up to a minute...
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="flex min-h-svh flex-col items-center justify-center gap-4 px-6">
      <p role="status" className="text-sm text-muted-foreground">
        {label}
      </p>
      {onRetry ? (
        <Button type="button" onClick={onRetry}>
          Retry
        </Button>
      ) : null}
    </div>
  );
}
