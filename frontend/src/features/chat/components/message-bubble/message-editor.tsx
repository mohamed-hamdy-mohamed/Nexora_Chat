import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Button, Spinner, Textarea } from "@/shared/components";

type EditorImage = {
  url: string;
  width: number;
  height: number;
};

type MessageEditorProps = {
  initialText: string;
  image?: EditorImage | null;
  isSaving: boolean;
  onSave: (text: string) => void;
  onCancel: () => void;
};

export function MessageEditor({
  initialText,
  image,
  isSaving,
  onSave,
  onCancel,
}: MessageEditorProps) {
  const editRef = useRef<HTMLTextAreaElement>(null);
  const [draft, setDraft] = useState(initialText);
  const trimmedDraft = draft.trim();
  const canSave =
    !isSaving &&
    trimmedDraft.length >= 1 &&
    trimmedDraft.length <= 2000 &&
    trimmedDraft !== initialText;

  useEffect(() => {
    const node = editRef.current;
    if (!node) return;
    node.focus();
    const end = node.value.length;
    node.setSelectionRange(end, end);
  }, []);

  function cancel() {
    if (isSaving) return;
    onCancel();
  }

  function commit() {
    if (isSaving) return;
    const text = draft.trim();
    if (text === initialText) {
      onCancel();
      return;
    }
    if (text.length < 1 || text.length > 2000) return;
    onSave(text);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      cancel();
      return;
    }
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      commit();
    }
  }

  return (
    <>
      {image ? (
        <img
          src={image.url}
          alt={initialText || "Image message"}
          width={image.width}
          height={image.height}
          className="mb-2 max-h-80 max-w-full rounded-lg object-contain"
        />
      ) : null}
      <Textarea
        ref={editRef}
        value={draft}
        maxLength={2000}
        rows={3}
        disabled={isSaving}
        aria-label="Edit message"
        onChange={(event) => setDraft(event.currentTarget.value)}
        onKeyDown={handleKeyDown}
        className="min-h-16 w-full resize-none bg-surface text-sm text-foreground"
      />
      <div className="mt-2 flex justify-end gap-2">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={isSaving}
          onClick={cancel}
        >
          Cancel
        </Button>
        <Button
          type="button"
          size="sm"
          disabled={!canSave}
          aria-busy={isSaving}
          onClick={commit}
        >
          {isSaving ? <Spinner size="sm" label="" /> : null}
          Save
        </Button>
      </div>
    </>
  );
}
