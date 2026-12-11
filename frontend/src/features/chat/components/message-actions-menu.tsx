import type { RefObject } from "react";
import { Menu } from "@base-ui/react/menu";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const menuPopupClassName =
  "min-w-40 origin-[var(--transform-origin)] rounded-xl border border-border bg-popover p-1 text-popover-foreground shadow-lg outline-none motion-safe:transition motion-safe:duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0";
const menuItemClassName =
  "flex cursor-pointer rounded-lg px-3 py-2 text-left text-sm text-popover-foreground outline-none select-none data-highlighted:bg-accent";
const menuDangerClassName =
  "flex cursor-pointer rounded-lg px-3 py-2 text-left text-sm text-destructive outline-none select-none data-highlighted:bg-destructive/10";

type MessageActionsMenuProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  anchor: RefObject<HTMLDivElement | null>;
  isOutgoing: boolean;
  canCopy: boolean;
  canEdit: boolean;
  onCopy: () => void;
  onEdit: () => void;
  onDelete: () => void;
};

export function MessageActionsMenu({
  open,
  onOpenChange,
  anchor,
  isOutgoing,
  canCopy,
  canEdit,
  onCopy,
  onEdit,
  onDelete,
}: MessageActionsMenuProps) {
  return (
    <Menu.Root open={open} onOpenChange={onOpenChange}>
      <Menu.Trigger
        type="button"
        aria-label="Message actions"
        className={cn(
          "absolute top-1 z-[1] inline-flex size-7 cursor-pointer items-center justify-center rounded-full outline-none focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
          isOutgoing
            ? "right-1 text-white/80 hover:bg-white/15"
            : "left-1 text-foreground/70 hover:bg-foreground/10",
          "max-md:size-px max-md:overflow-hidden max-md:p-0 max-md:opacity-0",
          open
            ? "md:opacity-100"
            : "md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100",
        )}
      >
        <ChevronDown aria-hidden="true" className="size-4" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner
          anchor={anchor}
          side={isOutgoing ? "left" : "right"}
          align="start"
          sideOffset={6}
          className="z-[var(--z-dropdown)]"
        >
          <Menu.Popup className={menuPopupClassName}>
            {canCopy ? (
              <Menu.Item className={menuItemClassName} onClick={onCopy}>
                Copy
              </Menu.Item>
            ) : null}
            {canEdit ? (
              <Menu.Item className={menuItemClassName} onClick={onEdit}>
                Edit
              </Menu.Item>
            ) : null}
            <Menu.Item className={menuDangerClassName} onClick={onDelete}>
              {isOutgoing ? "Delete" : "Delete for me"}
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
