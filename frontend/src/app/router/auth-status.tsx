import { Spinner } from "@/shared/components";

type AuthStatusProps = {
  label?: string;
  pending?: boolean;
};

export function AuthStatus({ label, pending = false }: AuthStatusProps) {
  if (pending) {
    return (
      <div className="flex min-h-svh items-center justify-center px-6 text-muted-foreground">
        <Spinner />
      </div>
    );
  }

  return (
    <div className="flex min-h-svh items-center justify-center px-6">
      <p role="status" className="text-sm text-muted-foreground">
        {label}
      </p>
    </div>
  );
}
