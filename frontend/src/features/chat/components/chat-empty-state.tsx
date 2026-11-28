import { MessageSquare } from "lucide-react";

export function ChatEmptyState() {
  return (
    <section
      data-slot="chat-empty-state"
      className="chat-wallpaper relative flex h-full min-h-0 flex-1 flex-col items-center justify-center overflow-hidden px-6 pb-16 text-center"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[22%] size-56 rounded-full bg-primary/20 blur-3xl"
      />
      <div className="relative flex max-w-xs flex-col items-center">
        <span className="mb-5 flex size-16 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white backdrop-blur-md">
          <MessageSquare
            aria-hidden="true"
            className="size-7"
            strokeWidth={1.75}
          />
        </span>
        <h1 className="font-heading text-2xl font-semibold text-white">
          No conversation selected
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-white/70">
          Open a conversation to read it here. This space stays quiet until you
          do.
        </p>
      </div>
    </section>
  );
}
