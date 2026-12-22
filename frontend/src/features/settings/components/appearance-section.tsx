import { Select } from "@base-ui/react/select";
import { Check, ChevronDown } from "lucide-react";
import { useTheme, type ThemePreference } from "@/lib/theme-provider";

const themeItems: { value: ThemePreference; label: string }[] = [
  { value: "system", label: "System" },
  { value: "light", label: "Light" },
  { value: "dark", label: "Dark" },
];

const selectPopupClassName =
  "min-w-[var(--anchor-width)] origin-[var(--transform-origin)] rounded-xl border border-border bg-popover p-1 text-popover-foreground shadow-lg outline-none motion-safe:transition motion-safe:duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0";
const selectItemClassName =
  "flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-popover-foreground outline-none select-none data-highlighted:bg-accent";

export function AppearanceSection() {
  const { theme, setTheme } = useTheme();

  return (
    <section
      aria-labelledby="appearance-settings"
      className="rounded-2xl border border-border bg-surface p-5"
    >
      <h2
        id="appearance-settings"
        className="font-heading text-base font-semibold"
      >
        Appearance
      </h2>
      <div className="mt-4 flex items-center justify-between gap-4">
        <p className="text-sm font-medium">Theme</p>
        <Select.Root
          items={themeItems}
          value={theme}
          onValueChange={(value) => {
            if (value === "system" || value === "light" || value === "dark") {
              setTheme(value);
            }
          }}
        >
          <Select.Trigger
            aria-label="Theme"
            className="inline-flex h-8 min-w-28 items-center justify-between gap-2 rounded-lg border border-border bg-surface px-3 text-sm text-foreground outline-none hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <Select.Value />
            <Select.Icon>
              <ChevronDown aria-hidden="true" className="size-4" />
            </Select.Icon>
          </Select.Trigger>
          <Select.Portal>
            <Select.Positioner
              side="bottom"
              align="end"
              sideOffset={4}
              className="z-[var(--z-dropdown)]"
            >
              <Select.Popup className={selectPopupClassName}>
                <Select.List>
                  {themeItems.map(({ value, label }) => (
                    <Select.Item
                      key={value}
                      value={value}
                      className={selectItemClassName}
                    >
                      <Select.ItemText>{label}</Select.ItemText>
                      <Select.ItemIndicator className="inline-flex size-4">
                        <Check aria-hidden="true" className="size-4" />
                      </Select.ItemIndicator>
                    </Select.Item>
                  ))}
                </Select.List>
              </Select.Popup>
            </Select.Positioner>
          </Select.Portal>
        </Select.Root>
      </div>
    </section>
  );
}
