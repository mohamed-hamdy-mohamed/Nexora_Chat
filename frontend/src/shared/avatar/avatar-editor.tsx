import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Popover } from "@base-ui/react/popover";
import { Camera } from "lucide-react";
import { Avatar, type AvatarSize } from "@/shared/components";

type AvatarEditorProps = {
  name: string;
  avatarUrl?: string | null;
  size?: AvatarSize;
  className?: string;
  fallback?: ReactNode;
  canEdit: boolean;
  isSaving: boolean;
  progress: number | null;
  onChooseFile: (file: File) => void;
  onRemove: () => void;
};

export function AvatarEditor({
  name,
  avatarUrl,
  size = "xl",
  className,
  fallback,
  canEdit,
  isSaving,
  progress,
  onChooseFile,
  onRemove,
}: AvatarEditorProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const hasPhoto = Boolean(avatarUrl);

  useEffect(() => {
    if (isSaving) setMenuOpen(false);
  }, [isSaving]);

  return (
    <div
      className="inline-flex flex-col items-center gap-2"
      aria-busy={isSaving || undefined}
    >
      <span className="relative inline-flex">
        <Avatar
          alt={name}
          avatarUrl={avatarUrl}
          fallback={fallback}
          size={size}
          className={className}
        />
        {canEdit ? (
          <Popover.Root open={menuOpen} onOpenChange={setMenuOpen}>
            <Popover.Trigger
              type="button"
              disabled={isSaving}
              aria-label="Change photo"
              title="Change photo"
              className="absolute -right-1 -bottom-1 inline-flex size-8 items-center justify-center rounded-full border border-border bg-surface text-foreground shadow-sm hover:bg-accent disabled:opacity-50"
            >
              <Camera aria-hidden="true" className="size-4" />
            </Popover.Trigger>
            <Popover.Portal>
              <Popover.Positioner
                side="bottom"
                align="center"
                sideOffset={8}
                className="z-[calc(var(--z-modal)+2)]"
              >
                <Popover.Popup className="w-44 origin-[var(--transform-origin)] rounded-xl border border-border bg-popover p-1 text-popover-foreground shadow-lg outline-none motion-safe:transition motion-safe:duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0">
                  <button
                    type="button"
                    className="flex w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-accent"
                    onClick={() => {
                      setMenuOpen(false);
                      inputRef.current?.click();
                    }}
                  >
                    Change photo
                  </button>
                  <button
                    type="button"
                    className="flex w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-accent disabled:opacity-50"
                    disabled={!hasPhoto || isSaving}
                    onClick={() => {
                      setMenuOpen(false);
                      onRemove();
                    }}
                  >
                    Remove photo
                  </button>
                </Popover.Popup>
              </Popover.Positioner>
            </Popover.Portal>
          </Popover.Root>
        ) : null}
        <input
          id={inputId}
          ref={inputRef}
          type="file"
          accept="image/*"
          tabIndex={-1}
          aria-hidden="true"
          className="sr-only"
          onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            event.currentTarget.value = "";
            if (file) onChooseFile(file);
          }}
        />
      </span>
      {isSaving ? (
        <p role="status" className="text-xs text-muted-foreground">
          {progress == null ? "Saving photo…" : `Uploading ${progress}%`}
        </p>
      ) : null}
    </div>
  );
}
