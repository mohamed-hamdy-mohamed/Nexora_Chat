import { useMe } from "@/features/auth/hooks/use-me";
import { Avatar } from "@/shared/components";
import { initials } from "@/lib/initials";

export function SidebarProfile({ compact = false }: { compact?: boolean }) {
  const { data } = useMe();
  const name = data?.username ?? "Account";
  const email = data?.email;

  return (
    <div
      role="img"
      aria-label={`Signed in as ${name}`}
      title={compact ? name : undefined}
      className={
        compact
          ? "flex shrink-0 items-center justify-center"
          : "mt-5 flex items-center gap-3"
      }
    >
      <Avatar
        aria-hidden="true"
        alt={name}
        avatarUrl={data?.avatarUrl}
        fallback={initials(name) || "?"}
        size="md"
        className="border-transparent bg-primary text-primary-foreground"
      />
      {!compact ? (
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-foreground">{name}</p>
          {email ? (
            <p className="mt-0.5 truncate text-xs text-muted-foreground">
              {email}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
