import { Monitor, Moon, Settings, Sun } from "lucide-react";
import { NavLink } from "react-router";
import { paths } from "@/app/constants";
import { LogoutButton } from "@/features/auth/components/logout-button";
import { useTheme } from "@/lib/theme-provider";
import { cn } from "@/lib/utils";

export function SidebarAccount({ compact = false }: { compact?: boolean }) {
  const { theme, setTheme } = useTheme();
  const ThemeIcon =
    theme === "system" ? Monitor : theme === "light" ? Sun : Moon;

  return (
    <div
      className={
        compact
          ? "mt-auto flex w-full shrink-0 flex-col items-center gap-1 pt-3"
          : "mt-auto shrink-0 border-t border-sidebar-border px-2 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]"
      }
    >
      <button
        type="button"
        title={compact ? `Theme · ${theme}` : undefined}
        className={cn(
          "flex h-10 items-center rounded-xl text-sm font-medium text-foreground hover:bg-secondary/65 cursor-pointer",
          compact ? "w-10 justify-center" : "w-full gap-2 px-3",
        )}
        aria-label={`Change theme; current theme is ${theme}`}
        onClick={() =>
          setTheme(
            theme === "system"
              ? "light"
              : theme === "light"
                ? "dark"
                : "system",
          )
        }
      >
        <ThemeIcon aria-hidden="true" className="size-4" />
        {compact ? (
          <span className="sr-only">Theme · {theme}</span>
        ) : (
          `Theme · ${theme}`
        )}
      </button>
      <nav aria-label="Account">
        <NavLink
          to={paths.settings}
          className={({ isActive }) =>
            cn(
              "flex h-10 items-center rounded-xl text-sm font-medium motion-safe:transition-colors motion-safe:duration-[var(--motion-fast)] motion-safe:ease-[var(--motion-ease)]",
              compact ? "w-10 justify-center" : "w-full gap-2 px-3",
              isActive
                ? "bg-secondary text-secondary-foreground"
                : "text-foreground hover:bg-secondary/65",
            )
          }
          aria-label="Settings"
          title={compact ? "Settings" : undefined}
        >
          <Settings aria-hidden="true" className="size-4" />
          {compact ? <span className="sr-only">Settings</span> : "Settings"}
        </NavLink>
      </nav>
      <LogoutButton
        compact={compact}
        className={cn(
          "mt-1 text-muted-foreground hover:text-foreground",
          compact ? "size-10 justify-center px-0" : "w-full justify-start px-3",
        )}
      />
    </div>
  );
}
