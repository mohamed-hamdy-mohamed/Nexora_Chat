import { useRef, useState } from "react";
import type { Ref } from "react";
import { Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "../../atoms/button";
import { Input } from "../../atoms/input";
import type { InputProps } from "../../atoms/input";
import type { SearchInputProps } from "./search-input.types";

function readText(value: InputProps["value"]) {
  if (Array.isArray(value)) {
    return value.join("");
  }

  if (value == null) {
    return "";
  }

  return String(value);
}

function assignRef(
  ref: Ref<HTMLElement> | undefined,
  node: HTMLElement | null,
) {
  if (typeof ref === "function") {
    ref(node);
    return;
  }

  if (ref) {
    ref.current = node;
  }
}

function replaceInputValue(input: HTMLInputElement, nextValue: string) {
  const setValue = Object.getOwnPropertyDescriptor(
    HTMLInputElement.prototype,
    "value",
  )?.set;

  if (setValue) {
    setValue.call(input, nextValue);
  } else {
    input.value = nextValue;
  }

  input.dispatchEvent(new InputEvent("input", { bubbles: true }));
}

export function SearchInput({
  ref,
  className,
  clearable = true,
  clearLabel = "Clear search",
  disabled,
  onClear,
  onValueChange,
  onKeyDown,
  value,
  defaultValue,
  size = "md",
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  ...inputProps
}: SearchInputProps) {
  const inputRef = useRef<HTMLElement>(null);
  const isControlled = value !== undefined;
  const [uncontrolledText, setUncontrolledText] = useState(() =>
    readText(defaultValue),
  );
  const text = isControlled ? readText(value) : uncontrolledText;
  const canClear = clearable && text.length > 0 && !disabled;

  function clear() {
    const node = inputRef.current;

    if (node instanceof HTMLInputElement) {
      replaceInputValue(node, "");
      node.focus();
    }

    onClear?.();
  }

  return (
    <div
      data-slot="search-input"
      className={cn(
        "relative w-full rounded-lg focus-within:ring-2 focus-within:ring-inset focus-within:ring-ring",
        className,
      )}
    >
      <Input
        {...inputProps}
        ref={(node) => {
          inputRef.current = node;
          assignRef(ref, node);
        }}
        type="search"
        role="searchbox"
        size={size}
        disabled={disabled}
        value={isControlled ? value : undefined}
        defaultValue={isControlled ? undefined : defaultValue}
        enterKeyHint={inputProps.enterKeyHint ?? "search"}
        aria-label={ariaLabel ?? (ariaLabelledBy ? undefined : "Search")}
        aria-labelledby={ariaLabelledBy}
        className={cn(
          "peer border-0 shadow-none outline-none focus:outline-none focus-visible:outline-none focus-visible:ring-0 aria-invalid:outline-none aria-invalid:focus-visible:outline-none pl-10 [&::-webkit-search-cancel-button]:appearance-none [&::-webkit-search-decoration]:appearance-none",
          clearable && "pr-10",
        )}
        onKeyDown={(event) => {
          onKeyDown?.(event);

          if (event.defaultPrevented || !canClear || event.key !== "Escape") {
            return;
          }

          event.preventDefault();
          clear();
        }}
        onValueChange={(next, details) => {
          if (!isControlled) {
            setUncontrolledText(next);
          }

          onValueChange?.(next, details);
        }}
      />
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-3 z-10 size-4 -translate-y-1/2 text-muted-foreground peer-disabled:opacity-50"
      />
      {canClear ? (
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={clearLabel}
          className="absolute top-1/2 right-1 z-10 -translate-y-1/2 text-muted-foreground hover:text-foreground"
          onMouseDown={(event) => event.preventDefault()}
          onClick={clear}
        >
          <X aria-hidden="true" />
        </Button>
      ) : null}
    </div>
  );
}
