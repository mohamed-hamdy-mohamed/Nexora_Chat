type MessageDateSeparatorProps = {
  label: string;
};

export function MessageDateSeparator({ label }: MessageDateSeparatorProps) {
  return (
    <h3 className="mx-auto w-fit rounded-full bg-black/35 px-3 py-1 font-heading text-[0.6875rem] font-medium tracking-wide text-white">
      {label}
    </h3>
  );
}
